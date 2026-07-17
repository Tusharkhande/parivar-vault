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
            <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onView)}>
              <View style={[styles.iconWrap, { backgroundColor: COLORS.infoSoft }]}>
                <Icon name="eye-outline" size={22} color={COLORS.info} />
              </View>
              <Text style={[styles.actionText, { fontFamily }]}>{t('common.view', 'View')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onEdit)}>
              <View style={[styles.iconWrap, { backgroundColor: COLORS.successSoft }]}>
                <Icon name="pencil" size={22} color={COLORS.success} />
              </View>
              <Text style={[styles.actionText, { fontFamily }]}>{t('common.edit', 'Edit')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.actionBtn} onPress={() => handleClose(onDelete)}>
              <View style={[styles.iconWrap, { backgroundColor: COLORS.errorSoft }]}>
                <Icon name="delete" size={22} color={COLORS.error} />
              </View>
              <Text style={[styles.actionText, { fontFamily, color: COLORS.error }]}>{t('common.delete', 'Delete')}</Text>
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
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingBottom: 24,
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
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  actions: {
    paddingTop: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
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

export default MemberActionSheet;
