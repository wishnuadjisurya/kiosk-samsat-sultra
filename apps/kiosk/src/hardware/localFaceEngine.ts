// ============================================================================
// Deep Learning On-Device Face Recognition (1:N) & Liveness Engine
// Powered by @vladmandic/face-api (TensorFlow.js) — 100% Lokal Tanpa API Eksternal:
// - TinyFaceDetector (CNN Deteksi Wajah)
// - FaceLandmark68TinyNet (68 Titik Landmark Wajah -> Eye Aspect Ratio / Kedipan Mata Asli)
// - FaceRecognitionNet (ResNet-34 128-D Neural Face Descriptor + Euclidean Distance 1:N)
// ============================================================================

import { KIOSK_CONFIG } from '../services/api';

export interface LocalEnrolledFace {
  nik: string;
  nama: string;
  samples: number[][]; // 128-D ResNet neural face descriptors
  enrolledAt: string;
  thumbnail?: string;
}

export interface LiveNeuralCheck {
  faceDetected: boolean;
  score: number;
  ear: number; // Eye Aspect Ratio (mengukur bukaan mata untuk deteksi kedipan)
  noseRatioX: number; // Posisi relatif hidung terhadap kotak wajah (yaw)
  noseRatioY: number; // Posisi relatif hidung (pitch)
  reason?: string;
}

export interface LocalIdentifyResult {
  verified: boolean;
  livenessPassed: boolean;
  livenessScore: number;
  confidenceScore: number;
  distance?: number;
  blinkDetected?: boolean;
  matchedNik?: string;
  matchedNama?: string;
  errorCode?: 'MODEL_NOT_READY' | 'NO_FACE' | 'NO_ENROLLED_FACES' | 'SPOOF_DETECTED' | 'FACE_NOT_RECOGNIZED';
  errorMessage?: string;
  hint?: string;
}

const STORAGE_KEY = 'samsat_sultra_neural_fr_db_v2';
// Standar jarak Euclidean ResNet-34 face-api: <= 0.52 = orang yang sama, > 0.55 = orang berbeda
const EUCLIDEAN_THRESHOLD = 0.52;

export const ENROLLABLE_TAXPAYERS = [
  { nik: '7471011205880001', nama: 'WISHNUADJI SURYA', note: '2 Belum Bayar, 1 Lunas, 5Thn, ETLE' },
  { nik: '7471054809920002', nama: 'WA ODE SARI RAHMAWATI', note: '1 Belum Bayar, Kontak WA/Email Kosong' },
  { nik: '7472021503790003', nama: 'H. LA ODE ABDUL KARIM', note: 'Semua Kendaraan Sudah Lunas' },
  { nik: '7401042107950004', nama: 'BUDI SANTOSO', note: 'Tidak Ada Kendaraan Terdaftar' },
];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type FaceApiGlobal = any;

let loadPromise: Promise<FaceApiGlobal> | null = null;
let modelsLoaded = false;

function getWindowFaceApi(): FaceApiGlobal | null {
  if (typeof window === 'undefined') return null;
  return (window as unknown as Record<string, unknown>).faceapi || null;
}

function injectScript(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if (getWindowFaceApi()) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error(`Gagal memuat skrip ${src}`)));
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error(`Gagal memuat bundle Deep Learning dari ${src}`));
    document.head.appendChild(script);
  });
}

/**
 * Memuat bundle TensorFlow.js + 3 model neural network secara lokal dari backend localhost:4000
 */
export async function ensureNeuralModelsLoaded(
  onProgress?: (status: string) => void
): Promise<FaceApiGlobal> {
  if (modelsLoaded && getWindowFaceApi()) {
    return getWindowFaceApi();
  }
  if (loadPromise) return loadPromise;

  loadPromise = (async () => {
    const base = `${KIOSK_CONFIG.apiBaseUrl}/assets/face-api`;
    onProgress?.('Memuat runtime TensorFlow.js lokal...');
    await injectScript(`${base}/face-api.js`);

    const faceapi = getWindowFaceApi();
    if (!faceapi) {
      throw new Error('Runtime face-api gagal diinisialisasi di browser.');
    }

    const modelUrl = `${base}/models`;
    onProgress?.('Memuat model CNN Deteksi Wajah & 68 Landmark...');
    await Promise.all([
      faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl),
      faceapi.nets.faceLandmark68TinyNet.loadFromUri(modelUrl),
    ]);

    onProgress?.('Memuat model ResNet-34 Face Recognition (128-D)...');
    await faceapi.nets.faceRecognitionNet.loadFromUri(modelUrl);

    modelsLoaded = true;
    onProgress?.('Model Deep Learning siap!');
    return faceapi;
  })();

  try {
    return await loadPromise;
  } catch (err) {
    loadPromise = null;
    throw err;
  }
}

