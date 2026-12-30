import {
  DeliveryStatus,
  KioskUnitStatus,
  PaymentMethod,
  PaymentTransaction,
  PrinterPaperStatus,
  HardwareStatus,
  TransactionStatus,
} from '@samsat-sultra/shared';
import { config } from '../config';
import { getDb } from '../db/database';
import { bapendaAdapter } from '../adapters/bapenda.adapter';
import { notificationAdapter } from '../adapters/notification.adapter';

export function mapTransactionRow(row: Record<string, unknown>): PaymentTransaction {
  return {
    id: String(row.id),
    billingCode: String(row.billing_code),
    kioskId: String(row.kiosk_id),
    uptdName: String(row.uptd_name),
    nikMasked: String(row.nik_masked),
    namaWajibPajak: String(row.nama_wajib_pajak),
    vehicleId: String(row.vehicle_id),
    nopol: String(row.nopol),
    vehicleSummary: String(row.vehicle_summary),
    paymentMethod: row.payment_method as PaymentMethod,
    pokokPkb: Number(row.pokok_pkb),
    opsenPkb: Number(row.opsen_pkb),
    swdkllj: Number(row.swdkllj),
    dendaPkb: Number(row.denda_pkb),
    dendaSwdkllj: Number(row.denda_swdkllj),
    biayaAdmin: Number(row.biaya_admin),
    totalAmount: Number(row.total_amount),
    status: row.status as TransactionStatus,
    qrisPayload: row.qris_payload ? String(row.qris_payload) : undefined,
    vaNumber: row.va_number ? String(row.va_number) : undefined,
    bankRefNo: row.bank_ref_no ? String(row.bank_ref_no) : undefined,
    ntpd: row.ntpd ? String(row.ntpd) : undefined,
    etbpkpUrl: row.etbpkp_url ? String(row.etbpkp_url) : undefined,
    whatsappTarget: row.whatsapp_target ? String(row.whatsapp_target) : undefined,
    emailTarget: row.email_target ? String(row.email_target) : undefined,
    waDeliveryStatus: row.wa_delivery_status as DeliveryStatus,
    emailDeliveryStatus: row.email_delivery_status as DeliveryStatus,
    deliveryRetryCount: Number(row.delivery_retry_count || 0),
    receiptPrintCount: Number(row.receipt_print_count || 0),
    expiresAt: String(row.expires_at),
    paidAt: row.paid_at ? String(row.paid_at) : undefined,
    createdAt: String(row.created_at),
  };
}

export function mapKioskRow(row: Record<string, unknown>): KioskUnitStatus {
  const lastBeat = new Date(String(row.last_heartbeat_at)).getTime();
  // Unit dianggap online jika heartbeat diterima dalam 3 menit terakhir
  const online = Date.now() - lastBeat <= 3 * 60 * 1000;
  const printerStatus = row.printer_status as PrinterPaperStatus;
  const ektpReaderStatus = row.ektp_reader_status as HardwareStatus;
  const fpScannerStatus = row.fp_scanner_status as HardwareStatus;
  const frCameraStatus = row.fr_camera_status as HardwareStatus;

  const activeAlerts: string[] = [];
  if (!online) activeAlerts.push('Unit KIOSK Offline (>3 menit tanpa heartbeat)');
  if (printerStatus === 'paper_out') activeAlerts.push('Kertas Printer Thermal HABIS');
  else if (printerStatus === 'near_end') activeAlerts.push('Kertas Printer Thermal HAMPIR HABIS');
  else if (printerStatus === 'offline' || printerStatus === 'error')
    activeAlerts.push('Printer Thermal Gangguan / Offline');
  if (ektpReaderStatus !== 'online') activeAlerts.push('e-KTP Reader NFC Offline/Gangguan');
  if (fpScannerStatus !== 'online') activeAlerts.push('Fingerprint Scanner Offline/Gangguan');
  if (frCameraStatus !== 'online') activeAlerts.push('Kamera Face Recognition Offline/Gangguan');

  return {
    kioskId: String(row.kiosk_id),
    name: String(row.name),
    uptdCode: String(row.uptd_code),
    uptdName: String(row.uptd_name),
    kabupatenKota: String(row.kabupaten_kota),
    locationDetail: String(row.location_detail),
    deviceModel: String(row.device_model),
    appVersion: String(row.app_version),
    ipAddress: String(row.ip_address),
    online,
    lastHeartbeatAt: String(row.last_heartbeat_at),
    printerStatus,
    ektpReaderStatus,
    fpScannerStatus,
    frCameraStatus,
    ektpPathEnabled: Boolean(row.ektp_path_enabled),
    frPathEnabled: Boolean(row.fr_path_enabled),
    kioskModeLocked: Boolean(row.kiosk_mode_locked),
    activeAlerts,
  };
}

