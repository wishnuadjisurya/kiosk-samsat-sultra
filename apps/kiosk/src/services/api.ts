import {
  BiometricVerifyRequest,
  BiometricVerifyResponse,
  CreatePaymentRequest,
  FeedbackSubmission,
  KioskHeartbeatPayload,
  KioskPublicContentBundle,
  PaymentTransaction,
  TaxpayerProfile,
  VehicleRecord,
} from '@samsat-sultra/shared';

const DEFAULT_API_BASE =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_API_URL) || 'http://localhost:4000';

const DEFAULT_API_KEY =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_KIOSK_API_KEY) ||
  'sultra-kiosk-p10max-api-key-2026';

export const KIOSK_CONFIG = {
  kioskId:
    (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_KIOSK_ID) || 'KIOSK-KDI-01',
  appVersion: '1.5.0',
  deviceModel: 'EGZY SELF SERVICE KIOSK P10 MAX',
  locationLabel: 'Mal Pelayanan Publik (MPP) Kota Kendari',
  apiBaseUrl: DEFAULT_API_BASE,
  idleTimeoutSec: 60, // FR-01.3: 60 detik idle
  idleCountdownSec: 15, // FR-01.3: pop-up hitung mundur 15 detik
  screensaverSec: 90, // FR-01.2: layar siaga saat di beranda
};

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${KIOSK_CONFIG.apiBaseUrl}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-kiosk-api-key': DEFAULT_API_KEY,
      ...(init?.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Permintaan gagal (${res.status})`);
  }
  return data as T;
}

export const kioskApi = {
  health: () => apiFetch<{ status: string; version: string; adapterMode: string }>('/api/public/health'),

  getContent: () => apiFetch<KioskPublicContentBundle>('/api/kiosk/content'),

  getMockScenarios: () =>
    apiFetch<{
      adapterMode: string;
      taxpayers: Array<{
        nik: string;
        nikMasked: string;
        nama: string;
        vehicleCount: number;
        unpaidCount: number;
        hasContact: boolean;
      }>;
    }>('/api/kiosk/mock-scenarios'),

  sendHeartbeat: (payload: KioskHeartbeatPayload) =>
    apiFetch<{ ok: boolean }>('/api/kiosk/heartbeat', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyBiometric: (req: BiometricVerifyRequest) =>
    apiFetch<BiometricVerifyResponse>('/api/kiosk/biometric/verify', {
      method: 'POST',
      body: JSON.stringify(req),
    }),

  getVehiclesByNik: (nik: string) =>
    apiFetch<{
      taxpayer: TaxpayerProfile | null;
      vehicles: VehicleRecord[];
      summary: { total: number; unpaidSelectable: number; paid: number; restricted: number };
    }>('/api/kiosk/vehicles/by-nik', {
      method: 'POST',
      body: JSON.stringify({ nik }),
    }),

  createPayment: (req: CreatePaymentRequest) =>
    apiFetch<{ transaction: PaymentTransaction }>('/api/kiosk/payments', {
      method: 'POST',
      body: JSON.stringify(req),
    }),

  getPaymentStatus: (txId: string) =>
    apiFetch<{ transaction: PaymentTransaction }>(`/api/kiosk/payments/${txId}/status`),

  simulatePaymentPaid: (txId: string) =>
    apiFetch<{ transaction: PaymentTransaction }>(`/api/kiosk/payments/${txId}/simulate-pay`, {
      method: 'POST',
    }),

  resendEtbpkp: (txId: string) =>
    apiFetch<{ transaction: PaymentTransaction }>(`/api/kiosk/payments/${txId}/resend-etbpkp`, {
      method: 'POST',
    }),

  recordReceiptPrint: (txId: string) =>
    apiFetch<{ transaction: PaymentTransaction }>(`/api/kiosk/payments/${txId}/record-print`, {
      method: 'POST',
    }),

  submitFeedback: (payload: FeedbackSubmission) =>
    apiFetch<{ id: string }>('/api/kiosk/feedback', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  verifyAdminPin: (pin: string) =>
    apiFetch<{ authorized: boolean }>('/api/kiosk/admin-pin/verify', {
      method: 'POST',
      body: JSON.stringify({ pin }),
    }),
};
