import React, { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { LiveDot } from './Motion';
import { SamsatLogoMark } from './Icons';
import { useHardware } from '../hardware/HardwareContext';
import { useSession } from '../context/SessionContext';
import { KIOSK_CONFIG } from '../services/api';

interface HeaderBarProps {
  showBack?: boolean;
  onBack?: () => void;
  stepText?: string;
  compactHome?: boolean;
}

export function HeaderBar({ showBack, onBack, stepText, compactHome }: HeaderBarProps) {
  const { networkOnline, printerStatus, isPrinterReady } = useHardware();
  const { navigate, route, wipeSessionAndGoHome } = useSession();

  // FR-06.1: Ketuk logo 5x untuk membuka Menu Admin KIOSK (PIN)
  const tapCountRef = useRef(0);
  const lastTapRef = useRef(0);

  const handleLogoTap = () => {
    const now = Date.now();
    if (now - lastTapRef.current > 2500) {
      tapCountRef.current = 1;
    } else {
      tapCountRef.current += 1;
    }
    lastTapRef.current = now;
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      navigate('admin_kiosk');
    }
  };

  return (
    <View>
      <View style={[styles.header, compactHome && styles.headerSeamless]}>
        <Pressable onPress={handleLogoTap} style={styles.brandRow}>
          <SamsatLogoMark size={36} />
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>SAMSAT Sultra</Text>
            <Text style={styles.subtitle}>Bapenda Prov. Sultra · {KIOSK_CONFIG.kioskId}</Text>
          </View>
          <View style={styles.statusPill}>
            <LiveDot color={networkOnline ? '#4ADE80' : '#FCA5A5'} active={networkOnline} />
            <Text style={styles.statusPillText}>{networkOnline ? 'Online' : 'Offline'}</Text>
          </View>
        </Pressable>
      </View>

      {!isPrinterReady && route !== 'admin_kiosk' && (
        <View style={styles.warningBar}>
          <Text style={styles.warningTitle}>
            Printer Thermal {printerStatus === 'paper_out' ? 'Kehabisan Kertas' : 'Sedang Offline'}
          </Text>
          <Text style={styles.warningDesc}>
            e-TBPKP tetap terkirim ke WhatsApp/Email, namun struk kertas sementara tidak tercetak.
          </Text>
        </View>
      )}

      {(showBack || stepText) && (
        <View style={styles.navBar}>
          <View style={styles.navSideLeft}>
            {showBack && (
              <Pressable
                onPress={onBack || wipeSessionAndGoHome}
                style={({ pressed }) => [styles.backPill, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.backText}>← Kembali</Text>
              </Pressable>
            )}
          </View>

          <View style={styles.navCenter}>
            {stepText ? (
              <View style={styles.stepPill}>
                <Text style={styles.stepText} numberOfLines={1}>
                  {stepText}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.navSideRight}>
            {route !== 'home' && (
              <Pressable
                onPress={wipeSessionAndGoHome}
                style={({ pressed }) => [styles.homePill, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.homeText}>Beranda</Text>
              </Pressable>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 16,
  },
  headerSeamless: {
    paddingBottom: 12,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  emblem: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemInner: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: COLORS.primary,
  },
  title: {
    color: COLORS.white,
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 1,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  statusPillText: { color: COLORS.white, fontSize: 11.5, fontWeight: '700' },
  warningBar: {
    backgroundColor: COLORS.dangerBg,
    borderBottomWidth: 1,
    borderBottomColor: '#FECACA',
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  warningTitle: { color: COLORS.danger, fontWeight: '800', fontSize: 12.5 },
  warningDesc: { color: '#991B1B', fontSize: 11.5, marginTop: 2, lineHeight: 16 },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.slate200,
  },
  navSideLeft: { flex: 1, alignItems: 'flex-start' },
  navCenter: { flex: 1.4, alignItems: 'center' },
  navSideRight: { flex: 1, alignItems: 'flex-end' },
  backPill: {
    backgroundColor: COLORS.slate100,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
  },
  backText: { color: COLORS.navy, fontWeight: '700', fontSize: 12.5 },
  stepPill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
  },
  stepText: { color: COLORS.primaryDark, fontWeight: '800', fontSize: 11.5 },
  homePill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  homeText: { color: COLORS.primaryDark, fontWeight: '700', fontSize: 12 },
});
