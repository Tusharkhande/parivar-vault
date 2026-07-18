import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TouchableWithoutFeedback, Dimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, runOnJS } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';

const { height } = Dimensions.get('window');

const MemberActionSheet = ({ visible, member, onClose, onView, onEdit, onDelete }) => {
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

  if (!visible && translateY.value === height) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => handleClose()}>
      <View style={styles.container}>
        <TouchableWithoutFeedback onPress={() => handleClose()}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>
        
        <Animated.View style={[styles.sheet, animatedStyle]}>
          <View style={styles.handleWrap}>
            <View style={styles.handle} />
          </View>

          {member && (
            <View style={styles.header}>
              <Text style={[styles.title, { fontFamily }]} numberOfLines={1}>{member.name}</Text>
              <Text style={[styles.subtitle, { fontFamily }]}>{t(`relations.${member.relation.toLowerCase()}`, member.relation)}</Text>
            </View>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onEdit)}>
              <View style={[styles.iconWrap, { backgroundColor: COLORS.primary + '15' }]}>
                <Icon name="pencil" size={24} color={COLORS.primary} />
              </View>
              <View style={styles.actionTextWrap}>
                <Text style={[styles.actionText, { fontFamily }]}>{t('member.editMember', 'Edit Member')}</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onDelete)}>
              <View style={[styles.iconWrap, { backgroundColor: COLORS.errorSoft }]}>
                <Icon name="delete" size={24} color={COLORS.error} />
              </View>
              <View style={styles.actionTextWrap}>
                <Text style={[styles.actionText, { fontFamily, color: COLORS.error }]}>{t('member.deleteMember', 'Delete Member')}</Text>
                <Text style={[styles.actionSubtitle, { fontFamily }]}>{t('member.deleteWarningSubtitle', 'Remove this member and all associated documents.')}</Text>
              </View>
            </TouchableOpacity>
          </View>
          
          <View style={styles.cancelWrap}>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => handleClose()}>
              <Text style={[styles.cancelText, { fontFamily }]}>{t('common.cancel', 'Cancel')}</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingBottom: 24,
    ...SHADOWS.lg,
  },
  handleWrap: {
    alignItems: 'center',
    paddingVertical: 16,
  },
  handle: {
    width: 32,
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '500',
    textAlign: 'center',
  },
  actions: {
    paddingTop: 8,
    paddingHorizontal: 12,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: RADIUS.lg,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionTextWrap: {
    flex: 1,
  },
  actionText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  actionSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 18,
  },
  cancelWrap: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  cancelBtn: {
    paddingVertical: 16,
    alignItems: 'center',
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.lg,
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  }
});

export default MemberActionSheet;
