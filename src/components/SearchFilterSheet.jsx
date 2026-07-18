import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, CATEGORY_COLORS } from '../constants/theme';
import { CATEGORIES, getCategoryTransKey } from '../constants/templates';
import BottomSheetContainer from './ui/BottomSheetContainer';

const SearchFilterSheet = ({ visible, onClose, filters, setFilters, members, hideTypes = false }) => {
  const { t } = useTranslation();

  const toggleType = (type) => {
    const newTypes = filters.types.includes(type) 
      ? filters.types.filter(t => t !== type)
      : [...filters.types, type];
    setFilters({ ...filters, types: newTypes });
  };

  const toggleCategory = (cat) => {
    const newCats = filters.categories.includes(cat)
      ? filters.categories.filter(c => c !== cat)
      : [...filters.categories, cat];
    setFilters({ ...filters, categories: newCats });
  };

  const toggleMember = (memberId) => {
    const newMembers = filters.members.includes(memberId)
      ? filters.members.filter(m => m !== memberId)
      : [...filters.members, memberId];
    setFilters({ ...filters, members: newMembers });
  };

  const resetFilters = () => {
    setFilters({
      types: ['member', 'document'],
      categories: [],
      members: [],
      status: 'all',
      sort: 'relevance'
    });
  };

  return (
    <BottomSheetContainer visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <Text style={styles.title}>{t('search.filterBy', 'Filter By')}</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
          <Icon name="close" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* TYPE */}
        {!hideTypes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>TYPE</Text>
            <View style={styles.chipRow}>
              <TouchableOpacity 
                style={[styles.chip, filters.types.includes('member') && styles.chipActive]}
                onPress={() => toggleType('member')}
              >
                <Text style={[styles.chipText, filters.types.includes('member') && styles.chipTextActive]}>
                  {t('search.filterMembers', 'Members')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.chip, filters.types.includes('document') && styles.chipActive]}
                onPress={() => toggleType('document')}
              >
                <Text style={[styles.chipText, filters.types.includes('document') && styles.chipTextActive]}>
                  {t('search.filterDocuments', 'Documents')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* CATEGORY */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>CATEGORY</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
            <TouchableOpacity 
              style={[styles.chip, filters.categories.length === 0 && styles.chipActive]}
              onPress={() => setFilters({ ...filters, categories: [] })}
            >
              <Text style={[styles.chipText, filters.categories.length === 0 && styles.chipTextActive]}>All</Text>
            </TouchableOpacity>
            {CATEGORIES.map(cat => {
              const isActive = filters.categories.includes(cat);
              const catTransKey = getCategoryTransKey(cat);
              const catName = t(`documents.categories.${catTransKey}`, cat);
              return (
                <TouchableOpacity 
                  key={cat}
                  style={[styles.chip, isActive && styles.chipActive]}
                  onPress={() => toggleCategory(cat)}
                >
                  <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{catName}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* MEMBER */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>MEMBER</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
            <TouchableOpacity 
              style={[styles.chip, filters.members.length === 0 && styles.chipActive]}
              onPress={() => setFilters({ ...filters, members: [] })}
            >
              <Text style={[styles.chipText, filters.members.length === 0 && styles.chipTextActive]}>All</Text>
            </TouchableOpacity>
            {members.map(member => (
              <TouchableOpacity 
                key={member.id}
                style={[styles.chip, filters.members.includes(member.id) && styles.chipActive]}
                onPress={() => toggleMember(member.id)}
              >
                <Text style={[styles.chipText, filters.members.includes(member.id) && styles.chipTextActive]}>{member.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
        
        <View style={{ height: 40 }} />
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.resetBtn} onPress={resetFilters}>
          <Text style={styles.resetText}>{t('search.reset', 'Reset')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.applyBtn} onPress={onClose}>
          <Text style={styles.applyText}>{t('search.apply', 'Apply')}</Text>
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
  hScroll: {
    gap: 8,
    paddingRight: 16,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceVariant,
    borderWidth: 1,
    borderColor: 'transparent',
    marginRight: 8,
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

export default SearchFilterSheet;
