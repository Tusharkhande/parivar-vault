import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import { useAppContext } from '../store';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { SUPPORTED_LANGUAGES } from '../components/LanguagePickerSheet';

const LanguageSelectionScreen = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const { language, setLanguageValue } = useAppContext();
  const [selected, setSelected] = useState(language || 'en');
  
  // Use font for current selected language preview, or default app font
  const fontFamily = useLanguageFont();

  const handleContinue = () => {
    // 1. Immediately apply the selected language to i18n so the rest of onboarding is translated
    i18n.changeLanguage(selected);
    
    // 2. Persist the selection using the global store (which handles storage.set)
    setLanguageValue(selected);
    
    // 3. Move to the next onboarding step
    navigation.replace('Onboarding');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Header / Logo Area */}
        <View style={styles.header}>
          <Image source={require('../assets/images/logo.png')} style={styles.logo} resizeMode="contain" />
          <Text style={[styles.title, { fontFamily }]}>{t('onboarding.chooseLanguage', 'Choose your language')}</Text>
          <Text style={[styles.subtitle, { fontFamily }]}>{t('onboarding.selectPreferredLanguage', 'Select your preferred language')}</Text>
        </View>

        {/* Language List */}
        <View style={styles.list}>
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isActive = selected === lang.code;
            return (
              <TouchableOpacity
                key={lang.code}
                style={[styles.languageCard, isActive && styles.languageCardActive]}
                onPress={() => setSelected(lang.code)}
                activeOpacity={0.7}
              >
                <Text style={[styles.languageName, isActive && styles.languageNameActive]}>
                  {lang.name}
                </Text>
                {isActive && <Icon name="check-circle" size={24} color={COLORS.primary} />}
              </TouchableOpacity>
            );
          })}
        </View>

      </ScrollView>

      {/* Footer / Continue Button */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.button} onPress={handleContinue} activeOpacity={0.8}>
          <Text style={[styles.buttonText, { fontFamily }]}>{t('common.continue', 'Continue')}</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  logo: {
    width: 64,
    height: 64,
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  list: {
    width: '100%',
  },
  languageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 18,
    paddingHorizontal: 20,
    borderRadius: RADIUS.lg,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: 'rgba(0, 0, 0, 0.05)',
    backgroundColor: COLORS.white,
    ...SHADOWS.sm,
    shadowOpacity: 0.03,
  },
  languageCardActive: {
    backgroundColor: COLORS.primaryLighter,
    borderColor: COLORS.primary,
  },
  languageName: {
    fontSize: 17,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  languageNameActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  footer: {
    paddingHorizontal: 24,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  button: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.md,
  },
  buttonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  },
});

export default LanguageSelectionScreen;
