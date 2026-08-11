import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Modal, Animated } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';

const getDialogIconConfig = (title, danger, explicitIcon) => {
  if (explicitIcon) {
    return {
      name: explicitIcon,
      color: danger ? COLORS.error : COLORS.primary,
      bg: danger ? COLORS.errorSoft : COLORS.infoSoft,
    };
  }
  const tLower = (title || '').toLowerCase();
  if (danger || tLower.includes('delete') || tLower.includes('remove') || tLower.includes('clear')) {
    return { name: 'trash-can-outline', color: COLORS.error, bg: COLORS.errorSoft };
  }
  if (tLower.includes('logout') || tLower.includes('log out') || tLower.includes('sign out')) {
    return { name: 'logout-variant', color: COLORS.warningDark, bg: COLORS.warningSoft };
  }
  if (tLower.includes('success')) {
    return { name: 'check-circle-outline', color: COLORS.success, bg: COLORS.successSoft };
  }
  if (tLower.includes('warning') || tLower.includes('alert')) {
    return { name: 'alert-circle-outline', color: COLORS.warningDark, bg: COLORS.warningSoft };
  }
  return { name: 'alert-circle-outline', color: COLORS.primary, bg: COLORS.primaryLighter };
};

const ConfirmModal = ({ 
  visible, 
  title, 
  message, 
  onConfirm, 
  onCancel, 
  confirmText = 'Confirm', 
  cancelText = 'Cancel', 
  danger = false,
  icon 
}) => {
  const fontFamily = useLanguageFont();
  const iconConfig = getDialogIconConfig(title, danger, icon);

  const scaleAnim = useRef(new Animated.Value(0.96)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 190,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 190,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      scaleAnim.setValue(0.96);
      fadeAnim.setValue(0);
    }
  }, [visible, scaleAnim, fadeAnim]);

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onCancel}>
      <View style={styles.modalOverlay}>
        <Animated.View 
          style={[
            styles.modalContent, 
            { opacity: fadeAnim, transform: [{ scale: scaleAnim }] }
          ]}
        >
          <View style={[styles.iconCircle, { backgroundColor: iconConfig.bg }]}>
            <Icon name={iconConfig.name} size={24} color={iconConfig.color} />
          </View>

          <Text style={[styles.modalTitle, { fontFamily }]}>{title}</Text>
          <Text style={[styles.modalSub, { fontFamily }]}>{message}</Text>

          <View style={styles.modalBtns}>
            <Pressable 
              style={({ pressed }) => [
                styles.btnCancel,
                pressed && { backgroundColor: 'rgba(0,0,0,0.04)' }
              ]} 
              onPress={onCancel}
              android_ripple={{ color: 'rgba(0,0,0,0.10)' }}
            >
              <Text style={[styles.btnCancelText, { fontFamily }]}>{cancelText}</Text>
            </Pressable>

            <Pressable 
              style={({ pressed }) => [
                styles.btnPrimary, 
                danger ? { backgroundColor: COLORS.error } : { backgroundColor: COLORS.primary },
                pressed && { opacity: 0.9 }
              ]} 
              onPress={onConfirm}
              android_ripple={{ color: 'rgba(255,255,255,0.25)' }}
            >
              <Text style={[styles.btnPrimaryText, { fontFamily }]}>{confirmText}</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: { 
    flex: 1, 
    backgroundColor: 'rgba(0, 0, 0, 0.52)',
    justifyContent: 'center', 
    alignItems: 'center', 
    padding: 24 
  },
  modalContent: { 
    backgroundColor: COLORS.white, 
    borderRadius: 24, // Keep dialog corner radius at 24dp
    padding: 24, 
    width: '88%', 
    maxWidth: 328, // Reduced dialog width by 12dp (328dp)
    alignItems: 'center',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 28,
    elevation: 10, // Slightly increased shadow elevation
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8, // Reduced gap between icon -> title by 4dp
  },
  modalTitle: { 
    fontSize: 21, // 20-22sp with SemiBold weight
    fontWeight: '600', 
    color: COLORS.textPrimary, 
    textAlign: 'center',
    marginBottom: 2, // Reduced gap between title -> description by 4dp
  },
  modalSub: { 
    fontSize: 15, 
    color: COLORS.textSecondary, 
    textAlign: 'center',
    marginBottom: 20, 
    lineHeight: 21,
  },
  modalBtns: { 
    flexDirection: 'row', 
    width: '100%',
    gap: 12,
  },
  btnCancel: { 
    flex: 1, // Identical widths
    height: 52,
    borderRadius: 20, // 20dp button radius instead of very pill-shaped
    borderWidth: 1.5,
    borderColor: COLORS.borderMedium,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16, // Increased horizontal padding slightly
    backgroundColor: 'transparent',
  },
  btnCancelText: { 
    fontSize: 15, 
    fontWeight: '600', 
    color: COLORS.textPrimary 
  },
  btnPrimary: { 
    flex: 1, // Identical widths
    height: 52,
    borderRadius: 20, // 20dp button radius
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16, // Increased horizontal padding slightly
  },
  btnPrimaryText: { 
    fontSize: 15, 
    fontWeight: '600', 
    color: COLORS.white 
  },
});

export default ConfirmModal;