/**
 * Menyelesaikan pembayaran: flag lunas ke Bapenda -> terbitkan NTPD & e-TBPKP -> kirim otomatis WA/Email (FR-04.6)
 */
export async function settleTransactionAndDispatchEtbpkp(
  txId: string,
  bankRefNo: string,
  paidAt: string
): Promise<PaymentTransaction | null> {
  const db = getDb();
  const row = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;

  let tx = mapTransactionRow(row);
  if (tx.status === 'paid') return tx;

  const ntpd = `NTPD-74-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${tx.billingCode.slice(-4)}`;
  await bapendaAdapter.flagVehiclePaid(tx.vehicleId, ntpd);
  const etbpkpUrl = `/api/public/etbpkp/${tx.id}`;

  db.prepare(
    `UPDATE transactions
     SET status = 'paid', bank_ref_no = ?, ntpd = ?, etbpkp_url = ?, paid_at = ?
     WHERE id = ?`
  ).run(bankRefNo, ntpd, etbpkpUrl, paidAt, tx.id);

  const updatedRow = db.prepare('SELECT * FROM transactions WHERE id = ?').get(tx.id) as Record<
    string,
    unknown
  >;
  tx = mapTransactionRow(updatedRow);

  // Trigger pengiriman e-TBPKP otomatis (FR-04.6)
  return await dispatchEtbpkpNotifications(tx.id, false);
}

export async function dispatchEtbpkpNotifications(
  txId: string,
  isRetry: boolean
): Promise<PaymentTransaction | null> {
  const db = getDb();
  const row = db.prepare('SELECT * FROM transactions WHERE id = ?').get(txId) as
    | Record<string, unknown>
    | undefined;
  if (!row) return null;

  const tx = mapTransactionRow(row);
  const fullUrl = `${config.publicBaseUrl}${tx.etbpkpUrl || `/api/public/etbpkp/${tx.id}`}`;

  let waStatus: DeliveryStatus = tx.whatsappTarget ? tx.waDeliveryStatus : 'skipped';
  let emailStatus: DeliveryStatus = tx.emailTarget ? tx.emailDeliveryStatus : 'skipped';

  if (tx.whatsappTarget && (waStatus === 'pending' || waStatus === 'failed' || isRetry)) {
    const res = await notificationAdapter.sendEtbpkpWhatsapp({
      phone: tx.whatsappTarget,
      tx,
      etbpkpFullUrl: fullUrl,
    });
    waStatus = res.status;
  }

  if (tx.emailTarget && (emailStatus === 'pending' || emailStatus === 'failed' || isRetry)) {
    const res = await notificationAdapter.sendEtbpkpEmail({
      email: tx.emailTarget,
      tx,
      etbpkpFullUrl: fullUrl,
    });
    emailStatus = res.status;
  }

  const nextRetryCount = isRetry ? tx.deliveryRetryCount + 1 : tx.deliveryRetryCount;
  db.prepare(
    `UPDATE transactions
     SET wa_delivery_status = ?, email_delivery_status = ?, delivery_retry_count = ?
     WHERE id = ?`
  ).run(waStatus, emailStatus, nextRetryCount, tx.id);

  const finalRow = db.prepare('SELECT * FROM transactions WHERE id = ?').get(tx.id) as Record<
    string,
    unknown
  >;
  return mapTransactionRow(finalRow);
}
