import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, TouchableWithoutFeedback, Dimensions } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, runOnJS } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';

const { height } = Dimensions.get('window');

const ReminderFilterSheet = ({ visible, onClose, filters, setFilters, members }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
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

  if (!visible && translateY.value === height) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.container}>
        <TouchableWithoutFeedback onPress={handleClose}>
          <View style={styles.overlay} />
        </TouchableWithoutFeedback>
        
        <Animated.View style={[styles.sheetContainer, animatedStyle]}>
          <View style={styles.header}>
            <Text style={[styles.title, { fontFamily }]}>{t('search.filterBy', 'Filter By')}</Text>
            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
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
            <TouchableOpacity style={styles.applyBtn} onPress={handleClose}>
              <Text style={[styles.applyText, { fontFamily }]}>{t('search.apply', 'Apply')}</Text>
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
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: height * 0.85,
    ...SHADOWS.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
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
    padding: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 12,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  chipActive: {
    backgroundColor: COLORS.primary + '10',
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  chipTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    backgroundColor: COLORS.white,
    paddingBottom: 32,
  },
  resetBtn: {
    flex: 1,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.lg,
    marginRight: 8,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  resetText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  applyBtn: {
    flex: 2,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADIUS.lg,
    ...SHADOWS.md,
  },
  applyText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default ReminderFilterSheet;
