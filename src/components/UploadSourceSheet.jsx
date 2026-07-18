import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TouchableWithoutFeedback, Dimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, runOnJS } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';

const { height } = Dimensions.get('window');

const UploadSourceSheet = ({ visible, onClose, onPickImage, onPickPdf, onScan }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const translateY = useSharedValue(height);

  useEffect(() => {
    if (visible) {
      translateY.value = withTiming(0, { duration: 250 });
    } else {
      translateY.value = withTiming(height, { duration: 250 });
    }
  }, [visible]);

  const handleClose = (action) => {
    translateY.value = withTiming(height, { duration: 250 }, (isFinished) => {
      if (isFinished) {
        runOnJS(onClose)();
        if (action) {
          runOnJS(action)();
        }
      }
    });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => handleClose()}>
      <TouchableWithoutFeedback onPress={() => handleClose()}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <Animated.View style={[styles.sheet, animatedStyle]}>
              <View style={styles.handleWrap}>
                <View style={styles.handle} />
              </View>

              <View style={styles.header}>
                <Text style={[styles.title, { fontFamily }]}>{t('documents.uploadSource', 'Choose File Source')}</Text>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onPickImage)}>
                  <View style={[styles.iconWrap, { backgroundColor: COLORS.indigo + '15' }]}>
                    <Icon name="image-plus" size={24} color={COLORS.indigo} />
                  </View>
                  <Text style={[styles.actionText, { fontFamily }]}>{t('documents.sourceGallery', 'Gallery')}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onPickPdf)}>
                  <View style={[styles.iconWrap, { backgroundColor: COLORS.saffron + '15' }]}>
                    <Icon name="file-pdf-box" size={24} color={COLORS.saffron} />
                  </View>
                  <Text style={[styles.actionText, { fontFamily }]}>{t('documents.sourceFiles', 'PDF File')}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onScan)}>
                  <View style={[styles.iconWrap, { backgroundColor: COLORS.success + '15' }]}>
                    <Icon name="scanner" size={24} color={COLORS.success} />
                  </View>
                  <Text style={[styles.actionText, { fontFamily }]}>{t('documents.sourceScan', 'Scan Document')}</Text>
                </TouchableOpacity>
              </View>

            </Animated.View>
          </TouchableWithoutFeedback>
        </View>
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
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS['2xl'],
    borderTopRightRadius: RADIUS['2xl'],
    paddingBottom: 32,
    ...SHADOWS.lg,
  },
  handleWrap: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  actions: {
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: RADIUS.lg,
    marginBottom: 8,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
});

export default UploadSourceSheet;