export function loadEnrolledFaces(): LocalEnrolledFace[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item: LocalEnrolledFace) => Array.isArray(item.samples) && item.samples[0]?.length === 128)
      .map((item: LocalEnrolledFace) => {
        const latest = ENROLLABLE_TAXPAYERS.find((t) => t.nik === item.nik);
        return latest ? { ...item, nama: latest.nama } : item;
      });
  } catch {
    return [];
  }
}

export function saveEnrolledFace(entry: LocalEnrolledFace): LocalEnrolledFace[] {
  const existing = loadEnrolledFaces().filter((e) => e.nik !== entry.nik);
  const next = [entry, ...existing];
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

export function deleteEnrolledFace(nik: string): LocalEnrolledFace[] {
  const next = loadEnrolledFaces().filter((e) => e.nik !== nik);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }
  return next;
}

interface Pt {
  x: number;
  y: number;
}

function dist(a: Pt, b: Pt): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Menghitung Eye Aspect Ratio (EAR) dari 6 titik landmark mata (Soukupová & Čech 2016)
 * Mata terbuka normal: ~0.27–0.36; mata berkedip / tertutup: < 0.23
 */
function computeEyeAspectRatio(eye: Pt[]): number {
  if (!eye || eye.length < 6) return 0.3;
  const v1 = dist(eye[1], eye[5]);
  const v2 = dist(eye[2], eye[4]);
  const h = dist(eye[0], eye[3]) || 1;
  return (v1 + v2) / (2 * h);
}

function extractMetricsFromLandmarks(
  box: { x: number; y: number; width: number; height: number },
  landmarks: { getLeftEye: () => Pt[]; getRightEye: () => Pt[]; getNose: () => Pt[] }
) {
  const leftEar = computeEyeAspectRatio(landmarks.getLeftEye());
  const rightEar = computeEyeAspectRatio(landmarks.getRightEye());
  const ear = (leftEar + rightEar) / 2;

  const nosePts = landmarks.getNose();
  const noseTip = nosePts[3] || nosePts[0] || { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const noseRatioX = (noseTip.x - box.x) / (box.width || 1);
  const noseRatioY = (noseTip.y - box.y) / (box.height || 1);

  return { ear, noseRatioX, noseRatioY };
}

/**
 * Deteksi cepat 1 frame dengan TinyFaceDetector + 68 Landmark (untuk status real-time viewfinder)
 */
export async function detectLiveFaceNeural(video: HTMLVideoElement): Promise<LiveNeuralCheck> {
  const faceapi = getWindowFaceApi();
  if (!faceapi || !modelsLoaded) {
    return {
      faceDetected: false,
      score: 0,
      ear: 0,
      noseRatioX: 0.5,
      noseRatioY: 0.5,
      reason: 'Memuat model AI...',
    };
  }

  const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.52 });
  const det = await faceapi.detectSingleFace(video, options).withFaceLandmarks(true);
  if (!det) {
    return {
      faceDetected: false,
      score: 0,
      ear: 0,
      noseRatioX: 0.5,
      noseRatioY: 0.5,
      reason: 'Posisikan wajah Anda tepat di dalam oval',
    };
  }

  const box = det.detection.box;
  if (box.width < 90 || box.height < 90) {
    return {
      faceDetected: false,
      score: det.detection.score,
      ear: 0,
      noseRatioX: 0.5,
      noseRatioY: 0.5,
      reason: 'Dekatkan wajah sedikit ke kamera',
    };
  }

  const { ear, noseRatioX, noseRatioY } = extractMetricsFromLandmarks(box, det.landmarks);
  return {
    faceDetected: true,
    score: det.detection.score,
    ear,
    noseRatioX,
    noseRatioY,
  };
}

