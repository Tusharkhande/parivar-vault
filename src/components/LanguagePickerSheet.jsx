import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import BottomSheetContainer from './ui/BottomSheetContainer';

const languages = [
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
    <BottomSheetContainer visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <Text style={[styles.title, { fontFamily }]}>{t('settings.selectLanguage', 'Select Language')}</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Icon name="close" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {languages.map((lang) => {
          const isActive = currentLanguage === lang.code;
          return (
            <TouchableOpacity
              key={lang.code}
              style={[styles.languageItem, isActive && styles.languageItemActive]}
              onPress={() => handleSelect(lang.code)}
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
        <View style={{ height: 24 }} />
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  closeBtn: {
    padding: 4,
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: RADIUS.full,
  },
  content: {
    paddingVertical: 8,
  },
  languageItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: RADIUS.lg,
    marginBottom: 8,
  },
  languageItemActive: {
    backgroundColor: COLORS.primary + '10',
  },
  languageLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  flag: {
    fontSize: 22,
    marginRight: 12,
  },
  languageName: {
    fontSize: 16,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  languageNameActive: {
    color: COLORS.primary,
    fontWeight: '600',
  }
});

export default LanguagePickerSheet;
