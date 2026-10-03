import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS } from '../constants/theme';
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
    <BottomSheetContainer visible={visible} onClose={onClose} title={t('search.filterBy', 'Filter By')}>
      <ScrollView style={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* TYPE */}
        {!hideTypes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>{t('search.type', 'TYPE')}</Text>
            <View style={styles.chipRow}>
              {['member', 'document'].map(typeKey => {
                const isActive = filters.types.includes(typeKey);
                return (
                  <TouchableOpacity 
                    key={typeKey}
                    style={[styles.chip, isActive && styles.chipActive]}
                    onPress={() => toggleType(typeKey)}
                    activeOpacity={0.7}
                  >
                    {isActive && <Icon name="check" size={16} color={COLORS.white} style={styles.checkIcon} />}
                    <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
                      {t(`search.filter${typeKey === 'member' ? 'Members' : 'Documents'}`, typeKey === 'member' ? 'Members' : 'Documents')}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* CATEGORY */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('search.categoryLabel', 'CATEGORY')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
            <TouchableOpacity 
              style={[styles.chip, filters.categories.length === 0 && styles.chipActive]}
              onPress={() => setFilters({ ...filters, categories: [] })}
              activeOpacity={0.7}
            >
              {filters.categories.length === 0 && <Icon name="check" size={16} color={COLORS.white} style={styles.checkIcon} />}
              <Text style={[styles.chipText, filters.categories.length === 0 && styles.chipTextActive]}>{t('common.all', 'All')}</Text>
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
                  activeOpacity={0.7}
                >
                  {isActive && <Icon name="check" size={16} color={COLORS.white} style={styles.checkIcon} />}
                  <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{catName}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* MEMBER */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('search.memberLabel', 'MEMBER')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hScroll}>
            <TouchableOpacity 
              style={[styles.chip, filters.members.length === 0 && styles.chipActive]}
              onPress={() => setFilters({ ...filters, members: [] })}
              activeOpacity={0.7}
            >
              {filters.members.length === 0 && <Icon name="check" size={16} color={COLORS.white} style={styles.checkIcon} />}
              <Text style={[styles.chipText, filters.members.length === 0 && styles.chipTextActive]}>{t('common.all', 'All')}</Text>
            </TouchableOpacity>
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
                  <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{member.name}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
        
        <View style={{ height: 24 }} />
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.resetBtn} onPress={resetFilters} activeOpacity={0.7}>
          <Text style={styles.resetText}>{t('search.reset', 'Reset')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.applyBtn} onPress={onClose} activeOpacity={0.7}>
          <Text style={styles.applyText}>{t('search.apply', 'Apply')}</Text>
        </TouchableOpacity>
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  scrollContent: {
    maxHeight: 420,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 10,
    letterSpacing: 0.8,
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
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.borderMedium,
    marginRight: 8,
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

export default SearchFilterSheet;
