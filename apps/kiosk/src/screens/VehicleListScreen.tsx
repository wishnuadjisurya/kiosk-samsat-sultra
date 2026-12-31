import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { VehicleRecord, formatDateId, formatRupiah } from '@samsat-sultra/shared';
import { COLORS, RADIUS, SHADOW } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { FadeInItem, ScalePressable } from '../components/Motion';
import { useSession } from '../context/SessionContext';

export function VehicleListScreen() {
  const { taxpayer, vehicles, verifiedMethod, selectVehicle, wipeSessionAndGoHome } = useSession();

  const selectableVehicles = vehicles.filter((v) => v.selectable);
  const allPaidOrEmpty = selectableVehicles.length === 0;

  const badgeStyle = (v: VehicleRecord) => {
    if (v.status === 'unpaid') return { bg: COLORS.warningBg, text: COLORS.warning };
    if (v.status === 'paid') return { bg: COLORS.successBg, text: COLORS.success };
    return { bg: COLORS.slate100, text: COLORS.slate500 };
  };

  return (
    <View style={styles.root}>
      <HeaderBar showBack onBack={wipeSessionAndGoHome} stepText="Langkah 2 / 4" />
      <ScrollView contentContainerStyle={styles.body}>
        <View style={styles.identity}>
          <Text style={styles.kicker}>
            TERVERIFIKASI · {verifiedMethod === 'ektp_fp' ? 'e-KTP + SIDIK JARI' : 'WAJAH 1:N'}
          </Text>
          <Text style={styles.name}>{taxpayer?.nama || 'Wajib Pajak'}</Text>
          <Text style={styles.meta}>NIK {taxpayer?.nikMasked}</Text>
        </View>

        <Text style={styles.sectionTitle}>Kendaraan Terdaftar ({vehicles.length})</Text>

        {vehicles.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Tidak Ada Kendaraan Terdaftar</Text>
            <Text style={styles.emptyDesc}>
              Tidak ditemukan kendaraan bermotor atas NIK Anda pada sistem Bapenda Prov. Sultra.
            </Text>
            <Pressable style={styles.returnBtn} onPress={wipeSessionAndGoHome}>
              <Text style={styles.returnBtnText}>Kembali ke Beranda</Text>
            </Pressable>
          </View>
        ) : (
          <>
            {allPaidOrEmpty && (
              <View style={styles.allPaidCard}>
                <Text style={styles.allPaidTitle}>Seluruh Pajak Tahunan Sudah Lunas</Text>
                <Text style={styles.allPaidDesc}>
                  Tidak ada tagihan tahunan yang perlu dibayarkan melalui KIOSK saat ini.
                </Text>
              </View>
            )}

            {vehicles.map((v, idx) => {
              const bs = badgeStyle(v);
              return (
                <FadeInItem key={v.id} delay={60 + idx * 55}>
                  <ScalePressable
                    disabled={!v.selectable}
                    onPress={() => selectVehicle(v)}
                    style={[styles.vehCard, !v.selectable && styles.vehCardDisabled]}
                  >
                    <View style={styles.topRow}>
                      <Text style={styles.plateText}>{v.nopol}</Text>
                      <View style={[styles.badge, { backgroundColor: bs.bg }]}>
                        <Text style={[styles.badgeText, { color: bs.text }]}>{v.statusLabel}</Text>
                      </View>
                    </View>

                    <Text style={styles.model}>
                      {v.merk} {v.tipe} ({v.tahunPembuatan})
                    </Text>
                    <Text style={styles.spec}>
                      {v.jenis} · {v.warna} · Pajak s.d. {formatDateId(v.masaBerlakuPajak)}
                    </Text>

                    {v.selectable && v.tagihan ? (
                      <View style={styles.bottomRow}>
                        <View>
                          <Text style={styles.amountCaption}>Total Tagihan</Text>
                          <Text style={styles.amount}>{formatRupiah(v.tagihan.totalTagihan)}</Text>
                        </View>
                        <View style={styles.ctaPill}>
                          <Text style={styles.cta}>Bayar →</Text>
                        </View>
                      </View>
                    ) : (
                      <Text style={styles.disabledReason}>
                        {v.disabledReason || 'Tidak dapat dipilih untuk pembayaran.'}
                      </Text>
                    )}
                  </ScalePressable>
                </FadeInItem>
              );
            })}

            {allPaidOrEmpty && (
              <Pressable style={styles.returnBtn} onPress={wipeSessionAndGoHome}>
                <Text style={styles.returnBtnText}>Selesai & Kembali ke Beranda</Text>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  body: { padding: 18, gap: 14, paddingBottom: 28 },
  identity: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 16,
    gap: 3,
    ...SHADOW.card,
  },
  kicker: { fontSize: 10.5, fontWeight: '800', letterSpacing: 0.7, color: COLORS.primary },
  name: { fontSize: 19.5, fontWeight: '900', color: COLORS.navy },
  meta: { fontSize: 12.5, color: COLORS.slate500, fontWeight: '600' },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy, marginTop: 2, paddingHorizontal: 2 },
  vehCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 18,
    gap: 6,
    ...SHADOW.card,
  },
  vehCardDisabled: { backgroundColor: '#F8FAFC', opacity: 0.72 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  plateText: { fontSize: 18, fontWeight: '900', color: COLORS.navy, letterSpacing: 0.6 },
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  badgeText: { fontSize: 11.5, fontWeight: '700' },
  model: { fontSize: 16, fontWeight: '700', color: COLORS.navy, marginTop: 2 },
  spec: { fontSize: 13, color: COLORS.slate500 },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.slate100,
  },
  amountCaption: { fontSize: 11, fontWeight: '600', color: COLORS.slate500 },
  amount: { fontSize: 18, fontWeight: '900', color: COLORS.primaryDark },
  ctaPill: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: RADIUS.pill,
  },
  cta: { fontSize: 13.5, fontWeight: '800', color: COLORS.white },
  disabledReason: {
    marginTop: 6,
    fontSize: 12.5,
    color: COLORS.slate500,
    lineHeight: 18,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 24,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    alignItems: 'center',
    gap: 10,
  },
  emptyTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy },
  emptyDesc: { fontSize: 14, color: COLORS.slate500, textAlign: 'center', lineHeight: 20 },
  allPaidCard: {
    backgroundColor: COLORS.successBg,
    borderRadius: RADIUS.md,
    padding: 16,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  allPaidTitle: { fontSize: 15, fontWeight: '800', color: COLORS.success },
  allPaidDesc: { fontSize: 13.5, color: COLORS.slate700, marginTop: 4 },
  returnBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    marginTop: 6,
  },
  returnBtnText: { color: COLORS.white, fontSize: 15, fontWeight: '700' },
});
