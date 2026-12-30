import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { NativeModules, Platform } from 'react-native';
import {
  DEFAULT_RECEIPT_CONFIG,
  HardwareStatus,
  KioskPublicContentBundle,
  PaymentTransaction,
  PrinterPaperStatus,
  ThermalReceiptDocument,
  buildThermalTransactionReceipt,
} from '@samsat-sultra/shared';
import { KIOSK_CONFIG, kioskApi } from '../services/api';

interface HardwareState {
  networkOnline: boolean;
  printerStatus: PrinterPaperStatus;
  ektpReaderStatus: HardwareStatus;
  fpScannerStatus: HardwareStatus;
  frCameraStatus: HardwareStatus;
  ektpPathEnabled: boolean;
  frPathEnabled: boolean;
  kioskModeLocked: boolean;
  lastHeartbeatAt: string | null;
  lastPrintedReceipt: ThermalReceiptDocument | null;
  content: KioskPublicContentBundle | null;
}

interface HardwareContextValue extends HardwareState {
  setPrinterStatus: (status: PrinterPaperStatus) => void;
  setEktpReaderStatus: (status: HardwareStatus) => void;
  setFpScannerStatus: (status: HardwareStatus) => void;
  setFrCameraStatus: (status: HardwareStatus) => void;
  setEktpPathEnabled: (enabled: boolean) => void;
  setFrPathEnabled: (enabled: boolean) => void;
  setKioskModeLocked: (locked: boolean) => Promise<void>;
  printTransactionReceipt: (tx: PaymentTransaction, isReprint: boolean) => Promise<ThermalReceiptDocument>;
  printTestPage: () => Promise<ThermalReceiptDocument>;
  clearReceiptPreview: () => void;
  syncContent: () => Promise<void>;
  sendHeartbeatNow: () => Promise<boolean>;
  isEktpAvailable: boolean;
  isFrAvailable: boolean;
  isPrinterReady: boolean;
}

const HardwareContext = createContext<HardwareContextValue | null>(null);

