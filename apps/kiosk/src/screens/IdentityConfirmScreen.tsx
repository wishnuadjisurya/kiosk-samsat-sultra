import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SHADOW } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { FadeInItem, ScalePressable, SuccessCheckPop } from '../components/Motion';
import { useSession } from '../context/SessionContext';

/**
 * Langkah konfirmasi identitas (NIK & Nama) setelah verifikasi biometrik berhasil,
 * sebelum menampilkan daftar kendaraan Wajib Pajak.
 */
export function IdentityConfirmScreen() {
  const { taxpayer, vehicles, verifiedMethod, navigate, wipeSessionAndGoHome } = useSession();
  const [showFullNik, setShowFullNik] = useState(false);

  if (!taxpayer) return null;

  const formattedFullNik = taxpayer.nik.replace(/(\d{6})(\d{6})(\d{4})/, '$1 $2 $3');
  const retryRoute = verifiedMethod === 'ektp_fp' ? 'ektp_verify' : 'face_verify';

  return (
    <View style={styles.root}>
      <HeaderBar
        showBack
        onBack={() => navigate(retryRoute)}
        stepText="Konfirmasi Identitas"
      />
      <ScrollView contentContainerStyle={styles.body} showsVerticalScrollIndicator={false}>
        <FadeInItem delay={20} style={styles.heroCard}>
          <SuccessCheckPop />
          <View style={styles.methodPill}>
            <Text style={styles.methodPillText}>
              {verifiedMethod === 'ektp_fp'
                ? 'e-KTP + SIDIK JARI COCOK'
                : 'FACE RECOGNITION 1:N COCOK'}
            </Text>
          </View>
          <Text style={styles.heading}>Apakah Identitas Ini Benar?</Text>
          <Text style={styles.sub}>
            Pastikan NIK dan Nama di bawah ini sesuai dengan identitas Anda sebelum melihat daftar kendaraan.
          </Text>
        </FadeInItem>

        <FadeInItem delay={100} style={styles.detailCard}>
          <View style={styles.field}>
            <Text style={styles.label}>Nama Lengkap</Text>
            <Text style={styles.nameValue}>{taxpayer.nama}</Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.field}>
            <View style={styles.nikHeader}>
              <Text style={styles.label}>Nomor Induk Kependudukan (NIK)</Text>
              <Pressable onPress={() => setShowFullNik((v) => !v)}>
                <Text style={styles.toggleNik}>{showFullNik ? 'Samarkan' : 'Tampilkan'}</Text>
              </Pressable>
            </View>
            <Text style={styles.nikValue}>
              {showFullNik ? formattedFullNik : taxpayer.nikMasked}
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.field}>
            <Text style={styles.label}>Alamat Domisili</Text>
            <Text style={styles.addrValue}>{taxpayer.alamat}</Text>
          </View>

          <View style={styles.summaryStrip}>
            <Text style={styles.summaryText}>
              Ditemukan <Text style={{ fontWeight: '900' }}>{vehicles.length} kendaraan</Text> terdaftar atas NIK ini.
            </Text>
          </View>
        </FadeInItem>

        <FadeInItem delay={170} style={styles.actions}>
          <ScalePressable
            style={styles.primaryBtn}
            onPress={() => navigate('vehicle_list')}
          >
            <Text style={styles.primaryBtnText}>Ya, Benar — Lanjut ke Data Kendaraan →</Text>
          </ScalePressable>

          <ScalePressable
            style={styles.secondaryBtn}
            onPress={() => navigate(retryRoute)}
          >
            <Text style={styles.secondaryBtnText}>Bukan Saya — Pindai Ulang</Text>
          </ScalePressable>

          <Pressable style={styles.cancelLink} onPress={wipeSessionAndGoHome}>
            <Text style={styles.cancelLinkText}>Batalkan & Hapus Sesi</Text>
          </Pressable>
        </FadeInItem>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 18, gap: 14, paddingBottom: 28 },
  heroCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 22,
    alignItems: 'center',
    gap: 8,
    ...SHADOW.card,
  },
  methodPill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  methodPillText: { color: COLORS.primaryDark, fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  heading: { fontSize: 21, fontWeight: '900', color: COLORS.navy, textAlign: 'center', marginTop: 2 },
  sub: { fontSize: 13.5, color: COLORS.slate500, textAlign: 'center', lineHeight: 19 },
  detailCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
    gap: 12,
    ...SHADOW.card,
  },
  field: { gap: 4 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.slate500 },
  nameValue: { fontSize: 20, fontWeight: '900', color: COLORS.navy, letterSpacing: -0.2 },
  nikHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  toggleNik: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  nikValue: { fontSize: 18, fontWeight: '800', color: COLORS.navy, fontFamily: 'monospace', letterSpacing: 1 },
  addrValue: { fontSize: 13.5, color: COLORS.slate700, lineHeight: 19 },
  divider: { height: 1, backgroundColor: COLORS.slate100 },
  summaryStrip: {
    marginTop: 4,
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  summaryText: { fontSize: 13, color: COLORS.primaryDark, fontWeight: '600' },
  actions: { gap: 10, marginTop: 4 },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 17,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  primaryBtnText: { color: COLORS.white, fontSize: 15.5, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.slate300,
    paddingVertical: 15,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  secondaryBtnText: { color: COLORS.navy, fontSize: 14.5, fontWeight: '700' },
  cancelLink: { alignItems: 'center', paddingVertical: 8 },
  cancelLinkText: { fontSize: 13, color: COLORS.slate500, fontWeight: '600' },
});
