import React from 'react';
import { View, ScrollView, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { COLORS, CATEGORY_COLORS } from '../constants/theme';
import { CATEGORIES, getCategoryTransKey } from '../constants/templates';
import { useLanguageFont } from '../hooks/useLanguageFont';

const CategoryChips = ({ selectedCategories = [], onCategoryPress, onClear, isSelectionMode }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  return (
    <View style={[styles.chipsWrapper, isSelectionMode && { opacity: 0 }]} pointerEvents={isSelectionMode ? 'none' : 'auto'}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
        <TouchableOpacity 
          style={[styles.chip, selectedCategories.length === 0 && styles.chipActive]}
          onPress={onClear}
        >
          <Text style={[styles.chipText, selectedCategories.length === 0 && styles.chipTextActive, { fontFamily }]}>
            {t('documents.all', 'All')}
          </Text>
        </TouchableOpacity>
        {CATEGORIES.map(cat => {
          const isActive = selectedCategories.includes(cat);
          const transKey = getCategoryTransKey(cat);
          const catColor = CATEGORY_COLORS[cat] || COLORS.textSecondary;
          
          return (
            <TouchableOpacity 
              key={cat} 
              style={[styles.chip, isActive && { backgroundColor: catColor + '20', borderColor: catColor }]}
              onPress={() => onCategoryPress(cat)}
            >
              <Text style={[styles.chipText, isActive && { color: catColor, fontWeight: '600' }, { fontFamily }]}>
                {t(`documents.categories.${transKey}`, cat)}
              </Text>
            </TouchableOpacity>
          )
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  chipsWrapper: {
    backgroundColor: COLORS.white,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  chipsScroll: {
    paddingHorizontal: 24,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
});

export default CategoryChips;
