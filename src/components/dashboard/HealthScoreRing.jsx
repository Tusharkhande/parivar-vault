import React, { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing, withRepeat, withSequence } from 'react-native-reanimated';
import { COLORS, SHADOWS, RADIUS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';

const SIZE = 160;

const HealthScoreRing = ({ score, valid, expiring, expired }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const pulse = useSharedValue(1);
  const animatedScore = useSharedValue(0);

  useEffect(() => {
    animatedScore.value = withTiming(score, {
      duration: 1500,
      easing: Easing.out(Easing.cubic),
    });

    if (score < 50) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: 800 }),
          withTiming(1, { duration: 800 })
        ),
        -1,
        true
      );
    } else {
      pulse.value = 1;
    }
  }, [score]);

  const getColor = (s) => {
    if (s >= 80) return '#16A34A'; // Green
    if (s >= 50) return '#F97316'; // Orange
    return '#DC2626'; // Red
  };
  
  const getLabel = (s) => {
    if (s >= 80) return t('dashboard.excellent');
    if (s >= 50) return t('dashboard.good');
    return t('dashboard.needsAttention');
  };

  const color = getColor(score);
  const label = getLabel(score);

  const ringStyle = useAnimatedStyle(() => {
    return {
      transform: [{ scale: pulse.value }],
      shadowColor: color,
      shadowOpacity: 0.3,
      shadowRadius: 15,
    };
  });

  return (
    <View style={[styles.card, SHADOWS.md]}>
      <Text style={[styles.title, { fontFamily }]}>{t('dashboard.healthScore')}</Text>
      
      <Animated.View style={[styles.ringContainer, { borderColor: color + '40' }, ringStyle]}>
        <View style={[styles.innerRing, { borderColor: color }]}>
          <Text style={[styles.scoreText, { color, fontFamily }]}>{score}</Text>
          <Text style={[styles.label, { color, fontFamily }]}>{label}</Text>
        </View>
      </Animated.View>

      <View style={styles.breakdownRow}>
        <Text style={[styles.breakdownText, { fontFamily }]}><Text style={styles.green}>✅</Text> {t('dashboard.validDocs', { count: valid })}</Text>
        <Text style={[styles.breakdownText, { fontFamily }]}><Text style={styles.orange}>⚠️</Text> {t('dashboard.expiringSoon', { count: expiring })}</Text>
        <Text style={[styles.breakdownText, { fontFamily }]}><Text style={styles.red}>❌</Text> {t('dashboard.expired', { count: expired })}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: RADIUS['2xl'],
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
    marginHorizontal: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 20,
  },
  ringContainer: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    marginBottom: 20,
    elevation: 8,
  },
  innerRing: {
    width: SIZE - 20,
    height: SIZE - 20,
    borderRadius: (SIZE - 20) / 2,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.white,
  },
  scoreText: {
    fontSize: 48,
    fontWeight: '800',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: -4,
  },
  breakdownRow: {
    flexDirection: 'column',
    gap: 8,
    width: '100%',
    alignItems: 'center',
  },
  breakdownText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  green: { color: '#16A34A' },
  orange: { color: '#F97316' },
  red: { color: '#DC2626' },
});

export default HealthScoreRing;
