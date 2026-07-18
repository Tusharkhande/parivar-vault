import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TouchableWithoutFeedback, Dimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSpring, runOnJS } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';

const { height } = Dimensions.get('window');

const DocumentActionSheet = ({ visible, document, onClose, onSelectMultiple, onShare, onEdit, onMove, onDelete }) => {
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

              {document && (
                <View style={styles.header}>
                  <Text style={[styles.title, { fontFamily }]} numberOfLines={1}>{document.name}</Text>
                  <Text style={[styles.subtitle, { fontFamily }]}>{t('documents.documentDetails', 'Document Details')}</Text>
                </View>
              )}

              <View style={styles.actions}>
                {onSelectMultiple && (
                  <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onSelectMultiple)}>
                    <View style={[styles.iconWrap, { backgroundColor: COLORS.primary + '15' }]}>
                      <Icon name="checkbox-multiple-marked-outline" size={22} color={COLORS.primary} />
                    </View>
                    <Text style={[styles.actionText, { fontFamily }]}>{t('documents.selectMultiple', 'Select Multiple')}</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onShare)}>
                  <View style={[styles.iconWrap, { backgroundColor: COLORS.infoSoft }]}>
                    <Icon name="share-variant" size={22} color={COLORS.info} />
                  </View>
                  <Text style={[styles.actionText, { fontFamily }]}>{t('common.share', 'Share')}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onEdit)}>
                  <View style={[styles.iconWrap, { backgroundColor: COLORS.successSoft }]}>
                    <Icon name="pencil" size={22} color={COLORS.success} />
                  </View>
                  <Text style={[styles.actionText, { fontFamily }]}>{t('common.edit', 'Edit')}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onMove)}>
                  <View style={[styles.iconWrap, { backgroundColor: COLORS.warningSoft }]}>
                    <Icon name="folder-move" size={22} color={COLORS.warning} />
                  </View>
                  <Text style={[styles.actionText, { fontFamily }]}>{t('common.move', 'Move')}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onDelete)}>
                  <View style={[styles.iconWrap, { backgroundColor: COLORS.errorSoft }]}>
                    <Icon name="delete" size={22} color={COLORS.error} />
                  </View>
                  <Text style={[styles.actionText, { fontFamily, color: COLORS.error }]}>{t('common.delete', 'Delete')}</Text>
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
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingBottom: 30,
    ...SHADOWS.lg,
  },
  handleWrap: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: COLORS.border,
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
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textMuted,
  },
  actions: {
    paddingTop: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
});

export default DocumentActionSheet;
