import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  Animated,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';

const getModalConfig = (mode, t) => {
  switch (mode) {
    case 'restore':
      return {
        icon: 'cloud-download-outline',
        iconColor: COLORS.primary,
        iconBg: COLORS.primary + '15',
        title: t('backup.restoreYourBackup', 'Restore Your Backup'),
        subtitle: t(
          'backup.restoreBackupDesc',
          'Enter the password used when creating this backup to decrypt and restore your vault.'
        ),
        confirmText: t('backup.restoreBackupAction', 'Restore Backup'),
      };
    case 'verify':
      return {
        icon: 'shield-check-outline',
        iconColor: COLORS.success,
        iconBg: COLORS.successSoft,
        title: t('backup.verifyBackupTitle', 'Verify Backup'),
        subtitle: t(
          'backup.verifyBackupDesc',
          "Enter the backup password to verify the file's cryptographic integrity."
        ),
        confirmText: t('backup.verifyBackupAction', 'Verify Backup'),
      };
    case 'create':
    default:
      return {
        icon: 'shield-lock-outline',
        iconColor: COLORS.primary,
        iconBg: COLORS.primary + '15',
        title: t('backup.secureBackup', 'Secure Your Backup'),
        subtitle: t(
          'backup.secureBackupDesc',
          'Set a password to encrypt and secure your backup. You will need this password to restore your data.'
        ),
        confirmText: t('backup.createBackupAction', 'Create Backup'),
      };
  }
};

const BackupPasswordModal = ({
  visible,
  mode = 'create',
  title,
  subtitle,
  confirmText,
  cancelText,
  onConfirm,
  onClose,
}) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const config = getModalConfig(mode, t);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');

  const scaleAnim = useRef(new Animated.Value(0.96)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      setPassword('');
      setConfirmPassword('');
      setShowPassword(false);
      setShowConfirmPassword(false);
      setError('');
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
      setError('');
    }
  }, [visible, scaleAnim, fadeAnim]);

  const isCreate = mode === 'create';

  const isSubmitDisabled = isCreate
    ? password.length === 0 || confirmPassword.length === 0
    : password.trim().length === 0;

  const handleSubmit = () => {
    if (isCreate) {
      if (password.length < 4) {
        setError(t('backup.passwordMinLength', 'Password must be at least 4 characters'));
        return;
      }
      if (password !== confirmPassword) {
        setError(t('backup.passwordMismatch', 'Passwords do not match'));
        return;
      }
    } else {
      if (password.trim().length === 0) {
        setError(t('backup.passwordRequired', 'Password is required'));
        return;
      }
    }

    setError('');
    if (onConfirm) {
      onConfirm(password);
    }
  };

  const handleTextChange = (setter) => (val) => {
    setter(val);
    if (error) setError('');
  };

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalOverlay}
      >
        <Animated.View
          style={[
            styles.modalContent,
            { opacity: fadeAnim, transform: [{ scale: scaleAnim }] },
          ]}
        >
          <View style={[styles.iconCircle, { backgroundColor: config.iconBg }]}>
            <Icon name={config.icon} size={24} color={config.iconColor} />
          </View>

          <Text style={[styles.modalTitle, { fontFamily }]}>
            {title || config.title}
          </Text>
          <Text style={[styles.modalSub, { fontFamily }]}>
            {subtitle || config.subtitle}
          </Text>

          <View style={styles.inputsWrapper}>
            <View style={[styles.inputBox, !!error && styles.inputBoxError]}>
              <Icon
                name="lock-outline"
                size={20}
                color={COLORS.textSecondary}
                style={styles.inputLeftIcon}
              />
              <TextInput
                style={[styles.input, { fontFamily }]}
                value={password}
                onChangeText={handleTextChange(setPassword)}
                secureTextEntry={!showPassword}
                placeholder={t('backup.password', 'Password')}
                placeholderTextColor={COLORS.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                onSubmitEditing={isCreate ? undefined : handleSubmit}
                returnKeyType={isCreate ? 'next' : 'done'}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((prev) => !prev)}
                style={styles.eyeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.7}
              >
                <Icon
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>

            {isCreate && (
              <View style={[styles.inputBox, !!error && styles.inputBoxError]}>
                <Icon
                  name="lock-check-outline"
                  size={20}
                  color={COLORS.textSecondary}
                  style={styles.inputLeftIcon}
                />
                <TextInput
                  style={[styles.input, { fontFamily }]}
                  value={confirmPassword}
                  onChangeText={handleTextChange(setConfirmPassword)}
                  secureTextEntry={!showConfirmPassword}
                  placeholder={t('backup.confirmPassword', 'Confirm Password')}
                  placeholderTextColor={COLORS.textMuted}
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={handleSubmit}
                  returnKeyType="done"
                />
                <TouchableOpacity
                  onPress={() => setShowConfirmPassword((prev) => !prev)}
                  style={styles.eyeBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  activeOpacity={0.7}
                >
                  <Icon
                    name={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={COLORS.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            )}

            {!!error && (
              <View style={styles.errorRow}>
                <Icon
                  name="alert-circle-outline"
                  size={16}
                  color={COLORS.error}
                  style={styles.errorIcon}
                />
                <Text style={[styles.errorText, { fontFamily }]}>{error}</Text>
              </View>
            )}
          </View>

          <View style={styles.modalBtns}>
            <Pressable
              style={({ pressed }) => [
                styles.btnCancel,
                pressed && { backgroundColor: 'rgba(0,0,0,0.04)' },
              ]}
              onPress={onClose}
              android_ripple={{ color: 'rgba(0,0,0,0.10)' }}
            >
              <Text style={[styles.btnCancelText, { fontFamily }]}>
                {cancelText || t('common.cancel', 'Cancel')}
              </Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.btnPrimary,
                isSubmitDisabled && { opacity: 0.5 },
                pressed && !isSubmitDisabled && { opacity: 0.9 },
              ]}
              disabled={isSubmitDisabled}
              onPress={handleSubmit}
              android_ripple={{ color: 'rgba(255,255,255,0.25)' }}
            >
              <Text style={[styles.btnPrimaryText, { fontFamily }]}>
                {confirmText || config.confirmText}
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.52)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: 24,
    padding: 24,
    width: '88%',
    maxWidth: 328,
    alignItems: 'center',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.16,
    shadowRadius: 28,
    elevation: 10,
  },
  iconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  modalTitle: {
    fontSize: 21,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 4,
  },
  modalSub: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 18,
    lineHeight: 20,
  },
  inputsWrapper: {
    width: '100%',
    marginBottom: 6,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.borderMedium,
    borderRadius: 16,
    backgroundColor: COLORS.gray50,
    paddingHorizontal: 12,
    height: 48,
    marginBottom: 10,
  },
  inputBoxError: {
    borderColor: COLORS.error,
    backgroundColor: COLORS.errorLight,
  },
  inputLeftIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  eyeBtn: {
    padding: 4,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  errorIcon: {
    marginRight: 6,
  },
  errorText: {
    fontSize: 13,
    color: COLORS.error,
    textAlign: 'center',
  },
  modalBtns: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
    marginTop: 10,
  },
  btnCancel: {
    flex: 1,
    height: 52,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.borderMedium,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: 'transparent',
  },
  btnCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  btnPrimary: {
    flex: 1,
    height: 52,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  btnPrimaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },
});

export default BackupPasswordModal;
