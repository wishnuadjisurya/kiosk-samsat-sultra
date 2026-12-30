import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatDateTimeWita, formatRupiah, maskContact } from '@samsat-sultra/shared';
import { COLORS, RADIUS } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { FadeInItem, ScalePressable, SuccessCheckPop } from '../components/Motion';
import { useSession } from '../context/SessionContext';
import { useHardware } from '../hardware/HardwareContext';
import { KIOSK_CONFIG, kioskApi } from '../services/api';

const RATINGS: Array<{ value: 1 | 2 | 3 | 4 | 5; label: string }> = [
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
  { value: 5, label: '5' },
];

export function SuccessScreen() {
  const { activeTransaction, setActiveTransaction, wipeSessionAndGoHome } = useSession();
  const { printTransactionReceipt, isPrinterReady } = useHardware();

  const [printing, setPrinting] = useState(false);
  const [printError, setPrintError] = useState<string | null>(null);
  const [resending, setResending] = useState(false);
  const [ikmSubmitted, setIkmSubmitted] = useState(false);
  const autoPrintedRef = useRef(false);

  const handlePrint = async (isReprint: boolean) => {
    if (!activeTransaction) return;
    setPrinting(true);
    setPrintError(null);
    try {
      const updated = await kioskApi.recordReceiptPrint(activeTransaction.id);
      setActiveTransaction(updated.transaction);
      await printTransactionReceipt(updated.transaction, isReprint);
    } catch (err) {
      setPrintError(err instanceof Error ? err.message : 'Gagal mencetak Bukti Transaksi.');
    } finally {
      setPrinting(false);
    }
  };

  useEffect(() => {
    if (
      activeTransaction &&
      activeTransaction.status === 'paid' &&
      activeTransaction.receiptPrintCount === 0 &&
      isPrinterReady &&
      !autoPrintedRef.current
    ) {
      autoPrintedRef.current = true;
      handlePrint(false);
    }
  }, [activeTransaction?.id]);

  const handleResendEtbpkp = async () => {
    if (!activeTransaction) return;
    setResending(true);
    try {
      const res = await kioskApi.resendEtbpkp(activeTransaction.id);
      setActiveTransaction(res.transaction);
    } finally {
      setResending(false);
    }
  };

  const handleRate = async (rating: 1 | 2 | 3 | 4 | 5) => {
    if (!activeTransaction) return;
    await kioskApi.submitFeedback({
      kioskId: KIOSK_CONFIG.kioskId,
      transactionId: activeTransaction.id,
      rating,
      category: 'ikm_transaksi',
    });
    setIkmSubmitted(true);
  };

  if (!activeTransaction) return null;

  const canReprint = activeTransaction.receiptPrintCount < 2;
  const hasFailedDelivery =
    activeTransaction.waDeliveryStatus === 'failed' ||
    activeTransaction.emailDeliveryStatus === 'failed';

  return (
    <View style={styles.root}>
      <HeaderBar stepText="Transaksi Selesai" />
      <ScrollView contentContainerStyle={styles.body}>
        <FadeInItem delay={20} style={styles.hero}>
          <SuccessCheckPop />
          <Text style={styles.heroTitle}>Pembayaran Lunas</Text>
          <Text style={styles.heroAmount}>{formatRupiah(activeTransaction.totalAmount)}</Text>
          <Text style={styles.heroMeta}>
            {activeTransaction.nopol} · NTPD {activeTransaction.ntpd || '-'}
          </Text>
          <Text style={styles.heroTime}>{formatDateTimeWita(activeTransaction.paidAt)}</Text>
        </FadeInItem>

        <FadeInItem delay={110} style={styles.card}>
          <Text style={styles.cardTitle}>Pengiriman e-TBPKP</Text>
          {activeTransaction.whatsappTarget ? (
            <View style={styles.row}>
              <Text style={styles.rowLabel}>WhatsApp ({maskContact(activeTransaction.whatsappTarget)})</Text>
              <StatusText status={activeTransaction.waDeliveryStatus} />
            </View>
          ) : null}
          {activeTransaction.emailTarget ? (
            <View style={styles.row}>
              <Text style={styles.rowLabel}>Email ({maskContact(activeTransaction.emailTarget)})</Text>
              <StatusText status={activeTransaction.emailDeliveryStatus} />
            </View>
          ) : null}
          {hasFailedDelivery && (
            <Pressable style={styles.retryBtn} onPress={handleResendEtbpkp} disabled={resending}>
              <Text style={styles.retryBtnText}>
                {resending ? 'Mengirim ulang...' : 'Kirim Ulang e-TBPKP'}
              </Text>
            </Pressable>
          )}
        </FadeInItem>

        <FadeInItem delay={170} style={styles.card}>
          <Text style={styles.cardTitle}>Bukti Transaksi Thermal</Text>
          <Text style={styles.meta}>
            Tercetak {activeTransaction.receiptPrintCount}x (batas cetak ulang maks. 1x).
          </Text>
          {printError && <Text style={styles.errText}>{printError}</Text>}
          <Pressable
            disabled={printing || !canReprint}
            style={[styles.printBtn, (!canReprint || printing) && styles.printBtnDisabled]}
            onPress={() => handlePrint(activeTransaction.receiptPrintCount > 0)}
          >
            {printing ? (
              <ActivityIndicator color={COLORS.navy} />
            ) : (
              <Text style={styles.printBtnText}>
                {activeTransaction.receiptPrintCount === 0
                  ? 'Cetak Bukti Transaksi'
                  : canReprint
                  ? 'Cetak Ulang Bukti Transaksi (Sisa 1x)'
                  : 'Batas Cetak Ulang Tercapai'}
              </Text>
            )}
          </Pressable>
        </FadeInItem>

        <FadeInItem delay={230} style={styles.card}>
          <Text style={styles.cardTitle}>Nilai Pengalaman Layanan (1–5)</Text>
          {ikmSubmitted ? (
            <Text style={styles.thanks}>Terima kasih atas penilaian Anda.</Text>
          ) : (
            <View style={styles.rateRow}>
              {RATINGS.map((r) => (
                <Pressable key={r.value} style={styles.rateBtn} onPress={() => handleRate(r.value)}>
                  <Text style={styles.rateNum}>{r.label}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </FadeInItem>

        <FadeInItem delay={290}>
          <ScalePressable style={styles.finishBtn} onPress={wipeSessionAndGoHome}>
            <Text style={styles.finishBtnText}>Selesai & Hapus Data Sesi</Text>
          </ScalePressable>
        </FadeInItem>
      </ScrollView>
    </View>
  );
}

function StatusText({ status }: { status: string }) {
  const ok = status === 'delivered' || status === 'sent';
  const fail = status === 'failed';
  return (
    <Text
      style={{
        fontSize: 12.5,
        fontWeight: '800',
        color: ok ? COLORS.success : fail ? COLORS.danger : COLORS.warning,
      }}
    >
      {ok ? 'Terkirim' : fail ? 'Gagal' : 'Memproses'}
    </Text>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 22, gap: 14 },
  hero: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.slate200,
    gap: 4,
  },
  checkBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  checkMark: { fontSize: 26, fontWeight: '900', color: COLORS.primary },
  heroTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy },
  heroAmount: { fontSize: 28, fontWeight: '900', color: COLORS.primaryDark, marginTop: 2 },
  heroMeta: { fontSize: 13, color: COLORS.slate700, fontWeight: '600', marginTop: 2 },
  heroTime: { fontSize: 12, color: COLORS.slate400 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    gap: 8,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy },
  meta: { fontSize: 13, color: COLORS.slate500 },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.slate100,
  },
  rowLabel: { fontSize: 13.5, color: COLORS.slate700 },
  retryBtn: {
    backgroundColor: COLORS.warningBg,
    paddingVertical: 11,
    borderRadius: RADIUS.sm,
    alignItems: 'center',
  },
  retryBtnText: { color: COLORS.warning, fontWeight: '700', fontSize: 13.5 },
  errText: { color: COLORS.danger, fontSize: 13 },
  printBtn: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.slate300,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  printBtnDisabled: { opacity: 0.5 },
  printBtnText: { color: COLORS.navy, fontSize: 14.5, fontWeight: '700' },
  rateRow: { flexDirection: 'row', gap: 8 },
  rateBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    alignItems: 'center',
  },
  rateNum: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  thanks: { fontSize: 13.5, fontWeight: '700', color: COLORS.primary },
  finishBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 17,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  finishBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '800' },
});