export function captureFaceThumbnail(video: HTMLVideoElement): string {
  const vw = video.videoWidth || 640;
  const vh = video.videoHeight || 480;
  const cropSize = Math.floor(Math.min(vw, vh) * 0.62);
  const sx = Math.floor((vw - cropSize) / 2);
  const sy = Math.floor((vh - cropSize) / 2);

  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (!ctx) return '';
  ctx.translate(64, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(video, sx, Math.max(0, sy), cropSize, cropSize, 0, 0, 64, 64);
  return c.toDataURL('image/jpeg', 0.78);
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Pendaftaran Wajah Lokal (3 sample 128-D ResNet Neural Embeddings)
 */
export async function enrollFaceFromVideo(
  video: HTMLVideoElement,
  nik: string,
  nama: string,
  onProgress?: (stepText: string) => void
): Promise<{ ok: boolean; entry?: LocalEnrolledFace; error?: string }> {
  const faceapi = await ensureNeuralModelsLoaded(onProgress);
  const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.58 });
  const samples: number[][] = [];
  const prompts = [
    'Mengekstrak fitur wajah 128-D tampak depan (1/3)...',
    'Gerakkan wajah sedikit ke kiri/kanan (2/3)...',
    'Finalisasi template ResNet 128-D lokal (3/3)...',
  ];

  for (let i = 0; i < prompts.length; i++) {
    onProgress?.(prompts[i]);
    await wait(450);
    const det = await faceapi
      .detectSingleFace(video, options)
      .withFaceLandmarks(true)
      .withFaceDescriptor();

    if (!det || !det.descriptor) {
      return {
        ok: false,
        error: 'Wajah tidak terdeteksi jelas oleh model neural saat perekaman. Pastikan wajah menghadap kamera.',
      };
    }
    samples.push(Array.from(det.descriptor as Float32Array));
  }

  const entry: LocalEnrolledFace = {
    nik,
    nama,
    samples,
    enrolledAt: new Date().toISOString(),
    thumbnail: captureFaceThumbnail(video),
  };

  saveEnrolledFace(entry);
  return { ok: true, entry };
}

/**
 * Liveness Detection Nyata (68-Landmark Eye Blink EAR + Head Pose Shift) + Pencocokan 1:N ResNet 128-D
 */
