import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatCountdown, formatRupiah } from '@samsat-sultra/shared';
import { COLORS, RADIUS, SHADOW } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { QrCodeView } from '../components/QrCodeView';
import { FadeInItem, LiveDot, ScalePressable } from '../components/Motion';
import { useSession } from '../context/SessionContext';
import { kioskApi } from '../services/api';

export function PaymentScreen() {
  const { activeTransaction, setActiveTransaction, navigate } = useSession();
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [checking, setChecking] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    if (!activeTransaction) return;
    setChecking(true);
    try {
      const res = await kioskApi.getPaymentStatus(activeTransaction.id);
      setActiveTransaction(res.transaction);
      if (res.transaction.status === 'paid') {
        navigate('success');
      } else if (res.transaction.status === 'expired') {
        setStatusMessage('Masa berlaku kode pembayaran berakhir. Silakan buat transaksi ulang.');
      } else {
        setStatusMessage('Menunggu konfirmasi pelunasan dari Bank Sultra...');
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Gagal memeriksa status pembayaran.');
    } finally {
      setChecking(false);
    }
  }, [activeTransaction, navigate, setActiveTransaction]);

  useEffect(() => {
    if (!activeTransaction) return;
    const updateClock = () => {
      const diff = Math.floor((new Date(activeTransaction.expiresAt).getTime() - Date.now()) / 1000);
      setSecondsLeft(Math.max(0, diff));
    };
    updateClock();
    const clockTimer = setInterval(updateClock, 1000);
    const pollTimer = setInterval(checkStatus, 4000);
    return () => {
      clearInterval(clockTimer);
      clearInterval(pollTimer);
    };
  }, [activeTransaction?.id, activeTransaction?.expiresAt, checkStatus]);

  const handleSimulatePaid = async () => {
    if (!activeTransaction) return;
    setSimulating(true);
    try {
      const res = await kioskApi.simulatePaymentPaid(activeTransaction.id);
      setActiveTransaction(res.transaction);
      if (res.transaction.status === 'paid') {
        navigate('success');
      }
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Simulasi gagal.');
    } finally {
      setSimulating(false);
    }
  };

  if (!activeTransaction) return null;
  const isQris = activeTransaction.paymentMethod === 'qris';

  return (
    <View style={styles.root}>
      <HeaderBar showBack onBack={() => navigate('tax_detail')} stepText="Langkah 4 / 4" />
      <ScrollView contentContainerStyle={styles.body}>
        <FadeInItem delay={20} style={styles.summary}>
          <Text style={styles.kicker}>
            {isQris ? 'QRIS BANK SULTRA' : 'VIRTUAL ACCOUNT BANK SULTRA'}
          </Text>
          <Text style={styles.amount}>{formatRupiah(activeTransaction.totalAmount)}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <LiveDot color={COLORS.primary} active />
            <Text style={styles.meta}>
              {activeTransaction.nopol} · Sisa waktu {formatCountdown(secondsLeft)}
            </Text>
          </View>
        </FadeInItem>

        <FadeInItem delay={90} style={styles.payCard}>
          {isQris ? (
            <>
              <QrCodeView value={activeTransaction.qrisPayload || activeTransaction.billingCode} size={215} />
              <Text style={styles.payGuide}>
                Pindai QRIS dengan m-Banking atau e-Wallet. Status pembayaran diperbarui otomatis.
              </Text>
            </>
          ) : (
            <>
              <Text style={styles.vaLabel}>Nomor Virtual Account</Text>
              <Text style={styles.vaNumber}>{activeTransaction.vaNumber}</Text>
              <Text style={styles.payGuide}>
                Transfer melalui Bank Sultra Mobile, ATM, atau BI-FAST (Kode Bank 135) a.n. BAPENDA PROV SULTRA.
              </Text>
            </>
          )}
          <Text style={styles.billing}>Kode Billing: {activeTransaction.billingCode}</Text>
        </FadeInItem>

        {statusMessage && <Text style={styles.statusText}>{statusMessage}</Text>}

        <ScalePressable disabled={checking} style={styles.checkBtn} onPress={checkStatus}>
          {checking ? (
            <ActivityIndicator color={COLORS.navy} />
          ) : (
            <Text style={styles.checkBtnText}>Cek Status Pembayaran</Text>
          )}
        </ScalePressable>

        <ScalePressable disabled={simulating} style={styles.simBtn} onPress={handleSimulatePaid}>
          {simulating ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.simBtnText}>Simulasi Bayar Lunas (MVP)</Text>
          )}
        </ScalePressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 18, gap: 15, paddingBottom: 28 },
  summary: { alignItems: 'center', gap: 5, paddingVertical: 4 },
  kicker: { fontSize: 11, fontWeight: '800', letterSpacing: 0.9, color: COLORS.primary },
  amount: { fontSize: 32, fontWeight: '900', color: COLORS.navy, letterSpacing: -0.5 },
  meta: { fontSize: 13, color: COLORS.slate500, fontWeight: '600' },
  payCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 22,
    alignItems: 'center',
    gap: 14,
    ...SHADOW.card,
  },
  vaLabel: { fontSize: 12.5, fontWeight: '700', color: COLORS.slate500 },
  vaNumber: { fontSize: 25, fontWeight: '900', color: COLORS.navy, letterSpacing: 2 },
  payGuide: { fontSize: 13, color: COLORS.slate500, textAlign: 'center', lineHeight: 19 },
  billing: {
    fontSize: 12,
    color: COLORS.slate700,
    fontFamily: 'monospace',
    backgroundColor: COLORS.slate100,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  statusText: { textAlign: 'center', fontSize: 13, color: COLORS.slate500, fontWeight: '600' },
  checkBtn: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.slate300,
    paddingVertical: 15,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  checkBtnText: { color: COLORS.navy, fontSize: 15, fontWeight: '700' },
  simBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  simBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '800' },
});
