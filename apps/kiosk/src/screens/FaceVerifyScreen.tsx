import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS, RADIUS, SHADOW } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { FaceScanBeam, FadeInItem, LiveDot, ScalePressable } from '../components/Motion';
import { useSession } from '../context/SessionContext';
import { useHardware } from '../hardware/HardwareContext';
import { KIOSK_CONFIG, kioskApi } from '../services/api';
import {
  ENROLLABLE_TAXPAYERS,
  LocalEnrolledFace,
  deleteEnrolledFace,
  detectLiveFaceNeural,
  enrollFaceFromVideo,
  ensureNeuralModelsLoaded,
  loadEnrolledFaces,
  runLocalLivenessAndIdentify,
} from '../hardware/localFaceEngine';

const MAX_ATTEMPTS = 3;
const AUTO_SCAN_COOLDOWN_MS = 3200;

/**
 * FR-02.3: Jalur B — Deep Learning Face Recognition 1:N (ResNet 128-D + 68-Landmark Eye-Blink Liveness)
 * - 100% Lokal di Browser/Device tanpa API Dukcapil
 * - Otomatis memindai tanpa klik begitu wajah terdaftar terdeteksi stabil di dalam oval
 * - Lanjut ke halaman Konfirmasi Identitas (NIK & Nama) sebelum menampilkan Daftar Kendaraan
 */
