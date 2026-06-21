import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TouchableWithoutFeedback } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, Easing, useSharedValue } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';

const BulkShareSheet = ({ visible, onClose, onZip, onIndividual, onDownload }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const translateY = useSharedValue(300);
  const bgOpacity = useSharedValue(0);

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

  const bgStyle = useAnimatedStyle(() => ({
    opacity: bgOpacity.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!isVisible) return null;

  return (
    <Modal visible={isVisible} transparent animationType="none" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <Animated.View style={[styles.overlay, bgStyle]}>
          <TouchableWithoutFeedback>
            <Animated.View style={[styles.sheet, sheetStyle]}>
              <View style={styles.handle} />
              <Text style={[styles.title, { fontFamily }]}>{t('common.share')}</Text>
              
              <TouchableOpacity style={styles.optionBtn} onPress={onZip} activeOpacity={0.7}>
                <View style={[styles.iconBox, { backgroundColor: COLORS.primary + '15' }]}>
                  <Icon name="folder-zip-outline" size={24} color={COLORS.primary} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.shareAsZip')}</Text>
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.optionBtn} onPress={onIndividual} activeOpacity={0.7}>
                <View style={[styles.iconBox, { backgroundColor: COLORS.accent + '15' }]}>
                  <Icon name="share-variant-outline" size={24} color={COLORS.accent} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.shareIndividually')}</Text>
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.optionBtn} onPress={onDownload} activeOpacity={0.7}>
                <View style={[styles.iconBox, { backgroundColor: COLORS.success + '15' }]}>
                  <Icon name="folder-download-outline" size={24} color={COLORS.success} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.saveAllDownloads')}</Text>
                </View>
              </TouchableOpacity>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS['2xl'],
    borderTopRightRadius: RADIUS['2xl'],
    padding: 24,
    paddingBottom: 40,
    ...SHADOWS.lg,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 20,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  optionTextContainer: {
    flex: 1,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  }
});

export default BulkShareSheet;
