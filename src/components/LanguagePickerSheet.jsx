import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import BottomSheetContainer from './ui/BottomSheetContainer';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇬🇧' },
  { code: 'hi', name: 'हिन्दी', flag: '🇮🇳' },
  { code: 'mr', name: 'मराठी', flag: '🇮🇳' },
  { code: 'ta', name: 'தமிழ்', flag: '🇮🇳' },
  { code: 'te', name: 'తెలుగు', flag: '🇮🇳' }
];

const LanguagePickerSheet = ({ visible, onClose, currentLanguage, onChangeLanguage }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const handleSelect = (code) => {
    onChangeLanguage(code);
    onClose();
  };

  return (
    <BottomSheetContainer 
      visible={visible} 
      onClose={onClose}
      title={t('settings.selectLanguage', 'Select Language')}
    >
      <View style={styles.content}>
        {SUPPORTED_LANGUAGES.map((lang) => {
          const isActive = currentLanguage === lang.code;
          return (
            <TouchableOpacity
              key={lang.code}
              style={[styles.languageItem, isActive && styles.languageItemActive]}
              onPress={() => handleSelect(lang.code)}
              activeOpacity={0.7}
            >
              <View style={styles.languageLeft}>
                <Text style={styles.flag}>{lang.flag}</Text>
                <Text style={[styles.languageName, { fontFamily }, isActive && styles.languageNameActive]}>
                  {lang.name}
                </Text>
              </View>
              {isActive && <Icon name="check-circle" size={22} color={COLORS.primary} />}
            </TouchableOpacity>
          );
        })}
        <View style={{ height: 12 }} />
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    paddingVertical: 8,
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: RADIUS.lg,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
    backgroundColor: COLORS.white,
    ...SHADOWS.sm,
    shadowOpacity: 0.04,
  },
  languageItemActive: {
    backgroundColor: COLORS.primaryLighter,
    borderColor: COLORS.primary,
    borderWidth: 1.5,
  },
  languageLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flag: {
    fontSize: 22,
    marginRight: 14,
  },
  languageName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  languageNameActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
});

export default React.memo(LanguagePickerSheet);
