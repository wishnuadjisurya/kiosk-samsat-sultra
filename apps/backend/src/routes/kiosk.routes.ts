import crypto from 'crypto';
import { Router } from 'express';
import {
  BiometricVerifyRequest,
  CreatePaymentRequest,
  DEFAULT_RECEIPT_CONFIG,
  FeedbackSubmission,
  KioskHeartbeatPayload,
  KioskPublicContentBundle,
  ReceiptFieldConfig,
  isValidEmail,
  isValidIndonesianWhatsapp,
  maskNik,
  normalizeWhatsappNumber,
} from '@samsat-sultra/shared';
import { config } from '../config';
import { getDb } from '../db/database';
import { requireKioskKey } from '../middleware/auth';
import { bapendaAdapter, getAllMockTaxpayerSummaries } from '../adapters/bapenda.adapter';
import { bankSultraAdapter } from '../adapters/bankSultra.adapter';
import { biometricAdapter } from '../adapters/biometric.adapter';
import {
  dispatchEtbpkpNotifications,
  mapKioskRow,
  mapTransactionRow,
  settleTransactionAndDispatchEtbpkp,
} from '../services/transaction.service';

export const kioskRouter = Router();
kioskRouter.use(requireKioskKey);

// Daftar skenario simulasi MVP (membantu demo tanpa perangkat fisik e-KTP/FR)
kioskRouter.get('/mock-scenarios', (_req, res) => {
  res.json({
    adapterMode: config.adapterMode,
    taxpayers: getAllMockTaxpayerSummaries(),
  });
});

// FR-01 & FR-05: Konten publik KIOSK (syarat layanan, lokasi Samsat, banner screensaver, receipt config)
kioskRouter.get('/content', (_req, res) => {
  const db = getDb();
  const servicesRows = db
    .prepare('SELECT * FROM service_requirements ORDER BY rowid ASC')
    .all() as Record<string, unknown>[];
  const locRows = db
    .prepare('SELECT * FROM samsat_locations WHERE is_active = 1 ORDER BY kabupaten_kota, type')
    .all() as Record<string, unknown>[];
  const bannerRows = db
    .prepare('SELECT * FROM screensaver_banners WHERE is_active = 1 ORDER BY display_order ASC')
    .all() as Record<string, unknown>[];
  const receiptRow = db
    .prepare("SELECT value_json FROM app_settings WHERE key = 'receipt_config'")
    .get() as { value_json: string } | undefined;

  const receiptConfig: ReceiptFieldConfig = receiptRow
    ? JSON.parse(receiptRow.value_json)
    : DEFAULT_RECEIPT_CONFIG;

  const bundle: KioskPublicContentBundle = {
    services: servicesRows.map((r) => ({
      id: String(r.id),
      category: r.category as KioskPublicContentBundle['services'][number]['category'],
      title: String(r.title),
      summary: String(r.summary),
      requirements: JSON.parse(String(r.requirements_json)),
      procedures: JSON.parse(String(r.procedures_json)),
      estimatedTime: String(r.estimated_time),
      locationNote: String(r.location_note),
      updatedAt: String(r.updated_at),
    })),
    locations: locRows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      type: r.type as KioskPublicContentBundle['locations'][number]['type'],
      kabupatenKota: String(r.kabupaten_kota),
      address: String(r.address),
      operatingHours: String(r.operating_hours),
      scheduleDays: String(r.schedule_days),
      phone: r.phone ? String(r.phone) : undefined,
      isActive: Boolean(r.is_active),
    })),
    banners: bannerRows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      subtitle: String(r.subtitle),
      highlightBadge: String(r.highlight_badge),
      accentColor: String(r.accent_color),
      imageUrl: r.image_url ? String(r.image_url) : undefined,
      isActive: Boolean(r.is_active),
      displayOrder: Number(r.display_order),
    })),
    receiptConfig,
    complaintChannels: {
      whatsappCenter: '+62 811-4090-7400',
      whatsappUrl: 'https://wa.me/6281140907400?text=Halo%20Samsat%20Provinsi%20Sulawesi%20Tenggara',
      spanLaporUrl: 'https://www.lapor.go.id/instansi/pemerintah-provinsi-sulawesi-tenggara',
      portalBapendaUrl: 'https://bapenda.sultraprov.go.id',
    },
    syncedAt: new Date().toISOString(),
  };

  res.json(bundle);
});

