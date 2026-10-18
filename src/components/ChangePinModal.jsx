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
  Keyboard,
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { showError, showSuccess } from '../utils/toast';

const ChangePinModal = ({ visible, onClose, verifyPin, savePin }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const [step, setStep] = useState(1);
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const inputRef = useRef(null);
  const scaleAnim = useRef(new Animated.Value(0.96)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Lifecycle when modal opens/closes
  useEffect(() => {
    if (visible) {
      setStep(1);
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setShowPin(false);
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

      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    } else {
      Keyboard.dismiss();
      scaleAnim.setValue(0.96);
      fadeAnim.setValue(0);
      setIsFocused(false);
    }
  }, [visible, scaleAnim, fadeAnim]);

  // Focus input reliably on step transitions
  useEffect(() => {
    if (visible && step > 0) {
      setError('');
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [step, visible]);

  const handleClose = () => {
    Keyboard.dismiss();
    onClose();
  };

  const getCurrentValue = () => {
    if (step === 1) return currentPin;
    if (step === 2) return newPin;
    if (step === 3) return confirmPin;
    return '';
  };

  const handleTextChange = (text) => {
    const digitsOnly = text.replace(/[^0-9]/g, '').slice(0, 4);
    if (error) setError('');
    if (step === 1) setCurrentPin(digitsOnly);
    else if (step === 2) setNewPin(digitsOnly);
    else if (step === 3) setConfirmPin(digitsOnly);
  };

  const currentValue = getCurrentValue();
  const isSubmitDisabled = currentValue.length !== 4;

  const handleSubmit = () => {
    if (isSubmitDisabled) return;

    if (step === 1) {
      if (verifyPin(currentPin)) {
        setStep(2);
      } else {
        showError(t('common.error', 'Error'), t('pin.incorrectCurrentPin', 'Incorrect current PIN'));
        setError(t('pin.incorrectCurrentPin', 'Incorrect current PIN'));
        setCurrentPin('');
        inputRef.current?.focus();
      }
    } else if (step === 2) {
      setStep(3);
    } else if (step === 3) {
      if (newPin === confirmPin) {
        savePin(newPin);
        handleClose();
        showSuccess(t('pin.pinChangedSuccess', 'PIN changed successfully'));
      } else {
        showError(t('common.error', 'Error'), t('pin.pinsDontMatch', "PINs don't match"));
        setError(t('pin.pinsDontMatch', "PINs don't match"));
        setConfirmPin('');
        inputRef.current?.focus();
      }
    }
  };

  const handleBack = () => {
    setError('');
    if (step === 2) {
      setStep(1);
    } else if (step === 3) {
      setStep(2);
    } else {
      handleClose();
    }
  };

  const getStepDescription = () => {
    if (step === 1) return t('pin.enterCurrentPin', 'Enter your current PIN');
    if (step === 2) return t('pin.createNewPin', 'Create a new PIN');
    if (step === 3) return t('pin.confirmNewPin', 'Confirm your new PIN');
    return '';
  };

  const getPrimaryButtonText = () => {
    if (step === 3) return t('common.save', 'Save');
    return t('common.next', 'Next');
  };

  const getSecondaryButtonText = () => {
    if (step === 2 || step === 3) return t('common.back', 'Back');
    return t('common.cancel', 'Cancel');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={handleBack}
      onShow={() => {
        inputRef.current?.focus();
      }}
    >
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
          {/* Top Icon */}
          <View style={styles.iconCircle}>
            <Icon name="lock-reset" size={24} color={COLORS.primary} />
          </View>

          {/* Title and Subtitle */}
          <Text style={[styles.modalTitle, { fontFamily }]}>
            {t('settings.changePin', 'Change PIN')}
          </Text>
          <Text style={[styles.modalSub, { fontFamily }]}>
            {getStepDescription()}
          </Text>

          {/* Step Indicator Pills */}
          <View style={styles.stepIndicatorRow}>
            {[1, 2, 3].map((s) => (
              <View
                key={s}
                style={[
                  styles.stepDot,
                  s === step && styles.stepDotActive,
                  s < step && styles.stepDotCompleted,
                ]}
              />
            ))}
          </View>

          {/* Input Box */}
          <View style={styles.inputsWrapper}>
            <View
              style={[
                styles.inputBox,
                isFocused && styles.inputBoxFocused,
                !!error && styles.inputBoxError,
              ]}
            >
              <Icon
                name="shield-key-outline"
                size={20}
                color={isFocused ? COLORS.primary : COLORS.textSecondary}
                style={styles.inputLeftIcon}
              />
              <TextInput
                ref={inputRef}
                style={[
                  styles.input,
                  {
                    fontFamily,
                    textAlign: 'left',
                    writingDirection: 'ltr',
                  },
                ]}
                value={currentValue}
                onChangeText={handleTextChange}
                keyboardType="number-pad"
                maxLength={4}
                secureTextEntry={!showPin}
                placeholder="••••"
                placeholderTextColor={COLORS.textMuted}
                selectionColor={COLORS.primary}
                autoCapitalize="none"
                autoCorrect={false}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                onSubmitEditing={handleSubmit}
                returnKeyType={step === 3 ? 'done' : 'next'}
              />
              <TouchableOpacity
                onPress={() => setShowPin((prev) => !prev)}
                style={styles.eyeBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                activeOpacity={0.7}
              >
                <Icon
                  name={showPin ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={COLORS.textSecondary}
                />
              </TouchableOpacity>
            </View>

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

          {/* Action Buttons */}
          <View style={styles.modalBtns}>
            <Pressable
              style={({ pressed }) => [
                styles.btnCancel,
                pressed && { backgroundColor: 'rgba(0,0,0,0.04)' },
              ]}
              onPress={handleBack}
              android_ripple={{ color: 'rgba(0,0,0,0.10)' }}
            >
              <Text style={[styles.btnCancelText, { fontFamily }]}>
                {getSecondaryButtonText()}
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
                {getPrimaryButtonText()}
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
    backgroundColor: COLORS.primary + '15',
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
    marginBottom: 14,
    lineHeight: 20,
  },
  stepIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 16,
  },
  stepDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: COLORS.borderMedium,
  },
  stepDotActive: {
    width: 24,
    backgroundColor: COLORS.primary,
  },
  stepDotCompleted: {
    backgroundColor: COLORS.primaryLight,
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
    width: '100%',
  },
  inputBoxFocused: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.white,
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
    fontSize: 16,
    color: COLORS.textPrimary,
    paddingVertical: 0,
    textAlign: 'left',
    writingDirection: 'ltr',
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

export default ChangePinModal;
