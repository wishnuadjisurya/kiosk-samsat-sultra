import {
  AdminRole,
  AdminUser,
  KioskUnitStatus,
  PaymentTransaction,
  ReceiptFieldConfig,
  SamsatLocationItem,
  ScreensaverBanner,
  ServiceRequirementItem,
} from '@samsat-sultra/shared';

export const API_BASE = import.meta.env.VITE_API_URL || '';

const TOKEN_KEY = 'sultra_admin_token';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getStoredToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data as T;
}

export interface SmtpPublicConfig {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  user: string;
  hasPassword: boolean;
  fromName: string;
  fromEmail: string;
  source: 'database' | 'env' | 'unconfigured';
}

export interface MonitoringOverviewResponse {
  units: KioskUnitStatus[];
  alerts: Array<{
    kioskId: string;
    unitName: string;
    uptdName: string;
    severity: 'critical' | 'warning';
    message: string;
    lastHeartbeatAt: string;
  }>;
  summary: {
    totalUnits: number;
    onlineUnits: number;
    offlineUnits: number;
    alertUnits: number;
    totalTransactions: number;
    paidTransactions: number;
    pendingTransactions: number;
    failedTransactions: number;
    totalRevenue: number;
    qrisPaidCount: number;
    vaPaidCount: number;
    failedDeliveryCount: number;
    avgIkmRating: number;
    totalFeedbacks: number;
  };
  generatedAt: string;
}

export const adminApi = {
  login: (username: string, password: string) =>
    request<{
      token: string;
      user: { id: string; username: string; fullName: string; role: AdminRole; uptdName?: string };
    }>('/api/admin/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    }),

  me: () =>
    request<{
      user: { id: string; username: string; fullName: string; role: AdminRole; uptdName?: string };
    }>('/api/admin/auth/me'),

  getOverview: () => request<MonitoringOverviewResponse>('/api/admin/monitoring/overview'),

  getTransactions: (params: Record<string, string>) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v && v !== 'all')
    ).toString();
    return request<{
      transactions: PaymentTransaction[];
      totals: {
        count: number;
        paidCount: number;
        pendingCount: number;
        failedCount: number;
        totalPaidAmount: number;
      };
    }>(`/api/admin/transactions${qs ? `?${qs}` : ''}`);
  },

  retryEtbpkp: (txId: string) =>
    request<{ transaction: PaymentTransaction }>(`/api/admin/transactions/${txId}/retry-etbpkp`, {
      method: 'POST',
    }),

  downloadExport: async (format: 'xlsx' | 'pdf', params: Record<string, string>) => {
    const token = getStoredToken();
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v && v !== 'all')
    ).toString();
    const res = await fetch(
      `${API_BASE}/api/admin/transactions/export/${format}${qs ? `?${qs}` : ''}`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      }
    );
    if (!res.ok) throw new Error('Gagal mengunduh file laporan.');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-kiosk-samsat-sultra-${new Date().toISOString().slice(0, 10)}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  },

  getContent: () =>
    request<{
      services: ServiceRequirementItem[];
      locations: SamsatLocationItem[];
      banners: ScreensaverBanner[];
      receiptConfig: ReceiptFieldConfig;
    }>('/api/admin/content'),

  updateService: (id: string, body: Partial<ServiceRequirementItem>) =>
    request(`/api/admin/content/services/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  createLocation: (body: Omit<SamsatLocationItem, 'id' | 'isActive'>) =>
    request('/api/admin/content/locations', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateLocation: (id: string, body: Partial<SamsatLocationItem>) =>
    request(`/api/admin/content/locations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  uploadBannerImage: (file: File) =>
    new Promise<{ imageUrl: string; sizeBytes: number }>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.onload = async () => {
        try {
          const res = await request<{ imageUrl: string; sizeBytes: number }>(
            '/api/admin/content/banners/upload',
            {
              method: 'POST',
              body: JSON.stringify({ dataUrl: String(reader.result || '') }),
            }
          );
          resolve(res);
        } catch (err) {
          reject(err);
        }
      };
      reader.readAsDataURL(file);
    }),

  createBanner: (body: Omit<ScreensaverBanner, 'id' | 'isActive'>) =>
    request('/api/admin/content/banners', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updateBanner: (id: string, body: Partial<ScreensaverBanner>) =>
    request(`/api/admin/content/banners/${id}`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  deleteBanner: (id: string) =>
    request(`/api/admin/content/banners/${id}`, {
      method: 'DELETE',
    }),

  updateReceiptConfig: (cfg: ReceiptFieldConfig) =>
    request('/api/admin/content/receipt-config', {
      method: 'PUT',
      body: JSON.stringify(cfg),
    }),

  getSmtpConfig: () => request<{ smtp: SmtpPublicConfig }>('/api/admin/settings/smtp'),

  updateSmtpConfig: (body: {
    enabled: boolean;
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass?: string;
    fromName: string;
    fromEmail: string;
  }) =>
    request<{ ok: boolean; smtp: SmtpPublicConfig }>('/api/admin/settings/smtp', {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  sendTestSmtpEmail: (toEmail: string) =>
    request<{ ok: boolean; message: string; messageId: string }>('/api/admin/settings/smtp/test', {
      method: 'POST',
      body: JSON.stringify({ toEmail }),
    }),

  getFeedbacks: () =>
    request<{
      items: Array<{
        id: string;
        kioskId: string;
        transactionId?: string;
        rating: number;
        category: string;
        comment: string;
        createdAt: string;
      }>;
      averageRating: number;
      total: number;
    }>('/api/admin/feedbacks'),

  getUsers: () => request<{ users: AdminUser[] }>('/api/admin/users'),

  createUser: (body: {
    username: string;
    password: string;
    fullName: string;
    role: AdminRole;
    uptdName?: string;
  }) =>
    request('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  toggleUser: (id: string) =>
    request(`/api/admin/users/${id}/toggle`, {
      method: 'PATCH',
    }),
};