export function HardwareProvider({ children }: { children: React.ReactNode }) {
  const [networkOnline, setNetworkOnline] = useState(true);
  const [printerStatus, setPrinterStatus] = useState<PrinterPaperStatus>('normal');
  const [ektpReaderStatus, setEktpReaderStatus] = useState<HardwareStatus>('online');
  const [fpScannerStatus, setFpScannerStatus] = useState<HardwareStatus>('online');
  const [frCameraStatus, setFrCameraStatus] = useState<HardwareStatus>('online');
  const [ektpPathEnabled, setEktpPathEnabled] = useState(true);
  const [frPathEnabled, setFrPathEnabled] = useState(true);
  const [kioskModeLocked, setKioskModeLockedState] = useState(true);
  const [lastHeartbeatAt, setLastHeartbeatAt] = useState<string | null>(null);
  const [lastPrintedReceipt, setLastPrintedReceipt] = useState<ThermalReceiptDocument | null>(null);
  const [content, setContent] = useState<KioskPublicContentBundle | null>(null);

  const syncContent = useCallback(async () => {
    try {
      const bundle = await kioskApi.getContent();
      setContent(bundle);
      setNetworkOnline(true);
    } catch {
      setNetworkOnline(false);
    }
  }, []);

  const sendHeartbeatNow = useCallback(async () => {
    try {
      await kioskApi.sendHeartbeat({
        kioskId: KIOSK_CONFIG.kioskId,
        appVersion: KIOSK_CONFIG.appVersion,
        printerStatus,
        ektpReaderStatus,
        fpScannerStatus,
        frCameraStatus,
        ektpPathEnabled,
        frPathEnabled,
        kioskModeLocked,
      });
      setNetworkOnline(true);
      setLastHeartbeatAt(new Date().toISOString());
      return true;
    } catch {
      setNetworkOnline(false);
      return false;
    }
  }, [
    printerStatus,
    ektpReaderStatus,
    fpScannerStatus,
    frCameraStatus,
    ektpPathEnabled,
    frPathEnabled,
    kioskModeLocked,
  ]);

  useEffect(() => {
    syncContent();
  }, [syncContent]);

  useEffect(() => {
    sendHeartbeatNow();
    const interval = setInterval(sendHeartbeatNow, 30_000);
    return () => clearInterval(interval);
  }, [sendHeartbeatNow]);

  const setKioskModeLocked = useCallback(async (locked: boolean) => {
    // Jika berjalan di perangkat Android EGZY P10 MAX dengan native module terpasang
    if (Platform.OS === 'android' && NativeModules.KioskLockModule) {
      if (locked) {
        await NativeModules.KioskLockModule.startLockTask();
      } else {
        await NativeModules.KioskLockModule.stopLockTask();
      }
    }
    setKioskModeLockedState(locked);
  }, []);

  const printTransactionReceipt = useCallback(
    async (tx: PaymentTransaction, isReprint: boolean): Promise<ThermalReceiptDocument> => {
      if (printerStatus === 'paper_out' || printerStatus === 'offline' || printerStatus === 'error') {
        throw new Error(
          printerStatus === 'paper_out'
            ? 'Kertas printer thermal habis. Hubungi petugas untuk pengisian kertas.'
            : 'Printer thermal sedang offline atau gangguan.'
        );
      }

      const receiptCfg = content?.receiptConfig || DEFAULT_RECEIPT_CONFIG;
      const doc = buildThermalTransactionReceipt(tx, receiptCfg, isReprint);

      // Kirim perintah ESC/POS asli jika berjalan di EGZY P10 MAX Android Native Module
      if (Platform.OS === 'android' && NativeModules.ThermalPrinterModule) {
        await NativeModules.ThermalPrinterModule.printEscPosBase64(doc.escPosBase64);
      }

      setLastPrintedReceipt(doc);
      return doc;
    },
    [printerStatus, content]
  );

  const printTestPage = useCallback(async (): Promise<ThermalReceiptDocument> => {
    if (printerStatus === 'paper_out' || printerStatus === 'offline' || printerStatus === 'error') {
      throw new Error('Printer tidak siap cetak (kertas habis / offline).');
    }
    const lines = [
      '==========================================',
      '        TES CETAK PRINTER THERMAL         ',
      '     EGZY SELF SERVICE KIOSK P10 MAX      ',
      '==========================================',
      `ID Terminal : ${KIOSK_CONFIG.kioskId}`,
      `Versi App   : ${KIOSK_CONFIG.appVersion}`,
      `Lebar Kertas: 80mm Auto-Cutter`,
      `Status      : ${printerStatus.toUpperCase()}`,
      `Waktu       : ${new Date().toLocaleString('id-ID')}`,
      '------------------------------------------',
      '     Printer Siap Melayani Wajib Pajak    ',
      '==========================================',
    ];
    const doc: ThermalReceiptDocument = {
      lines,
      escPosBase64: '',
      isReprint: false,
    };
    if (Platform.OS === 'android' && NativeModules.ThermalPrinterModule) {
      await NativeModules.ThermalPrinterModule.printPlainText(lines.join('\n'));
    }
    setLastPrintedReceipt(doc);
    return doc;
  }, [printerStatus]);

  const isEktpAvailable =
    ektpPathEnabled && ektpReaderStatus === 'online' && fpScannerStatus === 'online';
  const isFrAvailable = frPathEnabled && frCameraStatus === 'online';
  const isPrinterReady = printerStatus === 'normal' || printerStatus === 'near_end';

  return (
    <HardwareContext.Provider
      value={{
        networkOnline,
        printerStatus,
        ektpReaderStatus,
        fpScannerStatus,
        frCameraStatus,
        ektpPathEnabled,
        frPathEnabled,
        kioskModeLocked,
        lastHeartbeatAt,
        lastPrintedReceipt,
        content,
        setPrinterStatus,
        setEktpReaderStatus,
        setFpScannerStatus,
        setFrCameraStatus,
        setEktpPathEnabled,
        setFrPathEnabled,
        setKioskModeLocked,
        printTransactionReceipt,
        printTestPage,
        clearReceiptPreview: () => setLastPrintedReceipt(null),
        syncContent,
        sendHeartbeatNow,
        isEktpAvailable,
        isFrAvailable,
        isPrinterReady,
      }}
    >
      {children}
    </HardwareContext.Provider>
  );
}

export function useHardware() {
  const ctx = useContext(HardwareContext);
  if (!ctx) throw new Error('useHardware must be used inside HardwareProvider');
  return ctx;
}
