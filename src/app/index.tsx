/**
 * Initial entry route - Route: /
 * Matches prototype's splash screen behavior and transitions to /login or /(tabs).
 */
import { useEffect, useState } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Shadow, Typography } from '@/constants/theme';
import { useAppContext } from '@/context/AppContext';
import { Icon } from '@/components/Icon';

export default function IndexScreen() {
  const { isAuthenticated, isLoading } = useAppContext();

  // Animation values initialized via useState initializer (safe for React 19)
  const [scaleAnim] = useState(() => new Animated.Value(0.85));
  const [opacityAnim] = useState(() => new Animated.Value(0));
  const [dot1Anim] = useState(() => new Animated.Value(0.3));
  const [dot2Anim] = useState(() => new Animated.Value(0.3));
  const [dot3Anim] = useState(() => new Animated.Value(0.3));

  useEffect(() => {
    // Pop-in animation
    Animated.parallel([
      Animated.timing(scaleAnim, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();

    // Pulse dots animation
    const dotsLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(dot1Anim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(dot2Anim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.timing(dot3Anim, { toValue: 1, duration: 300, useNativeDriver: true }),
        Animated.parallel([
          Animated.timing(dot1Anim, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          Animated.timing(dot2Anim, { toValue: 0.3, duration: 300, useNativeDriver: true }),
          Animated.timing(dot3Anim, { toValue: 0.3, duration: 300, useNativeDriver: true }),
        ]),
      ])
    );
    dotsLoop.start();

    // Transition timer matching prototype (2.2 seconds)
    if (isLoading) return () => dotsLoop.stop();
    const timer = setTimeout(() => {
      if (isAuthenticated) {
        router.replace('/(tabs)');
      } else {
        router.replace('/login');
      }
    }, 500);

    return () => {
      clearTimeout(timer);
      dotsLoop.stop();
    };
  }, [dot1Anim, dot2Anim, dot3Anim, isAuthenticated, isLoading, opacityAnim, scaleAnim]);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <Animated.View
        style={[
          styles.container,
          {
            opacity: opacityAnim,
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Splash Logo with orbits */}
        <View style={styles.splashLogo}>
          <View style={styles.splashRings} />
          <View style={[styles.splashSkill, styles.splashUx]}>
            <Text style={styles.splashSkillText}>UX</Text>
          </View>
          <View style={[styles.splashSkill, styles.splashEs]}>
            <Text style={styles.splashSkillText}>ES</Text>
          </View>
          <View style={[styles.splashSkill, styles.splashJs]}>
            <Text style={styles.splashSkillText}>JS</Text>
          </View>
          <View style={styles.splashCenter}>
            <Icon name="swap" size={36} color={Colors.ink} />
          </View>
        </View>

        {/* Wordmark */}
        <View style={styles.wordmark}>
          <Text style={styles.wordmarkTitle}>SkillSwap</Text>
          <Text style={styles.wordmarkSub}>Share skills. Grow together.</Text>
        </View>

        {/* 3 pulsing dots loader matching prototype */}
        <View style={styles.loaderRow}>
          <Animated.View style={[styles.dot, { opacity: dot1Anim }]} />
          <Animated.View style={[styles.dot, { opacity: dot2Anim }]} />
          <Animated.View style={[styles.dot, { opacity: dot3Anim }]} />
        </View>

      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.paper,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  splashLogo: {
    position: 'relative',
    width: 220,
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 28,
  },
  splashRings: {
    position: 'absolute',
    width: 180,
    height: 110,
    borderRadius: 55,
    borderWidth: 2,
    borderColor: 'rgba(149, 140, 232, 0.25)',
  },
  splashCenter: {
    width: 84,
    height: 84,
    borderRadius: 26,
    backgroundColor: '#bbb5f2',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
    ...Shadow.button,
  },
  splashSkill: {
    position: 'absolute',
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 4,
    borderColor: Colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 4,
    ...Shadow.card,
  },
  splashUx: {
    left: 10,
    top: 60,
    backgroundColor: Colors.blue,
  },
  splashEs: {
    right: 10,
    top: 18,
    backgroundColor: '#f5d984',
  },
  splashJs: {
    right: 18,
    bottom: 8,
    backgroundColor: Colors.white,
  },
  splashSkillText: {
    fontFamily: Typography.fontFamily,
    fontSize: 12,
    fontWeight: '800',
    color: Colors.ink,
  },
  wordmark: {
    alignItems: 'center',
    gap: 6,
    marginBottom: 24,
  },
  wordmarkTitle: {
    fontFamily: Typography.fontFamily,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.7,
    color: Colors.ink,
  },
  wordmarkSub: {
    fontFamily: Typography.fontFamily,
    fontSize: 13,
    color: Colors.muted,
  },
  loaderRow: {
    flexDirection: 'row',
    gap: 7,
    alignItems: 'center',
    height: 20,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.lavender,
  },
});
