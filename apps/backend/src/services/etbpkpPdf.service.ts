import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import { PaymentTransaction, formatDateTimeWita, formatRupiah } from '@samsat-sultra/shared';

/**
 * Menghasilkan dokumen PDF e-TBPKP resmi (in-memory Buffer) untuk dilampirkan langsung
 * ke email Wajib Pajak sehingga tetap dapat dibuka offline di HP/laptop.
 */
export function generateEtbpkpPdfBuffer(tx: PaymentTransaction, verifyUrl: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 44 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width - 88;
    const left = 44;

    // Header Bar Hijau SAMSAT Sultra
    doc.roundedRect(left, 38, pageWidth, 88, 10).fill('#064E3B');

    const logoPath = path.join(process.cwd(), 'public', 'logo-sultra.png');
    const textStartX = fs.existsSync(logoPath) ? left + 76 : left + 18;
    if (fs.existsSync(logoPath)) {
      try {
        doc.image(logoPath, left + 16, 52, { width: 48, height: 48 });
      } catch {
        // lanjutkan tanpa logo jika tidak terbaca
      }
    }

    doc
      .fillColor('#A7F3D0')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('PEMERINTAH PROVINSI SULAWESI TENGGARA · TIM PEMBINA SAMSAT', textStartX, 50, {
        width: pageWidth - 96,
      });
    doc
      .fillColor('#FFFFFF')
      .font('Helvetica-Bold')
      .fontSize(12.5)
      .text('TANDA BUKTI PELUNASAN KEWAJIBAN PEMBAYARAN (e-TBPKP)', textStartX, 68, {
        width: pageWidth - 96,
      });
    doc
      .fillColor('#D1FAE5')
      .font('Helvetica')
      .fontSize(8.8)
      .text('Badan Pendapatan Daerah Provinsi Sulawesi Tenggara · Layanan Anjungan Mandiri (KIOSK)', textStartX, 89, {
        width: pageWidth - 96,
      });

    // Status Banner LUNAS
    doc.roundedRect(left, 140, pageWidth, 44, 8).fill('#ECFDF5').strokeColor('#10B981').lineWidth(1).stroke();
    doc
      .fillColor('#047857')
      .font('Helvetica-Bold')
      .fontSize(12)
      .text('STATUS PEMBAYARAN: LUNAS & TERVERIFIKASI', left + 14, 150);
    doc
      .fillColor('#065F46')
      .font('Helvetica')
      .fontSize(9)
      .text(
        `NTPD: ${tx.ntpd || '-'}   |   Waktu Lunas: ${formatDateTimeWita(tx.paidAt || tx.createdAt)}`,
        left + 14,
        167
      );

    // Identitas Wajib Pajak & Kendaraan
    let y = 202;
    doc.fillColor('#064E3B').font('Helvetica-Bold').fontSize(11).text('1. IDENTITAS WAJIB PAJAK & KENDARAAN', left, y);
    y += 18;
    doc.moveTo(left, y).lineTo(left + pageWidth, y).strokeColor('#00AA13').lineWidth(1.5).stroke();
    y += 10;

    const infoRows: Array<[string, string]> = [
      ['Nama Wajib Pajak', tx.namaWajibPajak],
      ['NIK (Tersamar UU PDP)', tx.nikMasked],
      ['Nomor Polisi', tx.nopol],
      ['Deskripsi Kendaraan', tx.vehicleSummary],
      ['UPTD / Lokasi KIOSK', `${tx.uptdName} (${tx.kioskId})`],
      ['Kode Billing', tx.billingCode],
      ['No. Referensi Bank', tx.bankRefNo || '-'],
      ['Kanal Pembayaran', tx.paymentMethod === 'qris' ? 'QRIS Dinamis Bank Sultra' : 'Virtual Account Bank Sultra'],
    ];

    infoRows.forEach(([label, val], idx) => {
      if (idx % 2 === 0) {
        doc.rect(left, y - 3, pageWidth, 21).fill('#F8FAFC');
      }
      doc.fillColor('#475569').font('Helvetica').fontSize(9.5).text(label, left + 10, y + 2, { width: 170 });
      doc.fillColor('#0F172A').font('Helvetica-Bold').fontSize(9.5).text(`:  ${val}`, left + 185, y + 2, {
        width: pageWidth - 195,
      });
      y += 21;
    });

    // Rincian Penetapan & Denda (SELALU tampilkan seluruh rincian termasuk Rp 0)
    y += 18;
    doc.fillColor('#064E3B').font('Helvetica-Bold').fontSize(11).text('2. RINCIAN PEMBAYARAN PAJAK & DENDA', left, y);
    y += 18;
    doc.moveTo(left, y).lineTo(left + pageWidth, y).strokeColor('#00AA13').lineWidth(1.5).stroke();
    y += 10;

    const taxRows: Array<[string, number]> = [
      ['Pokok Pajak Kendaraan Bermotor (PKB)', tx.pokokPkb ?? 0],
      ['Opsen PKB (Kabupaten / Kota)', tx.opsenPkb ?? 0],
      ['SWDKLLJ (PT Jasa Raharja)', tx.swdkllj ?? 0],
      ['Denda PKB', tx.dendaPkb ?? 0],
      ['Denda SWDKLLJ', tx.dendaSwdkllj ?? 0],
      ['Biaya Administrasi Kanal', tx.biayaAdmin ?? 0],
    ];

    taxRows.forEach(([label, amount], idx) => {
      if (idx % 2 === 0) {
        doc.rect(left, y - 3, pageWidth, 22).fill('#F8FAFC');
      }
      doc.fillColor('#334155').font('Helvetica').fontSize(9.5).text(label, left + 10, y + 2, { width: 320 });
      doc
        .fillColor(amount > 0 ? '#0F172A' : '#64748B')
        .font('Helvetica-Bold')
        .fontSize(9.5)
        .text(formatRupiah(amount), left + 335, y + 2, { width: pageWidth - 345, align: 'right' });
      y += 22;
    });

    // Total Bar
    y += 6;
    doc.roundedRect(left, y, pageWidth, 34, 6).fill('#064E3B');
    doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(11).text('TOTAL DIBAYAR (LUNAS)', left + 14, y + 10);
    doc
      .fillColor('#FDE047')
      .font('Helvetica-Bold')
      .fontSize(13)
      .text(formatRupiah(tx.totalAmount ?? 0), left + 250, y + 9, { width: pageWidth - 264, align: 'right' });

    // Footer & Tautan Verifikasi
    y += 54;
    doc.roundedRect(left, y, pageWidth, 80, 8).fill('#F0FDF4').strokeColor('#BBF7D0').lineWidth(1).stroke();
    doc
      .fillColor('#166534')
      .font('Helvetica-Bold')
      .fontSize(9.5)
      .text('Keterangan Resmi & Verifikasi Dokumen Elektronik:', left + 12, y + 10);
    doc
      .fillColor('#334155')
      .font('Helvetica')
      .fontSize(8.5)
      .text(
        'Dokumen e-TBPKP ini diterbitkan secara otomatis oleh sistem Anjungan Mandiri (KIOSK) SAMSAT Provinsi Sulawesi Tenggara setelah pelunasan terkonfirmasi oleh Bank Sultra. Simpan dokumen ini sebagai bukti pelunasan pajak kendaraan tahunan yang sah.',
        left + 12,
        y + 25,
        { width: pageWidth - 24 }
      );
    doc
      .fillColor('#0369A1')
      .font('Helvetica-Bold')
      .fontSize(8.5)
      .text(`Tautan e-TBPKP Digital: ${verifyUrl}`, left + 12, y + 60, { width: pageWidth - 24 });

    doc
      .fillColor('#64748B')
      .font('Helvetica')
      .fontSize(8)
      .text(
        'Dicetak otomatis oleh Layanan SAMSAT Digital Provinsi Sulawesi Tenggara · Data pribadi dilindungi sesuai UU PDP.',
        left,
        doc.page.height - 56,
        { width: pageWidth, align: 'center' }
      );

    doc.end();
  });
}
