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
    <BottomSheetContainer visible={visible} onClose={onClose} title={t('search.filterBy', 'Filter By')}>
      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* SORT */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { fontFamily }]}>{t('search.sortBy', 'SORT BY')}</Text>
          <View style={styles.chipRow}>
            {['dueDate', 'recentlyAdded', 'name'].map(sortKey => {
              const isActive = filters.sort === sortKey;
              return (
                <TouchableOpacity 
                  key={sortKey}
                  style={[styles.chip, isActive && styles.chipActive]}
                  onPress={() => setFilters({ ...filters, sort: sortKey })}
                  activeOpacity={0.7}
                >
                  {isActive && <Icon name="check" size={16} color={COLORS.white} style={styles.checkIcon} />}
                  <Text style={[styles.chipText, { fontFamily }, isActive && styles.chipTextActive]}>
                    {t(`search.sort_${sortKey}`, sortKey === 'dueDate' ? 'Due Date' : sortKey === 'recentlyAdded' ? 'Recently Added' : 'Name')}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* MEMBERS */}
        {members && members.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { fontFamily }]}>{t('search.filterMembers', 'MEMBERS')}</Text>
            <View style={styles.chipRow}>
              {members.map(member => {
                const isActive = filters.members.includes(member.id);
                return (
                  <TouchableOpacity 
                    key={member.id}
                    style={[styles.chip, isActive && styles.chipActive]}
                    onPress={() => toggleMember(member.id)}
                    activeOpacity={0.7}
                  >
                    {isActive && <Icon name="check" size={16} color={COLORS.white} style={styles.checkIcon} />}
                    <Text style={[styles.chipText, { fontFamily }, isActive && styles.chipTextActive]}>
                      {member.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.resetBtn} onPress={resetFilters} activeOpacity={0.7}>
          <Text style={[styles.resetText, { fontFamily }]}>{t('search.reset', 'Reset')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.applyBtn} onPress={onClose} activeOpacity={0.7}>
          <Text style={[styles.applyText, { fontFamily }]}>{t('search.apply', 'Apply')}</Text>
        </TouchableOpacity>
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.borderMedium,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  checkIcon: {
    marginRight: 6,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: COLORS.white,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingTop: 12,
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
