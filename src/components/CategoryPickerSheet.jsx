import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS, CATEGORY_COLORS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { CATEGORIES, getCategoryTransKey } from '../constants/templates';
import BottomSheetContainer from './ui/BottomSheetContainer';

const TEMPLATE_ICONS = {
  'Aadhaar': 'card-account-details', 'PAN': 'card-account-details-outline',
  'Passport': 'passport', 'Voter ID': 'vote', 'Driving Licence': 'car',
  'Ration Card': 'food-variant', 'Property Papers': 'home-city',
  'Electricity Bill': 'lightning-bolt', 'Vehicle RC': 'car-key',
  'Pollution Certificate': 'leaf', 'Insurance Policy': 'shield-check',
  'School/College Certificate': 'school', 'Medical Record': 'medical-bag', 'Other': 'file-document',
};

const CategoryPickerSheet = ({ visible, selectedCategory, onClose, onSelect }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const handleSelect = (category) => {
    onSelect(category);
    onClose();
  };

  return (
    <BottomSheetContainer visible={visible} onClose={onClose}>
      <View style={styles.header}>
                <Text style={[styles.title, { fontFamily }]}>{t('documents.chooseType', 'Choose Document Type')}</Text>
              </View>

              <ScrollView contentContainerStyle={styles.grid} showsVerticalScrollIndicator={false}>
                {CATEGORIES.map(cat => {
                  const isSelected = selectedCategory === cat;
                  const color = CATEGORY_COLORS[cat] || COLORS.indigo;
                  const catTransKey = getCategoryTransKey(cat);
                  const catTranslated = t(`documents.categories.${catTransKey}`, cat);
                  
                  return (
                    <TouchableOpacity
                      key={cat}
                      style={[styles.templateCard, isSelected && { borderColor: color, borderWidth: 2, backgroundColor: color + '08' }]}
                      onPress={() => handleSelect(cat)}
                    >
                      <Icon name={TEMPLATE_ICONS[cat] || 'file-document'} size={24} color={color} />
                      <Text style={[styles.templateLabel, { color: isSelected ? color : COLORS.textPrimary, fontFamily }]} numberOfLines={2}>{catTranslated}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 16,
    justifyContent: 'space-between',
    paddingBottom: 24,
  },
  templateCard: {
    width: '48%',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.lg,
    padding: 16,
    alignItems: 'center',
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
    shadowOpacity: 0.03,
  },
  templateLabel: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default CategoryPickerSheet;