export async function runLocalLivenessAndIdentify(
  video: HTMLVideoElement,
  onStage?: (stageText: string) => void
): Promise<LocalIdentifyResult> {
  const db = loadEnrolledFaces();
  if (db.length === 0) {
    return {
      verified: false,
      livenessPassed: false,
      livenessScore: 0,
      confidenceScore: 0,
      errorCode: 'NO_ENROLLED_FACES',
      errorMessage: 'Belum ada wajah neural 128-D yang terdaftar di perangkat ini.',
      hint: 'Daftarkan wajah Anda di panel "Daftarkan / Kelola Wajah Lokal" di bawah.',
    };
  }

  const faceapi = getWindowFaceApi();
  if (!faceapi || !modelsLoaded) {
    return {
      verified: false,
      livenessPassed: false,
      livenessScore: 0,
      confidenceScore: 0,
      errorCode: 'MODEL_NOT_READY',
      errorMessage: 'Model Deep Learning masih dimuat.',
      hint: 'Tunggu beberapa detik hingga status model siap.',
    };
  }

  const fastOpts = new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 });
  const ears: number[] = [];
  const noseXs: number[] = [];
  const noseYs: number[] = [];

  onStage?.('Uji Liveness: kedipkan mata atau anggukkan kepala sedikit...');

  // Tangkap 8 frame landmark cepat (~1.6 detik) untuk mendeteksi kedipan mata asli (EAR) & gerak 3D
  for (let i = 0; i < 8; i++) {
    await wait(190);
    const det = await faceapi.detectSingleFace(video, fastOpts).withFaceLandmarks(true);
    if (det) {
      const m = extractMetricsFromLandmarks(det.detection.box, det.landmarks);
      ears.push(m.ear);
      noseXs.push(m.noseRatioX);
      noseYs.push(m.noseRatioY);
    }
  }

  if (ears.length < 4) {
    return {
      verified: false,
      livenessPassed: false,
      livenessScore: 10,
      confidenceScore: 0,
      errorCode: 'NO_FACE',
      errorMessage: 'Wajah tidak terdeteksi stabil selama proses Liveness.',
      hint: 'Tahan wajah di dalam bingkai oval dengan pencahayaan cukup.',
    };
  }

  const minEar = Math.min(...ears);
  const maxEar = Math.max(...ears);
  const earDelta = maxEar - minEar;
  const yawRange = Math.max(...noseXs) - Math.min(...noseXs);
  const pitchRange = Math.max(...noseYs) - Math.min(...noseYs);

  // Kedipan mata nyata: EAR turun signifikan (>= 0.045) atau sempat tertutup (< 0.235)
  const blinkDetected = earDelta >= 0.045 || minEar < 0.235;
  // Gerakan alami kepala 3D (menghindari foto diam / screenshot layar HP)
  const naturalPoseShift = yawRange >= 0.025 || pitchRange >= 0.025;

  if (!blinkDetected && !naturalPoseShift) {
    return {
      verified: false,
      livenessPassed: false,
      livenessScore: Math.round(Math.min(45, (earDelta * 500) + (yawRange * 400))),
      confidenceScore: 0,
      blinkDetected: false,
      errorCode: 'SPOOF_DETECTED',
      errorMessage: 'Liveness gagal — tidak terdeteksi kedipan mata atau gerakan alami wajah.',
      hint: 'Kedipkan mata 1x atau anggukkan kepala sedikit di depan kamera (foto/layar statis ditolak).',
    };
  }

  const livenessScore = Math.min(
    99,
    Math.max(86, Math.round(86 + (blinkDetected ? 9 : 0) + Math.min(4, (yawRange + pitchRange) * 40)))
  );

  // Ekstrak vektor neural 128-D ResNet-34 untuk pencocokan 1:N
  onStage?.('Mencocokkan embedding wajah 128-D (1:N)...');
  const fullOpts = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.52 });
  const liveDet = await faceapi
    .detectSingleFace(video, fullOpts)
    .withFaceLandmarks(true)
    .withFaceDescriptor();

  if (!liveDet || !liveDet.descriptor) {
    return {
      verified: false,
      livenessPassed: true,
      livenessScore,
      confidenceScore: 0,
      blinkDetected,
      errorCode: 'NO_FACE',
      errorMessage: 'Gagal mengekstrak fitur wajah 128-D. Hadapkan wajah lurus ke kamera.',
      hint: 'Tunggu sesaat dan tatap kamera secara langsung.',
    };
  }

  const liveVec = liveDet.descriptor as Float32Array;
  let bestNik: string | undefined;
  let bestNama: string | undefined;
  let bestDistance = 999;

  for (const person of db) {
    for (const sample of person.samples) {
      const d = faceapi.euclideanDistance(liveVec, sample) as number;
      if (d < bestDistance) {
        bestDistance = d;
        bestNik = person.nik;
        bestNama = person.nama;
      }
    }
  }

  // Konversi Euclidean distance (0.0 = identik, 0.52 = batas cocok, >0.8 = jauh) ke persentase intuitif
  const confidenceScore = Math.max(0, Math.min(99, Math.round((1 - bestDistance / 1.15) * 100)));

  if (!bestNik || bestDistance > EUCLIDEAN_THRESHOLD) {
    return {
      verified: false,
      livenessPassed: true,
      livenessScore,
      confidenceScore,
      distance: Number(bestDistance.toFixed(3)),
      blinkDetected,
      errorCode: 'FACE_NOT_RECOGNIZED',
      errorMessage: `Wajah tidak cocok dengan profil terdaftar (skor ${confidenceScore}%, jarak ${bestDistance.toFixed(2)}).`,
      hint: 'Lepas masker/kacamata gelap, atau daftarkan wajah Anda terlebih dahulu di panel lokal.',
    };
  }

  return {
    verified: true,
    livenessPassed: true,
    livenessScore,
    confidenceScore,
    distance: Number(bestDistance.toFixed(3)),
    blinkDetected,
    matchedNik: bestNik,
    matchedNama: bestNama,
  };
}
