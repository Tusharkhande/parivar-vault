import React, { useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Text, StatusBar, BackHandler } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppContext } from '../store';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS } from '../constants/theme';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { formatDate } from '../utils/dateUtils';
import { getCategoryTransKey } from '../constants/templates';
import { useSelectionModeContext, useSelectionStateContext } from '../context/SelectionContext';
import SelectionHeader from '../components/SelectionHeader';
import BulkActionBar from '../components/BulkActionBar';
import BulkShareSheet from '../components/BulkShareSheet';
import ConfirmModal from '../components/ConfirmModal';
import ReminderFilterSheet from '../components/ReminderFilterSheet';
import { useBulkActions } from '../hooks/useBulkActions';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';

const ReminderCard = React.memo(({ item, member, t, fontFamily, isSelectionMode, isSelected, onToggle, onLongPress, navigation }) => {
  const expiryTime = new Date(item.expiryDate).getTime();
  const isExpired = expiryTime < Date.now();
  const daysLeft = Math.ceil((expiryTime - Date.now()) / (1000 * 60 * 60 * 24));
  
  const catTransKey = getCategoryTransKey(item.category);
  const catColor = CATEGORY_COLORS[item.category] || COLORS.indigo;
  const catTranslated = t(`documents.categories.${catTransKey}`, item.category);
  
  const statusColor = isExpired ? COLORS.error : daysLeft === 0 ? COLORS.warning : COLORS.primary;

  return (
    <TouchableOpacity
      style={[styles.tile, SHADOWS.sm, isSelectionMode && isSelected && styles.tileSelected]}
      activeOpacity={0.7}
      delayLongPress={400}
      onPress={isSelectionMode ? () => onToggle(item.id) : () => navigation.navigate('DocumentViewer', { documentId: item.id })}
      onLongPress={isSelectionMode ? null : () => onLongPress(item.id)}
    >
      <View style={[styles.tileAvatarFallback, { backgroundColor: statusColor + '15' }]}>
        <Icon name={isExpired ? 'alert-circle' : 'clock-outline'} size={24} color={statusColor} />
      </View>
      <View style={styles.tileContent}>
        <Text style={[styles.tileName, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
        <View style={styles.tileMeta}>
          <Text style={[styles.tileMember, { fontFamily }]} numberOfLines={1}>
            {member ? member.name : t('common.unknown', 'Unknown')}
          </Text>
          <Text style={styles.metaDot}>•</Text>
          <Text style={[styles.tileCat, { fontFamily }]}>{catTranslated}</Text>
        </View>
        <View style={styles.tileBadges}>
          <View style={[styles.badge, { backgroundColor: statusColor + '15' }]}>
            <Text style={[styles.badgeText, { color: statusColor, fontFamily }]}>
              {isExpired ? t('reminders.expiredDaysAgo', { days: Math.abs(daysLeft) }) : daysLeft === 0 ? t('reminders.expiresToday') : t('reminders.expiresIn', { days: daysLeft })}
            </Text>
          </View>
        </View>
      </View>
      
      {!isSelectionMode && (
        <View style={styles.dateRight}>
          <Text style={[styles.dateText, { fontFamily }]}>{formatDate(item.expiryDate)}</Text>
          <Icon name="chevron-right" size={20} color={COLORS.border} style={styles.chevron} />
        </View>
      )}
      
      {isSelectionMode && (
        <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
          {isSelected && <Icon name="check" size={14} color={COLORS.white} />}
        </View>
      )}
    </TouchableOpacity>
  );
}, (prev, next) => {
  return prev.isSelected === next.isSelected &&
         prev.isSelectionMode === next.isSelectionMode &&
         prev.item === next.item;
});

const RemindersScreen = ({ navigation }) => {
  const isFocused = useIsFocused();
  const { documents, members } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  
  const { isSelectionMode, exitSelectionMode, enterSelectionMode } = useSelectionModeContext();
  const { isSelected, toggleSelection, selectedCount } = useSelectionStateContext();
  const { progress, hideProgress, handleDelete, handleShareIndividually, handleShareZip, handleDownload } = useBulkActions();

  const [shareSheetVisible, setShareSheetVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);

  // Local state for Quick Filters & Bottom Sheet Filters
  const [filters, setFilters] = useState({
    status: 'all', // all, upcoming, today, overdue
    sort: 'dueDate', // dueDate, recentlyAdded, name
    members: []
  });

  const filteredDocs = useMemo(() => {
    let result = documents.filter(doc => doc.expiryDate);

    // Filter by member
    if (filters.members.length > 0) {
      result = result.filter(d => filters.members.includes(d.memberId));
    }

    // Quick filter by status
    const now = Date.now();
    if (filters.status === 'overdue') {
      result = result.filter(d => new Date(d.expiryDate).getTime() < now);
    } else if (filters.status === 'today') {
      result = result.filter(d => {
        const diff = new Date(d.expiryDate).getTime() - now;
        return diff >= 0 && diff <= 24 * 60 * 60 * 1000;
      });
    } else if (filters.status === 'upcoming') {
      result = result.filter(d => new Date(d.expiryDate).getTime() > now + 24 * 60 * 60 * 1000);
    }

    // Sort
    result.sort((a, b) => {
      if (filters.sort === 'dueDate') {
        return new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime();
      } else if (filters.sort === 'recentlyAdded') {
        return new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime();
      } else if (filters.sort === 'name') {
        return a.name.localeCompare(b.name);
      }
      return 0;
    });

    return result;
  }, [documents, filters]);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (isSelectionMode) {
          exitSelectionMode();
          return true;
        }
        return false;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [isSelectionMode, exitSelectionMode])
  );

  const nodocsMembers = useMemo(() => {
    return members.filter(member => {
      return !documents.some(d => d.memberId === member.id);
    });
  }, [members, documents]);

  const setQuickStatus = (status) => {
    setFilters(prev => ({ ...prev, status }));
  };
  
  const activeFilterCount = filters.members.length + (filters.sort !== 'dueDate' ? 1 : 0);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      {isFocused && <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />}
      
      <SelectionHeader allSelectableIds={filteredDocs.map(d => d.id)} />
      
      {/* APP BAR */}
      <View style={[styles.appBar, isSelectionMode && { opacity: 0 }]} pointerEvents={isSelectionMode ? 'none' : 'auto'}>
        <Text style={[styles.appBarTitle, { fontFamily }]}>{t('reminders.title', 'Reminders')}</Text>
        <View style={styles.appBarActions}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('HomeTab', { screen: 'Search' })}>
              <Icon name="magnify" size={26} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => setFilterSheetVisible(true)}>
              <Icon name="filter-variant" size={24} color={activeFilterCount > 0 ? COLORS.primary : COLORS.textPrimary} />
              {activeFilterCount > 0 && (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
      </View>

      {/* QUICK FILTERS */}
      <View style={[styles.quickFiltersWrap, isSelectionMode && { opacity: 0 }]} pointerEvents={isSelectionMode ? 'none' : 'auto'}>
        <FlatList
          horizontal
            showsHorizontalScrollIndicator={false}
            data={['all', 'upcoming', 'today', 'overdue']}
            keyExtractor={item => item}
            contentContainerStyle={styles.quickFiltersContent}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.chip, filters.status === item && styles.chipActive]}
                onPress={() => setQuickStatus(item)}
              >
                <Text style={[styles.chipText, { fontFamily }, filters.status === item && styles.chipTextActive]}>
                  {item === 'all' ? t('search.status_all', 'All') :
                   item === 'upcoming' ? t('search.status_upcoming', 'Upcoming') :
                   item === 'today' ? t('search.status_today', 'Today') :
                   t('search.status_overdue', 'Overdue')}
                </Text>
              </TouchableOpacity>
            )}
          />
        </View>

      <FlatList
        data={filteredDocs}
        keyExtractor={item => item.id}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        windowSize={10}
        initialNumToRender={8}
        renderItem={({ item }) => (
          <ReminderCard 
            item={item}
            member={members.find(m => m.id === item.memberId)}
            t={t}
            fontFamily={fontFamily}
            isSelectionMode={isSelectionMode}
            isSelected={isSelected(item.id)}
            onToggle={toggleSelection}
            onLongPress={enterSelectionMode}
            navigation={navigation}
          />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          filteredDocs.length === 0 && nodocsMembers.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconWrap}>
                <Icon name="bell-cancel-outline" size={64} color={COLORS.primaryLighter} />
              </View>
              <Text style={[styles.emptyTitle, { fontFamily }]}>{t('reminders.noRemindersTitle', 'No Reminders')}</Text>
              <Text style={[styles.emptyDesc, { fontFamily }]}>{t('reminders.noRemindersDesc', 'You don’t have any upcoming or overdue document renewals.')}</Text>
            </View>
          ) : filteredDocs.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconWrap}>
                <Icon name="filter-variant-remove" size={64} color={COLORS.primaryLighter} />
              </View>
              <Text style={[styles.emptyTitle, { fontFamily }]}>{t('search.noResults', 'No results found')}</Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          nodocsMembers.length > 0 && filters.status === 'all' && filters.members.length === 0 ? (
            <View style={styles.nodocsSection}>
              {filteredDocs.length > 0 && <View style={styles.divider} />}
              <View style={styles.sectionHeader}>
                <Icon name="folder-alert" size={20} color={COLORS.warning} />
                <Text style={[styles.sectionTitle, { fontFamily, color: COLORS.warning }]}>{t('dashboard.urgentAlerts', 'Needs Attention')}</Text>
              </View>
              {nodocsMembers.map(member => (
                <TouchableOpacity
                  key={member.id}
                  style={[styles.tile, SHADOWS.sm, { borderColor: COLORS.warning + '30', backgroundColor: COLORS.warning + '05' }]}
                  onPress={() => navigation.navigate('MemberDetail', { memberId: member.id })}
                >
                  <View style={[styles.tileAvatarFallback, { backgroundColor: COLORS.warning + '15' }]}>
                    <Icon name="alert-circle-outline" size={24} color={COLORS.warning} />
                  </View>
                  <View style={styles.tileContent}>
                    <Text style={[styles.tileName, { fontFamily }]} numberOfLines={1}>{member.name}</Text>
                    <Text style={[styles.tileMember, { fontFamily, color: COLORS.warning }]}>{t('dashboard.noDocumentsText', 'No documents uploaded')}</Text>
                  </View>
                  <Icon name="chevron-right" size={20} color={COLORS.border} style={styles.chevron} />
                </TouchableOpacity>
              ))}
            </View>
          ) : null
        }
      />

      <ReminderFilterSheet 
        visible={filterSheetVisible} 
        onClose={() => setFilterSheetVisible(false)} 
        filters={filters}
        setFilters={setFilters}
        members={members}
      />

      <BulkActionBar 
        onDelete={() => setDeleteModalVisible(true)}
        onShare={() => setShareSheetVisible(true)}
        onDownload={handleDownload}
      />

      <BulkShareSheet
        visible={shareSheetVisible}
        onClose={() => setShareSheetVisible(false)}
        onZip={() => { setShareSheetVisible(false); handleShareZip(); }}
        onIndividual={() => { setShareSheetVisible(false); handleShareIndividually(); }}
        onDownload={() => { setShareSheetVisible(false); handleDownload(); }}
      />

      <ConfirmModal
        visible={deleteModalVisible}
        title={t('bulk.deleteTitle', { count: selectedCount })}
        message={t('bulk.deleteBody', { count: selectedCount })}
        confirmText={t('common.delete')}
        danger
        onConfirm={() => {
          setDeleteModalVisible(false);
          handleDelete();
        }}
        onCancel={() => setDeleteModalVisible(false)}
      />

    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  appBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  appBarTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  appBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    padding: 8,
    marginLeft: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceVariant,
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: COLORS.accent,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  filterBadgeText: {
    color: '#FFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  quickFiltersWrap: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  quickFiltersContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
    shadowOpacity: 0.05,
  },
  chipActive: {
    backgroundColor: COLORS.primary + '15',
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
  list: { 
    padding: 16,
    paddingBottom: 100, 
  },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    overflow: 'hidden',
  },
  tileSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primary + '0A',
  },
  tileAvatarFallback: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tileContent: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'center',
  },
  tileName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  tileMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tileMember: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '400',
  },
  metaDot: {
    color: COLORS.textMuted,
    marginHorizontal: 6,
    fontSize: 12,
  },
  tileCat: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  tileBadges: {
    flexDirection: 'row',
    marginTop: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateRight: {
    alignItems: 'flex-end',
    flexDirection: 'row',
  },
  dateText: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  chevron: {
    marginLeft: 8,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  checkboxSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
  },
  emptyIconWrap: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    ...SHADOWS.md,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  nodocsSection: {
    marginTop: 16,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
});

export default RemindersScreen;
