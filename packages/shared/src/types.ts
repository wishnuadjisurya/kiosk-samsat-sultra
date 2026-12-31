// ============================================================================
// Domain Models & API Contracts — Aplikasi KIOSK SAMSAT Provinsi Sulawesi Tenggara
// Mengacu pada URD v1.5 (23 Desember 2026) & Perangkat EGZY P10 MAX
// ============================================================================

export type BiometricMethod = 'ektp_fp' | 'face_recognition';

export type VehiclePaymentStatus =
  | 'unpaid' // Belum Bayar / Jatuh Tempo — aktif & dapat dipilih
  | 'paid' // Sudah Lunas — non-aktif (disabled)
  | 'five_year_renewal' // Jatuh tempo pajak 5 tahunan (ganti plat/STNK) — disabled -> ke loket
  | 'blocked_etle' // Terblokir ETLE / Blokir Jual — disabled -> ke loket
  | 'not_yet_due'; // Belum memasuki masa pembayaran — disabled

export type PaymentMethod = 'qris' | 'va_bank_sultra';

export type TransactionStatus = 'pending' | 'paid' | 'failed' | 'expired';

export type DeliveryStatus = 'pending' | 'sent' | 'delivered' | 'failed' | 'skipped';

export type PrinterPaperStatus = 'normal' | 'near_end' | 'paper_out' | 'offline' | 'error';

export type HardwareStatus = 'online' | 'offline' | 'error' | 'disabled';

export type AdminRole = 'admin_pusat' | 'operator_uptd' | 'teknisi';

export interface TaxpayerProfile {
  nik: string;
  nikMasked: string;
  nama: string;
  alamat: string;
  whatsapp?: string;
  email?: string;
}

export interface BiometricVerifyRequest {
  method: BiometricMethod;
  kioskId: string;
  // Jalur A (e-KTP + FP Match-on-Card)
  ektpPayload?: {
    nikFromChip?: string;
    samVerified?: boolean;
    fpMatchScore?: number;
    scenario?: string; // Untuk mode simulasi MVP
  };
  // Jalur B (Face Recognition 1:N + Liveness — tanpa input NIK)
  facePayload?: {
    imageBase64?: string;
    livenessPassed?: boolean;
    scenario?: string; // Untuk mode simulasi MVP
  };
}

export interface BiometricVerifyResponse {
  verified: boolean;
  method: BiometricMethod;
  sessionToken?: string;
  taxpayer?: TaxpayerProfile;
  confidenceScore?: number;
  livenessScore?: number;
  errorCode?:
    | 'FP_MISMATCH'
    | 'CHIP_READ_ERROR'
    | 'LIVENESS_FAILED'
    | 'SPOOF_DETECTED'
    | 'FACE_NOT_RECOGNIZED'
    | 'HARDWARE_OFFLINE';
  errorMessage?: string;
  hint?: string;
}

export interface TaxBreakdown {
  pokokPkb: number;
  opsenPkb: number;
  swdkllj: number;
  dendaPkb: number;
  dendaSwdkllj: number;
  biayaAdmin: number;
  totalTagihan: number;
  masaPajakMulai: string;
  masaPajakAkhir: string;
}

export interface VehicleRecord {
  id: string;
  nopol: string; // Misal: DT 1234 AE
  merk: string;
  tipe: string;
  jenis: 'Sepeda Motor' | 'Mobil Penumpang' | 'Minibus' | 'Pick Up' | 'Truk Ringan';
  tahunPembuatan: number;
  warna: string;
  kapasitasMesinCc: number;
  masaBerlakuPajak: string; // YYYY-MM-DD
  masaBerlakuStnk: string; // YYYY-MM-DD
  status: VehiclePaymentStatus;
  statusLabel: string;
  selectable: boolean;
  disabledReason?: string;
  uptdAsal: string;
  tagihan?: TaxBreakdown;
}

export interface CreatePaymentRequest {
  kioskId: string;
  sessionToken: string;
  nik: string;
  namaWajibPajak: string;
  vehicleId: string;
  nopol: string;
  paymentMethod: PaymentMethod;
  whatsapp?: string;
  email?: string;
}

