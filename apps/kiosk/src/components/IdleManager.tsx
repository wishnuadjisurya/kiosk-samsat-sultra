import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { SamsatLogoMark } from './Icons';
import { useSession } from '../context/SessionContext';
import { useHardware } from '../hardware/HardwareContext';
import { KIOSK_CONFIG } from '../services/api';

const USE_NATIVE = Platform.OS !== 'web';

/**
 * FR-01.2 (Layar Siaga / Screensaver Gambar Poster 1080×1920 & Fallback Teks)
 * & FR-01.3 (Idle Timeout 60s + pop-up hitung mundur 15s -> hapus data sesi & reset)
 */
export function IdleManager() {
  const {
    route,
    lastActivityTs,
    screensaverPreviewNonce,
    touchActivity,
    wipeSessionAndGoHome,
  } = useSession();
  const { content, syncContent } = useHardware();

  const [showCountdown, setShowCountdown] = useState(false);
  const [countdownLeft, setCountdownLeft] = useState(KIOSK_CONFIG.idleCountdownSec);
  const [showScreensaver, setShowScreensaver] = useState(false);
  const [bannerIdx, setBannerIdx] = useState(0);

  const slideOpacity = useRef(new Animated.Value(1)).current;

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
          imageUrl: undefined,
          isActive: true,
          displayOrder: 1,
        },
      ];

  // Memungkinkan pratinjau screensaver 1-klik dari Menu Admin KIOSK
  useEffect(() => {
    if (screensaverPreviewNonce > 0) {
      syncContent();
      setBannerIdx(0);
      setShowScreensaver(true);
    }
  }, [screensaverPreviewNonce, syncContent]);

  useEffect(() => {
    const timer = setInterval(() => {
      const idleSec = Math.floor((Date.now() - lastActivityTs) / 1000);

      if (route !== 'home' && route !== 'admin_kiosk') {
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
        }
      } else {
        setShowCountdown(false);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [lastActivityTs, route, wipeSessionAndGoHome]);

  // Rotasi slide halus setiap 6 detik
  useEffect(() => {
    if (!showScreensaver || banners.length <= 1) return;
    const rot = setInterval(() => {
      Animated.timing(slideOpacity, {
        toValue: 0.25,
        duration: 240,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE,
      }).start(() => {
        setBannerIdx((prev) => (prev + 1) % banners.length);
        Animated.timing(slideOpacity, {
          toValue: 1,
          duration: 380,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE,
        }).start();
      });
    }, 6000);
    return () => clearInterval(rot);
  }, [showScreensaver, banners.length, slideOpacity]);

  const activeBanner = banners[bannerIdx % banners.length];
  const resolvedImageUrl = activeBanner.imageUrl
    ? activeBanner.imageUrl.startsWith('http')
      ? activeBanner.imageUrl
      : `${KIOSK_CONFIG.apiBaseUrl}${activeBanner.imageUrl}`
    : null;

  return (
    <>
      {/* FR-01.3: Modal Hitung Mundur Idle Timeout 15 Detik */}
      <Modal visible={showCountdown} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalBadge}>PERLINDUNGAN PRIVASI SESI (UU PDP)</Text>
            <Text style={styles.modalTitle}>Apakah Anda Masih Melanjutkan?</Text>
            <Text style={styles.modalDesc}>
              Tidak ada aktivitas selama 60 detik. Demi keamanan data pribadi Anda, sesi akan dihapus otomatis dalam:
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

      {/* FR-01.2: Layar Siaga / Screensaver Gambar Poster Fullscreen (1080x1920) */}
      <Modal visible={showScreensaver} transparent={false} animationType="fade">
        <Pressable
          style={styles.ssOuter}
          onPress={() => {
            setShowScreensaver(false);
            touchActivity();
          }}
        >
          <View style={styles.ssViewport}>
            {resolvedImageUrl ? (
              <Animated.View style={[styles.ssImageStage, { opacity: slideOpacity }]}>
                <Image
                  source={{ uri: resolvedImageUrl }}
                  style={styles.ssFullImage}
                  resizeMode="cover"
                />
                <View style={styles.ssBottomOverlay}>
                  {banners.length > 1 && (
                    <View style={styles.dotsRow}>
                      {banners.map((b, i) => (
                        <View
                          key={b.id}
                          style={[
                            styles.dot,
                            i === bannerIdx % banners.length && styles.dotActive,
                          ]}
                        />
                      ))}
                    </View>
                  )}
                  <View style={styles.ssCta}>
                    <Text style={styles.ssCtaText}>SENTUH LAYAR UNTUK MULAI LAYANAN</Text>
                  </View>
                </View>
              </Animated.View>
            ) : (
              <Animated.View
                style={[
                  styles.screensaver,
                  {
                    backgroundColor: activeBanner.accentColor || COLORS.primary,
                    opacity: slideOpacity,
                  },
                ]}
              >
                <View style={{ marginBottom: 20 }}>
                  <SamsatLogoMark size={78} />
                </View>
                <View style={styles.ssBadge}>
                  <Text style={styles.ssBadgeText}>{activeBanner.highlightBadge}</Text>
                </View>
                <Text style={styles.ssTitle}>{activeBanner.title}</Text>
                <Text style={styles.ssSub}>{activeBanner.subtitle}</Text>

                {banners.length > 1 && (
                  <View style={[styles.dotsRow, { marginTop: 28 }]}>
                    {banners.map((b, i) => (
                      <View
                        key={b.id}
                        style={[
                          styles.dot,
                          i === bannerIdx % banners.length && styles.dotActive,
                        ]}
                      />
                    ))}
                  </View>
                )}

                <View style={[styles.ssCta, { marginTop: 32 }]}>
                  <Text style={styles.ssCtaText}>SENTUH LAYAR UNTUK MULAI LAYANAN</Text>
                </View>
                <Text style={styles.ssFooter}>
                  Pemerintah Provinsi Sulawesi Tenggara · Bapenda / Tim Pembina Samsat
                </Text>
              </Animated.View>
            )}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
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
    fontSize: 21,
    fontWeight: '900',
    color: COLORS.navy,
    textAlign: 'center',
    marginTop: 14,
  },
  modalDesc: {
    fontSize: 14.5,
    color: COLORS.slate700,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 21,
  },
  countdownCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.dangerBg,
    borderWidth: 3,
    borderColor: COLORS.danger,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 20,
  },
  countdownNum: { fontSize: 36, fontWeight: '900', color: COLORS.danger },
  countdownUnit: { fontSize: 12, fontWeight: '700', color: COLORS.danger, marginTop: -4 },
  modalActions: { flexDirection: 'row', gap: 10, width: '100%' },
  btn: { flex: 1, paddingVertical: 14, borderRadius: RADIUS.pill, alignItems: 'center' },
  btnPrimary: { backgroundColor: COLORS.primary },
  btnPrimaryText: { color: COLORS.white, fontWeight: '800', fontSize: 15 },
  btnSecondary: { backgroundColor: COLORS.slate100 },
  btnSecondaryText: { color: COLORS.navy, fontWeight: '700', fontSize: 14.5 },
  ssOuter: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#0F172A' : '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ssViewport: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 440 : undefined,
    maxHeight: Platform.OS === 'web' ? 840 : undefined,
    borderRadius: Platform.OS === 'web' ? 28 : 0,
    overflow: 'hidden',
  },
  ssImageStage: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#000000',
  },
  ssFullImage: {
    width: '100%',
    height: '100%',
  },
  ssBottomOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 32,
    paddingBottom: 34,
    paddingHorizontal: 20,
    alignItems: 'center',
    gap: 16,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  screensaver: {
    flex: 1,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ssBadge: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    marginBottom: 18,
  },
  ssBadgeText: { color: COLORS.white, fontWeight: '800', fontSize: 12.5, letterSpacing: 0.9 },
  ssTitle: {
    color: COLORS.white,
    fontSize: 28,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 36,
  },
  ssSub: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 15.5,
    textAlign: 'center',
    marginTop: 14,
    lineHeight: 23,
  },
  dotsRow: { flexDirection: 'row', gap: 7, alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotActive: { width: 22, backgroundColor: COLORS.white },
  ssCta: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 15,
    borderRadius: RADIUS.pill,
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  ssCtaText: { color: COLORS.white, fontSize: 14, fontWeight: '900', letterSpacing: 0.5 },
  ssFooter: {
    position: 'absolute',
    bottom: 24,
    color: 'rgba(255,255,255,0.8)',
    fontSize: 11.5,
    fontWeight: '600',
    textAlign: 'center',
  },
});
