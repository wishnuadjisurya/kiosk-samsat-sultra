import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SHADOW } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { FadeInItem, ScalePressable } from '../components/Motion';
import { FaceScanIcon, IdCardIcon } from '../components/Icons';
import { useSession } from '../context/SessionContext';
import { useHardware } from '../hardware/HardwareContext';

export function BiometricSelectScreen() {
  const { navigate, wipeSessionAndGoHome } = useSession();
  const { isEktpAvailable, isFrAvailable, ektpReaderStatus, fpScannerStatus, frCameraStatus } =
    useHardware();

  return (
    <View style={styles.root}>
      <HeaderBar showBack onBack={wipeSessionAndGoHome} stepText="Langkah 1 / 4" />
      <ScrollView contentContainerStyle={styles.body}>
        <FadeInItem delay={20} style={styles.header}>
          <Text style={styles.heading}>Mau verifikasi pakai apa?</Text>
          <Text style={styles.lead}>
            Pilih salah satu jalur biometrik di bawah ini. Kendaraanmu bakal muncul otomatis tanpa perlu ketik plat nomor.
          </Text>
        </FadeInItem>

        <FadeInItem delay={80}>
          <ScalePressable
            disabled={!isEktpAvailable}
            style={[styles.card, !isEktpAvailable && styles.cardDisabled]}
            onPress={() => navigate('ektp_verify')}
          >
            <View style={[styles.iconBox, { backgroundColor: COLORS.goPayBg, borderColor: '#C4ECF7' }]}>
              <IdCardIcon color={COLORS.goPayBlue} size={32} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.topRow}>
                <Text style={styles.cardTitle}>e-KTP + Sidik Jari</Text>
                <View style={[styles.chip, isEktpAvailable ? styles.chipOk : styles.chipOff]}>
                  <Text style={[styles.chipText, isEktpAvailable ? styles.chipTextOk : styles.chipTextOff]}>
                    {isEktpAvailable ? 'Siap' : 'Gangguan'}
                  </Text>
                </View>
              </View>
              <Text style={styles.cardDesc}>
                Tempel e-KTP asli di reader lalu sentuh sensor sidik jari (Match-on-Card).
              </Text>
              {!isEktpAvailable && (
                <Text style={styles.errNote}>
                  NFC: {ektpReaderStatus} · FP: {fpScannerStatus}. Gunakan Scan Wajah.
                </Text>
              )}
            </View>
          </ScalePressable>
        </FadeInItem>

        <FadeInItem delay={150}>
          <ScalePressable
            disabled={!isFrAvailable}
            style={[styles.card, !isFrAvailable && styles.cardDisabled]}
            onPress={() => navigate('face_verify')}
          >
            <View style={[styles.iconBox, { backgroundColor: COLORS.goPurpleBg, borderColor: '#E9CEF0' }]}>
              <FaceScanIcon color={COLORS.goPurple} size={32} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <View style={styles.topRow}>
                <Text style={styles.cardTitle}>Scan Wajah (1:N)</Text>
                <View style={[styles.chip, isFrAvailable ? styles.chipOk : styles.chipOff]}>
                  <Text style={[styles.chipText, isFrAvailable ? styles.chipTextOk : styles.chipTextOff]}>
                    {isFrAvailable ? 'Tanpa e-KTP' : 'Gangguan'}
                  </Text>
                </View>
              </View>
              <Text style={styles.cardDesc}>
                Hadapkan wajah ke kamera KIOSK. NIK terdeteksi otomatis tanpa ketik angka.
              </Text>
              {!isFrAvailable && (
                <Text style={styles.errNote}>
                  Kamera FR: {frCameraStatus}. Gunakan e-KTP + Sidik Jari.
                </Text>
              )}
            </View>
          </ScalePressable>
        </FadeInItem>

        {!isEktpAvailable && !isFrAvailable && (
          <View style={styles.bothDown}>
            <Text style={styles.bothDownTitle}>Kedua perangkat biometrik sedang pemeliharaan</Text>
            <Text style={styles.bothDownDesc}>
              Silakan menuju loket pelayanan Samsat terdekat untuk bantuan petugas.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 20, gap: 14 },
  header: { gap: 6, marginBottom: 4 },
  heading: { fontSize: 23, fontWeight: '900', color: COLORS.navy, letterSpacing: -0.3 },
  lead: { fontSize: 14, color: COLORS.slate500, lineHeight: 20 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    ...SHADOW.card,
  },
  cardDisabled: { opacity: 0.55 },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  cardTitle: { fontSize: 17.5, fontWeight: '800', color: COLORS.navy },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  chipOk: { backgroundColor: COLORS.primaryLight },
  chipOff: { backgroundColor: COLORS.dangerBg },
  chipText: { fontSize: 11, fontWeight: '800' },
  chipTextOk: { color: COLORS.primaryDark },
  chipTextOff: { color: COLORS.danger },
  cardDesc: { fontSize: 13.5, color: COLORS.slate500, lineHeight: 19 },
  errNote: { fontSize: 12, color: COLORS.danger, fontWeight: '700', marginTop: 2 },
  bothDown: {
    backgroundColor: COLORS.warningBg,
    borderRadius: RADIUS.lg,
    padding: 16,
  },
  bothDownTitle: { fontSize: 14.5, fontWeight: '800', color: COLORS.warning },
  bothDownDesc: { fontSize: 13, color: COLORS.slate700, marginTop: 4 },
});
