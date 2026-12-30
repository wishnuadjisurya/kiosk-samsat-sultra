import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { HeaderBar } from '../components/HeaderBar';
import { useSession } from '../context/SessionContext';
import { useHardware } from '../hardware/HardwareContext';

export function InfoServiceScreen() {
  const { wipeSessionAndGoHome } = useSession();
  const { content } = useHardware();

  const [tab, setTab] = useState<'services' | 'locations'>('services');
  const [selectedKab, setSelectedKab] = useState<string>('Semua');

  const services = content?.services || [];
  const locations = content?.locations || [];

  const kabList = useMemo(() => {
    const uniq = Array.from(new Set(locations.map((l) => l.kabupatenKota)));
    return ['Semua', ...uniq];
  }, [locations]);

  const filteredLocations = useMemo(() => {
    if (selectedKab === 'Semua') return locations;
    return locations.filter((l) => l.kabupatenKota === selectedKab);
  }, [locations, selectedKab]);

  return (
    <View style={styles.root}>
      <HeaderBar showBack onBack={wipeSessionAndGoHome} stepText="Informasi & Lokasi" />

      <View style={styles.tabBar}>
        <Pressable
          style={[styles.tabBtn, tab === 'services' && styles.tabBtnActive]}
          onPress={() => setTab('services')}
        >
          <Text style={[styles.tabText, tab === 'services' && styles.tabTextActive]}>
            Syarat Berkas
          </Text>
        </Pressable>
        <Pressable
          style={[styles.tabBtn, tab === 'locations' && styles.tabBtnActive]}
          onPress={() => setTab('locations')}
        >
          <Text style={[styles.tabText, tab === 'locations' && styles.tabTextActive]}>
            Lokasi & Samsat Keliling
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        {tab === 'services' ? (
          services.map((s) => (
            <View key={s.id} style={styles.card}>
              <Text style={styles.cardTitle}>{s.title}</Text>
              <Text style={styles.summary}>{s.summary}</Text>

              <Text style={styles.subHead}>Persyaratan</Text>
              {s.requirements.map((r, i) => (
                <Text key={i} style={styles.bullet}>· {r}</Text>
              ))}

              <Text style={styles.subHead}>Alur Prosedur</Text>
              {s.procedures.map((p, i) => (
                <Text key={i} style={styles.bullet}>{i + 1}. {p}</Text>
              ))}

              <Text style={styles.metaFooter}>
                {s.estimatedTime} · {s.locationNote}
              </Text>
            </View>
          ))
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
              {kabList.map((k) => (
                <Pressable
                  key={k}
                  style={[styles.chip, selectedKab === k && styles.chipActive]}
                  onPress={() => setSelectedKab(k)}
                >
                  <Text style={[styles.chipText, selectedKab === k && styles.chipTextActive]}>{k}</Text>
                </Pressable>
              ))}
            </ScrollView>

            {filteredLocations.map((loc) => (
              <View key={loc.id} style={styles.card}>
                <Text style={styles.kicker}>{loc.type.toUpperCase()} · {loc.kabupatenKota}</Text>
                <Text style={styles.cardTitle}>{loc.name}</Text>
                <Text style={styles.bullet}>{loc.address}</Text>
                <Text style={styles.metaFooter}>
                  {loc.scheduleDays} · {loc.operatingHours}
                  {loc.phone ? ` · ${loc.phone}` : ''}
                </Text>
              </View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: COLORS.bg },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    paddingHorizontal: 20,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.slate200,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.slate100,
    alignItems: 'center',
  },
  tabBtnActive: { backgroundColor: COLORS.primary },
  tabText: { fontSize: 13.5, fontWeight: '700', color: COLORS.slate700 },
  tabTextActive: { color: COLORS.white },
  body: { padding: 20, gap: 14 },
  filterRow: { gap: 8, paddingBottom: 4 },
  chip: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12.5, fontWeight: '600', color: COLORS.slate700 },
  chipTextActive: { color: COLORS.white },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    gap: 6,
  },
  kicker: { fontSize: 11, fontWeight: '700', letterSpacing: 0.7, color: COLORS.primary },
  cardTitle: { fontSize: 16.5, fontWeight: '800', color: COLORS.navy },
  summary: { fontSize: 13.5, color: COLORS.slate500, lineHeight: 19 },
  subHead: { fontSize: 12.5, fontWeight: '700', color: COLORS.slate700, marginTop: 6 },
  bullet: { fontSize: 13.5, color: COLORS.slate700, lineHeight: 19 },
  metaFooter: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.slate100,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.slate500,
  },
});
