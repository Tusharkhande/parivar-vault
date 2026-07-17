import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, TouchableWithoutFeedback, Dimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSpring, runOnJS } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS, CATEGORY_COLORS } from '../constants/theme';
import { CATEGORIES, getCategoryTransKey } from '../constants/templates';

const { height } = Dimensions.get('window');

const SearchFilterSheet = ({ visible, onClose, filters, setFilters, members, hideTypes = false }) => {
  const { t } = useTranslation();
  const translateY = useSharedValue(height);

  useEffect(() => {
    if (visible) {
      translateY.value = withTiming(0, { duration: 250 });
    } else {
      translateY.value = withTiming(height, { duration: 250 });
    }
  }, [visible]);

  const handleClose = () => {
    translateY.value = withTiming(height, { duration: 250 }, (isFinished) => {
      if (isFinished) {
        runOnJS(onClose)();
      }
    });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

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

  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.container}>
        <TouchableWithoutFeedback onPress={handleClose}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>
        
        <Animated.View style={[styles.sheetContainer, animatedStyle]}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('search.filterBy', 'Filter By')}</Text>
          <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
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
              {members?.map(m => {
                const isActive = filters.members.includes(m.id);
                return (
                  <TouchableOpacity 
                    key={m.id}
                    style={[styles.chip, isActive && styles.chipActive]}
                    onPress={() => toggleMember(m.id)}
                  >
                    <Text style={[styles.chipText, isActive && styles.chipTextActive]}>{m.name.split(' ')[0]}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          {/* STATUS */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>STATUS</Text>
            <View style={styles.chipRow}>
              {['all', 'valid', 'expiring', 'expired'].map(status => (
                <TouchableOpacity 
                  key={status}
                  style={[styles.chip, filters.status === status && styles.chipActive]}
                  onPress={() => setFilters({ ...filters, status })}
                >
                  <Text style={[styles.chipText, filters.status === status && styles.chipTextActive]}>
                    {t(`search.status_${status}`, status.charAt(0).toUpperCase() + status.slice(1))}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* SORTING */}
          <View style={[styles.section, { borderBottomWidth: 0 }]}>
            <Text style={styles.sectionTitle}>{t('search.sortBy', 'SORT BY')}</Text>
            <View style={styles.chipRow}>
              {['relevance', 'az', 'za', 'newest', 'expiring'].map(sort => (
                <TouchableOpacity 
                  key={sort}
                  style={[styles.chip, filters.sort === sort && styles.chipActive]}
                  onPress={() => setFilters({ ...filters, sort })}
                >
                  <Text style={[styles.chipText, filters.sort === sort && styles.chipTextActive]}>
                    {t(`search.sort_${sort}`, sort)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <View style={{height: 40}}/>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.resetBtn} onPress={resetFilters}>
            <Text style={styles.resetText}>{t('search.resetFilters', 'Reset Filters')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.applyBtn} onPress={handleClose}>
            <Text style={styles.applyText}>{t('search.apply', 'Apply')}</Text>
          </TouchableOpacity>
        </View>
      </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheetContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.card,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '85%',
    ...SHADOWS.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  closeBtn: {
    padding: 4,
  },
  scrollContent: {
    padding: 20,
  },
  section: {
    marginBottom: 20,
    paddingBottom: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 12,
    letterSpacing: 1,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hScroll: {
    gap: 8,
    paddingRight: 20,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: '#FFF',
  },
  footer: {
    flexDirection: 'row',
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  resetBtn: {
    flex: 1,
    padding: 14,
    alignItems: 'center',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 10,
  },
  resetText: {
    color: COLORS.textPrimary,
    fontWeight: '600',
    fontSize: 16,
  },
  applyBtn: {
    flex: 2,
    backgroundColor: COLORS.primary,
    padding: 14,
    alignItems: 'center',
    borderRadius: RADIUS.md,
  },
  applyText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 16,
  }
});

export default SearchFilterSheet;
