import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { FadeInItem, NfcPulseGraphic, ScalePressable } from '../components/Motion';
import { useSession } from '../context/SessionContext';
import { useHardware } from '../hardware/HardwareContext';
import { KIOSK_CONFIG, kioskApi } from '../services/api';

const MAX_ATTEMPTS = 5;
const USE_NATIVE = Platform.OS !== 'web';

const SIM_PROFILES = [
  { id: 'match_fajar', label: 'Wishnuadji Surya (2 Belum Bayar, 1 Lunas, 5Thn, ETLE)' },
  { id: 'match_sari', label: 'Wa Ode Sari (Belum Bayar, WA/Email Kosong)' },
  { id: 'match_karim', label: 'H. Abdul Karim (Semua Lunas)' },
  { id: 'match_budi', label: 'Budi Santoso (Daftar Kosong)' },
  { id: 'fp_mismatch', label: 'Gagal: Sidik Jari Tidak Cocok' },
  { id: 'chip_error', label: 'Gagal: Chip e-KTP Tidak Terbaca' },
];

type ScanPhase = 'waiting' | 'reading' | 'matched' | 'failed';

/**
 * Jalur A: e-KTP + Sidik Jari (Match-on-Card)
 * - Begitu e-KTP & sidik jari ditempel dan berhasil dicocokkan -> langsung tampilkan data kendaraan
 * - Jika gagal hingga 5 kali -> tampilkan modal konfirmasi untuk berpindah ke Face Recognition (FR)
 */
