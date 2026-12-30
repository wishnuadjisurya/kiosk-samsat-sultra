// ============================================================================
// Formatting, Masking & Validation Utilities (Bahasa Indonesia & UU PDP)
// ============================================================================

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return 'Rp ' + safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

const BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatDateId(isoDate?: string): string {
  if (!isoDate) return '-';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  return `${d.getDate()} ${BULAN_ID[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatDateTimeWita(isoDate?: string): string {
  if (!isoDate) return '-';
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return isoDate;
  // WITA = UTC+8 (Sulawesi Tenggara)
  const witaMs = d.getTime() + 8 * 60 * 60 * 1000;
  const w = new Date(witaMs);
  const dd = String(w.getUTCDate()).padStart(2, '0');
  const mm = BULAN_ID[w.getUTCMonth()].slice(0, 3);
  const yyyy = w.getUTCFullYear();
  const hh = String(w.getUTCHours()).padStart(2, '0');
  const min = String(w.getUTCMinutes()).padStart(2, '0');
  const ss = String(w.getUTCSeconds()).padStart(2, '0');
  return `${dd} ${mm} ${yyyy}, ${hh}:${min}:${ss} WITA`;
}

/**
 * Masking NIK sesuai prinsip privasi UU PDP (NFR-02): tampilkan 6 digit awal & 4 digit akhir
 */
export function maskNik(nik: string): string {
  const cleaned = nik.replace(/\D/g, '');
  if (cleaned.length < 10) return '****************';
  return `${cleaned.slice(0, 6)}******${cleaned.slice(-4)}`;
}

export function maskContact(value?: string): string {
  if (!value) return '-';
  if (value.includes('@')) {
    const [user, domain] = value.split('@');
    const vis = user.slice(0, 2);
    return `${vis}***@${domain}`;
  }
  const digits = value.replace(/\D/g, '');
  if (digits.length < 7) return value;
  return `${digits.slice(0, 4)}****${digits.slice(-3)}`;
}

export function normalizeWhatsappNumber(input: string): string {
  const digits = input.replace(/[^\d+]/g, '');
  if (!digits) return '';
  if (digits.startsWith('+62')) return '62' + digits.slice(3);
  if (digits.startsWith('62')) return digits;
  if (digits.startsWith('0')) return '62' + digits.slice(1);
  if (digits.startsWith('8')) return '62' + digits;
  return digits;
}

export function isValidIndonesianWhatsapp(input: string): boolean {
  const normalized = normalizeWhatsappNumber(input);
  return /^628\d{8,12}$/.test(normalized);
}

export function isValidEmail(input: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.trim());
}

export function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
