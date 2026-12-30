import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  PressableProps,
  StyleProp,
  StyleSheet,
  View,
  ViewStyle,
} from 'react-native';

const USE_NATIVE = Platform.OS !== 'web';
const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Transisi halus saat berpindah layar (fade + slide-up 14px, 280ms ease-out expo)
 */
export function ScreenTransition({
  routeKey,
  children,
}: {
  routeKey: string;
  children: React.ReactNode;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    opacity.setValue(0);
    translateY.setValue(14);
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 260,
        easing: EASE_OUT_EXPO,
        useNativeDriver: USE_NATIVE,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 300,
        easing: EASE_OUT_EXPO,
        useNativeDriver: USE_NATIVE,
      }),
    ]).start();
  }, [routeKey, opacity, translateY]);

  return (
    <Animated.View style={{ flex: 1, opacity, transform: [{ translateY }] }}>
      {children}
    </Animated.View>
  );
}

/**
 * Animasi masuk bertahap (stagger) untuk kartu & daftar item
 */
export function FadeInItem({
  delay = 0,
  offset = 12,
  style,
  children,
}: {
  delay?: number;
  offset?: number;
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(offset)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 340,
        delay,
        easing: EASE_OUT_EXPO,
        useNativeDriver: USE_NATIVE,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 380,
        delay,
        easing: EASE_OUT_EXPO,
        useNativeDriver: USE_NATIVE,
      }),
    ]).start();
  }, [delay, offset, opacity, translateY]);

  return (
    <Animated.View style={[style, { opacity, transform: [{ translateY }] }]}>
      {children}
    </Animated.View>
  );
}

/**
 * Tombol sentuh dengan umpan balik spring taktil (ideal untuk layar sentuh 27" EGZY)
 */
interface ScalePressableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  children: React.ReactNode;
}

