import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, Easing, useSharedValue } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';

const BulkProgressSheet = ({ 
  visible, 
  title, 
  message, 
  current, 
  total, 
  isComplete, 
  onClose, 
  onOpenFolder 
}) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  
  const translateY = useSharedValue(300);
  const bgOpacity = useSharedValue(0);
  const progressWidth = useSharedValue(0);

  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (visible) {
      setIsVisible(true);
      bgOpacity.value = withTiming(1, { duration: 250 });
      translateY.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.poly(4)) });
    } else {
      bgOpacity.value = withTiming(0, { duration: 200 });
      translateY.value = withTiming(300, { duration: 200, easing: Easing.in(Easing.poly(4)) });
      const timeout = setTimeout(() => setIsVisible(false), 200);
      return () => clearTimeout(timeout);
    }
  }, [visible]);

  useEffect(() => {
    if (total > 0) {
      const percentage = (current / total) * 100;
      progressWidth.value = withTiming(percentage, { duration: 250 });
    }
  }, [current, total]);

  const bgStyle = useAnimatedStyle(() => ({
    opacity: bgOpacity.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progressWidth.value}%`,
  }));

  if (!isVisible) return null;

  return (
    <Modal visible={isVisible} transparent animationType="none" onRequestClose={isComplete ? onClose : () => {}}>
      <Animated.View style={[styles.overlay, bgStyle]}>
        <Animated.View style={[styles.sheet, sheetStyle]}>
          <View style={styles.iconContainer}>
            {isComplete ? (
              <View style={[styles.circle, { backgroundColor: COLORS.success + '20' }]}>
                <Icon name="check" size={32} color={COLORS.success} />
              </View>
            ) : (
              <View style={[styles.circle, { backgroundColor: COLORS.primary + '20' }]}>
                <Icon name="loading" size={32} color={COLORS.primary} style={styles.spin} />
              </View>
            )}
          </View>
          
          <Text style={[styles.title, { fontFamily }]}>{title}</Text>
          <Text style={[styles.message, { fontFamily }]}>{message}</Text>
          
          {!isComplete && total > 0 && (
            <View style={styles.progressContainer}>
              <View style={styles.progressBarBg}>
                <Animated.View style={[styles.progressBarFill, progressStyle]} />
              </View>
              <Text style={styles.progressText}>{current} / {total}</Text>
            </View>
          )}

          {isComplete && (
            <View style={styles.actions}>
              {onOpenFolder && (
                <TouchableOpacity style={[styles.btn, styles.btnOutline]} onPress={onOpenFolder}>
                  <Text style={[styles.btnOutlineText, { fontFamily }]}>{t('bulk.openFolder')}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={[styles.btn, styles.btnPrimary]} onPress={onClose}>
                <Text style={[styles.btnPrimaryText, { fontFamily }]}>{t('common.done')}</Text>
              </TouchableOpacity>
            </View>
          )}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    width: '100%',
    alignItems: 'center',
    ...SHADOWS.lg,
  },
  iconContainer: {
    marginBottom: 16,
  },
  circle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 20,
  },
  progressContainer: {
    width: '100%',
    alignItems: 'center',
  },
  progressBarBg: {
    width: '100%',
    height: 8,
    backgroundColor: COLORS.borderLight,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: COLORS.primary,
  },
  progressText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    marginTop: 8,
  },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnPrimary: {
    backgroundColor: COLORS.primary,
  },
  btnOutline: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  btnPrimaryText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  btnOutlineText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  }
});

export default BulkProgressSheet;
