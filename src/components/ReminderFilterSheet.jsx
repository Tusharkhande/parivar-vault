import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import BottomSheetContainer from './ui/BottomSheetContainer';

const ReminderFilterSheet = ({ visible, onClose, filters, setFilters, members }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const toggleMember = (memberId) => {
    const newMembers = filters.members.includes(memberId)
      ? filters.members.filter(m => m !== memberId)
      : [...filters.members, memberId];
    setFilters({ ...filters, members: newMembers });
  };

  const resetFilters = () => {
    setFilters({
      status: 'all',
      sort: 'dueDate',
      members: []
    });
  };

  return (
    <BottomSheetContainer visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <Text style={[styles.title, { fontFamily }]}>{t('search.filterBy', 'Filter By')}</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Icon name="close" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* SORT */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { fontFamily }]}>{t('search.sortBy', 'SORT BY')}</Text>
          <View style={styles.chipRow}>
            {['dueDate', 'recentlyAdded', 'name'].map(sortKey => (
              <TouchableOpacity 
                key={sortKey}
                style={[styles.chip, filters.sort === sortKey && styles.chipActive]}
                onPress={() => setFilters({ ...filters, sort: sortKey })}
              >
                <Text style={[styles.chipText, { fontFamily }, filters.sort === sortKey && styles.chipTextActive]}>
                  {t(`search.sort_${sortKey}`, sortKey === 'dueDate' ? 'Due Date' : sortKey === 'recentlyAdded' ? 'Recently Added' : 'Name')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* MEMBERS */}
        {members && members.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { fontFamily }]}>{t('search.filterMembers', 'MEMBERS')}</Text>
            <View style={styles.chipRow}>
              {members.map(member => (
                <TouchableOpacity 
                  key={member.id}
                  style={[styles.chip, filters.members.includes(member.id) && styles.chipActive]}
                  onPress={() => toggleMember(member.id)}
                >
                  <Text style={[styles.chipText, { fontFamily }, filters.members.includes(member.id) && styles.chipTextActive]}>
                    {member.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.resetBtn} onPress={resetFilters}>
          <Text style={[styles.resetText, { fontFamily }]}>{t('search.reset', 'Reset')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.applyBtn} onPress={onClose}>
          <Text style={[styles.applyText, { fontFamily }]}>{t('search.apply', 'Apply')}</Text>
        </TouchableOpacity>
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 16,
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
  scrollContent: {
    maxHeight: 400,
  },
  section: {
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceVariant,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  chipActive: {
    backgroundColor: COLORS.primary + '10',
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    marginTop: 8,
  },
  resetBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
  },
  resetText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  applyBtn: {
    flex: 2,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: RADIUS.full,
    alignItems: 'center',
  },
  applyText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.white,
  },
});

export default ReminderFilterSheet;
