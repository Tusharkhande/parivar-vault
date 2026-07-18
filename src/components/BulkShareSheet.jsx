import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, TouchableWithoutFeedback, Vibration } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, Easing, useSharedValue } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';
import { useSelectionStateContext } from '../context/SelectionContext';

const BulkShareSheet = ({ visible, onClose, onZip, onIndividual, onDownload }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const selectionContext = useSelectionStateContext();
  const selectedCount = selectionContext ? selectionContext.selectedCount : 1;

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
              <View style={styles.headerContainer}>
                <Text style={[styles.title, { fontFamily }]}>
                  {selectedCount === 1 
                    ? t('bulk.shareOneTitle', 'Share 1 document') 
                    : t('bulk.shareMultipleTitle', { count: selectedCount, defaultValue: `Share ${selectedCount} documents` })}
                </Text>
                <Text style={[styles.subtitle, { fontFamily }]}>
                  {t('bulk.shareSubtitle', "Choose how you'd like to share your selected documents.")}
                </Text>
              </View>
              
              {selectedCount > 1 ? (
                <TouchableOpacity style={styles.optionBtn} onPress={() => { Vibration.vibrate(40); onIndividual(); }} activeOpacity={0.7}>
                  <View style={[styles.iconBox, { backgroundColor: COLORS.primary + '10' }]}>
                    <Icon name="share-variant-outline" size={24} color={COLORS.primary} />
                  </View>
                  <View style={styles.optionTextContainer}>
                    <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.shareIndividually', 'Share Individually')}</Text>
                    <Text style={[styles.optionDesc, { fontFamily }]}>{t('bulk.shareDesc', 'Share the selected documents using installed apps.')}</Text>
                  </View>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={styles.optionBtn} onPress={() => { Vibration.vibrate(40); onIndividual(); }} activeOpacity={0.7}>
                  <View style={[styles.iconBox, { backgroundColor: COLORS.primary + '10' }]}>
                    <Icon name="share-variant-outline" size={24} color={COLORS.primary} />
                  </View>
                  <View style={styles.optionTextContainer}>
                    <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.shareAction', 'Share')}</Text>
                    <Text style={[styles.optionDesc, { fontFamily }]}>{t('bulk.shareDesc', 'Share the selected documents using installed apps.')}</Text>
                  </View>
                </TouchableOpacity>
              )}
              
              <TouchableOpacity style={styles.optionBtn} onPress={() => { Vibration.vibrate(40); onZip(); }} activeOpacity={0.7}>
                <View style={[styles.iconBox, { backgroundColor: COLORS.primary + '10' }]}>
                  <Icon name="folder-zip-outline" size={24} color={COLORS.primary} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.zipTitle', 'Create ZIP')}</Text>
                  <Text style={[styles.optionDesc, { fontFamily }]}>{t('bulk.zipDesc', 'Compress the selected documents into a ZIP archive before sharing.')}</Text>
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.optionBtn} onPress={() => { Vibration.vibrate(40); onDownload(); }} activeOpacity={0.7}>
                <View style={[styles.iconBox, { backgroundColor: COLORS.primary + '10' }]}>
                  <Icon name="folder-download-outline" size={24} color={COLORS.primary} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.downloadTitle', 'Download')}</Text>
                  <Text style={[styles.optionDesc, { fontFamily }]}>{t('bulk.downloadDesc', 'Save the selected documents to the Downloads folder.')}</Text>
                </View>
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
                <Text style={[styles.cancelBtnText, { fontFamily }]}>{t('common.cancel', 'Cancel')}</Text>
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
  headerContainer: {
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '400',
    lineHeight: 20,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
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
    marginBottom: 2,
  },
  optionDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '400',
    lineHeight: 18,
  },
  cancelBtn: {
    marginTop: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: RADIUS.md,
  },
  cancelBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  }
});

export default BulkShareSheet;
