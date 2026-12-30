import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  PaymentMethod,
  formatDateId,
  formatRupiah,
  isValidEmail,
  isValidIndonesianWhatsapp,
} from '@samsat-sultra/shared';
import { COLORS, RADIUS, SHADOW } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { BankIcon, QrisIcon } from '../components/Icons';
import { ScalePressable } from '../components/Motion';
import { useSession } from '../context/SessionContext';
import { KIOSK_CONFIG, kioskApi } from '../services/api';

export function TaxDetailScreen() {
  const {
    taxpayer,
    sessionToken,
    selectedVehicle,
    contactWhatsapp,
    contactEmail,
    setContacts,
    setActiveTransaction,
    navigate,
  } = useSession();

  const [wa, setWa] = useState(contactWhatsapp);
  const [email, setEmail] = useState(contactEmail);
  const [contactConfirmed, setContactConfirmed] = useState(Boolean(contactWhatsapp || contactEmail));
  const [method, setMethod] = useState<PaymentMethod>('qris');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!selectedVehicle || !selectedVehicle.tagihan || !taxpayer || !sessionToken) {
    return null;
  }

  const t = selectedVehicle.tagihan;
  const adminFee = method === 'va_bank_sultra' ? 2500 : 0;
  const grandTotal = t.totalTagihan + adminFee;

  const handleProceedPayment = async () => {
    setError(null);
    const trimmedWa = wa.trim();
    const trimmedEmail = email.trim();

    if (!trimmedWa && !trimmedEmail) {
      setError('Isi minimal salah satu kontak (WhatsApp atau Email) untuk pengiriman e-TBPKP.');
      return;
    }
    if (trimmedWa && !isValidIndonesianWhatsapp(trimmedWa)) {
      setError('Format nomor WhatsApp tidak valid (contoh: 0812xxxxxxxx).');
      return;
    }
    if (trimmedEmail && !isValidEmail(trimmedEmail)) {
      setError('Format alamat Email tidak valid.');
      return;
    }
    if (!contactConfirmed) {
      setError('Mohon centang persetujuan tagihan & konfirmasi kebenaran kontak e-TBPKP.');
      return;
    }

    setSubmitting(true);
    try {
      setContacts(trimmedWa, trimmedEmail);
      const res = await kioskApi.createPayment({
        kioskId: KIOSK_CONFIG.kioskId,
        sessionToken,
        nik: taxpayer.nik,
        namaWajibPajak: taxpayer.nama,
        vehicleId: selectedVehicle.id,
        nopol: selectedVehicle.nopol,
        paymentMethod: method,
        whatsapp: trimmedWa || undefined,
        email: trimmedEmail || undefined,
      });
      setActiveTransaction(res.transaction);
      navigate('payment');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat tagihan pembayaran.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.root}>
      <HeaderBar showBack onBack={() => navigate('vehicle_list')} stepText="Langkah 3 / 4" />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.card}>
          <Text style={styles.plate}>{selectedVehicle.nopol}</Text>
          <Text style={styles.model}>
            {selectedVehicle.merk} {selectedVehicle.tipe} ({selectedVehicle.tahunPembuatan})
          </Text>
          <Text style={styles.meta}>
            Masa pajak {formatDateId(t.masaPajakMulai)} – {formatDateId(t.masaPajakAkhir)}
          </Text>

          <View style={styles.divider} />

          <Row label="Pokok PKB" value={formatRupiah(t.pokokPkb ?? 0)} />
          <Row label="Opsen PKB (UU HKPD)" value={formatRupiah(t.opsenPkb ?? 0)} />
          <Row label="SWDKLLJ (Jasa Raharja)" value={formatRupiah(t.swdkllj ?? 0)} />
          <Row label="Denda PKB" value={formatRupiah(t.dendaPkb ?? 0)} />
          <Row label="Denda SWDKLLJ" value={formatRupiah(t.dendaSwdkllj ?? 0)} />
          <Row label="Biaya Admin" value={formatRupiah(adminFee ?? 0)} />

          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total Tagihan</Text>
            <Text style={styles.totalVal}>{formatRupiah(grandTotal)}</Text>
          </View>
          <Text style={styles.note}>
            Tagihan tidak dicetak di KIOSK. e-TBPKP dikirim otomatis setelah lunas.
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Kontak Pengiriman e-TBPKP</Text>
          <Text style={styles.meta}>Wajib isi minimal salah satu (WhatsApp atau Email).</Text>

          <Text style={styles.inputLabel}>WhatsApp</Text>
          <TextInput
            style={styles.input}
            value={wa}
            onChangeText={setWa}
            placeholder="0812xxxxxxxx"
            keyboardType="phone-pad"
          />

          <Text style={styles.inputLabel}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="nama@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Pressable style={styles.checkRow} onPress={() => setContactConfirmed((c) => !c)}>
            <View style={[styles.checkbox, contactConfirmed && styles.checkboxChecked]}>
              {contactConfirmed && <Text style={styles.checkmark}>✓</Text>}
            </View>
            <Text style={styles.checkText}>
              Saya menyetujui rincian tagihan dan kontak pengiriman e-TBPKP di atas.
            </Text>
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Metode Pembayaran</Text>
          <View style={styles.methodRow}>
            <Pressable
              style={[styles.methodBtn, method === 'qris' && styles.methodActive]}
              onPress={() => setMethod('qris')}
            >
              <View style={[styles.methodIconBox, { backgroundColor: COLORS.goPayBg, borderColor: '#C4ECF7' }]}>
                <QrisIcon color={COLORS.goPayBlue} size={26} />
              </View>
              <Text style={[styles.methodTitle, method === 'qris' && { color: COLORS.primaryDark }]}>
                QRIS Bank Sultra
              </Text>
              <Text style={styles.methodSub}>m-Banking & e-Wallet · Admin Rp 0</Text>
            </Pressable>
            <Pressable
              style={[styles.methodBtn, method === 'va_bank_sultra' && styles.methodActive]}
              onPress={() => setMethod('va_bank_sultra')}
            >
              <View style={[styles.methodIconBox, { backgroundColor: COLORS.primaryLight, borderColor: '#C6F0CB' }]}>
                <BankIcon color={COLORS.primary} size={26} />
              </View>
              <Text
                style={[styles.methodTitle, method === 'va_bank_sultra' && { color: COLORS.primaryDark }]}
              >
                Virtual Account
              </Text>
              <Text style={styles.methodSub}>Bank Sultra / Transfer · +Rp 2.500</Text>
            </Pressable>
          </View>
        </View>

        {error && (
          <View style={styles.errBox}>
            <Text style={styles.errText}>{error}</Text>
          </View>
        )}

        <ScalePressable
          disabled={submitting}
          style={styles.payBtn}
          onPress={handleProceedPayment}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.payBtnText}>Bayar {formatRupiah(grandTotal)} →</Text>
          )}
        </ScalePressable>
      </ScrollView>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowVal}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 18, gap: 14 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    gap: 8,
    ...SHADOW.card,
  },
  plate: { fontSize: 20, fontWeight: '900', color: COLORS.navy, letterSpacing: 0.6 },
  model: { fontSize: 15, fontWeight: '700', color: COLORS.slate700 },
  meta: { fontSize: 13, color: COLORS.slate500 },
  divider: { height: 1, backgroundColor: COLORS.slate100, marginVertical: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
  rowLabel: { fontSize: 14, color: COLORS.slate500 },
  rowVal: { fontSize: 14, fontWeight: '700', color: COLORS.navy },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.slate200,
    paddingTop: 12,
    marginTop: 6,
  },
  totalLabel: { fontSize: 15, fontWeight: '700', color: COLORS.navy },
  totalVal: { fontSize: 22, fontWeight: '900', color: COLORS.primaryDark },
  note: { fontSize: 12, color: COLORS.slate500, marginTop: 4 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy },
  inputLabel: { fontSize: 12.5, fontWeight: '700', color: COLORS.slate700, marginTop: 6 },
  input: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.slate300,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15.5,
    color: COLORS.navy,
  },
  checkRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, marginTop: 10 },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: { backgroundColor: COLORS.primary },
  checkmark: { color: COLORS.white, fontWeight: '800', fontSize: 13 },
  checkText: { flex: 1, fontSize: 13.5, color: COLORS.slate700, lineHeight: 19 },
  methodRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  methodBtn: {
    flex: 1,
    padding: 14,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    backgroundColor: COLORS.bg,
    gap: 4,
  },
  methodActive: { borderColor: COLORS.primary, borderWidth: 1.5, backgroundColor: COLORS.primarySoft },
  methodIconBox: { width: 42, height: 42, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  methodTitle: { fontSize: 14.5, fontWeight: '800', color: COLORS.navy },
  methodSub: { fontSize: 12, color: COLORS.slate500, lineHeight: 17 },
  errBox: {
    backgroundColor: COLORS.dangerBg,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 14,
    borderRadius: RADIUS.md,
  },
  errText: { color: COLORS.danger, fontSize: 13.5, fontWeight: '600' },
  payBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 17,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
  },
  payBtnText: { color: COLORS.white, fontSize: 16.5, fontWeight: '800' },
});
