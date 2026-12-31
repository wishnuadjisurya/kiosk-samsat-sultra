import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import PDFDocument from 'pdfkit';
import * as XLSX from 'xlsx';
import { Router } from 'express';
import {
  AdminRole,
  DEFAULT_RECEIPT_CONFIG,
  ReceiptFieldConfig,
  formatDateTimeWita,
  formatRupiah,
} from '@samsat-sultra/shared';
import { config } from '../config';
import { getDb } from '../db/database';
import { AuthAdminPayload, requireAdminAuth } from '../middleware/auth';
import { emailSmtpAdapter } from '../adapters/notification.adapter';
import { getPublicSmtpConfig, saveSmtpConfig } from '../services/smtpConfig.service';
import {
  dispatchEtbpkpNotifications,
  mapKioskRow,
  mapTransactionRow,
} from '../services/transaction.service';

export const adminRouter = Router();

// Login Admin Dashboard (FR-06.4)
adminRouter.post('/auth/login', (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };
  if (!username || !password) {
    res.status(400).json({ error: 'Username dan password wajib diisi.' });
    return;
  }

  const db = getDb();
  const row = db
    .prepare('SELECT * FROM admin_users WHERE username = ?')
    .get(username.trim()) as Record<string, unknown> | undefined;

  if (!row || !Boolean(row.is_active)) {
    res.status(401).json({ error: 'Akun tidak ditemukan atau dinonaktifkan.' });
    return;
  }

  const valid = bcrypt.compareSync(password, String(row.password_hash));
  if (!valid) {
    res.status(401).json({ error: 'Username atau password salah.' });
    return;
  }

  const payload: AuthAdminPayload = {
    id: String(row.id),
    username: String(row.username),
    fullName: String(row.full_name),
    role: row.role as AdminRole,
    uptdName: row.uptd_name ? String(row.uptd_name) : undefined,
  };

  const token = jwt.sign(payload, config.jwtSecret, { expiresIn: '12h' });
  res.json({ token, user: payload });
});

// Semua rute di bawah memerlukan token Admin
adminRouter.use(requireAdminAuth());

adminRouter.get('/auth/me', (req, res) => {
  res.json({ user: req.admin });
});

// FR-06.2: Dashboard Monitoring Unit KIOSK Real-Time
adminRouter.get('/monitoring/overview', (_req, res) => {
  const db = getDb();
  const kioskRows = db
    .prepare('SELECT * FROM kiosk_units ORDER BY kiosk_id ASC')
    .all() as Record<string, unknown>[];
  const units = kioskRows.map(mapKioskRow);

  const txStats = db
    .prepare(
      `SELECT
        COUNT(*) as totalCount,
        SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) as paidCount,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendingCount,
        SUM(CASE WHEN status IN ('failed', 'expired') THEN 1 ELSE 0 END) as failedCount,
        COALESCE(SUM(CASE WHEN status = 'paid' THEN total_amount ELSE 0 END), 0) as totalRevenue,
        SUM(CASE WHEN status = 'paid' AND payment_method = 'qris' THEN 1 ELSE 0 END) as qrisPaidCount,
        SUM(CASE WHEN status = 'paid' AND payment_method = 'va_bank_sultra' THEN 1 ELSE 0 END) as vaPaidCount,
        SUM(CASE WHEN status = 'paid' AND (wa_delivery_status = 'failed' OR email_delivery_status = 'failed') THEN 1 ELSE 0 END) as failedDeliveryCount
       FROM transactions`
    )
    .get() as Record<string, number>;

  const fbStats = db
    .prepare('SELECT COUNT(*) as total, COALESCE(AVG(rating), 0) as avgRating FROM feedbacks')
    .get() as { total: number; avgRating: number };

  const alerts = units.flatMap((u) =>
    u.activeAlerts.map((msg) => ({
      kioskId: u.kioskId,
      unitName: u.name,
      uptdName: u.uptdName,
      severity: msg.includes('HABIS') || msg.includes('Offline') ? 'critical' : 'warning',
      message: msg,
      lastHeartbeatAt: u.lastHeartbeatAt,
    }))
  );

  res.json({
    units,
    alerts,
    summary: {
      totalUnits: units.length,
      onlineUnits: units.filter((u) => u.online).length,
      offlineUnits: units.filter((u) => !u.online).length,
      alertUnits: units.filter((u) => u.activeAlerts.length > 0).length,
      totalTransactions: Number(txStats.totalCount || 0),
      paidTransactions: Number(txStats.paidCount || 0),
      pendingTransactions: Number(txStats.pendingCount || 0),
      failedTransactions: Number(txStats.failedCount || 0),
      totalRevenue: Number(txStats.totalRevenue || 0),
      qrisPaidCount: Number(txStats.qrisPaidCount || 0),
      vaPaidCount: Number(txStats.vaPaidCount || 0),
      failedDeliveryCount: Number(txStats.failedDeliveryCount || 0),
      avgIkmRating: Number(Number(fbStats.avgRating || 0).toFixed(2)),
      totalFeedbacks: Number(fbStats.total || 0),
    },
    generatedAt: new Date().toISOString(),
  });
});

