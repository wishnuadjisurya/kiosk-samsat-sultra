import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { PrinterPaperStatus } from '@samsat-sultra/shared';
import { COLORS, RADIUS, SHADOW } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { ScalePressable } from '../components/Motion';
import { useSession } from '../context/SessionContext';
import { useHardware } from '../hardware/HardwareContext';
import { KIOSK_CONFIG, kioskApi } from '../services/api';

export function AdminKioskScreen() {
  const { wipeSessionAndGoHome, triggerScreensaverPreview } = useSession();
  const hw = useHardware();

  const [pin, setPin] = useState('');
  const [authorized, setAuthorized] = useState(false);
  const [pinErr, setPinErr] = useState<string | null>(null);
  const [diagLog, setDiagLog] = useState<string[]>([]);

  const pushLog = (msg: string) => {
    setDiagLog((prev) => [`[${new Date().toLocaleTimeString('id-ID')}] ${msg}`, ...prev].slice(0, 10));
  };

  const handlePinSubmit = async () => {
    setPinErr(null);
    try {
      const res = await kioskApi.verifyAdminPin(pin);
      if (res.authorized) {
        setAuthorized(true);
        pushLog('Autentikasi PIN Admin berhasil.');
      }
    } catch {
      setPinErr('PIN salah (default MVP: 123456).');
    }
  };

  const runApiTest = async () => {
    try {
      const h = await kioskApi.health();
      pushLog(`API Gateway OK — v${h.version} (Mode: ${h.adapterMode})`);
    } catch (e) {
      pushLog(`Tes API GAGAL: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  const runPrinterTest = async () => {
    try {
      await hw.printTestPage();
      pushLog('Tes Cetak Printer Thermal 80mm BERHASIL.');
    } catch (e) {
      pushLog(`Tes Printer GAGAL: ${e instanceof Error ? e.message : String(e)}`);
    }
  };

  if (!authorized) {
    return (
      <View style={styles.root}>
        <HeaderBar showBack onBack={wipeSessionAndGoHome} stepText="Admin Mesin" />
        <View style={styles.pinWrap}>
          <View style={styles.pinCard}>
            <Text style={styles.kicker}>AKSES PETUGAS KIOSK</Text>
            <Text style={styles.pinTitle}>Masukkan PIN Admin</Text>
            <Text style={styles.pinSub}>
              PIN 6 digit untuk diagnosa hardware & pengaturan mesin (default MVP: 123456).
            </Text>
            <TextInput
              style={styles.pinInput}
              value={pin}
              onChangeText={setPin}
              placeholder="••••••"
              keyboardType="number-pad"
              secureTextEntry
              maxLength={8}
            />
            {pinErr && <Text style={styles.pinErr}>{pinErr}</Text>}
            <ScalePressable style={styles.pinBtn} onPress={handlePinSubmit}>
              <Text style={styles.pinBtnText}>Buka Panel Teknisi</Text>
            </ScalePressable>
          </View>
        </View>
      </View>
    );
  }

  const paperOptions: PrinterPaperStatus[] = ['normal', 'near_end', 'paper_out', 'offline'];

  return (
    <View style={styles.root}>
      <HeaderBar showBack onBack={wipeSessionAndGoHome} stepText="Panel Teknisi" />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Informasi Terminal</Text>
          <InfoRow label="ID Terminal" value={KIOSK_CONFIG.kioskId} />
          <InfoRow label="Perangkat" value="EGZY P10 MAX" />
          <InfoRow label="Versi" value={`v${KIOSK_CONFIG.appVersion}`} />
          <InfoRow label="Kiosk Lock" value={hw.kioskModeLocked ? 'Terkunci' : 'Terbuka'} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Diagnosa Perangkat Keras</Text>
          <View style={styles.diagRows}>
            <View style={styles.diagRow}>
              <ScalePressable style={styles.diagBtn} onPress={runPrinterTest}>
                <Text style={styles.diagBtnText}>Tes Printer</Text>
              </ScalePressable>
              <ScalePressable
                style={styles.diagBtn}
                onPress={() =>
                  pushLog(
                    hw.ektpReaderStatus === 'online'
                      ? 'NFC e-KTP + SAM Dukcapil: READY'
                      : `NFC e-KTP GAGAL: ${hw.ektpReaderStatus}`
                  )
                }
              >
                <Text style={styles.diagBtnText}>Tes NFC e-KTP</Text>
              </ScalePressable>
            </View>
            <View style={styles.diagRow}>
              <ScalePressable
                style={styles.diagBtn}
                onPress={() =>
                  pushLog(
                    hw.fpScannerStatus === 'online'
                      ? 'FP Scanner Match-on-Card: READY'
                      : `FP Scanner GAGAL: ${hw.fpScannerStatus}`
                  )
                }
              >
                <Text style={styles.diagBtnText}>Tes Sidik Jari</Text>
              </ScalePressable>
              <ScalePressable
                style={styles.diagBtn}
                onPress={() =>
                  pushLog(
                    hw.frCameraStatus === 'online'
                      ? 'Kamera FR 1080p + Liveness: AKTIF'
                      : `Kamera FR GAGAL: ${hw.frCameraStatus}`
                  )
                }
              >
                <Text style={styles.diagBtnText}>Preview Kamera FR</Text>
              </ScalePressable>
            </View>
            <View style={styles.diagRow}>
              <ScalePressable style={styles.diagBtn} onPress={runApiTest}>
                <Text style={styles.diagBtnText}>Tes Koneksi API</Text>
              </ScalePressable>
              <ScalePressable
                style={styles.diagBtn}
                onPress={async () => {
                  await hw.syncContent();
                  await hw.sendHeartbeatNow();
                  pushLog('Sinkronisasi konten & heartbeat selesai.');
                }}
              >
                <Text style={styles.diagBtnText}>Sinkronisasi Data</Text>
              </ScalePressable>
            </View>
            <View style={styles.diagRow}>
              <ScalePressable
                style={[styles.diagBtn, { backgroundColor: COLORS.primaryLight, borderColor: '#A7E8B0' }]}
                onPress={() => {
                  pushLog('Membuka pratinjau Screensaver Poster...');
                  triggerScreensaverPreview();
                }}
              >
                <Text style={[styles.diagBtnText, { color: COLORS.primaryDark }]}>
                  Uji Screensaver Poster Sekarang
                </Text>
              </ScalePressable>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Simulasi Kertas & Jalur Biometrik</Text>
          <Text style={styles.subLabel}>Status Kertas Thermal 80mm:</Text>
          <View style={styles.chipRow}>
            {paperOptions.map((st) => (
              <Pressable
                key={st}
                style={[styles.chip, hw.printerStatus === st && styles.chipActive]}
                onPress={() => {
                  hw.setPrinterStatus(st);
                  pushLog(`Status printer: ${st.toUpperCase()}`);
                }}
              >
                <Text style={[styles.chipText, hw.printerStatus === st && styles.chipTextActive]}>
                  {st}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.subLabel}>Toggle Jalur Biometrik (Graceful Fallback):</Text>
          <View style={styles.diagRow}>
            <Pressable
              style={[styles.toggleBtn, hw.ektpPathEnabled ? styles.toggleOn : styles.toggleOff]}
              onPress={() => {
                const next = !hw.ektpPathEnabled;
                hw.setEktpPathEnabled(next);
                hw.setEktpReaderStatus(next ? 'online' : 'offline');
                pushLog(`Jalur e-KTP + FP: ${next ? 'AKTIF' : 'NONAKTIF'}`);
              }}
            >
              <Text style={styles.toggleText}>
                e-KTP + FP: {hw.ektpPathEnabled ? 'AKTIF' : 'OFF'}
              </Text>
            </Pressable>
            <Pressable
              style={[styles.toggleBtn, hw.frPathEnabled ? styles.toggleOn : styles.toggleOff]}
              onPress={() => {
                const next = !hw.frPathEnabled;
                hw.setFrPathEnabled(next);
                hw.setFrCameraStatus(next ? 'online' : 'offline');
                pushLog(`Jalur Face Rec: ${next ? 'AKTIF' : 'NONAKTIF'}`);
              }}
            >
              <Text style={styles.toggleText}>
                Face Rec: {hw.frPathEnabled ? 'AKTIF' : 'OFF'}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Log Diagnosa</Text>
          {diagLog.length === 0 ? (
            <Text style={styles.subLabel}>Belum ada pengujian.</Text>
          ) : (
            diagLog.map((l, idx) => (
              <Text key={idx} style={styles.logLine}>
                {l}
              </Text>
            ))
          )}
        </View>

        <ScalePressable
          style={[styles.exitBtn, !hw.kioskModeLocked && { backgroundColor: COLORS.primary }]}
          onPress={async () => {
            const next = !hw.kioskModeLocked;
            await hw.setKioskModeLocked(next);
            pushLog(next ? 'Lock Task Mode diaktifkan.' : 'Keluar dari Lock Task Mode.');
          }}
        >
          <Text style={styles.exitBtnText}>
            {hw.kioskModeLocked ? 'Keluar dari Kiosk Mode' : 'Kunci Kembali Kiosk Mode'}
          </Text>
        </ScalePressable>
      </ScrollView>
    </View>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoVal}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  pinWrap: { flex: 1, justifyContent: 'center', padding: 20 },
  pinCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    gap: 10,
    ...SHADOW.card,
  },
  kicker: { fontSize: 11, fontWeight: '800', letterSpacing: 0.8, color: COLORS.primary, textAlign: 'center' },
  pinTitle: { fontSize: 20, fontWeight: '900', color: COLORS.navy, textAlign: 'center' },
  pinSub: { fontSize: 13, color: COLORS.slate500, textAlign: 'center', lineHeight: 19 },
  pinInput: {
    backgroundColor: COLORS.bg,
    borderWidth: 1.5,
    borderColor: COLORS.slate300,
    borderRadius: RADIUS.md,
    paddingVertical: 13,
    fontSize: 24,
    letterSpacing: 8,
    textAlign: 'center',
    color: COLORS.navy,
    fontWeight: '900',
    marginTop: 4,
  },
  pinErr: { color: COLORS.danger, fontSize: 12.5, fontWeight: '700', textAlign: 'center' },
  pinBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    marginTop: 4,
  },
  pinBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  body: { padding: 18, gap: 14 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    gap: 10,
    ...SHADOW.card,
  },
  cardTitle: { fontSize: 15.5, fontWeight: '800', color: COLORS.navy },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.slate100,
  },
  infoLabel: { fontSize: 13, color: COLORS.slate500 },
  infoVal: { fontSize: 13, fontWeight: '700', color: COLORS.navy },
  diagRows: { gap: 8 },
  diagRow: { flexDirection: 'row', gap: 8 },
  diagBtn: {
    flex: 1,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  diagBtnText: { fontSize: 12.5, fontWeight: '700', color: COLORS.navy },
  subLabel: { fontSize: 12.5, fontWeight: '600', color: COLORS.slate500 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.slate200,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.slate700 },
  chipTextActive: { color: COLORS.white },
  toggleBtn: { flex: 1, paddingVertical: 11, borderRadius: RADIUS.pill, alignItems: 'center' },
  toggleOn: { backgroundColor: COLORS.primaryLight },
  toggleOff: { backgroundColor: COLORS.dangerBg },
  toggleText: { fontSize: 12, fontWeight: '800', color: COLORS.navy },
  logLine: { fontFamily: 'monospace', fontSize: 11, color: COLORS.slate700 },
  exitBtn: {
    backgroundColor: COLORS.danger,
    paddingVertical: 15,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  exitBtnText: { color: COLORS.white, fontSize: 14.5, fontWeight: '800' },
});
