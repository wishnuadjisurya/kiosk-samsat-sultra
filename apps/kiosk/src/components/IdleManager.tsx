import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { SamsatLogoMark } from './Icons';
import { useSession } from '../context/SessionContext';
import { useHardware } from '../hardware/HardwareContext';
import { KIOSK_CONFIG } from '../services/api';

/**
 * FR-01.2 (Layar Siaga / Screensaver) & FR-01.3 (Idle Timeout 60s + pop-up countdown 15s -> hapus data sesi & reset)
 */
export function IdleManager() {
  const { route, lastActivityTs, touchActivity, wipeSessionAndGoHome } = useSession();
  const { content } = useHardware();

  const [showCountdown, setShowCountdown] = useState(false);
  const [countdownLeft, setCountdownLeft] = useState(KIOSK_CONFIG.idleCountdownSec);
  const [showScreensaver, setShowScreensaver] = useState(false);
  const [bannerIdx, setBannerIdx] = useState(0);

  const banners = content?.banners?.length
    ? content.banners
    : [
        {
          id: 'default-1',
          title: 'Bayar Pajak Kendaraan Tahunan Hanya 2 Menit!',
          subtitle:
            'Cukup tap e-KTP + Sidik Jari atau Verifikasi Wajah tanpa ketik plat nomor. Bayar mudah via QRIS & VA Bank Sultra.',
          highlightBadge: 'ANJUNGAN MANDIRI SAMSAT SULTRA',
          accentColor: COLORS.primary,
          isActive: true,
          displayOrder: 1,
        },
      ];

  useEffect(() => {
    const timer = setInterval(() => {
      const idleSec = Math.floor((Date.now() - lastActivityTs) / 1000);

      // Di halaman transaksi (selain home & admin_kiosk): idle 60s memicu pop-up hitung mundur 15s
      if (route !== 'home' && route !== 'admin_kiosk') {
        setShowScreensaver(false);
        if (idleSec >= KIOSK_CONFIG.idleTimeoutSec) {
          const remaining =
            KIOSK_CONFIG.idleCountdownSec - (idleSec - KIOSK_CONFIG.idleTimeoutSec);
          if (remaining <= 0) {
            setShowCountdown(false);
            wipeSessionAndGoHome();
          } else {
            setShowCountdown(true);
            setCountdownLeft(remaining);
          }
        } else {
          setShowCountdown(false);
        }
      } else if (route === 'home') {
        setShowCountdown(false);
        if (idleSec >= KIOSK_CONFIG.screensaverSec) {
          setShowScreensaver(true);
        } else {
          setShowScreensaver(false);
        }
      } else {
        setShowCountdown(false);
        setShowScreensaver(false);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [lastActivityTs, route, wipeSessionAndGoHome]);

  useEffect(() => {
    if (!showScreensaver || banners.length <= 1) return;
    const rot = setInterval(() => {
      setBannerIdx((prev) => (prev + 1) % banners.length);
    }, 6000);
    return () => clearInterval(rot);
  }, [showScreensaver, banners.length]);

  const activeBanner = banners[bannerIdx % banners.length];

  return (
    <>
      {/* FR-01.3: Modal Hitung Mundur Idle Timeout 15 Detik */}
      <Modal visible={showCountdown} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalBadge}>PERLINDUNGAN PRIVASI SESI (UU PDP)</Text>
            <Text style={styles.modalTitle}>Apakah Anda Masih Melanjutkan?</Text>
            <Text style={styles.modalDesc}>
              Tidak ada aktivitas terdeteksi selama 60 detik. Demi keamanan data pribadi Anda, sesi akan dihapus otomatis dan kembali ke Beranda dalam:
            </Text>
            <View style={styles.countdownCircle}>
              <Text style={styles.countdownNum}>{countdownLeft}</Text>
              <Text style={styles.countdownUnit}>detik</Text>
            </View>
            <View style={styles.modalActions}>
              <Pressable
                style={[styles.btn, styles.btnSecondary]}
                onPress={() => {
                  setShowCountdown(false);
                  wipeSessionAndGoHome();
                }}
              >
                <Text style={styles.btnSecondaryText}>Akhiri Sesi</Text>
              </Pressable>
              <Pressable
                style={[styles.btn, styles.btnPrimary]}
                onPress={() => {
                  setShowCountdown(false);
                  touchActivity();
                }}
              >
                <Text style={styles.btnPrimaryText}>Ya, Lanjutkan</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* FR-01.2: Layar Siaga / Screensaver Banner Publik */}
      <Modal visible={showScreensaver} transparent={false} animationType="fade">
        <Pressable
          style={[styles.screensaver, { backgroundColor: activeBanner.accentColor || COLORS.primaryDark }]}
          onPress={() => {
            setShowScreensaver(false);
            touchActivity();
          }}
        >
          <View style={{ marginBottom: 20 }}>
            <SamsatLogoMark size={78} />
          </View>
          <View style={styles.ssBadge}>
            <Text style={styles.ssBadgeText}>{activeBanner.highlightBadge}</Text>
          </View>
          <Text style={styles.ssTitle}>{activeBanner.title}</Text>
          <Text style={styles.ssSub}>{activeBanner.subtitle}</Text>
          <View style={styles.ssCta}>
            <Text style={styles.ssCtaText}>SENTUH LAYAR UNTUK MULAI LAYANAN</Text>
          </View>
          <Text style={styles.ssFooter}>
            Pemerintah Provinsi Sulawesi Tenggara • Bapenda / Tim Pembina Samsat
          </Text>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    alignItems: 'center',
  },
  modalBadge: {
    color: COLORS.warning,
    backgroundColor: COLORS.warningBg,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    fontSize: 11,
    fontWeight: '800',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.navy,
    textAlign: 'center',
    marginTop: 14,
  },
  modalDesc: {
    fontSize: 15,
    color: COLORS.slate700,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22,
  },
  countdownCircle: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 4,
    borderColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  countdownNum: {
    fontSize: 38,
    fontWeight: '900',
    color: COLORS.danger,
  },
  countdownUnit: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
    marginTop: -4,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
  btn: {
    flex: 1,
    paddingVertical: 15,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  btnPrimary: { backgroundColor: COLORS.primary },
  btnPrimaryText: { color: COLORS.white, fontWeight: '800', fontSize: 16 },
  btnSecondary: { backgroundColor: COLORS.slate100, borderWidth: 1, borderColor: COLORS.slate300 },
  btnSecondaryText: { color: COLORS.navy, fontWeight: '700', fontSize: 15 },
  screensaver: {
    flex: 1,
    padding: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ssBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    marginBottom: 24,
  },
  ssBadgeText: {
    color: COLORS.white,
    fontWeight: '800',
    fontSize: 14,
    letterSpacing: 1,
  },
  ssTitle: {
    color: COLORS.white,
    fontSize: 34,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 44,
  },
  ssSub: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 18,
    textAlign: 'center',
    marginTop: 18,
    lineHeight: 28,
    maxWidth: 480,
  },
  ssCta: {
    marginTop: 48,
    backgroundColor: COLORS.gold,
    paddingHorizontal: 28,
    paddingVertical: 18,
    borderRadius: RADIUS.pill,
  },
  ssCtaText: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  ssFooter: {
    position: 'absolute',
    bottom: 32,
    color: 'rgba(255,255,255,0.8)',
    fontSize: 13,
    fontWeight: '600',
  },
});