function queryFilteredTransactions(query: Record<string, unknown>) {
  const db = getDb();
  const clauses: string[] = [];
  const params: (string | number)[] = [];

  if (query.startDate && typeof query.startDate === 'string') {
    clauses.push('date(created_at) >= date(?)');
    params.push(query.startDate);
  }
  if (query.endDate && typeof query.endDate === 'string') {
    clauses.push('date(created_at) <= date(?)');
    params.push(query.endDate);
  }
  if (query.uptd && typeof query.uptd === 'string' && query.uptd !== 'all') {
    clauses.push('uptd_name = ?');
    params.push(query.uptd);
  }
  if (query.kioskId && typeof query.kioskId === 'string' && query.kioskId !== 'all') {
    clauses.push('kiosk_id = ?');
    params.push(query.kioskId);
  }
  if (query.method && typeof query.method === 'string' && query.method !== 'all') {
    clauses.push('payment_method = ?');
    params.push(query.method);
  }
  if (query.status && typeof query.status === 'string' && query.status !== 'all') {
    clauses.push('status = ?');
    params.push(query.status);
  }
  if (query.search && typeof query.search === 'string' && query.search.trim()) {
    clauses.push('(nopol LIKE ? OR billing_code LIKE ? OR nama_wajib_pajak LIKE ?)');
    const like = `%${query.search.trim()}%`;
    params.push(like, like, like);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  const rows = db
    .prepare(`SELECT * FROM transactions ${whereSql} ORDER BY created_at DESC LIMIT 500`)
    .all(...params) as Record<string, unknown>[];

  return rows.map(mapTransactionRow);
}

// FR-06.3: Daftar Transaksi & Rekonsiliasi dengan Filter
adminRouter.get('/transactions', (req, res) => {
  const transactions = queryFilteredTransactions(req.query as Record<string, unknown>);
  const totalPaidAmount = transactions
    .filter((t) => t.status === 'paid')
    .reduce((sum, t) => sum + t.totalAmount, 0);

  res.json({
    transactions,
    totals: {
      count: transactions.length,
      paidCount: transactions.filter((t) => t.status === 'paid').length,
      pendingCount: transactions.filter((t) => t.status === 'pending').length,
      failedCount: transactions.filter((t) => t.status === 'failed' || t.status === 'expired').length,
      totalPaidAmount,
    },
  });
});

// Retry e-TBPKP dari Dashboard Admin (FR-04.6 & AC-06)
adminRouter.post('/transactions/:id/retry-etbpkp', async (req, res) => {
  const updated = await dispatchEtbpkpNotifications(req.params.id, true);
  if (!updated) {
    res.status(404).json({ error: 'Transaksi tidak ditemukan.' });
    return;
  }
  res.json({ transaction: updated });
});

// FR-06.3: Ekspor Laporan Transaksi ke Excel (.xlsx)
adminRouter.get('/transactions/export/xlsx', (req, res) => {
  const transactions = queryFilteredTransactions(req.query as Record<string, unknown>);

  const rows = transactions.map((t, idx) => ({
    No: idx + 1,
    'Waktu Transaksi (WITA)': formatDateTimeWita(t.createdAt),
    'Kode Billing': t.billingCode,
    NTPD: t.ntpd || '-',
    'Unit KIOSK': t.kioskId,
    'UPTD Samsat': t.uptdName,
    'No. Polisi': t.nopol,
    'Wajib Pajak': t.namaWajibPajak,
    'NIK (Tersamar)': t.nikMasked,
    'Metode Bayar': t.paymentMethod === 'qris' ? 'QRIS Bank Sultra' : 'VA Bank Sultra',
    'Pokok PKB (Rp)': t.pokokPkb ?? 0,
    'Opsen PKB (Rp)': t.opsenPkb ?? 0,
    'SWDKLLJ (Rp)': t.swdkllj ?? 0,
    'Denda PKB (Rp)': t.dendaPkb ?? 0,
    'Denda SWDKLLJ (Rp)': t.dendaSwdkllj ?? 0,
    'Biaya Admin (Rp)': t.biayaAdmin ?? 0,
    'Total Tagihan (Rp)': t.totalAmount ?? 0,
    'Status Bayar': t.status.toUpperCase(),
    'Status WA e-TBPKP': t.waDeliveryStatus.toUpperCase(),
    'Status Email e-TBPKP': t.emailDeliveryStatus.toUpperCase(),
  }));

  const workbook = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, sheet, 'Laporan KIOSK Sultra');

  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="laporan-kiosk-samsat-sultra-${new Date().toISOString().slice(0, 10)}.xlsx"`
  );
  res.send(buffer);
});

// FR-06.3: Ekspor Laporan Transaksi ke PDF
adminRouter.get('/transactions/export/pdf', (req, res) => {
  const transactions = queryFilteredTransactions(req.query as Record<string, unknown>);
  const totalPaid = transactions
    .filter((t) => t.status === 'paid')
    .reduce((acc, t) => acc + t.totalAmount, 0);

  const doc = new PDFDocument({ margin: 40, size: 'A4', layout: 'landscape' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="laporan-kiosk-samsat-sultra-${new Date().toISOString().slice(0, 10)}.pdf"`
  );
  doc.pipe(res);

  doc
    .fontSize(15)
    .font('Helvetica-Bold')
    .text('PEMERINTAH PROVINSI SULAWESI TENGGARA — BADAN PENDAPATAN DAERAH', { align: 'center' });
  doc
    .fontSize(11)
    .font('Helvetica')
    .text('Laporan Transaksi & Rekonsiliasi Anjungan Mandiri (KIOSK) SAMSAT', { align: 'center' });
  doc
    .fontSize(9)
    .text(`Dicetak: ${formatDateTimeWita(new Date().toISOString())} | Total Data: ${transactions.length} | Total Penerimaan Lunas: ${formatRupiah(totalPaid)}`, {
      align: 'center',
    });

  doc.moveDown(1);

  const headers = ['Billing', 'Waktu', 'KIOSK', 'Nopol', 'Wajib Pajak', 'Kanal', 'Total', 'Status', 'e-TBPKP'];
  const colWidths = [95, 105, 78, 68, 125, 65, 82, 55, 82];

  let y = doc.y;
  const startX = 40;

  doc.font('Helvetica-Bold').fontSize(8.5);
  let x = startX;
  headers.forEach((h, i) => {
    doc.text(h, x, y, { width: colWidths[i] });
    x += colWidths[i];
  });
  y += 16;
  doc.moveTo(startX, y - 3).lineTo(startX + colWidths.reduce((a, b) => a + b, 0), y - 3).stroke();

  doc.font('Helvetica').fontSize(8);
  for (const tx of transactions) {
    if (y > 530) {
      doc.addPage();
      y = 45;
    }
    const vals = [
      tx.billingCode,
      formatDateTimeWita(tx.createdAt).slice(0, 18),
      tx.kioskId,
      tx.nopol,
      tx.namaWajibPajak.slice(0, 22),
      tx.paymentMethod === 'qris' ? 'QRIS' : 'VA Sultra',
      formatRupiah(tx.totalAmount),
      tx.status.toUpperCase(),
      `WA:${tx.waDeliveryStatus}/EM:${tx.emailDeliveryStatus}`,
    ];
    x = startX;
    vals.forEach((v, i) => {
      doc.text(v, x, y, { width: colWidths[i] });
      x += colWidths[i];
    });
    y += 18;
  }

  doc.end();
});

