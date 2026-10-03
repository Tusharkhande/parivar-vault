import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { COLORS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';

const { width } = Dimensions.get('window');

const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
];

const MonthYearPicker = ({ minYear, maxYear, selectedMonth, selectedYear, onConfirm, onCancel }) => {
  const fontFamily = useLanguageFont();
  const { t } = useTranslation();

  const [month, setMonth] = useState(selectedMonth);
  const [year, setYear] = useState(selectedYear);

  const years = [];
  for (let y = minYear; y <= maxYear; y++) {
    years.push(y);
  }

  const yearScrollRef = useRef(null);

  useEffect(() => {
    // Scroll to the selected year roughly when opened
    if (yearScrollRef.current && years.length > 0) {
      const index = years.indexOf(year);
      if (index > -1) {
        setTimeout(() => {
          yearScrollRef.current?.scrollTo({ y: index * 48, animated: false });
        }, 100);
      }
    }
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.listsContainer}>
        {/* Months List */}
        <View style={styles.column}>
          <Text style={[styles.columnHeader, { fontFamily }]}>{t('common.month', 'Month')}</Text>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
            {MONTHS.map((m, index) => {
              const isSelected = month === index;
              return (
                <TouchableOpacity
                  key={m}
                  style={[styles.item, isSelected && styles.itemSelected]}
                  onPress={() => setMonth(index)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.itemText, { fontFamily }, isSelected && styles.itemTextSelected]}>
                    {m}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.divider} />

        {/* Years List */}
        <View style={styles.column}>
          <Text style={[styles.columnHeader, { fontFamily }]}>{t('common.year', 'Year')}</Text>
          <ScrollView 
            ref={yearScrollRef}
            showsVerticalScrollIndicator={false} 
            contentContainerStyle={styles.scrollContent}
          >
            {years.map((y) => {
              const isSelected = year === y;
              return (
                <TouchableOpacity
                  key={y}
                  style={[styles.item, isSelected && styles.itemSelected]}
                  onPress={() => setYear(y)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.itemText, { fontFamily }, isSelected && styles.itemTextSelected]}>
                    {y}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actionRow}>
        <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
          <Text style={[styles.cancelText, { fontFamily }]}>{t('common.cancel', 'Cancel')}</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.confirmBtn} 
          onPress={() => onConfirm(month, year)}
        >
          <Text style={[styles.confirmText, { fontFamily }]}>{t('common.selectMonthYear', 'Select Month & Year')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.white,
  },
  listsContainer: {
    flexDirection: 'row',
    flex: 1,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  column: {
    flex: 1,
  },
  divider: {
    width: 1,
    backgroundColor: COLORS.border,
    marginVertical: 16,
  },
  columnHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderColor: COLORS.border,
  },
  scrollContent: {
    paddingVertical: 8,
  },
  item: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderLeftWidth: 4,
    borderLeftColor: 'transparent',
  },
  itemSelected: {
    borderLeftColor: COLORS.saffron,
    backgroundColor: COLORS.saffron + '08',
  },
  itemText: {
    fontSize: 16,
    color: COLORS.textPrimary,
    fontWeight: '500',
    textAlign: 'center',
  },
  itemTextSelected: {
    color: COLORS.saffron,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    padding: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  confirmBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: RADIUS.md,
  },
  confirmText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default MonthYearPicker;
