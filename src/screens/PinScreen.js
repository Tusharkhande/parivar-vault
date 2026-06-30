import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, BackHandler, StatusBar, Image, Pressable, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
  withSpring,
} from 'react-native-reanimated';
import { useAppContext, storage } from '../store';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import ReactNativeBiometrics from 'react-native-biometrics';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { COLORS, GRADIENTS } from '../constants/theme';
import { showSuccess, showError, showWarning } from '../utils/toast';
import ConfirmModal from '../components/ConfirmModal';

const AnimatedView = Animated.createAnimatedComponent(View);

const PinScreen = ({ isOverlay = false }) => {
  const { hasPin, savePin, verifyPin, isBiometricEnabled, unlockApp, toggleBiometric } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [lockTimeout, setLockTimeout] = useState(0);
  const [step, setStep] = useState(hasPin ? 'enter' : 'setup_1');
  const [showBiometricModal, setShowBiometricModal] = useState(false);

  // Animations
  const shakeX = useSharedValue(0);
  const dotScales = [useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];

  const shakeStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shakeX.value }],
  }));

  const triggerShake = useCallback(() => {
    shakeX.value = withSequence(
      withTiming(-12, { duration: 50 }),
      withTiming(12, { duration: 50 }),
      withTiming(-8, { duration: 50 }),
      withTiming(8, { duration: 50 }),
      withTiming(0, { duration: 50 }),
    );
  }, []);

  useEffect(() => {
    checkLockStatus();
    const interval = setInterval(checkLockStatus, 1000);
    if (hasPin && isBiometricEnabled) triggerBiometric();
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (isOverlay) {
      const backHandler = BackHandler.addEventListener('hardwareBackPress', () => true);
      return () => backHandler.remove();
    }
  }, [isOverlay]);

  const triggerBiometric = async () => {
    try {
      const rnBiometrics = new ReactNativeBiometrics();
      const { available, biometryType } = await rnBiometrics.isSensorAvailable();
      if (available && biometryType) {
        const { success } = await rnBiometrics.simplePrompt({ promptMessage: 'Unlock ParivarVault' });
        if (success) {
          showSuccess(t('toast.biometricSuccess', 'Authenticated successfully'));
          unlockApp();
          storage.set('failed_attempts', 0);
        } else {
          showError(t('toast.authFailed', 'Authentication Failed'), t('toast.usePin', 'Please use your PIN to unlock'));
        }
      }
    } catch (err) {
      showError(t('toast.authFailed', 'Authentication Failed'), t('toast.usePin', 'Please use your PIN to unlock'));
    }
  };

  const checkLockStatus = () => {
    const lockedUntil = storage.getNumber('locked_until');
    if (lockedUntil && lockedUntil > Date.now()) {
      setLockTimeout(Math.ceil((lockedUntil - Date.now()) / 1000));
    } else {
      setLockTimeout(0);
      if (lockedUntil) storage.remove('locked_until');
    }
  };

  const currentDisplay = step === 'setup_2' ? confirmPin : pin;

  // Animate dots when pin changes
  useEffect(() => {
    for (let i = 0; i < 4; i++) {
      dotScales[i].value = i < currentDisplay.length
        ? withSpring(1, { damping: 12, stiffness: 200 })
        : withTiming(0, { duration: 150 });
    }
  }, [currentDisplay]);

  const handleKeyPress = (num) => {
    if (lockTimeout > 0) return;
    if (step === 'setup_1' && pin.length < 4) setPin(pin + num);
    else if (step === 'setup_2' && confirmPin.length < 4) setConfirmPin(confirmPin + num);
    else if (step === 'enter' && pin.length < 4) setPin(pin + num);
  };

  const handleDelete = () => {
    if (step === 'setup_1') setPin(pin.slice(0, -1));
    else if (step === 'setup_2') setConfirmPin(confirmPin.slice(0, -1));
    else if (step === 'enter') setPin(pin.slice(0, -1));
  };

  useEffect(() => {
    if (step === 'setup_1' && pin.length === 4) {
      setTimeout(() => setStep('setup_2'), 300);
    } else if (step === 'setup_2' && confirmPin.length === 4) {
      if (pin === confirmPin) {
        if (!hasPin) {
          const rnBiometrics = new ReactNativeBiometrics();
          rnBiometrics.isSensorAvailable().then(({ available, biometryType }) => {
            if (available && biometryType) {
              setShowBiometricModal(true);
            } else {
              showSuccess(t('toast.settingSaved'));
              savePin(pin);
            }
          }).catch(() => {
            showSuccess(t('toast.settingSaved'));
            savePin(pin);
          });
        } else {
          showSuccess(t('toast.settingSaved'));
          savePin(pin);
        }
      } else {
        showError(t('toast.pinMismatch'));
        triggerShake();
        setPin('');
        setConfirmPin('');
        setStep('setup_1');
      }
    } else if (step === 'enter' && pin.length === 4) {
      handleVerify();
    }
  }, [pin, confirmPin]);

  const handleVerify = () => {
    if (verifyPin(pin)) {
      storage.set('failed_attempts', 0);
    } else {
      const attempts = (storage.getNumber('failed_attempts') || 0) + 1;
      storage.set('failed_attempts', attempts);
      setPin('');
      triggerShake();
      if (attempts >= 5) {
        const lockTime = Date.now() + 30 * 1000;
        storage.set('locked_until', lockTime);
        storage.set('failed_attempts', 0);
        showWarning(t('auth.tooManyAttempts'));
        checkLockStatus();
      } else {
        showError(t('auth.incorrectPin'), t('auth.attemptsRemaining', { count: 5 - attempts }));
      }
    }
  };

  const DotIndicator = ({ index }) => {
    const animStyle = useAnimatedStyle(() => ({
      transform: [{ scale: 0.6 + dotScales[index].value * 0.4 }],
      backgroundColor: dotScales[index].value > 0.5 ? COLORS.accent : 'transparent',
      borderColor: dotScales[index].value > 0.5 ? COLORS.accent : COLORS.white,
    }));
    return <AnimatedView style={[styles.dot, animStyle]} />;
  };

  return (
    <LinearGradient colors={GRADIENTS.pin} style={[styles.container, { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 }]}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <View style={styles.header}>
        <Image source={require('../assets/images/logo_icon.png')} style={{ width: 64, height: 64, marginBottom: 16 }} resizeMode="contain" />
        <Text style={[styles.appName, { fontFamily }]}>ParivarVault</Text>
        <Text style={[styles.subtitle, { fontFamily }]}>
          {hasPin
            ? (isOverlay ? t('auth.welcomeBack') : t('auth.enterPin'))
            : step === 'setup_1' ? t('auth.createPin') : t('auth.confirmPin')}
        </Text>
      </View>

      <AnimatedView style={[styles.dotsRow, shakeStyle]}>
        {[0, 1, 2, 3].map(i => <DotIndicator key={i} index={i} />)}
      </AnimatedView>

      {(lockTimeout > 0) && (
        <Text style={[styles.errorText, { fontFamily }]}>
          {t('auth.lockedFor', { seconds: lockTimeout })}
        </Text>
      )}

      {hasPin && isBiometricEnabled && (
        <TouchableOpacity style={styles.bioBtn} onPress={triggerBiometric}>
          <Icon name="fingerprint" size={22} color={COLORS.white} />
          <Text style={[styles.bioBtnText, { fontFamily }]}>{t('auth.useBiometrics')}</Text>
        </TouchableOpacity>
      )}

      <View style={styles.keypad}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(num => (
          <Pressable
            key={num}
            style={({ pressed }) => [styles.key, pressed && { backgroundColor: COLORS.accent }]}
            onPress={() => handleKeyPress(num.toString())}
            disabled={lockTimeout > 0}
          >
            <Text style={[styles.keyText, { fontFamily }]}>{num}</Text>
          </Pressable>
        ))}
        <View style={styles.keyEmpty} />
        <Pressable
          style={({ pressed }) => [styles.key, pressed && { backgroundColor: COLORS.accent }]}
          onPress={() => handleKeyPress('0')}
          disabled={lockTimeout > 0}
        >
          <Text style={[styles.keyText, { fontFamily }]}>0</Text>
        </Pressable>
        <TouchableOpacity style={styles.keyDelete} onPress={handleDelete}>
          <Icon name="backspace-outline" size={24} color="rgba(255,255,255,0.8)" />
        </TouchableOpacity>
      </View>

      <ConfirmModal 
        visible={showBiometricModal}
        title={t('settings.enableBiometric', 'Enable Biometrics')}
        message={t('onboarding.biometricPrompt', 'Would you like to use your fingerprint/face to unlock the app?')}
        confirmText={t('common.enable', 'Enable')}
        cancelText={t('common.skip', 'Skip')}
        onConfirm={() => {
          setShowBiometricModal(false);
          toggleBiometric(true);
          showSuccess(t('toast.settingSaved'));
          savePin(pin);
        }}
        onCancel={() => {
          setShowBiometricModal(false);
          showSuccess(t('toast.settingSaved'));
          savePin(pin);
        }}
      />
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  header: { alignItems: 'center', marginBottom: 40 },
  appName: { fontSize: 28, fontWeight: '700', color: COLORS.white, marginTop: 12 },
  subtitle: { fontSize: 14, color: 'rgba(255,255,255,0.7)', marginTop: 6 },
  dotsRow: { flexDirection: 'row', marginBottom: 20 },
  dot: {
    width: 18, height: 18, borderRadius: 9,
    borderWidth: 2, marginHorizontal: 10,
  },
  errorText: { color: '#FCA5A5', fontSize: 13, fontWeight: '600', marginBottom: 16 },
  bioBtn: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999,
    marginBottom: 24,
  },
  bioBtnText: { color: COLORS.white, fontSize: 14, fontWeight: '500', marginLeft: 8 },
  keypad: { width: 260, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  key: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: 'rgba(255,255,255,0.12)',
    justifyContent: 'center', alignItems: 'center', marginBottom: 14,
  },
  keyText: { fontSize: 26, fontWeight: '500', color: COLORS.white },
  keyEmpty: { width: 72, height: 72 },
  keyDelete: {
    width: 72, height: 72, borderRadius: 36,
    justifyContent: 'center', alignItems: 'center', marginBottom: 14,
  },
});

export default PinScreen;
