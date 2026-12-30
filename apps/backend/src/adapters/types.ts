import {
  BiometricVerifyRequest,
  BiometricVerifyResponse,
  DeliveryStatus,
  PaymentMethod,
  PaymentTransaction,
  TaxpayerProfile,
  VehicleRecord,
} from '@samsat-sultra/shared';

export interface IBapendaAdapter {
  getTaxpayerByNik(nik: string): Promise<TaxpayerProfile | null>;
  getVehiclesByNik(nik: string): Promise<VehicleRecord[]>;
  flagVehiclePaid(vehicleId: string, ntpd: string): Promise<{ etbpkpUrl: string }>;
}

export interface IBankSultraAdapter {
  createPaymentCharge(params: {
    billingCode: string;
    amount: number;
    method: PaymentMethod;
    kioskId: string;
    nopol: string;
  }): Promise<{
    qrisPayload?: string;
    vaNumber?: string;
    expiresAt: string;
  }>;
  inquirePaymentStatus(billingCode: string): Promise<{
    paid: boolean;
    bankRefNo?: string;
    paidAt?: string;
  }>;
  simulateSettlement(billingCode: string): Promise<{
    bankRefNo: string;
    paidAt: string;
  }>;
}

export interface IBiometricAdapter {
  verify(request: BiometricVerifyRequest): Promise<BiometricVerifyResponse>;
}

export interface INotificationAdapter {
  sendEtbpkpWhatsapp(params: {
    phone: string;
    tx: PaymentTransaction;
    etbpkpFullUrl: string;
  }): Promise<{ status: DeliveryStatus; providerRef?: string }>;
  sendEtbpkpEmail(params: {
    email: string;
    tx: PaymentTransaction;
    etbpkpFullUrl: string;
  }): Promise<{ status: DeliveryStatus; providerRef?: string }>;
}