export function EktpVerifyScreen() {
  const { navigate, setVerifiedIdentity, wipeSessionAndGoHome } = useSession();
  const { isFrAvailable } = useHardware();

  const [scenario, setScenario] = useState('match_fajar');
  const [showSim, setShowSim] = useState(false);
  const [phase, setPhase] = useState<ScanPhase>('waiting');
  const [attempts, setAttempts] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hintMsg, setHintMsg] = useState<string | null>(null);
  const [showFrConfirmModal, setShowFrConfirmModal] = useState(false);

  const modalScale = useRef(new Animated.Value(0.92)).current;
  const modalOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!showFrConfirmModal) return;
    modalScale.setValue(0.92);
    modalOpacity.setValue(0);
    Animated.parallel([
      Animated.spring(modalScale, {
        toValue: 1,
        friction: 7,
        tension: 95,
        useNativeDriver: USE_NATIVE,
      }),
      Animated.timing(modalOpacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: USE_NATIVE,
      }),
    ]).start();
  }, [showFrConfirmModal, modalOpacity, modalScale]);

  const handleTapAndVerify = async (overrideScenario?: string) => {
    if (phase === 'reading' || phase === 'matched') return;
    if (attempts >= MAX_ATTEMPTS) {
      setShowFrConfirmModal(true);
      return;
    }

    const activeScenario = overrideScenario || scenario;
    setPhase('reading');
    setErrorMsg(null);
    setHintMsg(null);

    try {
      const res = await kioskApi.verifyBiometric({
        method: 'ektp_fp',
        kioskId: KIOSK_CONFIG.kioskId,
        ektpPayload: { samVerified: true, scenario: activeScenario },
      });

      if (!res.verified || !res.taxpayer || !res.sessionToken) {
        const nextAttempts = attempts + 1;
        setAttempts(nextAttempts);
        setPhase('failed');
        setErrorMsg(res.errorMessage || 'Verifikasi sidik jari e-KTP gagal.');
        setHintMsg(res.hint || 'Pastikan jari bersih dan kering, lalu tempelkan kembali.');

        // Begitu gagal sampai 5 kali -> langsung tampilkan konfirmasi pindah ke FR
        if (nextAttempts >= MAX_ATTEMPTS) {
          setShowFrConfirmModal(true);
        }
        return;
      }

      // Berhasil dibaca & dicocokkan -> langsung tarik & tampilkan daftar kendaraan!
      setPhase('matched');
      const vehicleRes = await kioskApi.getVehiclesByNik(res.taxpayer.nik);
      setVerifiedIdentity({
        sessionToken: res.sessionToken,
        method: 'ektp_fp',
        taxpayer: vehicleRes.taxpayer || res.taxpayer,
        vehicles: vehicleRes.vehicles,
      });
    } catch (err) {
      setPhase('failed');
      setErrorMsg(err instanceof Error ? err.message : 'Gagal menghubungi server verifikasi.');
    }
  };

  const loading = phase === 'reading' || phase === 'matched';
  const exhausted = attempts >= MAX_ATTEMPTS;
  const activeSimLabel = SIM_PROFILES.find((p) => p.id === scenario)?.label;

  return (
    <View style={styles.root}>
      <HeaderBar
        showBack
        onBack={() => navigate('biometric_select')}
        stepText="Jalur A · e-KTP + Sidik Jari"
      />
      <ScrollView contentContainerStyle={styles.body}>
        <FadeInItem delay={30} style={styles.card}>
          <NfcPulseGraphic scanning={loading} />

          <Text style={styles.kicker}>
            {phase === 'reading'
              ? 'MEMBACA CHIP e-KTP & MENCOCOKKAN SIDIK JARI...'
              : phase === 'matched'
              ? 'COCOK · MEMUAT DATA KENDARAAN...'
              : 'MENUNGGU e-KTP & SIDIK JARI DITEMPELKAN'}
          </Text>

          <Text style={styles.title}>Tempelkan e-KTP & Jari Anda</Text>

          <View style={styles.steps}>
            <Text style={styles.step}>1. Letakkan e-KTP asli pada dudukan reader di bawah layar.</Text>
            <Text style={styles.step}>2. Tempelkan jari telunjuk atau jempol pada sensor sidik jari.</Text>
            <Text style={styles.step}>
              3. Begitu cocok, daftar kendaraan Anda akan langsung ditampilkan otomatis.
            </Text>
          </View>

          {/* Indikator 5 percobaan */}
          <View style={styles.attemptRow}>
            <View style={styles.attemptDots}>
              {Array.from({ length: MAX_ATTEMPTS }).map((_, idx) => (
                <View
                  key={idx}
                  style={[
                    styles.attemptDot,
                    idx < attempts ? styles.attemptDotFailed : styles.attemptDotIdle,
                  ]}
                />
              ))}
            </View>
            <Text style={styles.attempts}>
              Gagal: {attempts} / {MAX_ATTEMPTS}
            </Text>
          </View>
        </FadeInItem>

        {errorMsg && (
          <FadeInItem delay={0} offset={8} style={styles.errorCard}>
            <Text style={styles.errorTitle}>{errorMsg}</Text>
            {hintMsg ? <Text style={styles.hintText}>{hintMsg}</Text> : null}
          </FadeInItem>
        )}

        {!exhausted ? (
          <ScalePressable
            disabled={loading}
            style={styles.primaryBtn}
            onPress={() => handleTapAndVerify()}
          >
            {loading ? (
              <View style={styles.loadingRow}>
                <ActivityIndicator color={COLORS.white} />
                <Text style={styles.primaryBtnText}>
                  {phase === 'matched' ? 'Membuka Data Kendaraan...' : 'Memverifikasi Biometrik...'}
                </Text>
              </View>
            ) : (
              <Text style={styles.primaryBtnText}>
                {attempts === 0
                  ? 'Simulasi Tempel e-KTP & Sidik Jari'
                  : `Coba Tempel Ulang (Sisa ${MAX_ATTEMPTS - attempts}x)`}
              </Text>
            )}
          </ScalePressable>
        ) : (
          <ScalePressable
            style={styles.primaryBtn}
            onPress={() => setShowFrConfirmModal(true)}
          >
            <Text style={styles.primaryBtnText}>Beralih ke Verifikasi Wajah (FR) →</Text>
          </ScalePressable>
        )}

        {/* Kontrol Simulasi MVP (memilih profil KTP/sidik jari yang ditempelkan) */}
        <View style={styles.simContainer}>
          <Pressable style={styles.simToggle} onPress={() => setShowSim((s) => !s)}>
            <Text style={styles.simToggleLabel}>Simulasi KTP Ditempel: {activeSimLabel}</Text>
            <Text style={styles.simChevron}>{showSim ? '▴' : '▾'}</Text>
          </Pressable>
          {showSim && (
            <View style={styles.simList}>
              {SIM_PROFILES.map((p) => (
                <Pressable
                  key={p.id}
                  style={[styles.simItem, scenario === p.id && styles.simItemActive]}
                  onPress={() => {
                    setScenario(p.id);
                    setShowSim(false);
                    // Pada mode simulasi, memilih kartu langsung memicu penempelan otomatis
                    if (attempts < MAX_ATTEMPTS) {
                      handleTapAndVerify(p.id);
                    }
                  }}
                >
                  <Text style={[styles.simText, scenario === p.id && styles.simTextActive]}>
                    {p.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </ScrollView>

      {/* Modal Konfirmasi Pindah ke Face Recognition setelah 5x gagal */}
      <Modal visible={showFrConfirmModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <Animated.View
            style={[
              styles.modalCard,
              { opacity: modalOpacity, transform: [{ scale: modalScale }] },
            ]}
          >
            <Text style={styles.modalKicker}>BATAS 5X PERCOBAAN TERCAPAI</Text>
            <Text style={styles.modalTitle}>Pindah ke Verifikasi Wajah?</Text>
            <Text style={styles.modalDesc}>
              {isFrAvailable
                ? 'Verifikasi e-KTP & sidik jari gagal sebanyak 5 kali. Apakah Anda ingin beralih ke metode Verifikasi Wajah (Face Recognition 1:N) untuk melanjutkan?'
                : 'Verifikasi e-KTP & sidik jari gagal sebanyak 5 kali dan kamera Face Recognition sedang tidak tersedia. Silakan menuju loket pelayanan Samsat.'}
            </Text>

            <View style={styles.modalActions}>
              {isFrAvailable && (
                <ScalePressable
                  style={styles.modalPrimaryBtn}
                  onPress={() => {
                    setShowFrConfirmModal(false);
                    navigate('face_verify');
                  }}
                >
                  <Text style={styles.modalPrimaryText}>Ya, Pindah ke Verifikasi Wajah</Text>
                </ScalePressable>
              )}

              <ScalePressable
                style={styles.modalSecondaryBtn}
                onPress={() => {
                  setShowFrConfirmModal(false);
                  wipeSessionAndGoHome();
                }}
              >
                <Text style={styles.modalSecondaryText}>
                  {isFrAvailable ? 'Tidak, Kembali ke Beranda' : 'Kembali ke Beranda'}
                </Text>
              </ScalePressable>
            </View>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 22, gap: 16 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 22,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    gap: 10,
  },
  kicker: { fontSize: 11, fontWeight: '700', letterSpacing: 0.9, color: COLORS.primary, textAlign: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.navy, textAlign: 'center' },
  steps: { gap: 8, marginTop: 6 },
  step: { fontSize: 14.5, color: COLORS.slate700, lineHeight: 21 },
  attemptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.slate100,
  },
  attemptDots: { flexDirection: 'row', gap: 6 },
  attemptDot: { width: 10, height: 10, borderRadius: 5 },
  attemptDotIdle: { backgroundColor: COLORS.slate200 },
  attemptDotFailed: { backgroundColor: COLORS.danger },
  attempts: { fontSize: 12.5, fontWeight: '700', color: COLORS.slate500 },
  errorCard: {
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADIUS.md,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 4,
  },
  errorTitle: { fontSize: 14.5, fontWeight: '700', color: COLORS.danger },
  hintText: { fontSize: 13.5, color: '#991B1B', lineHeight: 19 },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 17,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  primaryBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
  simContainer: {
    marginTop: 6,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    backgroundColor: COLORS.white,
    overflow: 'hidden',
  },
  simToggle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  simToggleLabel: { fontSize: 12, color: COLORS.slate500, fontWeight: '600', flex: 1 },
  simChevron: { fontSize: 14, color: COLORS.slate400, marginLeft: 8 },
  simList: { borderTopWidth: 1, borderTopColor: COLORS.slate200 },
  simItem: { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: COLORS.slate100 },
  simItemActive: { backgroundColor: COLORS.primarySoft },
  simText: { fontSize: 12.5, color: COLORS.slate700 },
  simTextActive: { color: COLORS.primaryDark, fontWeight: '700' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    gap: 10,
  },
  modalKicker: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: COLORS.danger },
  modalTitle: { fontSize: 21, fontWeight: '800', color: COLORS.navy },
  modalDesc: { fontSize: 14.5, color: COLORS.slate500, lineHeight: 21 },
  modalActions: { gap: 10, marginTop: 10 },
  modalPrimaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  modalPrimaryText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
  modalSecondaryBtn: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    paddingVertical: 14,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  modalSecondaryText: { color: COLORS.slate700, fontSize: 14.5, fontWeight: '700' },
});
