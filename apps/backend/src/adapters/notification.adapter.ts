import nodemailer from 'nodemailer';
import {
  DeliveryStatus,
  PaymentTransaction,
  formatDateTimeWita,
  formatRupiah,
} from '@samsat-sultra/shared';
import { INotificationAdapter } from './types';
import { generateEtbpkpPdfBuffer } from '../services/etbpkpPdf.service';
import { SmtpRuntimeConfig, getEffectiveSmtpConfig } from '../services/smtpConfig.service';

function buildEtbpkpEmailHtml(tx: PaymentTransaction, etbpkpFullUrl: string): string {
  const rows: Array<[string, number]> = [
    ['Pokok PKB', tx.pokokPkb ?? 0],
    ['Opsen PKB', tx.opsenPkb ?? 0],
    ['SWDKLLJ', tx.swdkllj ?? 0],
    ['Denda PKB', tx.dendaPkb ?? 0],
    ['Denda SWDKLLJ', tx.dendaSwdkllj ?? 0],
    ['Biaya Admin Kanal', tx.biayaAdmin ?? 0],
  ];

  const rowsHtml = rows
    .map(
      ([label, val]) => `
        <tr>
          <td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;color:#334155;font-size:14px;">${label}</td>
          <td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;color:${val > 0 ? '#0f172a' : '#64748b'};font-weight:700;font-size:14px;text-align:right;">${formatRupiah(val)}</td>
        </tr>`
    )
    .join('');

  return `
<!DOCTYPE html>
<html lang="id">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:#00AA13;padding:24px 28px;color:#ffffff;">
              <div style="font-size:11px;font-weight:700;letter-spacing:0.6px;opacity:0.9;">PEMERINTAH PROVINSI SULAWESI TENGGARA · BAPENDA</div>
              <h1 style="margin:6px 0 4px 0;font-size:20px;line-height:1.3;">Bukti Pelunasan Pajak Kendaraan (e-TBPKP)</h1>
              <div style="font-size:13px;opacity:0.92;">Layanan Anjungan Mandiri (KIOSK) SAMSAT Sultra</div>
            </td>
          </tr>
          <tr>
            <td style="padding:24px 28px;">
              <div style="background:#ecfdf5;border:1px solid #6ee7b7;border-radius:12px;padding:14px 16px;margin-bottom:20px;">
                <div style="color:#047857;font-weight:800;font-size:14px;">✓ PEMBAYARAN BERHASIL &amp; LUNAS</div>
                <div style="color:#065f46;font-size:13px;margin-top:4px;">
                  NTPD: <strong>${tx.ntpd || '-'}</strong> · ${formatDateTimeWita(tx.paidAt || tx.createdAt)}
                </div>
              </div>

              <p style="margin:0 0 16px 0;font-size:14px;line-height:1.6;color:#334155;">
                Yth. <strong>${tx.namaWajibPajak}</strong>,<br/>
                Terima kasih telah membayar pajak kendaraan tahunan melalui <strong>KIOSK SAMSAT Provinsi Sulawesi Tenggara</strong>.
                Dokumen resmi <strong>e-TBPKP (PDF)</strong> telah kami lampirkan pada email ini.
              </p>

              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:18px;font-size:13.5px;">
                <tr><td style="padding:8px 12px;color:#64748b;width:42%;">Nomor Polisi</td><td style="padding:8px 12px;font-weight:800;color:#0f172a;">${tx.nopol}</td></tr>
                <tr><td style="padding:8px 12px;color:#64748b;">Kendaraan</td><td style="padding:8px 12px;font-weight:600;">${tx.vehicleSummary}</td></tr>
                <tr><td style="padding:8px 12px;color:#64748b;">NIK (Tersamar)</td><td style="padding:8px 12px;font-weight:600;">${tx.nikMasked}</td></tr>
                <tr><td style="padding:8px 12px;color:#64748b;">Kode Billing</td><td style="padding:8px 12px;font-weight:600;">${tx.billingCode}</td></tr>
                <tr><td style="padding:8px 12px;color:#64748b;">No. Referensi Bank</td><td style="padding:8px 12px;font-weight:600;">${tx.bankRefNo || '-'}</td></tr>
                <tr><td style="padding:8px 12px;color:#64748b;">UPTD / KIOSK</td><td style="padding:8px 12px;font-weight:600;">${tx.uptdName} (${tx.kioskId})</td></tr>
              </table>

              <div style="font-size:13px;font-weight:800;color:#064e3b;margin-bottom:8px;">RINCIAN PEMBAYARAN &amp; DENDA</div>
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;margin-bottom:18px;">
                ${rowsHtml}
                <tr style="background:#064e3b;color:#ffffff;">
                  <td style="padding:12px;font-weight:800;font-size:14px;">TOTAL DIBAYAR</td>
                  <td style="padding:12px;font-weight:800;font-size:16px;text-align:right;color:#fde047;">${formatRupiah(tx.totalAmount ?? 0)}</td>
                </tr>
              </table>

              <div style="text-align:center;margin:22px 0 8px 0;">
                <a href="${etbpkpFullUrl}" style="display:inline-block;background:#00AA13;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 24px;border-radius:999px;">
                  Buka e-TBPKP Digital
                </a>
              </div>
              <p style="margin:14px 0 0 0;font-size:12px;color:#64748b;text-align:center;line-height:1.5;">
                Lampiran PDF e-TBPKP tersedia di bagian bawah email ini.<br/>
                Email ini dikirim otomatis — mohon tidak membalas langsung ke alamat ini.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildEtbpkpEmailText(tx: PaymentTransaction, etbpkpFullUrl: string): string {
  return [
    'PEMERINTAH PROVINSI SULAWESI TENGGARA - BAPENDA',
    'BUKTI PELUNASAN PAJAK KENDARAAN (e-TBPKP)',
    '--------------------------------------------------',
    `Status        : LUNAS`,
    `NTPD          : ${tx.ntpd || '-'}`,
    `Waktu Lunas   : ${formatDateTimeWita(tx.paidAt || tx.createdAt)}`,
    `Wajib Pajak   : ${tx.namaWajibPajak} (${tx.nikMasked})`,
    `Nomor Polisi  : ${tx.nopol} - ${tx.vehicleSummary}`,
    `Kode Billing  : ${tx.billingCode}`,
    `Ref Bank      : ${tx.bankRefNo || '-'}`,
    '--------------------------------------------------',
    `Pokok PKB     : ${formatRupiah(tx.pokokPkb ?? 0)}`,
    `Opsen PKB     : ${formatRupiah(tx.opsenPkb ?? 0)}`,
    `SWDKLLJ       : ${formatRupiah(tx.swdkllj ?? 0)}`,
    `Denda PKB     : ${formatRupiah(tx.dendaPkb ?? 0)}`,
    `Denda SWDKLLJ : ${formatRupiah(tx.dendaSwdkllj ?? 0)}`,
    `Biaya Admin   : ${formatRupiah(tx.biayaAdmin ?? 0)}`,
    `TOTAL DIBAYAR : ${formatRupiah(tx.totalAmount ?? 0)}`,
    '--------------------------------------------------',
    `Tautan e-TBPKP: ${etbpkpFullUrl}`,
    'Dokumen PDF e-TBPKP resmi dilampirkan pada email ini.',
  ].join('\n');
}

function createSmtpTransport(smtp: SmtpRuntimeConfig) {
  return nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
    connectionTimeout: 12000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });
}

/**
 * Adapter Pengiriman e-TBPKP:
 * - EMAIL: Implementasi NYATA via SMTP (Nodemailer + Lampiran PDF e-TBPKP resmi) bila SMTP aktif.
 *          Jika SMTP belum diisi/diaktifkan, otomatis jatuh ke simulasi agar demo tetap lancar.
 * - WHATSAPP: Masih mode simulasi (belum diaktifkan ke WABA live sesuai tahap implementasi saat ini).
 */
export class EmailSmtpNotificationAdapter implements INotificationAdapter {
  async sendEtbpkpWhatsapp(params: {
    phone: string;
    tx: PaymentTransaction;
    etbpkpFullUrl: string;
  }): Promise<{ status: DeliveryStatus; providerRef?: string }> {
    // WhatsApp masih mode simulasi (fokus implementasi nyata saat ini hanya pada Email)
    if (params.phone.endsWith('0000') && params.tx.deliveryRetryCount === 0) {
      return { status: 'failed' };
    }
    return {
      status: 'delivered',
      providerRef: `MOCK-WA-${Date.now().toString().slice(-7)}`,
    };
  }

  async sendEtbpkpEmail(params: {
    email: string;
    tx: PaymentTransaction;
    etbpkpFullUrl: string;
  }): Promise<{ status: DeliveryStatus; providerRef?: string }> {
    const { cfg: smtp } = getEffectiveSmtpConfig();
    const isSmtpReady = Boolean(smtp.enabled && smtp.host && smtp.user && smtp.pass);

    // Fallback simulasi jika SMTP belum dikonfigurasi/diaktifkan
    if (!isSmtpReady) {
      if (params.email.startsWith('gagal@') && params.tx.deliveryRetryCount === 0) {
        return { status: 'failed' };
      }
      console.log(
        `[Email SMTP] Mode simulasi aktif (SMTP belum diaktifkan). Tujuan: ${params.email} | Nopol: ${params.tx.nopol}`
      );
      return {
        status: 'delivered',
        providerRef: `MOCK-SMTP-${Date.now().toString().slice(-7)}`,
      };
    }

    try {
      const transporter = createSmtpTransport(smtp);
      const pdfBuffer = await generateEtbpkpPdfBuffer(params.tx, params.etbpkpFullUrl);
      const safeNopol = params.tx.nopol.replace(/[^A-Za-z0-9_-]/g, '_');
      const safeNtpd = (params.tx.ntpd || params.tx.billingCode).replace(/[^A-Za-z0-9_-]/g, '_');

      const info = await transporter.sendMail({
        from: `"${smtp.fromName}" <${smtp.fromEmail || smtp.user}>`,
        to: params.email,
        subject: `e-TBPKP Lunas ${params.tx.nopol} (${params.tx.ntpd || params.tx.billingCode}) — SAMSAT Sultra`,
        text: buildEtbpkpEmailText(params.tx, params.etbpkpFullUrl),
        html: buildEtbpkpEmailHtml(params.tx, params.etbpkpFullUrl),
        attachments: [
          {
            filename: `e-TBPKP_${safeNopol}_${safeNtpd}.pdf`,
            content: pdfBuffer,
            contentType: 'application/pdf',
          },
        ],
      });

      console.log(
        `[Email SMTP] TERKIRIM NYATA ke ${params.email} | Nopol: ${params.tx.nopol} | MessageId: ${info.messageId}`
      );
      return {
        status: 'delivered',
        providerRef: info.messageId || `SMTP-${Date.now()}`,
      };
    } catch (err) {
      console.error(
        `[Email SMTP] GAGAL kirim ke ${params.email}:`,
        err instanceof Error ? err.message : String(err)
      );
      return { status: 'failed' };
    }
  }

  /**
   * Mengirim 1 email uji coba nyata (lengkap dengan contoh lampiran PDF e-TBPKP)
   * dari Dashboard Admin Web untuk memastikan konfigurasi SMTP berhasil.
   */
  async sendTestEmail(toEmail: string, publicBaseUrl: string): Promise<{ messageId: string }> {
    const { cfg: smtp } = getEffectiveSmtpConfig();
    if (!smtp.host || !smtp.user || !smtp.pass) {
      throw new Error('Konfigurasi SMTP belum lengkap (Host, User, dan Password wajib diisi).');
    }

    const sampleTx: PaymentTransaction = {
      id: 'tx-uji-smtp',
      billingCode: `7401${Date.now().toString().slice(-12)}`,
      kioskId: 'KIOSK-KDI-01',
      uptdName: 'UPTD Samsat Kendari',
      nikMasked: '747101******0001',
      namaWajibPajak: 'WISHNUADJI SURYA (UJI SMTP)',
      vehicleId: 'veh-test',
      nopol: 'DT 1234 XX',
      vehicleSummary: 'Honda PCX 160 CBS (2024)',
      paymentMethod: 'qris',
      pokokPkb: 425000,
      opsenPkb: 280500,
      swdkllj: 35000,
      dendaPkb: 0,
      dendaSwdkllj: 0,
      biayaAdmin: 0,
      totalAmount: 740500,
      status: 'paid',
      bankRefNo: 'BSU-TEST-SMTP-001',
      ntpd: `NTPD-74-TEST-${Date.now().toString().slice(-4)}`,
      etbpkpUrl: '/api/public/etbpkp/tx-uji-smtp',
      emailTarget: toEmail,
      waDeliveryStatus: 'skipped',
      emailDeliveryStatus: 'pending',
      deliveryRetryCount: 0,
      receiptPrintCount: 0,
      expiresAt: new Date(Date.now() + 300000).toISOString(),
      paidAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };

    const verifyUrl = `${publicBaseUrl}${sampleTx.etbpkpUrl}`;
    const transporter = createSmtpTransport(smtp);
    await transporter.verify();
    const pdfBuffer = await generateEtbpkpPdfBuffer(sampleTx, verifyUrl);

    const info = await transporter.sendMail({
      from: `"${smtp.fromName}" <${smtp.fromEmail || smtp.user}>`,
      to: toEmail,
      subject: `[UJI COBA] e-TBPKP ${sampleTx.nopol} — KIOSK SAMSAT Provinsi Sulawesi Tenggara`,
      text: buildEtbpkpEmailText(sampleTx, verifyUrl),
      html: buildEtbpkpEmailHtml(sampleTx, verifyUrl),
      attachments: [
        {
          filename: `e-TBPKP_CONTOH_${sampleTx.nopol.replace(/\s+/g, '_')}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
        },
      ],
    });

    return { messageId: info.messageId || `SMTP-TEST-${Date.now()}` };
  }
}

export const emailSmtpAdapter = new EmailSmtpNotificationAdapter();
export const notificationAdapter: INotificationAdapter = emailSmtpAdapter;
