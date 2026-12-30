import crypto from 'crypto';
import { BiometricVerifyRequest, BiometricVerifyResponse } from '@samsat-sultra/shared';
import { IBiometricAdapter } from './types';
import { bapendaAdapter } from './bapenda.adapter';

/**
 * Adapter Verifikasi Biometrik Terpisah (FR-02):
 * - Jalur A: e-KTP Reader (ISO 14443 + SAM Dukcapil) + Fingerprint Scanner (Match-on-Card)
 * - Jalur B: Face Recognition 1:N + Liveness Detection (otomatis mendeteksi NIK tanpa input NIK!)
 */
export class MockBiometricAdapter implements IBiometricAdapter {
  async verify(request: BiometricVerifyRequest): Promise<BiometricVerifyResponse> {
    if (request.method === 'ektp_fp') {
      const scenario = request.ektpPayload?.scenario || 'match_fajar';

      if (scenario === 'chip_error') {
        return {
          verified: false,
          method: 'ektp_fp',
          errorCode: 'CHIP_READ_ERROR',
          errorMessage: 'Chip e-KTP tidak terbaca sempurna oleh reader.',
          hint: 'Pastikan posisi e-KTP menempel rata pada area NFC Reader (bersudut 25°), lalu coba lagi.',
        };
      }

      if (scenario === 'fp_mismatch') {
        return {
          verified: false,
          method: 'ektp_fp',
          confidenceScore: 34.2,
          errorCode: 'FP_MISMATCH',
          errorMessage: 'Sidik jari tidak cocok dengan data biometrik pada chip e-KTP.',
          hint: 'Bersihkan atau keringkan jari telunjuk/jempol Anda, letakkan penuh di sensor FP, atau gunakan jalur Verifikasi Wajah.',
        };
      }

      const nikMap: Record<string, string> = {
        match_fajar: '7471011205880001',
        match_sari: '7471054809920002',
        match_karim: '7472021503790003',
        match_budi: '7401042107950004',
      };

      const targetNik = request.ektpPayload?.nikFromChip || nikMap[scenario] || '7471011205880001';
      const taxpayer = await bapendaAdapter.getTaxpayerByNik(targetNik);

      if (!taxpayer) {
        return {
          verified: false,
          method: 'ektp_fp',
          errorCode: 'CHIP_READ_ERROR',
          errorMessage: 'NIK pada e-KTP tidak ditemukan pada layanan verifikasi Dukcapil/Bapenda.',
          hint: 'Silakan coba kembali atau hubungi petugas loket Samsat.',
        };
      }

      return {
        verified: true,
        method: 'ektp_fp',
        sessionToken: `sess-ektp-${crypto.randomBytes(12).toString('hex')}`,
        taxpayer,
        confidenceScore: 98.7,
      };
    }

    // Jalur B: Face Recognition 1:N + Liveness Detection (Tanpa Input NIK!)
    const scenario = request.facePayload?.scenario || 'face_fajar';

    if (scenario === 'spoof_photo') {
      return {
        verified: false,
        method: 'face_recognition',
        livenessScore: 12.4,
        errorCode: 'SPOOF_DETECTED',
        errorMessage: 'Terdeteksi pemalsuan wajah (foto cetak / layar HP). Liveness Detection gagal.',
        hint: 'Harap hadapkan wajah asli Anda secara langsung ke kamera KIOSK dan kedipkan mata secara natural.',
      };
    }

    if (scenario === 'face_not_found') {
      return {
        verified: false,
        method: 'face_recognition',
        livenessScore: 95.1,
        confidenceScore: 41.0,
        errorCode: 'FACE_NOT_RECOGNIZED',
        errorMessage: 'Wajah tidak dikenali atau belum terdaftar pada basis data biometrik 1:N.',
        hint: 'Lepas masker/kacamata hitam & pastikan pencahayaan cukup, atau pindah ke jalur e-KTP + Sidik Jari.',
      };
    }

    const faceNikMap: Record<string, string> = {
      face_fajar: '7471011205880001',
      face_sari: '7471054809920002',
      face_karim: '7472021503790003',
      face_budi: '7401042107950004',
    };

    const detectedNik = faceNikMap[scenario] || '7471011205880001';
    const taxpayer = await bapendaAdapter.getTaxpayerByNik(detectedNik);

    if (!taxpayer) {
      return {
        verified: false,
        method: 'face_recognition',
        errorCode: 'FACE_NOT_RECOGNIZED',
        errorMessage: 'Identitas wajah tidak ditemukan pada sistem.',
        hint: 'Silakan gunakan jalur verifikasi e-KTP + Sidik Jari.',
      };
    }

    return {
      verified: true,
      method: 'face_recognition',
      sessionToken: `sess-fr-${crypto.randomBytes(12).toString('hex')}`,
      taxpayer,
      livenessScore: 99.2,
      confidenceScore: 96.8,
    };
  }
}

export const biometricAdapter: IBiometricAdapter = new MockBiometricAdapter();
