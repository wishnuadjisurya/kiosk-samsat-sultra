import { DeliveryStatus, PaymentTransaction } from '@samsat-sultra/shared';
import { INotificationAdapter } from './types';

/**
 * Adapter Pengiriman e-TBPKP Otomatis ke WhatsApp (WABA) & Email Resmi Bapenda Sultra (FR-04.6)
 */
export class MockNotificationAdapter implements INotificationAdapter {
  async sendEtbpkpWhatsapp(params: {
    phone: string;
    tx: PaymentTransaction;
    etbpkpFullUrl: string;
  }): Promise<{ status: DeliveryStatus; providerRef?: string }> {
    // Simulasi sukses terkirim (dapat mengetes retry jika nomor berakhiran 0000)
    if (params.phone.endsWith('0000') && params.tx.deliveryRetryCount === 0) {
      return { status: 'failed' };
    }
    return {
      status: 'delivered',
      providerRef: `WABA-SULTRA-${Date.now().toString().slice(-7)}`,
    };
  }

  async sendEtbpkpEmail(params: {
    email: string;
    tx: PaymentTransaction;
    etbpkpFullUrl: string;
  }): Promise<{ status: DeliveryStatus; providerRef?: string }> {
    if (params.email.startsWith('gagal@') && params.tx.deliveryRetryCount === 0) {
      return { status: 'failed' };
    }
    return {
      status: 'delivered',
      providerRef: `SMTP-SULTRA-${Date.now().toString().slice(-7)}`,
    };
  }
}

export const notificationAdapter: INotificationAdapter = new MockNotificationAdapter();