// FR-06.4: Manajemen Konten (Syarat Layanan, Lokasi & Jadwal Samsat Keliling, Banner Screensaver, Konfigurasi Struk)
adminRouter.get('/content', (_req, res) => {
  const db = getDb();
  const services = (
    db.prepare('SELECT * FROM service_requirements ORDER BY rowid ASC').all() as Record<
      string,
      unknown
    >[]
  ).map((r) => ({
    id: String(r.id),
    category: String(r.category),
    title: String(r.title),
    summary: String(r.summary),
    requirements: JSON.parse(String(r.requirements_json)),
    procedures: JSON.parse(String(r.procedures_json)),
    estimatedTime: String(r.estimated_time),
    locationNote: String(r.location_note),
    updatedAt: String(r.updated_at),
  }));

  const locations = (
    db.prepare('SELECT * FROM samsat_locations ORDER BY kabupaten_kota, type').all() as Record<
      string,
      unknown
    >[]
  ).map((r) => ({
    id: String(r.id),
    name: String(r.name),
    type: String(r.type),
    kabupatenKota: String(r.kabupaten_kota),
    address: String(r.address),
    operatingHours: String(r.operating_hours),
    scheduleDays: String(r.schedule_days),
    phone: r.phone ? String(r.phone) : '',
    isActive: Boolean(r.is_active),
  }));

  const banners = (
    db.prepare('SELECT * FROM screensaver_banners ORDER BY display_order ASC').all() as Record<
      string,
      unknown
    >[]
  ).map((r) => ({
    id: String(r.id),
    title: String(r.title),
    subtitle: String(r.subtitle),
    highlightBadge: String(r.highlight_badge),
    accentColor: String(r.accent_color),
    imageUrl: r.image_url ? String(r.image_url) : undefined,
    isActive: Boolean(r.is_active),
    displayOrder: Number(r.display_order),
  }));

  const receiptRow = db
    .prepare("SELECT value_json FROM app_settings WHERE key = 'receipt_config'")
    .get() as { value_json: string } | undefined;

  res.json({
    services,
    locations,
    banners,
    receiptConfig: receiptRow ? JSON.parse(receiptRow.value_json) : DEFAULT_RECEIPT_CONFIG,
  });
});