// FR-01.4 & FR-06.2: Heartbeat status perangkat KIOSK (printer, e-KTP reader, FP scanner, kamera FR)
kioskRouter.post('/heartbeat', (req, res) => {
  const body = req.body as KioskHeartbeatPayload;
  if (!body?.kioskId) {
    res.status(400).json({ error: 'kioskId wajib disertakan.' });
    return;
  }

  const db = getDb();
  const now = new Date().toISOString();
  const existing = db
    .prepare('SELECT kiosk_id FROM kiosk_units WHERE kiosk_id = ?')
    .get(body.kioskId);

  if (existing) {
    db.prepare(
      `UPDATE kiosk_units
       SET app_version = ?, ip_address = COALESCE(?, ip_address), last_heartbeat_at = ?,
           printer_status = ?, ektp_reader_status = ?, fp_scanner_status = ?, fr_camera_status = ?,
           ektp_path_enabled = ?, fr_path_enabled = ?, kiosk_mode_locked = ?
       WHERE kiosk_id = ?`
    ).run(
      body.appVersion || '1.5.0',
      body.ipAddress || null,
      now,
      body.printerStatus || 'normal',
      body.ektpReaderStatus || 'online',
      body.fpScannerStatus || 'online',
      body.frCameraStatus || 'online',
      body.ektpPathEnabled ? 1 : 0,
      body.frPathEnabled ? 1 : 0,
      body.kioskModeLocked ? 1 : 0,
      body.kioskId
    );
  } else {
    db.prepare(
      `INSERT INTO kiosk_units (
         kiosk_id, name, uptd_code, uptd_name, kabupaten_kota, location_detail,
         device_model, app_version, ip_address, last_heartbeat_at,
         printer_status, ektp_reader_status, fp_scanner_status, fr_camera_status,
         ektp_path_enabled, fr_path_enabled, kiosk_mode_locked
       ) VALUES (?, ?, 'UPTD-KDI', 'UPTD Samsat Kota Kendari', 'Kota Kendari', 'Unit KIOSK Terdaftar Otomatis',
         'EGZY SELF SERVICE KIOSK P10 MAX', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      body.kioskId,
      `Anjungan ${body.kioskId}`,
      body.appVersion || '1.5.0',
      body.ipAddress || '127.0.0.1',
      now,
      body.printerStatus || 'normal',
      body.ektpReaderStatus || 'online',
      body.fpScannerStatus || 'online',
      body.frCameraStatus || 'online',
      body.ektpPathEnabled ? 1 : 0,
      body.frPathEnabled ? 1 : 0,
      body.kioskModeLocked ? 1 : 0
    );
  }

  const row = db
    .prepare('SELECT * FROM kiosk_units WHERE kiosk_id = ?')
    .get(body.kioskId) as Record<string, unknown>;
  res.json({ ok: true, unit: mapKioskRow(row) });
});

// FR-02: Verifikasi Biometrik Terpisah (Jalur A: e-KTP + FP atau Jalur B: FR 1:N otomatis deteksi NIK)
kioskRouter.post('/biometric/verify', async (req, res) => {
  try {
    const payload = req.body as BiometricVerifyRequest;
    if (!payload?.method || !['ektp_fp', 'face_recognition'].includes(payload.method)) {
      res.status(400).json({ error: 'Metode verifikasi biometrik tidak valid.' });
      return;
    }

    const result = await biometricAdapter.verify(payload);
    res.json(result);
  } catch (err) {
    res.status(500).json({
      verified: false,
      errorMessage: 'Terjadi gangguan pada layanan verifikasi biometrik.',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
});

// FR-03: Penarikan Daftar Kendaraan Otomatis berdasarkan NIK terverifikasi (tanpa input plat nomor)
kioskRouter.post('/vehicles/by-nik', async (req, res) => {
  try {
    const { nik } = req.body as { nik?: string };
    if (!nik || nik.replace(/\D/g, '').length < 16) {
      res.status(400).json({ error: 'NIK terverifikasi tidak valid.' });
      return;
    }

    const [taxpayer, vehicles] = await Promise.all([
      bapendaAdapter.getTaxpayerByNik(nik),
      bapendaAdapter.getVehiclesByNik(nik),
    ]);

    res.json({
      taxpayer,
      vehicles,
      summary: {
        total: vehicles.length,
        unpaidSelectable: vehicles.filter((v) => v.selectable).length,
        paid: vehicles.filter((v) => v.status === 'paid').length,
        restricted: vehicles.filter((v) => !v.selectable && v.status !== 'paid').length,
      },
    });
  } catch (err) {
    res.status(500).json({
      error: 'Gagal menarik daftar kendaraan dari API Bapenda Prov. Sultra.',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
});

// FR-04.1..FR-04.4: Buat tagihan pembayaran (1 kendaraan per transaksi; wajib isi WA atau Email minimal satu)
kioskRouter.post('/payments', async (req, res) => {
  try {
    const body = req.body as CreatePaymentRequest;
    if (!body?.nik || !body?.vehicleId || !body?.paymentMethod || !body?.kioskId) {
      res.status(400).json({ error: 'Data permintaan pembayaran tidak lengkap.' });
      return;
    }

    const waRaw = (body.whatsapp || '').trim();
    const emailRaw = (body.email || '').trim();

    if (!waRaw && !emailRaw) {
      res.status(400).json({
        error: 'Harap masukkan minimal salah satu kontak: nomor WhatsApp atau alamat Email untuk pengiriman e-TBPKP.',
      });
      return;
    }

    const normalizedWa = waRaw ? normalizeWhatsappNumber(waRaw) : undefined;
    if (normalizedWa && !isValidIndonesianWhatsapp(normalizedWa)) {
      res.status(400).json({ error: 'Format nomor WhatsApp tidak valid (gunakan nomor Indonesia 08xx / 628xx).' });
      return;
    }
    if (emailRaw && !isValidEmail(emailRaw)) {
      res.status(400).json({ error: 'Format alamat Email tidak valid.' });
      return;
    }

    const vehicles = await bapendaAdapter.getVehiclesByNik(body.nik);
    const vehicle = vehicles.find((v) => v.id === body.vehicleId);
    if (!vehicle) {
      res.status(404).json({ error: 'Kendaraan tidak ditemukan untuk NIK tersebut.' });
      return;
    }
    if (!vehicle.selectable || !vehicle.tagihan) {
      res.status(409).json({
        error: vehicle.disabledReason || 'Kendaraan ini tidak dapat dibayarkan melalui KIOSK.',
      });
      return;
    }

    const db = getDb();
    const kioskRow = db
      .prepare('SELECT uptd_name FROM kiosk_units WHERE kiosk_id = ?')
      .get(body.kioskId) as { uptd_name: string } | undefined;

    const biayaAdmin = body.paymentMethod === 'va_bank_sultra' ? 2500 : 0;
    const totalAmount =
      vehicle.tagihan.pokokPkb +
      vehicle.tagihan.opsenPkb +
      vehicle.tagihan.swdkllj +
      vehicle.tagihan.dendaPkb +
      vehicle.tagihan.dendaSwdkllj +
      biayaAdmin;

    const txId = `tx-${crypto.randomBytes(6).toString('hex')}`;
    const billingCode = `7401${Date.now().toString().slice(-12)}`;

    const charge = await bankSultraAdapter.createPaymentCharge({
      billingCode,
      amount: totalAmount,
      method: body.paymentMethod,
      kioskId: body.kioskId,
      nopol: vehicle.nopol,
    });

    const now = new Date().toISOString();
    const vehicleSummary = `${vehicle.merk} ${vehicle.tipe} (${vehicle.tahunPembuatan})`;

    db.prepare(
      `INSERT INTO transactions (
        id, billing_code, kiosk_id, uptd_name, nik_masked, nama_wajib_pajak,
        vehicle_id, nopol, vehicle_summary, payment_method,
        pokok_pkb, opsen_pkb, swdkllj, denda_pkb, denda_swdkllj, biaya_admin, total_amount,
        status, qris_payload, va_number, whatsapp_target, email_target,
        wa_delivery_status, email_delivery_status, delivery_retry_count, receipt_print_count,
        expires_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?, 0, 0, ?, ?)`
    ).run(
      txId,
      billingCode,
      body.kioskId,
      kioskRow?.uptd_name || vehicle.uptdAsal,
      maskNik(body.nik),
      body.namaWajibPajak,
      vehicle.id,
      vehicle.nopol,
      vehicleSummary,
      body.paymentMethod,
      vehicle.tagihan.pokokPkb,
      vehicle.tagihan.opsenPkb,
      vehicle.tagihan.swdkllj,
      vehicle.tagihan.dendaPkb,
      vehicle.tagihan.dendaSwdkllj,
      biayaAdmin,
      totalAmount,
      charge.qrisPayload || null,
      charge.vaNumber || null,
      normalizedWa || null,
      emailRaw || null,
      normalizedWa ? 'pending' : 'skipped',
      emailRaw ? 'pending' : 'skipped',
      charge.expiresAt,
      now
    );

    const row = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId) as Record<
      string,
      unknown
    >;
    res.status(201).json({ transaction: mapTransactionRow(row) });
  } catch (err) {
    res.status(500).json({
      error: 'Gagal membuat tagihan pembayaran ke API Bank Sultra.',
      detail: err instanceof Error ? err.message : String(err),
    });
  }
});

// FR-04.5: Pemantauan status pembayaran real-time / cek manual
kioskRouter.get('/payments/:id/status', async (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    return;
  }

  let tx = mapTransactionRow(row);

  if (tx.status === 'pending') {
    const bankStatus = await bankSultraAdapter.inquirePaymentStatus(tx.billingCode);
    if (bankStatus.paid && bankStatus.bankRefNo && bankStatus.paidAt) {
      const settled = await settleTransactionAndDispatchEtbpkp(
        tx.id,
        bankStatus.bankRefNo,
        bankStatus.paidAt
      );
      if (settled) tx = settled;
    } else if (new Date(tx.expiresAt).getTime() < Date.now()) {
      db.prepare("UPDATE transactions SET status = 'expired' WHERE id = ?").run(tx.id);
      tx.status = 'expired';
    }
  }

  res.json({ transaction: tx });
});

// Simulator callback pelunasan Bank Sultra (khusus ADAPTER_MODE=mock untuk pengujian MVP end-to-end)
kioskRouter.post('/payments/:id/simulate-pay', async (req, res) => {
  if (config.adapterMode !== 'mock') {
    res.status(403).json({ error: 'Simulasi pembayaran hanya aktif pada ADAPTER_MODE=mock.' });
    return;
  }

  const db = getDb();
  const row = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    return;
  }

  const tx = mapTransactionRow(row);
  if (tx.status === 'paid') {
    res.json({ transaction: tx });
    return;
  }

  const settlement = await bankSultraAdapter.simulateSettlement(tx.billingCode);
  const settledTx = await settleTransactionAndDispatchEtbpkp(
    tx.id,
    settlement.bankRefNo,
    settlement.paidAt
  );
  res.json({ transaction: settledTx });
});

// FR-04.6: Retry pengiriman e-TBPKP ke WA/Email
kioskRouter.post('/payments/:id/resend-etbpkp', async (req, res) => {
  const updated = await dispatchEtbpkpNotifications(req.params.id, true);
  if (!updated) {
    res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    return;
  }
  res.json({ transaction: updated });
});

// FR-04.7: Catat pencetakan Bukti Transaksi (maksimal 1x cetak awal + 1x cetak ulang = 2x)
kioskRouter.post('/payments/:id/record-print', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM transactions WHERE id = ?').get(req.params.id) as
    | Record<string, unknown>
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    return;
  }

  const tx = mapTransactionRow(row);
  if (tx.status !== 'paid') {
    res.status(409).json({
      error: 'Printer thermal hanya diperbolehkan mencetak Bukti Transaksi setelah pembayaran LUNAS.',
    });
    return;
  }
  if (tx.receiptPrintCount >= 2) {
    res.status(409).json({
      error: 'Batas Cetak Ulang Bukti Transaksi (maksimal 1x cetak ulang) telah tercapai.',
    });
    return;
  }

  db.prepare('UPDATE transactions SET receipt_print_count = receipt_print_count + 1 WHERE id = ?').run(
    tx.id
  );
  const updated = db.prepare('SELECT * FROM transactions WHERE id = ?').get(tx.id) as Record<
    string,
    unknown
  >;
  res.json({ transaction: mapTransactionRow(updated) });
});

// FR-05.3: Pengaduan & Survei IKM cepat di layar KIOSK
kioskRouter.post('/feedback', (req, res) => {
  const body = req.body as FeedbackSubmission;
  if (!body?.kioskId || !body?.rating || body.rating < 1 || body.rating > 5) {
    res.status(400).json({ error: 'Data survei IKM / pengaduan tidak valid.' });
    return;
  }

  const db = getDb();
  const id = `fb-${crypto.randomBytes(6).toString('hex')}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO feedbacks (id, kiosk_id, transaction_id, rating, category, comment, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    body.kioskId,
    body.transactionId || null,
    body.rating,
    body.category || 'ikm_umum',
    body.comment?.trim() || null,
    now
  );

  res.status(201).json({ id, createdAt: now });
});

// FR-06.1: Verifikasi PIN Admin Mesin KIOSK
kioskRouter.post('/admin-pin/verify', (req, res) => {
  const { pin } = req.body as { pin?: string };
  if (pin === config.kioskAdminPin) {
    res.json({ authorized: true });
    return;
  }
  res.status(401).json({ authorized: false, error: 'PIN Admin Mesin KIOSK salah.' });
});
