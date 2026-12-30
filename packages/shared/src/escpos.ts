// ============================================================================
// ESC/POS 80mm Thermal Receipt Builder — EGZY P10 MAX (Auto-Cutter, 48 cols)
// Sesuai FR-04.7: HANYA mencetak Bukti Transaksi setelah pembayaran LUNAS
// (TIDAK mencetak tagihan maupun e-TBPKP; field bersifat konfigurabel / TBD)
// ============================================================================

import { PaymentTransaction, ReceiptFieldConfig } from './types';
import { formatDateTimeWita, formatRupiah, maskContact } from './formatters';

export const DEFAULT_RECEIPT_CONFIG: ReceiptFieldConfig = {
  showHeaderLogo: true,
  showUptdName: true,
  showKioskId: true,
  showBillingCode: true,
  showNtpd: true,
  showBankRef: true,
  showNopol: true,
  showTaxpayerMasked: true,
  showPaymentMethod: true,
  showTotalAmount: true,
  showEtbpkpDeliveryInfo: true,
  footerNote:
    'Dokumen e-TBPKP resmi telah dikirim ke WhatsApp/Email Anda. Simpan struk ini sebagai Bukti Transaksi KIOSK.',
};

const LINE_WIDTH = 42;

function centerText(text: string): string {
  if (text.length >= LINE_WIDTH) return text.slice(0, LINE_WIDTH);
  const pad = Math.floor((LINE_WIDTH - text.length) / 2);
  return ' '.repeat(pad) + text;
}

function rowText(label: string, value: string): string {
  const maxVal = Math.max(12, LINE_WIDTH - label.length - 1);
  const v = value.length > maxVal ? value.slice(0, maxVal) : value;
  const spaces = Math.max(1, LINE_WIDTH - label.length - v.length);
  return `${label}${' '.repeat(spaces)}${v}`;
}

export interface ThermalReceiptDocument {
  lines: string[];
  escPosBase64: string;
  isReprint: boolean;
}

/**
 * Menghasilkan representasi baris teks 80mm & payload ESC/POS (siap kirim ke Android Native Module)
 */
export function buildThermalTransactionReceipt(
  tx: PaymentTransaction,
  config: ReceiptFieldConfig = DEFAULT_RECEIPT_CONFIG,
  isReprint = false
): ThermalReceiptDocument {
  const divider = '-'.repeat(LINE_WIDTH);
  const doubleDivider = '='.repeat(LINE_WIDTH);
  const lines: string[] = [];

  lines.push(centerText('PEMERINTAH PROVINSI SULAWESI TENGGARA'));
  lines.push(centerText('BADAN PENDAPATAN DAERAH (BAPENDA)'));
  lines.push(centerText('TIM PEMBINA SAMSAT PROV. SULTRA'));
  lines.push(doubleDivider);
  lines.push(centerText(isReprint ? 'BUKTI TRANSAKSI (CETAK ULANG)' : 'BUKTI TRANSAKSI PEMBAYARAN PKB'));
  lines.push(divider);

  lines.push(rowText('Waktu Bayar', formatDateTimeWita(tx.paidAt || tx.createdAt)));
  if (config.showUptdName) {
    lines.push(rowText('UPTD Samsat', tx.uptdName));
  }
  if (config.showKioskId) {
    lines.push(rowText('ID Terminal', tx.kioskId));
  }
  if (config.showBillingCode) {
    lines.push(rowText('Kode Billing', tx.billingCode));
  }
  if (config.showNtpd && tx.ntpd) {
    lines.push(rowText('NTPD', tx.ntpd));
  }
  if (config.showBankRef && tx.bankRefNo) {
    lines.push(rowText('Ref. Bank', tx.bankRefNo));
  }

  lines.push(divider);

  if (config.showNopol) {
    lines.push(rowText('No. Polisi', tx.nopol));
    lines.push(rowText('Kendaraan', tx.vehicleSummary));
  }
  if (config.showTaxpayerMasked) {
    lines.push(rowText('Wajib Pajak', tx.namaWajibPajak));
    lines.push(rowText('NIK', tx.nikMasked));
  }
  if (config.showPaymentMethod) {
    const methodLabel = tx.paymentMethod === 'qris' ? 'QRIS Bank Sultra' : 'VA Bank Sultra';
    lines.push(rowText('Kanal Bayar', methodLabel));
  }

  lines.push(divider);

  if (config.showTotalAmount) {
    lines.push(rowText('STATUS', 'LUNAS'));
    lines.push(rowText('TOTAL DIBAYAR', formatRupiah(tx.totalAmount)));
  }

  lines.push(divider);

  if (config.showEtbpkpDeliveryInfo) {
    lines.push('PENGIRIMAN e-TBPKP OTOMATIS:');
    if (tx.whatsappTarget) {
      lines.push(rowText('WhatsApp', maskContact(tx.whatsappTarget)));
    }
    if (tx.emailTarget) {
      lines.push(rowText('Email', maskContact(tx.emailTarget)));
    }
  }

  lines.push(doubleDivider);
  // Bungkus footer note per baris 42 karakter
  const words = config.footerNote.split(/\s+/);
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > LINE_WIDTH) {
      lines.push(centerText(current.trim()));
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current.trim()) lines.push(centerText(current.trim()));
  lines.push('');
  lines.push(centerText('Terima Kasih — Taat Pajak Bangun Sultra'));
  lines.push('');

  // ESC/POS command stream: ESC @ (init), text, feed 4 lines, GS V 66 0 (partial cut)
  const rawCommands = `\x1B@\n${lines.join('\n')}\n\n\n\x1DV\x42\x00`;
  const escPosBase64 = encodeAsciiBase64(rawCommands);

  return { lines, escPosBase64, isReprint };
}

function encodeAsciiBase64(str: string): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(str, 'binary').toString('base64');
  }
  if (typeof btoa !== 'undefined') {
    return btoa(str);
  }
  return '';
}
