import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SHADOW } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { FadeInItem, LiveDot, ScalePressable } from '../components/Motion';
import {
  CarTaxIcon,
  DocumentIcon,
  FaceScanIcon,
  IdCardIcon,
  MapPinIcon,
  StarChatIcon,
} from '../components/Icons';
import { useSession } from '../context/SessionContext';
import { useHardware } from '../hardware/HardwareContext';

export function HomeScreen() {
  const { navigate } = useSession();
  const { isEktpAvailable, isFrAvailable, printerStatus } = useHardware();

  const printerReady = printerStatus === 'normal' || printerStatus === 'near_end';

  const row1 = [
    {
      key: 'bayar',
      label: 'Bayar Pajak',
      bg: COLORS.primaryLight,
      border: '#C6F0CB',
      icon: <CarTaxIcon color={COLORS.primary} size={31} />,
      disabled: false,
      onPress: () => navigate('biometric_select'),
    },
    {
      key: 'ektp',
      label: 'e-KTP + FP',
      bg: COLORS.goPayBg,
      border: '#C4ECF7',
      icon: <IdCardIcon color={COLORS.goPayBlue} size={31} />,
      disabled: !isEktpAvailable,
      onPress: () => navigate('ektp_verify'),
    },
    {
      key: 'wajah',
      label: 'Scan Wajah',
      bg: COLORS.goPurpleBg,
      border: '#E9CEF0',
      icon: <FaceScanIcon color={COLORS.goPurple} size={31} />,
      disabled: !isFrAvailable,
      onPress: () => navigate('face_verify'),
    },
  ];

  const row2 = [
    {
      key: 'syarat',
      label: 'Syarat Berkas',
      bg: COLORS.goOrangeBg,
      border: '#FCDDC4',
      icon: <DocumentIcon color={COLORS.goOrange} size={30} />,
      disabled: false,
      onPress: () => navigate('info_service'),
    },
    {
      key: 'lokasi',
      label: 'Lokasi Samsat',
      bg: '#E6F9EE',
      border: '#BEEFD4',
      icon: <MapPinIcon color="#009E52" size={30} />,
      disabled: false,
      onPress: () => navigate('info_service'),
    },
    {
      key: 'ikm',
      label: 'Aduan & IKM',
      bg: COLORS.goFoodBg,
      border: '#FBCFD5',
      icon: <StarChatIcon color={COLORS.goFoodRed} size={30} />,
      disabled: false,
      onPress: () => navigate('complaint_survey'),
    },
  ];

  return (
    <View style={styles.root}>
      <HeaderBar compactHome />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollWrap}>
        {/* Lengkungan hijau menyatu langsung di dalam ScrollView agar kartu mengambang tidak terpotong */}
        <View style={styles.greenArc} />

        <View style={styles.content}>
          {/* Floating GoPay-Style Status & Quick CTA Bar */}
          <FadeInItem delay={20} style={styles.floatingBar}>
            <View style={styles.floatingLeft}>
              <View style={styles.floatingTopRow}>
                <View style={styles.kioskBadge}>
                  <Text style={styles.kioskBadgeText}>KIOSK</Text>
                </View>
                <Text style={styles.floatingTitle}>Siap Melayani</Text>
              </View>
              <View style={styles.floatingMetaRow}>
                <LiveDot color={printerReady ? COLORS.primary : COLORS.danger} active={printerReady} />
                <Text style={styles.floatingSub} numberOfLines={1}>
                  {printerReady ? 'Printer 80mm Siap' : 'Printer Gangguan'} · QRIS & VA
                </Text>
              </View>
            </View>
            <ScalePressable
              style={styles.floatingCta}
              onPress={() => navigate('biometric_select')}
            >
              <Text style={styles.floatingCtaText}>Bayar →</Text>
            </ScalePressable>
          </FadeInItem>

          {/* 2x3 Gojek Squircle Grid (rata sempurna!) */}
          <FadeInItem delay={80} style={styles.gridCard}>
            <Text style={styles.sectionTitle}>Layanan Cepat</Text>
            <View style={styles.gridRows}>
              {[row1, row2].map((row, rIdx) => (
                <View key={rIdx} style={styles.gridRow}>
                  {row.map((item) => (
                    <View key={item.key} style={styles.gridCell}>
                      <ScalePressable
                        disabled={item.disabled}
                        style={[styles.gridBtn, item.disabled && { opacity: 0.4 }]}
                        onPress={item.onPress}
                      >
                        <View style={[styles.squircle, { backgroundColor: item.bg, borderColor: item.border }]}>
                          {item.icon}
                        </View>
                        <Text style={styles.gridLabel} numberOfLines={1}>
                          {item.label}
                        </Text>
                        {item.disabled && <Text style={styles.offMini}>Gangguan</Text>}
                      </ScalePressable>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          </FadeInItem>

          {/* Highlight Card */}
          <FadeInItem delay={140}>
            <ScalePressable
              style={styles.bannerCard}
              onPress={() => navigate('biometric_select')}
            >
              <View style={styles.bannerPill}>
                <Text style={styles.bannerPillText}>TANPA INPUT PLAT NOMOR</Text>
              </View>
              <Text style={styles.bannerTitle}>Bayar pajak tahunan gak pakai antre!</Text>
              <Text style={styles.bannerDesc}>
                Tempel e-KTP + sidik jari atau scan wajah, seluruh kendaraanmu langsung muncul otomatis.
              </Text>
              <View style={styles.bannerCta}>
                <Text style={styles.bannerCtaText}>Mulai sekarang →</Text>
              </View>
            </ScalePressable>
          </FadeInItem>

          {/* Compact Privacy & e-TBPKP Strip */}
          <FadeInItem delay={200} style={styles.infoCard}>
            <View style={styles.infoIcon}>
              <Text style={styles.infoIconText}>e</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoTitle}>e-TBPKP resmi langsung ke WA & Email</Text>
              <Text style={styles.infoDesc}>
                Privasi aman (UU PDP): data sesi dihapus otomatis setelah selesai atau 60 detik idle.
              </Text>
            </View>
          </FadeInItem>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  scrollWrap: { paddingBottom: 28 },
  greenArc: {
    height: 44,
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  content: {
    paddingHorizontal: 18,
    marginTop: -32,
    gap: 14,
  },
  floatingBar: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    ...SHADOW.floating,
  },
  floatingLeft: { flex: 1, gap: 4 },
  floatingTopRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  kioskBadge: {
    backgroundColor: COLORS.goPayBg,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  kioskBadgeText: { color: COLORS.goPayBlue, fontSize: 10, fontWeight: '900', letterSpacing: 0.4 },
  floatingTitle: { fontSize: 15.5, fontWeight: '800', color: COLORS.navy },
  floatingMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  floatingSub: { fontSize: 12, color: COLORS.slate500, fontWeight: '600', flex: 1 },
  floatingCta: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
  },
  floatingCtaText: { color: COLORS.white, fontSize: 13.5, fontWeight: '800' },
  gridCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    paddingVertical: 18,
    paddingHorizontal: 14,
    gap: 14,
    ...SHADOW.card,
  },
  sectionTitle: { fontSize: 15.5, fontWeight: '800', color: COLORS.navy, paddingHorizontal: 4 },
  gridRows: { gap: 16 },
  gridRow: { flexDirection: 'row', justifyContent: 'space-between' },
  gridCell: { flex: 1, alignItems: 'center' },
  gridBtn: { alignItems: 'center', gap: 7, width: '100%' },
  squircle: {
    width: 60,
    height: 60,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gridLabel: { fontSize: 12, fontWeight: '700', color: COLORS.navy, textAlign: 'center' },
  offMini: { fontSize: 10, fontWeight: '700', color: COLORS.danger, marginTop: -4 },
  bannerCard: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xl,
    padding: 20,
    gap: 8,
    ...SHADOW.card,
  },
  bannerPill: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
  },
  bannerPillText: { color: COLORS.white, fontSize: 10, fontWeight: '800', letterSpacing: 0.6 },
  bannerTitle: { color: COLORS.white, fontSize: 19, fontWeight: '900', lineHeight: 25 },
  bannerDesc: { color: 'rgba(255,255,255,0.9)', fontSize: 13, lineHeight: 19 },
  bannerCta: {
    alignSelf: 'flex-start',
    marginTop: 4,
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  bannerCtaText: { color: COLORS.primaryDark, fontSize: 13, fontWeight: '800' },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 15,
    ...SHADOW.card,
  },
  infoIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: COLORS.goPayBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoIconText: { fontSize: 18, fontWeight: '900', color: COLORS.goPayBlue },
  infoTitle: { fontSize: 13.5, fontWeight: '800', color: COLORS.navy },
  infoDesc: { fontSize: 12, color: COLORS.slate500, marginTop: 2, lineHeight: 17 },
});
