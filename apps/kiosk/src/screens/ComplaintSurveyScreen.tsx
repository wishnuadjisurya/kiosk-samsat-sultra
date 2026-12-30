import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { QrCodeView } from '../components/QrCodeView';
import { useSession } from '../context/SessionContext';
import { useHardware } from '../hardware/HardwareContext';
import { KIOSK_CONFIG, kioskApi } from '../services/api';

const RATINGS: Array<{ val: 1 | 2 | 3 | 4 | 5; label: string }> = [
  { val: 1, label: 'Buruk' },
  { val: 2, label: 'Kurang' },
  { val: 3, label: 'Cukup' },
  { val: 4, label: 'Puas' },
  { val: 5, label: 'Sangat Puas' },
];

export function ComplaintSurveyScreen() {
  const { wipeSessionAndGoHome } = useSession();
  const { content } = useHardware();

  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5 | null>(null);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const channels = content?.complaintChannels || {
    whatsappCenter: '+62 811-4090-7400',
    whatsappUrl: 'https://wa.me/6281140907400',
    spanLaporUrl: 'https://www.lapor.go.id',
    portalBapendaUrl: 'https://bapenda.sultraprov.go.id',
  };

  const handleSubmit = async () => {
    if (!rating) return;
    await kioskApi.submitFeedback({
      kioskId: KIOSK_CONFIG.kioskId,
      rating,
      category: comment.trim() ? 'pengaduan' : 'ikm_umum',
      comment: comment.trim() || undefined,
    });
    setSubmitted(true);
  };

  return (
    <View style={styles.root}>
      <HeaderBar showBack onBack={wipeSessionAndGoHome} stepText="Pengaduan & Survei IKM" />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <Text style={styles.title}>Survei Kepuasan Masyarakat</Text>
          <Text style={styles.sub}>Berikan penilaian Anda terhadap layanan KIOSK ini.</Text>

          {submitted ? (
            <View style={styles.thanksBox}>
              <Text style={styles.thanksTitle}>Terima kasih atas masukan Anda.</Text>
              <Text style={styles.thanksText}>
                Penilaian telah tercatat pada Dashboard Bapenda Prov. Sultra.
              </Text>
            </View>
          ) : (
            <>
              <View style={styles.rateRow}>
                {RATINGS.map((r) => (
                  <Pressable
                    key={r.val}
                    style={[styles.rateBtn, rating === r.val && styles.rateActive]}
                    onPress={() => setRating(r.val)}
                  >
                    <Text style={[styles.rateNum, rating === r.val && { color: COLORS.white }]}>
                      {r.val}
                    </Text>
                    <Text style={[styles.rateLabel, rating === r.val && { color: COLORS.white }]}>
                      {r.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <TextInput
                style={styles.input}
                placeholder="Saran atau keluhan singkat (opsional)..."
                value={comment}
                onChangeText={setComment}
                multiline
              />

              <Pressable
                disabled={!rating}
                style={[styles.submitBtn, !rating && { backgroundColor: COLORS.slate300 }]}
                onPress={handleSubmit}
              >
                <Text style={styles.submitBtnText}>Kirim Penilaian</Text>
              </Pressable>
            </>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Kanal Pengaduan Resmi</Text>
          <Text style={styles.sub}>Pindai QR Code dengan kamera ponsel Anda.</Text>

          <View style={styles.qrGrid}>
            <View style={styles.qrItem}>
              <QrCodeView value={channels.whatsappUrl} size={104} />
              <Text style={styles.qrTitle}>WhatsApp Center</Text>
              <Text style={styles.qrDesc}>{channels.whatsappCenter}</Text>
            </View>
            <View style={styles.qrItem}>
              <QrCodeView value={channels.spanLaporUrl} size={104} />
              <Text style={styles.qrTitle}>SP4N-LAPOR</Text>
              <Text style={styles.qrDesc}>lapor.go.id</Text>
            </View>
            <View style={styles.qrItem}>
              <QrCodeView value={channels.portalBapendaUrl} size={104} />
              <Text style={styles.qrTitle}>Portal Bapenda</Text>
              <Text style={styles.qrDesc}>bapenda.sultraprov.go.id</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 20, gap: 16 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    gap: 12,
  },
  title: { fontSize: 17, fontWeight: '800', color: COLORS.navy },
  sub: { fontSize: 13.5, color: COLORS.slate500 },
  rateRow: { flexDirection: 'row', gap: 6 },
  rateBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    alignItems: 'center',
    gap: 2,
  },
  rateActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  rateNum: { fontSize: 17, fontWeight: '800', color: COLORS.navy },
  rateLabel: { fontSize: 10, fontWeight: '600', color: COLORS.slate500, textAlign: 'center' },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.slate300,
    borderRadius: RADIUS.md,
    padding: 12,
    minHeight: 72,
    fontSize: 14,
    color: COLORS.navy,
    textAlignVertical: 'top',
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  submitBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
  thanksBox: {
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    padding: 16,
    gap: 4,
  },
  thanksTitle: { fontSize: 15, fontWeight: '800', color: COLORS.primaryDark },
  thanksText: { fontSize: 13.5, color: COLORS.slate700 },
  qrGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', gap: 12 },
  qrItem: { alignItems: 'center', width: 130, gap: 4 },
  qrTitle: { fontSize: 13, fontWeight: '700', color: COLORS.navy, marginTop: 4 },
  qrDesc: { fontSize: 11, color: COLORS.slate500, textAlign: 'center' },
});
