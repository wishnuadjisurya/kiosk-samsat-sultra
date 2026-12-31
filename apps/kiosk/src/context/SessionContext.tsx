import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  BiometricMethod,
  PaymentTransaction,
  TaxpayerProfile,
  VehicleRecord,
} from '@samsat-sultra/shared';

export type KioskRoute =
  | 'home'
  | 'biometric_select'
  | 'ektp_verify'
  | 'face_verify'
  | 'identity_confirm'
  | 'vehicle_list'
  | 'tax_detail'
  | 'payment'
  | 'success'
  | 'info_service'
  | 'complaint_survey'
  | 'admin_kiosk';

interface SessionState {
  route: KioskRoute;
  sessionToken: string | null;
  verifiedMethod: BiometricMethod | null;
  taxpayer: TaxpayerProfile | null;
  vehicles: VehicleRecord[];
  selectedVehicle: VehicleRecord | null;
  contactWhatsapp: string;
  contactEmail: string;
  activeTransaction: PaymentTransaction | null;
  lastActivityTs: number;
  screensaverPreviewNonce: number;
}

interface SessionContextValue extends SessionState {
  navigate: (route: KioskRoute) => void;
  touchActivity: () => void;
  triggerScreensaverPreview: () => void;
  setVerifiedIdentity: (params: {
    sessionToken: string;
    method: BiometricMethod;
    taxpayer: TaxpayerProfile;
    vehicles: VehicleRecord[];
  }) => void;
  selectVehicle: (vehicle: VehicleRecord) => void;
  setContacts: (whatsapp: string, email: string) => void;
  setActiveTransaction: (tx: PaymentTransaction | null) => void;
  /**
   * Menghapus seluruh data PII, biometrik, dan kontak dari memori perangkat (NFR-02 UU PDP & AC-05)
   */
  wipeSessionAndGoHome: () => void;
}

const SessionContext = createContext<SessionContextValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<KioskRoute>('home');
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [verifiedMethod, setVerifiedMethod] = useState<BiometricMethod | null>(null);
  const [taxpayer, setTaxpayer] = useState<TaxpayerProfile | null>(null);
  const [vehicles, setVehicles] = useState<VehicleRecord[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleRecord | null>(null);
  const [contactWhatsapp, setContactWhatsapp] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [activeTransaction, setActiveTransaction] = useState<PaymentTransaction | null>(null);
  const [lastActivityTs, setLastActivityTs] = useState(Date.now());
  const [screensaverPreviewNonce, setScreensaverPreviewNonce] = useState(0);

  const touchActivity = useCallback(() => {
    setLastActivityTs(Date.now());
  }, []);

  const triggerScreensaverPreview = useCallback(() => {
    setScreensaverPreviewNonce((n) => n + 1);
  }, []);

  const navigate = useCallback((next: KioskRoute) => {
    setLastActivityTs(Date.now());
    setRoute(next);
  }, []);

  const setVerifiedIdentity = useCallback(
    (params: {
      sessionToken: string;
      method: BiometricMethod;
      taxpayer: TaxpayerProfile;
      vehicles: VehicleRecord[];
    }) => {
      setSessionToken(params.sessionToken);
      setVerifiedMethod(params.method);
      setTaxpayer(params.taxpayer);
      setVehicles(params.vehicles);
      setContactWhatsapp(params.taxpayer.whatsapp || '');
      setContactEmail(params.taxpayer.email || '');
      setLastActivityTs(Date.now());
      // Konfirmasi NIK & Nama terlebih dahulu sebelum lanjut ke Daftar Kendaraan
      setRoute('identity_confirm');
    },
    []
  );

  const selectVehicle = useCallback((vehicle: VehicleRecord) => {
    setSelectedVehicle(vehicle);
    setLastActivityTs(Date.now());
    setRoute('tax_detail');
  }, []);

  const setContacts = useCallback((whatsapp: string, email: string) => {
    setContactWhatsapp(whatsapp);
    setContactEmail(email);
    setLastActivityTs(Date.now());
  }, []);

  const wipeSessionAndGoHome = useCallback(() => {
    setSessionToken(null);
    setVerifiedMethod(null);
    setTaxpayer(null);
    setVehicles([]);
    setSelectedVehicle(null);
    setContactWhatsapp('');
    setContactEmail('');
    setActiveTransaction(null);
    setLastActivityTs(Date.now());
    setRoute('home');
  }, []);

  return (
    <SessionContext.Provider
      value={{
        route,
        sessionToken,
        verifiedMethod,
        taxpayer,
        vehicles,
        selectedVehicle,
        contactWhatsapp,
        contactEmail,
        activeTransaction,
        lastActivityTs,
        screensaverPreviewNonce,
        navigate,
        touchActivity,
        triggerScreensaverPreview,
        setVerifiedIdentity,
        selectVehicle,
        setContacts,
        setActiveTransaction,
        wipeSessionAndGoHome,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