export interface PaymentTransaction {
  id: string;
  billingCode: string;
  kioskId: string;
  uptdName: string;
  nikMasked: string;
  namaWajibPajak: string;
  vehicleId: string;
  nopol: string;
  vehicleSummary: string;
  paymentMethod: PaymentMethod;
  pokokPkb: number;
  opsenPkb: number;
  swdkllj: number;
  dendaPkb: number;
  dendaSwdkllj: number;
  biayaAdmin: number;
  totalAmount: number;
  status: TransactionStatus;
  qrisPayload?: string;
  vaNumber?: string;
  bankRefNo?: string;
  ntpd?: string; // Nomor Transaksi Pendapatan Daerah
  etbpkpUrl?: string;
  whatsappTarget?: string;
  emailTarget?: string;
  waDeliveryStatus: DeliveryStatus;
  emailDeliveryStatus: DeliveryStatus;
  deliveryRetryCount: number;
  receiptPrintCount: number;
  expiresAt: string;
  paidAt?: string;
  createdAt: string;
}

export interface ReceiptFieldConfig {
  showHeaderLogo: boolean;
  showUptdName: boolean;
  showKioskId: boolean;
  showBillingCode: boolean;
  showNtpd: boolean;
  showBankRef: boolean;
  showNopol: boolean;
  showTaxpayerMasked: boolean;
  showPaymentMethod: boolean;
  showTotalAmount: boolean;
  showEtbpkpDeliveryInfo: boolean;
  footerNote: string;
}

export interface KioskUnitStatus {
  kioskId: string;
  name: string;
  uptdCode: string;
  uptdName: string;
  kabupatenKota: string;
  locationDetail: string;
  deviceModel: string; // EGZY SELF SERVICE KIOSK P10 MAX
  appVersion: string;
  ipAddress: string;
  online: boolean;
  lastHeartbeatAt: string;
  printerStatus: PrinterPaperStatus;
  ektpReaderStatus: HardwareStatus;
  fpScannerStatus: HardwareStatus;
  frCameraStatus: HardwareStatus;
  ektpPathEnabled: boolean;
  frPathEnabled: boolean;
  kioskModeLocked: boolean;
  activeAlerts: string[];
}

export interface KioskHeartbeatPayload {
  kioskId: string;
  appVersion: string;
  ipAddress?: string;
  printerStatus: PrinterPaperStatus;
  ektpReaderStatus: HardwareStatus;
  fpScannerStatus: HardwareStatus;
  frCameraStatus: HardwareStatus;
  ektpPathEnabled: boolean;
  frPathEnabled: boolean;
  kioskModeLocked: boolean;
}

export interface ServiceRequirementItem {
  id: string;
  category:
    | 'pengesahan_tahunan'
    | 'perpanjangan_5_tahunan'
    | 'balik_nama'
    | 'mutasi'
    | 'blokir_jual';
  title: string;
  summary: string;
  requirements: string[];
  procedures: string[];
  estimatedTime: string;
  locationNote: string;
  updatedAt: string;
}

export interface SamsatLocationItem {
  id: string;
  name: string;
  type: 'UPTD Samsat' | 'Samsat Pembantu' | 'Gerai Samsat' | 'Samsat Keliling';
  kabupatenKota: string;
  address: string;
  operatingHours: string;
  scheduleDays: string;
  phone?: string;
  isActive: boolean;
}

export interface ScreensaverBanner {
  id: string;
  title: string;
  subtitle: string;
  highlightBadge: string;
  accentColor: string;
  imageUrl?: string;
  isActive: boolean;
  displayOrder: number;
}

export interface FeedbackSubmission {
  id?: string;
  kioskId: string;
  transactionId?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  category: 'ikm_transaksi' | 'ikm_umum' | 'pengaduan';
  comment?: string;
  createdAt?: string;
}

export interface AdminUser {
  id: string;
  username: string;
  fullName: string;
  role: AdminRole;
  uptdName?: string;
  isActive: boolean;
  createdAt: string;
}

export interface KioskPublicContentBundle {
  services: ServiceRequirementItem[];
  locations: SamsatLocationItem[];
  banners: ScreensaverBanner[];
  receiptConfig: ReceiptFieldConfig;
  complaintChannels: {
    whatsappCenter: string;
    whatsappUrl: string;
    spanLaporUrl: string;
    portalBapendaUrl: string;
  };
  syncedAt: string;
}
