import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { COLORS } from '../theme/tokens';
import { useSession } from '../context/SessionContext';

export function KioskFrame({ children }: { children: React.ReactNode }) {
  const { touchActivity } = useSession();

  return (
    <View
      style={styles.outer}
      onStartShouldSetResponderCapture={() => {
        touchActivity();
        return false;
      }}
    >
      <View style={styles.screen}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
    backgroundColor: Platform.OS === 'web' ? '#E9EDF2' : COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Platform.OS === 'web' ? 14 : 0,
    paddingHorizontal: Platform.OS === 'web' ? 12 : 0,
  },
  screen: {
    flex: 1,
    width: '100%',
    maxWidth: Platform.OS === 'web' ? 440 : undefined,
    maxHeight: Platform.OS === 'web' ? 840 : undefined,
    backgroundColor: COLORS.bg,
    overflow: 'hidden',
    ...(Platform.OS === 'web'
      ? {
          borderRadius: 28,
          borderWidth: 1,
          borderColor: '#D8DEE6',
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: 14 },
          shadowOpacity: 0.12,
          shadowRadius: 32,
        }
      : {}),
  },
});