adminRouter.put(
  '/content/services/:id',
  requireAdminAuth(['admin_pusat', 'operator_uptd']),
  (req, res) => {
    const db = getDb();
    const { title, summary, requirements, procedures, estimatedTime, locationNote } = req.body;
    const now = new Date().toISOString();
    db.prepare(
      `UPDATE service_requirements
       SET title = ?, summary = ?, requirements_json = ?, procedures_json = ?,
           estimated_time = ?, location_note = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      title,
      summary,
      JSON.stringify(requirements || []),
      JSON.stringify(procedures || []),
      estimatedTime || '',
      locationNote || '',
      now,
      String(req.params.id)
    );
    res.json({ ok: true, updatedAt: now });
  }
);

adminRouter.post(
  '/content/locations',
  requireAdminAuth(['admin_pusat', 'operator_uptd']),
  (req, res) => {
    const db = getDb();
    const id = `loc-${crypto.randomBytes(4).toString('hex')}`;
    const { name, type, kabupatenKota, address, operatingHours, scheduleDays, phone } = req.body;
    db.prepare(
      `INSERT INTO samsat_locations (id, name, type, kabupaten_kota, address, operating_hours, schedule_days, phone, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`
    ).run(id, name, type, kabupatenKota, address, operatingHours, scheduleDays, phone || null);
    res.status(201).json({ id });
  }
);

adminRouter.put(
  '/content/locations/:id',
  requireAdminAuth(['admin_pusat', 'operator_uptd']),
  (req, res) => {
    const db = getDb();
    const { name, type, kabupatenKota, address, operatingHours, scheduleDays, phone, isActive } =
      req.body;
    db.prepare(
      `UPDATE samsat_locations
       SET name = ?, type = ?, kabupaten_kota = ?, address = ?, operating_hours = ?,
           schedule_days = ?, phone = ?, is_active = ?
       WHERE id = ?`
    ).run(
      name,
      type,
      kabupatenKota,
      address,
      operatingHours,
      scheduleDays,
      phone || null,
      isActive ? 1 : 0,
      String(req.params.id)
    );
    res.json({ ok: true });
  }
);

// Upload gambar poster screensaver (PNG/JPG/WebP, disimpan lokal di public/banners/)
adminRouter.post(
  '/content/banners/upload',
  requireAdminAuth(['admin_pusat', 'operator_uptd']),
  (req, res) => {
    const { dataUrl } = req.body as { dataUrl?: string };
    if (!dataUrl || typeof dataUrl !== 'string') {
      res.status(400).json({ error: 'Data gambar tidak ditemukan.' });
      return;
    }

    const match = dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/i);
    if (!match) {
      res.status(400).json({ error: 'Format gambar harus PNG, JPG, atau WebP.' });
      return;
    }

    const ext = match[1].toLowerCase() === 'jpeg' ? 'jpg' : match[1].toLowerCase();
    const buf = Buffer.from(match[2], 'base64');
    if (buf.length > 8 * 1024 * 1024) {
      res.status(413).json({ error: 'Ukuran gambar maksimal 8 MB.' });
      return;
    }

    const dir = path.join(process.cwd(), 'public', 'banners');
    fs.mkdirSync(dir, { recursive: true });
    const fileName = `banner-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(dir, fileName), buf);

    res.status(201).json({ imageUrl: `/assets/banners/${fileName}`, sizeBytes: buf.length });
  }
);

adminRouter.post(
  '/content/banners',
  requireAdminAuth(['admin_pusat', 'operator_uptd']),
  (req, res) => {
    const db = getDb();
    const id = `bnr-${crypto.randomBytes(4).toString('hex')}`;
    const { title, subtitle, highlightBadge, accentColor, imageUrl, displayOrder } = req.body;
    db.prepare(
      `INSERT INTO screensaver_banners (id, title, subtitle, highlight_badge, accent_color, image_url, is_active, display_order)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
    ).run(
      id,
      title || 'Poster Layanan SAMSAT Sultra',
      subtitle || '',
      highlightBadge || 'INFO SAMSAT',
      accentColor || '#00AA13',
      imageUrl || null,
      displayOrder || 99
    );
    res.status(201).json({ id });
  }
);

adminRouter.put(
  '/content/banners/:id',
  requireAdminAuth(['admin_pusat', 'operator_uptd']),
  (req, res) => {
    const db = getDb();
    const { title, subtitle, highlightBadge, accentColor, imageUrl, isActive, displayOrder } = req.body;
    db.prepare(
      `UPDATE screensaver_banners
       SET title = ?, subtitle = ?, highlight_badge = ?, accent_color = ?, image_url = ?, is_active = ?, display_order = ?
       WHERE id = ?`
    ).run(
      title || '',
      subtitle || '',
      highlightBadge || 'INFO SAMSAT',
      accentColor || '#00AA13',
      imageUrl || null,
      isActive ? 1 : 0,
      displayOrder || 1,
      String(req.params.id)
    );
    res.json({ ok: true });
  }
);

adminRouter.delete(
  '/content/banners/:id',
  requireAdminAuth(['admin_pusat', 'operator_uptd']),
  (req, res) => {
    const db = getDb();
    db.prepare('DELETE FROM screensaver_banners WHERE id = ?').run(String(req.params.id));
    res.json({ ok: true });
  }
);

adminRouter.put(
  '/content/receipt-config',
  requireAdminAuth(['admin_pusat']),
  (req, res) => {
    const db = getDb();
    const cfg = req.body as ReceiptFieldConfig;
    const now = new Date().toISOString();
    db.prepare(
      `INSERT INTO app_settings (key, value_json, updated_at) VALUES ('receipt_config', ?, ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at`
    ).run(JSON.stringify(cfg), now);
    res.json({ ok: true, receiptConfig: cfg });
  }
);

// Pengaturan SMTP Pengiriman Email e-TBPKP Nyata (hanya admin_pusat)
adminRouter.get('/settings/smtp', requireAdminAuth(['admin_pusat']), (_req, res) => {
  res.json({ smtp: getPublicSmtpConfig() });
});

adminRouter.put('/settings/smtp', requireAdminAuth(['admin_pusat']), (req, res) => {
  const { enabled, host, port, secure, user, pass, fromName, fromEmail } = req.body as {
    enabled?: boolean;
    host?: string;
    port?: number;
    secure?: boolean;
    user?: string;
    pass?: string;
    fromName?: string;
    fromEmail?: string;
  };
  const updated = saveSmtpConfig({
    enabled,
    host,
    port,
    secure,
    user,
    pass,
    fromName,
    fromEmail,
  });
  res.json({ ok: true, smtp: updated });
});

adminRouter.post('/settings/smtp/test', requireAdminAuth(['admin_pusat']), async (req, res) => {
  const { toEmail } = req.body as { toEmail?: string };
  if (!toEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail.trim())) {
    res.status(400).json({ error: 'Masukkan alamat email tujuan uji coba yang valid.' });
    return;
  }
  try {
    const result = await emailSmtpAdapter.sendTestEmail(toEmail.trim(), config.publicBaseUrl);
    res.json({
      ok: true,
      message: `Email uji coba lengkap dengan lampiran PDF e-TBPKP berhasil dikirim ke ${toEmail.trim()}.`,
      messageId: result.messageId,
    });
  } catch (err) {
    res.status(502).json({
      error: `Gagal mengirim email SMTP: ${err instanceof Error ? err.message : String(err)}`,
    });
  }
});

// Survei IKM & Pengaduan
adminRouter.get('/feedbacks', (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT * FROM feedbacks ORDER BY created_at DESC LIMIT 200')
    .all() as Record<string, unknown>[];

  const items = rows.map((r) => ({
    id: String(r.id),
    kioskId: String(r.kiosk_id),
    transactionId: r.transaction_id ? String(r.transaction_id) : undefined,
    rating: Number(r.rating),
    category: String(r.category),
    comment: r.comment ? String(r.comment) : '',
    createdAt: String(r.created_at),
  }));

  const avg = items.length ? items.reduce((s, i) => s + i.rating, 0) / items.length : 0;
  res.json({ items, averageRating: Number(avg.toFixed(2)), total: items.length });
});

// FR-06.4: Manajemen Pengguna RBAC (hanya admin_pusat)
adminRouter.get('/users', requireAdminAuth(['admin_pusat']), (_req, res) => {
  const db = getDb();
  const rows = db
    .prepare('SELECT id, username, full_name, role, uptd_name, is_active, created_at FROM admin_users ORDER BY created_at DESC')
    .all() as Record<string, unknown>[];
  res.json({
    users: rows.map((r) => ({
      id: String(r.id),
      username: String(r.username),
      fullName: String(r.full_name),
      role: r.role as AdminRole,
      uptdName: r.uptd_name ? String(r.uptd_name) : undefined,
      isActive: Boolean(r.is_active),
      createdAt: String(r.created_at),
    })),
  });
});

adminRouter.post('/users', requireAdminAuth(['admin_pusat']), (req, res) => {
  const { username, password, fullName, role, uptdName } = req.body as {
    username?: string;
    password?: string;
    fullName?: string;
    role?: AdminRole;
    uptdName?: string;
  };
  if (!username || !password || !fullName || !role) {
    res.status(400).json({ error: 'Semua kolom pengguna wajib diisi.' });
    return;
  }

  const db = getDb();
  const id = `usr-${crypto.randomBytes(4).toString('hex')}`;
  try {
    db.prepare(
      `INSERT INTO admin_users (id, username, password_hash, full_name, role, uptd_name, is_active, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, ?)`
    ).run(id, username.trim(), bcrypt.hashSync(password, 10), fullName.trim(), role, uptdName || null, new Date().toISOString());
    res.status(201).json({ id });
  } catch {
    res.status(409).json({ error: 'Username sudah digunakan.' });
  }
});

adminRouter.patch('/users/:id/toggle', requireAdminAuth(['admin_pusat']), (req, res) => {
  const db = getDb();
  db.prepare('UPDATE admin_users SET is_active = CASE WHEN is_active = 1 THEN 0 ELSE 1 END WHERE id = ?').run(
    String(req.params.id)
  );
  res.json({ ok: true });
});
