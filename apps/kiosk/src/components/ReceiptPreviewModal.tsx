import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { COLORS, RADIUS } from '../theme/tokens';
import { useHardware } from '../hardware/HardwareContext';

const USE_NATIVE = Platform.OS !== 'web';

/**
 * Simulator visual kertas struk 80mm dengan animasi keluar kertas (paper feed) halus
 */
export function ReceiptPreviewModal() {
  const { lastPrintedReceipt, clearReceiptPreview } = useHardware();
  const paperSlide = useRef(new Animated.Value(-120)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!lastPrintedReceipt) return;
    paperSlide.setValue(-120);
    cardOpacity.setValue(0);
    Animated.parallel([
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: 220,
        useNativeDriver: USE_NATIVE,
      }),
      Animated.timing(paperSlide, {
        toValue: 0,
        duration: 620,
        easing: Easing.bezier(0.16, 1, 0.3, 1),
        useNativeDriver: USE_NATIVE,
      }),
    ]).start();
  }, [lastPrintedReceipt, cardOpacity, paperSlide]);

  if (!lastPrintedReceipt) return null;

  return (
    <Modal visible transparent animationType="fade">
      <View style={styles.backdrop}>
        <Animated.View style={[styles.card, { opacity: cardOpacity }]}>
          <Text style={styles.title}>Bukti Transaksi Thermal 80mm</Text>
          <Text style={styles.subtitle}>EGZY P10 MAX Auto-Cutter</Text>
          <View style={styles.slot} />
          <View style={styles.paperClip}>
            <Animated.View style={{ transform: [{ translateY: paperSlide }] }}>
              <ScrollView style={styles.paper}>
                {lastPrintedReceipt.lines.map((line, idx) => (
                  <Text key={idx} style={styles.paperLine}>
                    {line || ' '}
                  </Text>
                ))}
              </ScrollView>
            </Animated.View>
          </View>
          <Pressable style={styles.closeBtn} onPress={clearReceiptPreview}>
            <Text style={styles.closeBtnText}>Tutup</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.52)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '85%',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
  },
  title: { fontSize: 16, fontWeight: '800', color: COLORS.navy, textAlign: 'center' },
  subtitle: { fontSize: 12, color: COLORS.slate500, textAlign: 'center', marginTop: 2, marginBottom: 14 },
  slot: {
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.navy,
    marginHorizontal: 8,
    marginBottom: -2,
    zIndex: 2,
  },
  paperClip: {
    overflow: 'hidden',
    borderRadius: 8,
  },
  paper: {
    backgroundColor: '#FFFDF7',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 14,
    maxHeight: 400,
  },
  paperLine: {
    fontFamily: 'monospace',
    fontSize: 11,
    lineHeight: 16,
    color: '#1C1917',
  },
  closeBtn: {
    marginTop: 16,
    backgroundColor: COLORS.navy,
    paddingVertical: 13,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  closeBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 14.5 },
});
