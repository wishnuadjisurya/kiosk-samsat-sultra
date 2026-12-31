import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SHADOW } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { FadeInItem, LiveDot, ScalePressable } from '../components/Motion';
import {
  CarTaxIcon,
  DocumentIcon,
  StarChatIcon,
} from '../components/Icons';
import { useSession } from '../context/SessionContext';
import { useHardware } from '../hardware/HardwareContext';

export function HomeScreen() {
  const { navigate } = useSession();
  const { printerStatus } = useHardware();

  const printerReady = printerStatus === 'normal' || printerStatus === 'near_end';

  const secondaryMenus = [
    {
      key: 'info',
      label: 'Info & Lokasi',
      desc: 'Syarat berkas & Samsat Keliling',
      bg: COLORS.goOrangeBg,
      border: '#FCDDC4',
      icon: <DocumentIcon color={COLORS.goOrange} size={26} />,
      onPress: () => navigate('info_service'),
    },
    {
      key: 'ikm',
      label: 'Aduan & IKM',
      desc: 'Survei layanan & pengaduan',
      bg: COLORS.goFoodBg,
      border: '#FBCFD5',
      icon: <StarChatIcon color={COLORS.goFoodRed} size={26} />,
      onPress: () => navigate('complaint_survey'),
    },
  ];

  return (
    <View style={styles.root}>
      <HeaderBar compactHome />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollWrap}>
        {/* Lengkungan hijau menyatu langsung di dalam ScrollView */}
        <View style={styles.greenArc} />

        <View style={styles.content}>
          {/* Floating Compact Readiness Strip (3 indikator rapi, tidak dobel dengan Online header) */}
          <FadeInItem delay={20} style={styles.readinessBar}>
            <View style={styles.readinessItem}>
              <LiveDot color={printerReady ? COLORS.primary : COLORS.danger} active={printerReady} />
              <Text style={styles.readinessText} numberOfLines={1}>
                {printerReady ? 'Printer 80mm' : 'Cek Printer'}
              </Text>
            </View>
            <View style={styles.readinessSep} />
            <View style={styles.readinessItem}>
              <View style={[styles.miniDot, { backgroundColor: COLORS.goPayBlue }]} />
              <Text style={styles.readinessText} numberOfLines={1}>QRIS &amp; VA</Text>
            </View>
            <View style={styles.readinessSep} />
            <View style={styles.readinessItem}>
              <View style={[styles.miniDot, { backgroundColor: COLORS.primary }]} />
              <Text style={styles.readinessText} numberOfLines={1}>e-TBPKP</Text>
            </View>
          </FadeInItem>

          {/* Menu Utama #1: Hero Card Bayar Pajak Tahunan */}
          <FadeInItem delay={70}>
            <ScalePressable
              style={styles.heroCard}
              onPress={() => navigate('biometric_select')}
            >
              <View style={styles.heroTopRow}>
                <View style={styles.heroPill}>
                  <Text style={styles.heroPillText}>LAYANAN UTAMA · TANPA INPUT PLAT</Text>
                </View>
                <View style={styles.heroIconWrap}>
                  <CarTaxIcon color={COLORS.white} size={26} />
                </View>
              </View>

              <View style={styles.heroTextGroup}>
                <Text style={styles.heroTitle}>Bayar Pajak Kendaraan Tahunan</Text>
                <Text style={styles.heroDesc}>
                  Tempel e-KTP + sidik jari atau scan wajah — seluruh kendaraan terdaftar langsung tampil otomatis.
                </Text>
              </View>

              {/* Mini 3-step visual flow */}
              <View style={styles.stepStrip}>
                <View style={styles.stepChip}>
                  <Text style={styles.stepNum}>1</Text>
                  <Text style={styles.stepLabel}>Verifikasi</Text>
                </View>
                <Text style={styles.stepArrow}>›</Text>
                <View style={styles.stepChip}>
                  <Text style={styles.stepNum}>2</Text>
                  <Text style={styles.stepLabel}>Pilih Unit</Text>
                </View>
                <Text style={styles.stepArrow}>›</Text>
                <View style={styles.stepChip}>
                  <Text style={styles.stepNum}>3</Text>
                  <Text style={styles.stepLabel}>Bayar &amp; Lunas</Text>
                </View>
              </View>

              <View style={styles.heroCta}>
                <Text style={styles.heroCtaText}>Mulai Bayar Pajak</Text>
                <Text style={styles.heroCtaArrow}>→</Text>
              </View>
            </ScalePressable>
          </FadeInItem>

          {/* Menu Layanan Lainnya (#2 Info & Lokasi, #3 Aduan & IKM) */}
          <FadeInItem delay={130} style={styles.sectionWrap}>
            <Text style={styles.sectionTitle}>Layanan Lainnya</Text>
            <View style={styles.menuRow}>
              {secondaryMenus.map((item) => (
                <ScalePressable
                  key={item.key}
                  style={styles.menuTile}
                  onPress={item.onPress}
                >
                  <View style={styles.menuTileTop}>
                    <View style={[styles.squircle, { backgroundColor: item.bg, borderColor: item.border }]}>
                      {item.icon}
                    </View>
                    <Text style={styles.tileChevron}>›</Text>
                  </View>
                  <View style={styles.menuTileText}>
                    <Text style={styles.menuLabel} numberOfLines={1}>{item.label}</Text>
                    <Text style={styles.menuDesc} numberOfLines={2}>{item.desc}</Text>
                  </View>
                </ScalePressable>
              ))}
            </View>
          </FadeInItem>

          {/* Compact Privacy & e-TBPKP Footer Card */}
          <FadeInItem delay={190} style={styles.privacyCard}>
            <View style={styles.privacyBadge}>
              <Text style={styles.privacyBadgeText}>UU PDP</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.privacyTitle}>e-TBPKP Otomatis &amp; Privasi Terjaga</Text>
              <Text style={styles.privacyDesc}>
                Bukti resmi dikirim ke Email/WA. Seluruh data sesi terhapus otomatis setelah selesai atau 60 detik idle.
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
  scrollWrap: { paddingBottom: 24 },
  greenArc: {
    height: 36,
    backgroundColor: COLORS.primary,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  content: {
    paddingHorizontal: 18,
    marginTop: -24,
    gap: 16,
  },
  readinessBar: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...SHADOW.floating,
  },
  readinessItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  miniDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  readinessText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.navy,
  },
  readinessSep: {
    width: 1,
    height: 18,
    backgroundColor: COLORS.slate200,
  },
  heroCard: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.xl,
    padding: 20,
    gap: 14,
    ...SHADOW.floating,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  heroPillText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  heroIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTextGroup: {
    gap: 6,
  },
  heroTitle: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '900',
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  heroDesc: {
    color: 'rgba(255,255,255,0.92)',
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  stepStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.14)',
    borderRadius: RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  stepChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  stepNum: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.white,
    color: COLORS.primaryDark,
    fontSize: 10.5,
    fontWeight: '900',
    textAlign: 'center',
    lineHeight: 18,
    overflow: 'hidden',
  },
  stepLabel: {
    color: COLORS.white,
    fontSize: 11.5,
    fontWeight: '700',
  },
  stepArrow: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 15,
    fontWeight: '700',
  },
  heroCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    paddingVertical: 14,
    borderRadius: RADIUS.pill,
  },
  heroCtaText: {
    color: COLORS.primaryDark,
    fontSize: 15,
    fontWeight: '900',
  },
  heroCtaArrow: {
    color: COLORS.primaryDark,
    fontSize: 16,
    fontWeight: '900',
  },
  sectionWrap: {
    gap: 10,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.navy,
    paddingHorizontal: 2,
  },
  menuRow: {
    flexDirection: 'row',
    gap: 12,
  },
  menuTile: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 16,
    gap: 12,
    ...SHADOW.card,
  },
  menuTileTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  squircle: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileChevron: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.slate300,
    lineHeight: 24,
  },
  menuTileText: {
    gap: 3,
  },
  menuLabel: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.navy,
  },
  menuDesc: {
    fontSize: 12,
    color: COLORS.slate500,
    lineHeight: 16.5,
  },
  privacyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.slate200,
  },
  privacyBadge: {
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  privacyBadgeText: {
    fontSize: 10.5,
    fontWeight: '900',
    color: COLORS.primaryDark,
    letterSpacing: 0.4,
  },
  privacyTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.navy,
  },
  privacyDesc: {
    fontSize: 11.5,
    color: COLORS.slate500,
    marginTop: 2,
    lineHeight: 16.5,
  },
});