export function ScalePressable({
  style,
  scaleTo = 0.978,
  disabled,
  onPressIn,
  onPressOut,
  children,
  ...rest
}: ScalePressableProps) {
  const scale = useRef(new Animated.Value(1)).current;

  const handleIn: PressableProps['onPressIn'] = (e) => {
    if (!disabled) {
      Animated.spring(scale, {
        toValue: scaleTo,
        speed: 45,
        bounciness: 4,
        useNativeDriver: USE_NATIVE,
      }).start();
    }
    onPressIn?.(e);
  };

  const handleOut: PressableProps['onPressOut'] = (e) => {
    Animated.spring(scale, {
      toValue: 1,
      speed: 28,
      bounciness: 6,
      useNativeDriver: USE_NATIVE,
    }).start();
    onPressOut?.(e);
  };

  return (
    <Pressable
      disabled={disabled}
      onPressIn={handleIn}
      onPressOut={handleOut}
      {...rest}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

/**
 * Indikator titik hidup dengan efek denyut lembut
 */
export function LiveDot({ color, active = true }: { color: string; active?: boolean }) {
  const ringScale = useRef(new Animated.Value(1)).current;
  const ringOpacity = useRef(new Animated.Value(0.6)).current;

  useEffect(() => {
    if (!active) {
      ringScale.setValue(1);
      ringOpacity.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.parallel([
        Animated.timing(ringScale, {
          toValue: 2.3,
          duration: 1800,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(ringOpacity, {
          toValue: 0,
          duration: 1800,
          easing: Easing.out(Easing.quad),
          useNativeDriver: USE_NATIVE,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, ringOpacity, ringScale]);

  return (
    <View style={styles.dotWrap}>
      {active && (
        <Animated.View
          style={[
            styles.dotRing,
            {
              backgroundColor: color,
              opacity: ringOpacity,
              transform: [{ scale: ringScale }],
            },
          ]}
        />
      )}
      <View style={[styles.dotCore, { backgroundColor: color }]} />
    </View>
  );
}

/**
 * Animasi gelombang NFC / Sidik Jari lembut untuk Jalur A (e-KTP + FP)
 */
export function NfcPulseGraphic({ scanning }: { scanning: boolean }) {
  const wave1 = useRef(new Animated.Value(0)).current;
  const wave2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const dur = scanning ? 1200 : 2400;
    const anim1 = Animated.loop(
      Animated.timing(wave1, {
        toValue: 1,
        duration: dur,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: USE_NATIVE,
      })
    );
    const anim2 = Animated.loop(
      Animated.sequence([
        Animated.delay(dur / 2),
        Animated.timing(wave2, {
          toValue: 1,
          duration: dur,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: USE_NATIVE,
        }),
      ])
    );
    anim1.start();
    anim2.start();
    return () => {
      anim1.stop();
      anim2.stop();
    };
  }, [scanning, wave1, wave2]);

  const makeRingStyle = (val: Animated.Value) => ({
    opacity: val.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.45, 0.15, 0] }),
    transform: [{ scale: val.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.85] }) }],
  });

  return (
    <View style={styles.nfcStage}>
      <Animated.View style={[styles.nfcRing, makeRingStyle(wave1)]} />
      <Animated.View style={[styles.nfcRing, makeRingStyle(wave2)]} />
      <View style={[styles.nfcCore, scanning && styles.nfcCoreActive]}>
        <View style={styles.nfcCardIcon} />
      </View>
    </View>
  );
}

/**
 * Animasi garis pemindai laser lembut untuk Jalur B (Face Recognition 1:N + Liveness)
 */
export function FaceScanBeam({ active }: { active: boolean }) {
  const pos = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pos, {
          toValue: 1,
          duration: active ? 1100 : 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
        Animated.timing(pos, {
          toValue: 0,
          duration: active ? 1100 : 2100,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: USE_NATIVE,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, pos]);

  const translateY = pos.interpolate({
    inputRange: [0, 1],
    outputRange: [-78, 78],
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.scanBeam,
        {
          backgroundColor: active ? '#34D399' : 'rgba(255,255,255,0.6)',
          transform: [{ translateY }],
        },
      ]}
    />
  );
}

/**
 * Animasi centang lunas spring + ripple halus
 */
export function SuccessCheckPop() {
  const scale = useRef(new Animated.Value(0.4)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const rippleScale = useRef(new Animated.Value(0.8)).current;
  const rippleOpacity = useRef(new Animated.Value(0.55)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 90,
        useNativeDriver: USE_NATIVE,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: USE_NATIVE,
      }),
      Animated.timing(rippleScale, {
        toValue: 1.9,
        duration: 850,
        easing: EASE_OUT_EXPO,
        useNativeDriver: USE_NATIVE,
      }),
      Animated.timing(rippleOpacity, {
        toValue: 0,
        duration: 850,
        easing: Easing.out(Easing.quad),
        useNativeDriver: USE_NATIVE,
      }),
    ]).start();
  }, [opacity, rippleOpacity, rippleScale, scale]);

  return (
    <View style={styles.successWrap}>
      <Animated.View
        style={[
          styles.successRipple,
          { opacity: rippleOpacity, transform: [{ scale: rippleScale }] },
        ]}
      />
      <Animated.View style={[styles.successCircle, { opacity, transform: [{ scale }] }]}>
        <Animated.Text style={styles.successGlyph}>✓</Animated.Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  dotWrap: {
    width: 10,
    height: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCore: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  dotRing: {
    position: 'absolute',
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  nfcStage: {
    height: 112,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 4,
  },
  nfcRing: {
    position: 'absolute',
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: '#00AA13',
  },
  nfcCore: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#E6F8E8',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#00AA13',
  },
  nfcCoreActive: {
    backgroundColor: '#00AA13',
  },
  nfcCardIcon: {
    width: 24,
    height: 16,
    borderRadius: 3,
    borderWidth: 2,
    borderColor: '#00880F',
    backgroundColor: '#FFFFFF',
  },
  scanBeam: {
    position: 'absolute',
    width: 132,
    height: 2,
    borderRadius: 2,
    shadowColor: '#34D399',
    shadowOpacity: 0.9,
    shadowRadius: 8,
  },
  successWrap: {
    width: 72,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  successRipple: {
    position: 'absolute',
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: '#00AA13',
  },
  successCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E6F8E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successGlyph: {
    fontSize: 28,
    fontWeight: '900',
    color: '#00AA13',
  },
});
