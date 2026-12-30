import { PaymentMethod } from '@samsat-sultra/shared';
import { IBankSultraAdapter } from './types';

function crc16Ccitt(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= input.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tlv(tag: string, value: string): string {
  return `${tag}${String(value.length).padStart(2, '0')}${value}`;
}

/**
 * Membangun string QRIS dinamis sesuai standar EMVCo / QRIS Nasional Bank Sultra
 */
function buildDynamicQrisPayload(billingCode: string, amount: number, kioskId: string): string {
  const merchantAccount =
    tlv('00', 'ID.CO.BANKSULTRA.WWW') +
    tlv('01', '9360013500007401001') +
    tlv('02', 'ID1026000074001') +
    tlv('03', 'UME');

  const additionalData = tlv('01', billingCode) + tlv('07', kioskId.slice(0, 12));

  const body =
    tlv('00', '01') + // Payload Format Indicator
    tlv('01', '12') + // Dynamic QRIS
    tlv('26', merchantAccount) +
    tlv('52', '9311') + // MCC Tax Payments
    tlv('53', '360') + // IDR
    tlv('54', String(Math.round(amount))) +
    tlv('58', 'ID') +
    tlv('59', 'BAPENDA PROV SULTRA') +
    tlv('60', 'KENDARI') +
    tlv('61', '93231') +
    tlv('62', additionalData) +
    '6304';

  return body + crc16Ccitt(body);
}

const settledMap = new Map<string, { bankRefNo: string; paidAt: string }>();

export class MockBankSultraAdapter implements IBankSultraAdapter {
  async createPaymentCharge(params: {
    billingCode: string;
    amount: number;
    method: PaymentMethod;
    kioskId: string;
    nopol: string;
  }): Promise<{ qrisPayload?: string; vaNumber?: string; expiresAt: string }> {
    if (params.method === 'qris') {
      // Masa berlaku QRIS 5 menit (sesuai FR-04.3: 3-5 menit)
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
      return {
        qrisPayload: buildDynamicQrisPayload(params.billingCode, params.amount, params.kioskId),
        expiresAt,
      };
    }

    // Virtual Account Bank Sultra (prefix 8807 + 12 digit unik) — masa berlaku 15 menit
    const suffix = params.billingCode.replace(/\D/g, '').slice(-12).padStart(12, '0');
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
    return {
      vaNumber: `8807${suffix}`,
      expiresAt,
    };
  }

  async inquirePaymentStatus(billingCode: string): Promise<{
    paid: boolean;
    bankRefNo?: string;
    paidAt?: string;
  }> {
    const settled = settledMap.get(billingCode);
    if (!settled) return { paid: false };
    return { paid: true, ...settled };
  }

  async simulateSettlement(billingCode: string): Promise<{ bankRefNo: string; paidAt: string }> {
    const bankRefNo = `BSULTRA-${Date.now().toString().slice(-8)}`;
    const paidAt = new Date().toISOString();
    settledMap.set(billingCode, { bankRefNo, paidAt });
    return { bankRefNo, paidAt };
  }
}

export const bankSultraAdapter: IBankSultraAdapter = new MockBankSultraAdapter();
