import { Router } from 'express';
import { formatDateTimeWita, formatRupiah } from '@samsat-sultra/shared';
import { config } from '../config';
import { getDb } from '../db/database';
import { generateEtbpkpPdfBuffer } from '../services/etbpkpPdf.service';
import { mapTransactionRow } from '../services/transaction.service';

export const publicRouter = Router();

publicRouter.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'KIOSK SAMSAT Prov. Sulawesi Tenggara API Gateway',
    version: '1.5.0',
    adapterMode: config.adapterMode,
    timestamp: new Date().toISOString(),
  });
});

// Tampilan dokumen e-TBPKP Elektronik Resmi (tautan yang dikirim via WA & Email sesuai FR-04.6)
publicRouter.get('/etbpkp/:txId', (req, res) => {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM transactions WHERE id = ? OR vehicle_id = ?')
    .get(req.params.txId, req.params.txId) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).send('<h1>Dokumen e-TBPKP tidak ditemukan</h1>');
    return;
  }

  const tx = mapTransactionRow(row);
  if (tx.status !== 'paid') {
    res.status(400).send('<h1>Transaksi belum berstatus LUNAS</h1>');
    return;
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>e-TBPKP Resmi — ${tx.nopol} | Bapenda Prov. Sultra</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f1f5f9; color: #0f172a; margin: 0; padding: 24px; }
    .card { max-width: 720px; margin: 0 auto; background: #fff; border-radius: 12px; border: 2px solid #0f766e; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.08); }
    .header { background: linear-gradient(135deg, #064e3b, #0f766e); color: #fff; padding: 20px 28px; text-align: center; }
    .header h1 { margin: 0; font-size: 18px; letter-spacing: 0.5px; }
    .header p { margin: 4px 0 0; font-size: 13px; opacity: 0.92; }
    .badge { display: inline-block; margin-top: 10px; padding: 4px 12px; border-radius: 999px; background: #fef08a; color: #713f12; font-weight: 700; font-size: 12px; }
    .body { padding: 24px 28px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    td { padding: 9px 6px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
    td.label { color: #475569; width: 42%; }
    td.val { font-weight: 600; text-align: right; }
    .total td { font-size: 16px; font-weight: 800; color: #065f46; border-top: 2px solid #0f766e; border-bottom: none; padding-top: 14px; }
    .footer { background: #f8fafc; padding: 16px 28px; font-size: 12px; color: #475569; border-top: 1px solid #e2e8f0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <img src="/assets/logo-sultra.png" alt="Logo Prov. Sulawesi Tenggara" style="width:64px;height:64px;object-fit:contain;margin-bottom:8px;background:#fff;border-radius:14px;padding:4px;" />
      <h1>PEMERINTAH PROVINSI SULAWESI TENGGARA</h1>
      <p>BADAN PENDAPATAN DAERAH (BAPENDA) / TIM PEMBINA SAMSAT</p>
      <div class="badge">e-TBPKP — TANDA BUKTI PELUNASAN KEWAJIBAN PEMBAYARAN (LUNAS)</div>
    </div>
    <div class="body">
      <table>
        <tr><td class="label">NTPD (Nomor Transaksi Pendapatan Daerah)</td><td class="val">${tx.ntpd || '-'}</td></tr>
        <tr><td class="label">Kode Billing</td><td class="val">${tx.billingCode}</td></tr>
        <tr><td class="label">Referensi Bank Sultra</td><td class="val">${tx.bankRefNo || '-'}</td></tr>
        <tr><td class="label">Waktu Pelunasan</td><td class="val">${formatDateTimeWita(tx.paidAt)}</td></tr>
        <tr><td class="label">Nomor Polisi (TNKB)</td><td class="val">${tx.nopol}</td></tr>
        <tr><td class="label">Kendaraan</td><td class="val">${tx.vehicleSummary}</td></tr>
        <tr><td class="label">Nama Wajib Pajak</td><td class="val">${tx.namaWajibPajak}</td></tr>
        <tr><td class="label">NIK (Tersamar UU PDP)</td><td class="val">${tx.nikMasked}</td></tr>
        <tr><td class="label">UPTD / Terminal</td><td class="val">${tx.uptdName} (${tx.kioskId})</td></tr>
        <tr><td class="label">Pokok PKB</td><td class="val">${formatRupiah(tx.pokokPkb ?? 0)}</td></tr>
        <tr><td class="label">Opsen PKB (UU HKPD)</td><td class="val">${formatRupiah(tx.opsenPkb ?? 0)}</td></tr>
        <tr><td class="label">SWDKLLJ (Jasa Raharja)</td><td class="val">${formatRupiah(tx.swdkllj ?? 0)}</td></tr>
        <tr><td class="label">Denda PKB</td><td class="val">${formatRupiah(tx.dendaPkb ?? 0)}</td></tr>
        <tr><td class="label">Denda SWDKLLJ</td><td class="val">${formatRupiah(tx.dendaSwdkllj ?? 0)}</td></tr>
        <tr><td class="label">Biaya Admin Kanal</td><td class="val">${formatRupiah(tx.biayaAdmin ?? 0)}</td></tr>
        <tr class="total"><td>TOTAL PELUNASAN</td><td class="val">${formatRupiah(tx.totalAmount)}</td></tr>
      </table>
    </div>
    <div class="footer">
      <div style="margin-bottom:10px;text-align:center;">
        <a href="/api/public/etbpkp/${tx.id}/pdf" style="display:inline-block;background:#00AA13;color:#fff;text-decoration:none;font-weight:700;padding:10px 20px;border-radius:999px;font-size:13px;">
          Unduh Dokumen PDF e-TBPKP
        </a>
      </div>
      Dokumen elektronik ini diterbitkan secara otomatis oleh Sistem Anjungan Mandiri (KIOSK) SAMSAT Provinsi Sulawesi Tenggara dan sah tanpa tanda tangan basah.
    </div>
  </div>
</body>
</html>`);
});

// Unduh langsung file PDF e-TBPKP resmi
publicRouter.get('/etbpkp/:txId/pdf', async (req, res) => {
  const db = getDb();
  const row = db
    .prepare('SELECT * FROM transactions WHERE id = ? OR vehicle_id = ?')
    .get(req.params.txId, req.params.txId) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Dokumen e-TBPKP tidak ditemukan.' });
    return;
  }

  const tx = mapTransactionRow(row);
  if (tx.status !== 'paid') {
    res.status(400).json({ error: 'Transaksi belum berstatus LUNAS.' });
    return;
  }

  const verifyUrl = `${config.publicBaseUrl}/api/public/etbpkp/${tx.id}`;
  const pdfBuffer = await generateEtbpkpPdfBuffer(tx, verifyUrl);
  const safeNopol = tx.nopol.replace(/[^A-Za-z0-9_-]/g, '_');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="e-TBPKP_${safeNopol}.pdf"`);
  res.send(pdfBuffer);
});
