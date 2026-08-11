import React, { useRef, useState } from 'react';
import { View, Text, StyleSheet, Dimensions, TouchableOpacity, ScrollView, StatusBar, Image, Modal, TextInput, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  interpolateColor,
  interpolate,
  Extrapolation,
  withTiming,
} from 'react-native-reanimated';
import LottieView from 'lottie-react-native';
import { useNavigation } from '@react-navigation/native';
import { useAppContext } from '../store';
import { COLORS, GRADIENTS, SHADOWS, RADIUS } from '../constants/theme';
import LinearGradient from 'react-native-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { pick } from '@react-native-documents/picker';
import { restoreBackup } from '../utils/backup';
import { showSuccess, showError } from '../utils/toast';

const { width, height } = Dimensions.get('window');

const OnboardingScreen = () => {
  const scrollX = useSharedValue(0);
  const scrollRef = useRef(null);
  const navigation = useNavigation();
  const { completeOnboarding, saveMembers, saveDocuments } = useAppContext();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [backupModal, setBackupModal] = useState(false);
  const [backupPwd, setBackupPwd] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const SLIDES = [
    {
      id: 0,
      title: t('onboarding.slide1Title'),
      subtitle: t('onboarding.slide1Subtitle'),
      bg: COLORS.primaryLighter,
      animation: require('../assets/animations/onboarding1.json'),
    },
    {
      id: 1,
      title: t('onboarding.slide2Title'),
      subtitle: t('onboarding.slide2Subtitle'),
      bg: COLORS.accentLight,
      animation: require('../assets/animations/onboarding2.json'),
    },
    {
      id: 2,
      title: t('onboarding.slide3Title'),
      subtitle: t('onboarding.slide3Subtitle'),
      bg: COLORS.successSoft,
      animation: require('../assets/animations/onboarding3.json'),
    },
  ];

  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.value = event.contentOffset.x;
  });

  const handleNext = (index) => {
    if (index < SLIDES.length - 1) {
      scrollRef.current?.scrollTo({ x: width * (index + 1), animated: true });
    }
  };

  const handleFinish = () => {
    completeOnboarding();
    // Navigation will auto-switch RootNavigator state
  };

  const handleRestore = async () => {
    try {
      const res = await pick({
        mode: 'import',
        allowMultiSelection: false,
        copyTo: 'cachesDirectory',
      });
      setSelectedFile(res[0]);
      setBackupModal(true);
    } catch (e) {
      if (e.message !== 'User canceled document picker') {
        showError(t('common.error', 'Error'), t('backup.restoreFailed', 'Failed to read file'));
      }
    }
  };

  const executeRestore = async () => {
    if (!backupPwd) { showError(t('common.error', 'Error'), t('backup.wrongPassword')); return; }
    try {
      setBackupModal(false);
      setLoadingProgress(0);
      setLoadingMessage(t('backup.restoreStarted', 'Starting restore...'));
      setIsProcessing(true);
      
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const filePath = selectedFile.fileCopyUri ? selectedFile.fileCopyUri.replace('file://', '') : selectedFile.uri;
      const restoredData = await restoreBackup(filePath, backupPwd, (progress, message) => {
        setLoadingProgress(progress);
        setLoadingMessage(t(`backup.progress.${message}`, message));
      });
      
      if (restoredData) {
        if (restoredData.members) saveMembers(restoredData.members);
        if (restoredData.documents) saveDocuments(restoredData.documents);
      }
      
      showSuccess(t('backup.restoreSuccess'));
      completeOnboarding();
    } catch (e) {
      setIsProcessing(false);
      if (e.message?.includes('password') || e.message?.includes('corrupted')) {
        showError(t('common.error', 'Error'), t('backup.wrongPassword'));
      } else {
        showError(t('common.error', 'Error'), t('backup.restoreFailed'));
      }
    }
  };

  const bgStyle = useAnimatedStyle(() => {
    const backgroundColor = interpolateColor(
      scrollX.value,
      [0, width, width * 2],
      [SLIDES[0].bg, SLIDES[1].bg, SLIDES[2].bg]
    );
    return { backgroundColor };
  });

  return (
    <Animated.View style={[styles.container, bgStyle]}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      {/* Header Skip Button */}
      <View style={[styles.header, { marginTop: insets.top + 16 }]}>
        <Animated.View style={useAnimatedStyle(() => ({
          opacity: interpolate(scrollX.value, [width * 1.5, width * 2], [1, 0], Extrapolation.CLAMP)
        }))}>
          <TouchableOpacity onPress={handleFinish} style={styles.skipButton}>
            <Text style={[styles.skipText, { fontFamily }]}>{t('common.skip')}</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>

      <Animated.ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
      >
        {SLIDES.map((slide, index) => {
          return (
            <View key={slide.id} style={styles.slide}>
              {index > 0 && (
                <Image 
                  source={require('../assets/images/logo_icon.png')} 
                  style={styles.cornerLogo} 
                  resizeMode="contain" 
                />
              )}
              <View style={styles.lottieContainer}>
                {index === 0 && (
                  <Image 
                    source={require('../assets/images/logo.png')} 
                    style={styles.mainLogo} 
                    resizeMode="contain" 
                  />
                )}
                <LottieView
                  source={slide.animation}
                  autoPlay
                  loop
                  style={styles.lottie}
                />
              </View>
              <View style={styles.textContainer}>
                <Text style={[styles.title, { fontFamily }]}>{slide.title}</Text>
                <Text style={[styles.subtitle, { fontFamily }]}>{slide.subtitle}</Text>
              </View>

              <View style={[styles.bottomSection, { paddingBottom: insets.bottom + 24 }]}>
                <View style={styles.dotsContainer}>
                  {SLIDES.map((_, i) => {
                    const dotStyle = useAnimatedStyle(() => {
                      const dotWidth = interpolate(
                        scrollX.value,
                        [(i - 1) * width, i * width, (i + 1) * width],
                        [8, 24, 8],
                        Extrapolation.CLAMP
                      );
                      const opacity = interpolate(
                        scrollX.value,
                        [(i - 1) * width, i * width, (i + 1) * width],
                        [0.3, 1, 0.3],
                        Extrapolation.CLAMP
                      );
                      const color = interpolateColor(
                        scrollX.value,
                        [(i - 1) * width, i * width, (i + 1) * width],
                        [COLORS.gray300, COLORS.primary, COLORS.gray300]
                      );
                      return { width: dotWidth, opacity, backgroundColor: color };
                    });

                    return <Animated.View key={i} style={[styles.dot, dotStyle]} />;
                  })}
                </View>

                {index < 2 ? (
                  <TouchableOpacity style={styles.nextButton} onPress={() => handleNext(index)}>
                    <Text style={[styles.nextText, { fontFamily }]}>{t('common.next')} →</Text>
                  </TouchableOpacity>
                ) : (
                  <View style={styles.finishContainer}>
                    <TouchableOpacity onPress={handleFinish} activeOpacity={0.8}>
                      <LinearGradient colors={GRADIENTS.accent} style={styles.getStartedButton}>
                        <Text style={[styles.getStartedText, { fontFamily }]}>{t('onboarding.getStarted')}</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleRestore} style={styles.restoreButton}>
                      <Text style={[styles.restoreText, { fontFamily }]}>{t('onboarding.restoreBackup')}</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </Animated.ScrollView>

      {/* Backup Password Modal */}
      <Modal visible={backupModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, SHADOWS.lg]}>
            <Text style={[styles.modalTitle, { fontFamily }]}>{t('backup.restoreTitle', 'Restore Backup')}</Text>
            <Text style={[styles.modalSub, { fontFamily }]}>{t('backup.restorePassword', 'Enter Backup Password')}</Text>
            <TextInput
              style={[styles.modalInput, { fontFamily }]}
              secureTextEntry
              value={backupPwd}
              onChangeText={setBackupPwd}
              placeholder="Password"
              placeholderTextColor={COLORS.textMuted}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalBtnSecondary} onPress={() => setBackupModal(false)}>
                <Text style={[styles.modalBtnSecondaryText, { fontFamily }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalBtnPrimary} onPress={executeRestore}>
                <Text style={[styles.modalBtnPrimaryText, { fontFamily }]}>{t('common.confirm')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Loading Overlay */}
      <Modal transparent visible={isProcessing} animationType="none">
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} style={{ transform: [{ scale: 1.5 }] }} />
          <Text style={[styles.loadingText, { fontFamily }]}>{loadingMessage}</Text>
          <Text style={{ fontFamily, color: COLORS.white, marginTop: 8, fontSize: 13, opacity: 0.8 }}>{loadingProgress}%</Text>
        </View>
      </Modal>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    height: 40,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 24,
  },
  skipButton: {
    padding: 8,
  },
  skipText: {
    color: COLORS.textSecondary,
    fontSize: 16,
    fontWeight: '500',
  },
  slide: {
    width,
    height: height - 100,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  lottieContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    width: '100%',
  },
  mainLogo: {
    width: 160,
    height: 60,
    marginBottom: 20,
  },
  cornerLogo: {
    position: 'absolute',
    top: 40,
    left: 24,
    width: 40,
    height: 40,
  },
  lottie: {
    width: width * 0.8,
    height: 280,
  },
  textContainer: {
    flex: 0.3,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  title: {
    fontSize: 26,
    fontWeight: 'bold',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  bottomSection: {
    flex: 0.3,
    width: '100%',
    paddingHorizontal: 24,
    justifyContent: 'flex-end',
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 32,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  nextButton: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  nextText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
  finishContainer: {
    width: '100%',
  },
  getStartedButton: {
    paddingVertical: 16,
    borderRadius: 16,
    alignItems: 'center',
  },
  getStartedText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: 'bold',
  },
  restoreButton: {
    marginTop: 16,
    alignItems: 'center',
  },
  restoreText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '500',
    textDecorationLine: 'underline',
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalContent: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 24, width: '100%' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 8 },
  modalSub: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 20 },
  modalInput: { borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: 16, paddingVertical: 12, fontSize: 16, color: COLORS.textPrimary, marginBottom: 24 },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  modalBtnSecondary: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADIUS.md },
  modalBtnSecondaryText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  modalBtnPrimary: { backgroundColor: COLORS.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: RADIUS.md },
  modalBtnPrimaryText: { fontSize: 14, fontWeight: '600', color: COLORS.white },
  loadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 24,
    fontSize: 15,
    color: COLORS.white,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});

export default OnboardingScreen;