export function FaceVerifyScreen() {
  const { navigate, setVerifiedIdentity } = useSession();
  const { isEktpAvailable } = useHardware();

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanningLockRef = useRef(false);
  const detectBusyRef = useRef(false);
  const lastFailTsRef = useRef(0);
  const stableFaceFramesRef = useRef(0);

  const [cameraState, setCameraState] = useState<'initializing' | 'ready' | 'error'>('initializing');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [modelState, setModelState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [modelStatusText, setModelStatusText] = useState('Memuat model Deep Learning 128-D...');

  const [liveFacePresent, setLiveFacePresent] = useState(false);
  const [liveEar, setLiveEar] = useState<number | null>(null);
  const [liveHint, setLiveHint] = useState('Menyiapkan kamera & model AI...');

  const [enrolledFaces, setEnrolledFaces] = useState<LocalEnrolledFace[]>(() => loadEnrolledFaces());
  const [showEnrollPanel, setShowEnrollPanel] = useState(() => loadEnrolledFaces().length === 0);
  const [selectedEnrollNik, setSelectedEnrollNik] = useState(ENROLLABLE_TAXPAYERS[0].nik);
  const [enrolling, setEnrolling] = useState(false);
  const [enrollStatus, setEnrollStatus] = useState<string | null>(null);

  const [scanning, setScanning] = useState(false);
  const [scanStage, setScanStage] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hintMsg, setHintMsg] = useState<string | null>(null);
  const [lastMetrics, setLastMetrics] = useState<{
    liveness: number;
    similarity: number;
    blink?: boolean;
  } | null>(null);

  // 1. Inisialisasi Kamera Depan + Muat 3 Model Neural Network Lokal secara paralel
  useEffect(() => {
    if (Platform.OS !== 'web') {
      setCameraState('error');
      setModelState('error');
      setCameraError('Kamera WebRTC & TensorFlow.js aktif di pratinjau Web. Pada APK Android gunakan CameraX Native Module.');
      return;
    }

    let cancelled = false;

    async function initCameraAndModels() {
      // Muat model neural network lokal (dari localhost:4000/assets/face-api)
      ensureNeuralModelsLoaded((status) => {
        if (!cancelled) setModelStatusText(status);
      })
        .then(() => {
          if (!cancelled) {
            setModelState('ready');
            setModelStatusText('Deep Learning ResNet 128-D + 68 Landmark Aktif');
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setModelState('error');
            setModelStatusText(err instanceof Error ? err.message : 'Gagal memuat model neural.');
          }
        });

      // Mulai kamera depan
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('Browser tidak mendukung akses kamera (getUserMedia).');
        }
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraState('ready');
      } catch (err) {
        if (!cancelled) {
          setCameraState('error');
          setCameraError(
            err instanceof Error
              ? `Kamera tidak dapat dibuka: ${err.message}. Izinkan akses kamera pada browser.`
              : 'Gagal mengakses kamera perangkat.'
          );
        }
      }
    }

    initCameraAndModels();

    return () => {
      cancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const executeFaceScan = useCallback(async () => {
    if (scanningLockRef.current) return;
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;

    scanningLockRef.current = true;
    setScanning(true);
    setErrorMsg(null);
    setHintMsg(null);
    setScanStage('Wajah terdeteksi · Menjalankan Liveness 68-Landmark...');

    try {
      const result = await runLocalLivenessAndIdentify(video, (stage) => setScanStage(stage));
      setLastMetrics({
        liveness: result.livenessScore,
        similarity: result.confidenceScore,
        blink: result.blinkDetected,
      });

      if (!result.verified || !result.matchedNik) {
        lastFailTsRef.current = Date.now();
        stableFaceFramesRef.current = 0;

        if (result.errorCode === 'NO_ENROLLED_FACES') {
          setShowEnrollPanel(true);
        } else {
          setAttempts((a) => a + 1);
        }
        setErrorMsg(result.errorMessage || 'Wajah belum cocok dengan data terdaftar.');
        setHintMsg(result.hint || 'Pastikan pencahayaan cukup lalu kedipkan mata.');
        return;
      }

      // Wajah cocok -> langsung muat kendaraan & masuk ke halaman Konfirmasi NIK & Nama!
      setScanStage(`Cocok ${result.confidenceScore}% · Menyiapkan konfirmasi identitas...`);
      const vehicleRes = await kioskApi.getVehiclesByNik(result.matchedNik);
      setVerifiedIdentity({
        sessionToken: `neural-fr-${Date.now()}`,
        method: 'face_recognition',
        taxpayer: vehicleRes.taxpayer || {
          nik: result.matchedNik,
          nikMasked: `${result.matchedNik.slice(0, 6)}******${result.matchedNik.slice(-4)}`,
          nama: result.matchedNama || 'Wajib Pajak',
          alamat: 'Provinsi Sulawesi Tenggara',
        },
        vehicles: vehicleRes.vehicles,
      });
    } catch (err) {
      lastFailTsRef.current = Date.now();
      setErrorMsg(err instanceof Error ? err.message : 'Gagal memuat data kendaraan.');
    } finally {
      scanningLockRef.current = false;
      setScanning(false);
      setScanStage(null);
    }
  }, [setVerifiedIdentity]);

  // 2. Loop deteksi neural real-time + pemicu AUTO-SCAN otomatis tanpa klik
  useEffect(() => {
    if (cameraState !== 'ready' || modelState !== 'ready' || Platform.OS !== 'web') return;

    const interval = setInterval(async () => {
      const video = videoRef.current;
      if (!video || video.readyState < 2) return;
      if (scanningLockRef.current || enrolling || detectBusyRef.current) return;

      detectBusyRef.current = true;
      try {
        const check = await detectLiveFaceNeural(video);
        setLiveFacePresent(check.faceDetected);
        setLiveEar(check.faceDetected ? Number(check.ear.toFixed(2)) : null);

        if (!check.faceDetected) {
          stableFaceFramesRef.current = 0;
          setLiveHint(check.reason || 'Posisikan wajah di dalam bingkai oval');
          return;
        }

        if (enrolledFaces.length === 0) {
          setLiveHint(`Wajah terdeteksi (${Math.round(check.score * 100)}%) · Daftarkan wajah di bawah`);
          return;
        }
        if (showEnrollPanel) {
          setLiveHint(`Wajah terdeteksi (${Math.round(check.score * 100)}%) · Auto-scan dijeda`);
          return;
        }
        if (attempts >= MAX_ATTEMPTS) {
          setLiveHint('Batas 3x percobaan tercapai');
          return;
        }

        const sinceFail = Date.now() - lastFailTsRef.current;
        if (lastFailTsRef.current > 0 && sinceFail < AUTO_SCAN_COOLDOWN_MS) {
          const waitSec = Math.ceil((AUTO_SCAN_COOLDOWN_MS - sinceFail) / 1000);
          setLiveHint(`Auto-scan ulang dalam ${waitSec} detik...`);
          return;
        }

        stableFaceFramesRef.current += 1;
        if (stableFaceFramesRef.current < 2) {
          setLiveHint('Wajah terdeteksi · Tahan posisi & kedipkan mata...');
          return;
        }

        stableFaceFramesRef.current = 0;
        executeFaceScan();
      } finally {
        detectBusyRef.current = false;
      }
    }, 650);

    return () => clearInterval(interval);
  }, [cameraState, modelState, enrolling, enrolledFaces.length, showEnrollPanel, attempts, executeFaceScan]);

  const handleEnrollMyFace = async () => {
    const video = videoRef.current;
    if (!video || cameraState !== 'ready' || modelState !== 'ready') {
      setErrorMsg('Tunggu kamera & model Deep Learning siap terlebih dahulu.');
      return;
    }

    const profile = ENROLLABLE_TAXPAYERS.find((t) => t.nik === selectedEnrollNik);
    if (!profile) return;

    setEnrolling(true);
    setErrorMsg(null);
    setHintMsg(null);
    setEnrollStatus('Mengekstrak embedding ResNet 128-D...');

    try {
      const res = await enrollFaceFromVideo(video, profile.nik, profile.nama, (msg) => {
        setEnrollStatus(msg);
      });
      if (!res.ok) {
        setErrorMsg(res.error || 'Gagal merekam wajah.');
        setEnrollStatus(null);
        return;
      }
      setEnrolledFaces(loadEnrolledFaces());
      setAttempts(0);
      lastFailTsRef.current = 0;
      stableFaceFramesRef.current = 0;
      setEnrollStatus(`Template 128-D ${profile.nama} tersimpan! Auto-scan aktif — kedipkan mata di depan kamera.`);
      setShowEnrollPanel(false);
    } finally {
      setEnrolling(false);
    }
  };

  const handleFallbackNoCamera = async () => {
    setScanning(true);
    setErrorMsg(null);
    try {
      const res = await kioskApi.verifyBiometric({
        method: 'face_recognition',
        kioskId: KIOSK_CONFIG.kioskId,
        facePayload: { livenessPassed: true, scenario: 'face_fajar' },
      });
      if (res.verified && res.taxpayer && res.sessionToken) {
        const vehicleRes = await kioskApi.getVehiclesByNik(res.taxpayer.nik);
        setVerifiedIdentity({
          sessionToken: res.sessionToken,
          method: 'face_recognition',
          taxpayer: vehicleRes.taxpayer || res.taxpayer,
          vehicles: vehicleRes.vehicles,
        });
      }
    } finally {
      setScanning(false);
    }
  };

  const exhausted = attempts >= MAX_ATTEMPTS;
  const fullyReady = cameraState === 'ready' && modelState === 'ready';

  return (
    <View style={styles.root}>
      <HeaderBar
        showBack
        onBack={() => navigate('biometric_select')}
        stepText="Jalur B · Neural FR 128-D"
      />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        {/* Live Camera Viewfinder Stage */}
        <FadeInItem delay={20} style={styles.cameraCard}>
          <View style={styles.liveBadgeRow}>
            <View style={styles.liveBadge}>
              <LiveDot
                color={
                  fullyReady
                    ? scanning
                      ? '#34D399'
                      : liveFacePresent
                      ? '#4ADE80'
                      : '#FACC15'
                    : modelState === 'error' || cameraState === 'error'
                    ? '#F87171'
                    : '#60A5FA'
                }
                active={fullyReady}
              />
              <Text style={styles.liveBadgeText} numberOfLines={2}>
                {modelState === 'loading'
                  ? modelStatusText
                  : cameraState === 'initializing'
                  ? 'Mengaktifkan Kamera...'
                  : cameraState === 'error'
                  ? 'Kamera Tidak Aktif'
                  : modelState === 'error'
                  ? modelStatusText
                  : scanStage || liveHint}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.ovalFrame,
              liveFacePresent && styles.ovalFrameReady,
              (scanning || enrolling) && styles.ovalFrameScanning,
            ]}
          >
            {Platform.OS === 'web' && cameraState !== 'error' ? (
              <View style={styles.videoWrap}>
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover',
                    transform: 'scaleX(-1)',
                  }}
                />
              </View>
            ) : (
              <View style={styles.camFallback}>
                <Text style={styles.camFallbackText}>
                  {cameraError || 'Kamera tidak tersedia'}
                </Text>
              </View>
            )}
            <FaceScanBeam active={scanning || enrolling || (liveFacePresent && enrolledFaces.length > 0)} />
          </View>

          <View style={styles.autoStatusRow}>
            <Text style={styles.autoStatusText}>
              {modelState === 'loading'
                ? 'Mengunduh bobot neural lokal (ResNet-34 + 68 Landmark)...'
                : enrolledFaces.length > 0 && !showEnrollPanel && !exhausted
                ? '● Auto-Scan Neural 128-D Aktif · Kedipkan mata untuk verifikasi'
                : `Deep Learning ResNet 128-D · ${enrolledFaces.length} wajah terdaftar`}
            </Text>
          </View>

          <View style={styles.metricsRow}>
            {liveEar !== null && <Text style={styles.metricPill}>EAR Mata: {liveEar}</Text>}
            {lastMetrics && (
              <>
                <Text style={styles.metricPill}>
                  Liveness: {lastMetrics.liveness}% {lastMetrics.blink ? '(Kedip ✓)' : ''}
                </Text>
                <Text style={styles.metricPill}>Kemiripan: {lastMetrics.similarity}%</Text>
              </>
            )}
          </View>
        </FadeInItem>

        {enrollStatus && !enrolling && (
          <View style={styles.successBanner}>
            <Text style={styles.successBannerText}>{enrollStatus}</Text>
          </View>
        )}

        {errorMsg && (
          <FadeInItem delay={0} offset={8} style={styles.errorCard}>
            <Text style={styles.errorTitle}>{errorMsg}</Text>
            {hintMsg ? <Text style={styles.hintText}>{hintMsg}</Text> : null}
          </FadeInItem>
        )}

        {exhausted && (
          <View style={styles.exhaustedBox}>
            <Text style={styles.exhaustedTitle}>Batas 3x Percobaan Otomatis Tercapai</Text>
            <Text style={styles.exhaustedDesc}>
              Anda dapat mereset percobaan untuk pindai ulang atau berpindah ke jalur e-KTP + Sidik Jari.
            </Text>
            <ScalePressable
              style={styles.retryPill}
              onPress={() => {
                setAttempts(0);
                setErrorMsg(null);
                setHintMsg(null);
                lastFailTsRef.current = 0;
              }}
            >
              <Text style={styles.retryPillText}>Coba Auto-Scan Lagi</Text>
            </ScalePressable>
          </View>
        )}

        {/* Panel Pendaftaran Wajah Neural 128-D Lokal */}
        <View style={styles.enrollBox}>
          <Pressable
            style={styles.enrollHeader}
            onPress={() => setShowEnrollPanel((v) => !v)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.enrollTitle}>
                Daftarkan / Kelola Wajah 128-D ({enrolledFaces.length})
              </Text>
              <Text style={styles.enrollSub}>
                {enrolledFaces.length === 0
                  ? 'Rekam 3 sudut wajah Anda dengan model ResNet 128-D agar otomatis dikenali'
                  : 'Tambah atau hapus template wajah neural di perangkat ini'}
              </Text>
            </View>
            <Text style={styles.enrollChevron}>{showEnrollPanel ? '▴' : '▾'}</Text>
          </Pressable>

          {showEnrollPanel && (
            <View style={styles.enrollBody}>
              <Text style={styles.enrollLabel}>Pilih profil Wajib Pajak untuk wajah Anda:</Text>
              <View style={styles.profileList}>
                {ENROLLABLE_TAXPAYERS.map((tp) => {
                  const active = selectedEnrollNik === tp.nik;
                  return (
                    <Pressable
                      key={tp.nik}
                      style={[styles.profileItem, active && styles.profileItemActive]}
                      onPress={() => setSelectedEnrollNik(tp.nik)}
                    >
                      <Text style={[styles.profileName, active && { color: COLORS.primaryDark }]}>
                        {tp.nama}
                      </Text>
                      <Text style={styles.profileNote}>{tp.note}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <ScalePressable
                disabled={enrolling || scanning || !fullyReady}
                style={[styles.enrollBtn, (!fullyReady || enrolling) && { opacity: 0.6 }]}
                onPress={handleEnrollMyFace}
              >
                {enrolling ? (
                  <View style={styles.loadingRow}>
                    <ActivityIndicator color={COLORS.white} />
                    <Text style={styles.enrollBtnText}>{enrollStatus || 'Merekam 128-D...'}</Text>
                  </View>
                ) : (
                  <Text style={styles.enrollBtnText}>
                    {fullyReady ? 'Rekam Wajah Neural 128-D (3 Frame)' : 'Menunggu Model AI Siap...'}
                  </Text>
                )}
              </ScalePressable>

              {enrolledFaces.length > 0 && (
                <View style={styles.enrolledList}>
                  <Text style={styles.enrollLabel}>Template Neural 128-D Terdaftar:</Text>
                  {enrolledFaces.map((f) => (
                    <View key={f.nik} style={styles.enrolledRow}>
                      {f.thumbnail ? (
                        <Image source={{ uri: f.thumbnail }} style={styles.thumb} />
                      ) : null}
                      <View style={{ flex: 1 }}>
                        <Text style={styles.enrolledName}>{f.nama}</Text>
                        <Text style={styles.enrolledMeta}>
                          {f.samples.length}×128-D · NIK {f.nik.slice(0, 6)}******{f.nik.slice(-4)}
                        </Text>
                      </View>
                      <Pressable
                        style={styles.delBtn}
                        onPress={() => setEnrolledFaces(deleteEnrolledFace(f.nik))}
                      >
                        <Text style={styles.delBtnText}>Hapus</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}
        </View>

        {cameraState === 'error' && (
          <Pressable style={styles.ghostBtn} onPress={handleFallbackNoCamera}>
            <Text style={styles.ghostBtnText}>Lanjut Tanpa Kamera (Mode Simulasi)</Text>
          </Pressable>
        )}

        {isEktpAvailable && (
          <Pressable style={styles.ghostBtn} onPress={() => navigate('ektp_verify')}>
            <Text style={styles.ghostBtnText}>Gunakan e-KTP + Sidik Jari sebagai gantinya →</Text>
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 18, gap: 14, paddingBottom: 28 },
  cameraCard: {
    backgroundColor: '#111827',
    borderRadius: RADIUS.xl,
    paddingVertical: 18,
    paddingHorizontal: 16,
    alignItems: 'center',
    gap: 14,
    ...SHADOW.card,
  },
  liveBadgeRow: { width: '100%', alignItems: 'center' },
  liveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  liveBadgeText: { color: '#F8FAFC', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  ovalFrame: {
    width: 214,
    height: 260,
    borderRadius: 112,
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.45)',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1F2937',
  },
  ovalFrameReady: { borderColor: '#4ADE80' },
  ovalFrameScanning: { borderColor: '#00AA13' },
  videoWrap: { width: '100%', height: '100%' },
  camFallback: { padding: 18, alignItems: 'center', justifyContent: 'center' },
  camFallbackText: { color: '#CBD5E1', fontSize: 12.5, textAlign: 'center', lineHeight: 18 },
  autoStatusRow: { paddingHorizontal: 8 },
  autoStatusText: { color: '#86EFAC', fontSize: 11.5, fontWeight: '700', textAlign: 'center' },
  metricsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  metricPill: {
    backgroundColor: 'rgba(255,255,255,0.12)',
    color: '#E5E7EB',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  successBanner: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    padding: 13,
    borderWidth: 1,
    borderColor: '#A7E8B0',
  },
  successBannerText: { color: COLORS.primaryDark, fontSize: 13, fontWeight: '700', lineHeight: 18 },
  errorCard: {
    backgroundColor: COLORS.dangerBg,
    borderRadius: RADIUS.md,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 4,
  },
  errorTitle: { fontSize: 13.5, fontWeight: '700', color: COLORS.danger },
  hintText: { fontSize: 12.5, color: '#991B1B', lineHeight: 18 },
  exhaustedBox: {
    backgroundColor: COLORS.warningBg,
    borderRadius: RADIUS.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
    gap: 8,
  },
  exhaustedTitle: { fontSize: 14.5, fontWeight: '800', color: COLORS.warning },
  exhaustedDesc: { fontSize: 13, color: COLORS.slate700, lineHeight: 18 },
  retryPill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    marginTop: 2,
  },
  retryPillText: { color: COLORS.white, fontSize: 13, fontWeight: '800' },
  enrollBox: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    overflow: 'hidden',
    ...SHADOW.card,
  },
  enrollHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    gap: 10,
  },
  enrollTitle: { fontSize: 14.5, fontWeight: '800', color: COLORS.navy },
  enrollSub: { fontSize: 12, color: COLORS.slate500, marginTop: 2 },
  enrollChevron: { fontSize: 16, color: COLORS.slate400 },
  enrollBody: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.slate100,
    paddingTop: 12,
  },
  enrollLabel: { fontSize: 12.5, fontWeight: '700', color: COLORS.slate700 },
  profileList: { gap: 6 },
  profileItem: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  profileItemActive: { backgroundColor: COLORS.primarySoft, borderColor: COLORS.primary },
  profileName: { fontSize: 13, fontWeight: '800', color: COLORS.navy },
  profileNote: { fontSize: 11.5, color: COLORS.slate500, marginTop: 1 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  enrollBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  enrollBtnText: { color: COLORS.white, fontSize: 13.5, fontWeight: '800' },
  enrolledList: { gap: 8, marginTop: 4 },
  enrolledRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.sm,
    padding: 8,
  },
  thumb: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.slate200 },
  enrolledName: { fontSize: 12.5, fontWeight: '800', color: COLORS.navy },
  enrolledMeta: { fontSize: 11, color: COLORS.slate500 },
  delBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.dangerBg,
  },
  delBtnText: { color: COLORS.danger, fontSize: 11, fontWeight: '700' },
  ghostBtn: {
    paddingVertical: 13,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.slate200,
    backgroundColor: COLORS.white,
  },
  ghostBtnText: { color: COLORS.navy, fontWeight: '700', fontSize: 13.5 },
});
