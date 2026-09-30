import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Text, StatusBar, BackHandler } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppContext } from '../store';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS } from '../constants/theme';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { formatDate } from '../utils/dateUtils';
import SelectableCard from '../components/SelectableCard';
import { getCategoryTransKey } from '../constants/templates';
import { useSelectionModeContext, useSelectionStateContext } from '../context/SelectionContext';
import SelectionHeader from '../components/SelectionHeader';
import BulkActionBar from '../components/BulkActionBar';
import BulkShareSheet from '../components/BulkShareSheet';
import ConfirmModal from '../components/ConfirmModal';
import ReminderFilterSheet from '../components/ReminderFilterSheet';
import EmptyState from '../components/ui/EmptyState';
import { useBulkActions } from '../hooks/useBulkActions';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import OverflowMenu from '../components/ui/OverflowMenu';
import OverflowMenuItem from '../components/ui/OverflowMenuItem';
import MemberPickerSheet from '../components/MemberPickerSheet';
import { handleDirectShare } from '../utils/shareUtils';
import { deleteFile } from '../utils/fs';
import { showInfo } from '../utils/toast';
import { ReminderListSkeleton } from '../components/ui/Skeleton';
const ReminderCard = React.memo(({ item, member, t, fontFamily, isSelectionMode, isSelected, onToggle, onLongPress, navigation, onShare, onMove, onEdit, onDelete }) => {
  const expiryTime = new Date(item.expiryDate).getTime();
  const isExpired = expiryTime < Date.now();
  const daysLeft = Math.ceil((expiryTime - Date.now()) / (1000 * 60 * 60 * 24));
  
  const catTransKey = getCategoryTransKey(item.category);
  const catColor = CATEGORY_COLORS[item.category] || COLORS.indigo;
  const catTranslated = t(`documents.categories.${catTransKey}`, item.category);
  
  const statusColor = isExpired ? COLORS.error : daysLeft === 0 ? COLORS.warning : COLORS.primary;

  const handleToggle = React.useCallback(() => onToggle(item.id), [onToggle, item.id]);
  const handlePress = React.useCallback(() => navigation.navigate('DocumentViewer', { documentId: item.id }), [navigation, item.id]);
  const handleLongPressCard = React.useCallback(() => onLongPress(item.id), [onLongPress, item.id]);

  return (
    <SelectableCard
      isSelectionMode={isSelectionMode}
      isSelected={isSelected}
      onToggle={handleToggle}
      onPress={handlePress}
      onLongPress={handleLongPressCard}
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
          {item.note && item.note.trim().length > 0 && (
            <View style={[styles.badge, { backgroundColor: COLORS.primary + '15', flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
              <Icon name="shield-lock-outline" size={12} color={COLORS.primary} />
              <Text style={[styles.badgeText, { color: COLORS.primary, fontFamily }]}>{t('notes.hasNotes', 'Has Notes')}</Text>
            </View>
          )}
          {item.relatedDocs && item.relatedDocs.length > 0 && (
            <View style={[styles.badge, { backgroundColor: COLORS.indigo + '15', flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
              <Icon name="link-variant" size={12} color={COLORS.indigo} />
              <Text style={[styles.badgeText, { color: COLORS.indigo, fontFamily }]}>
                {t('relatedDocs.linkedCount', { count: item.relatedDocs.length }, `${item.relatedDocs.length} Linked`)}
              </Text>
            </View>
          )}
        </View>
      </View>
      
      {!isSelectionMode && (
        <View style={styles.dateRight}>
          <Text style={[styles.dateText, { fontFamily }]}>{formatDate(item.expiryDate)}</Text>
          <View style={styles.chevron}>
            <OverflowMenu triggerIcon={<Icon name="dots-vertical" size={24} color={COLORS.textSecondary} />}>
              <OverflowMenuItem icon="share-outline" title={t('common.share', 'Share')} onPress={() => onShare && onShare(item)} />
              <OverflowMenuItem icon="folder-move" title={t('common.move', 'Move')} onPress={() => onMove && onMove(item)} />
              <OverflowMenuItem icon="pencil" title={t('common.edit', 'Edit')} onPress={() => onEdit && onEdit(item)} />
              <View style={{ height: 1, backgroundColor: COLORS.borderLight, marginVertical: 4 }} />
              <OverflowMenuItem icon="delete" title={t('common.delete', 'Delete')} onPress={() => onDelete && onDelete(item)} destructive />
            </OverflowMenu>
          </View>
        </View>
      )}
    </SelectableCard>
  );
}, (prev, next) => {
  return prev.isSelected === next.isSelected &&
         prev.isSelectionMode === next.isSelectionMode &&
         prev.item === next.item &&
         prev.member === next.member &&
         prev.fontFamily === next.fontFamily;
});

const RemindersScreen = ({ navigation }) => {
  const isFocused = useIsFocused();
  const { documents, members, backupHistory, saveDocuments, suspendLock, resumeLock } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  
  const { isSelectionMode, exitSelectionMode, enterSelectionMode } = useSelectionModeContext();
  const { isSelected, toggleSelection, selectedCount } = useSelectionStateContext();
  const { progress, hideProgress, handleDelete, handleShareIndividually, handleShareZip, handleDownload } = useBulkActions();

  const [shareSheetVisible, setShareSheetVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  const [singleMoveModalVisible, setSingleMoveModalVisible] = useState(false);
  const [singleDeleteModalVisible, setSingleDeleteModalVisible] = useState(false);
  const [actionDoc, setActionDoc] = useState(null);

  const handleActionShare = async (doc) => {
    if (doc) {
      suspendLock && suspendLock();
      const memberObj = members.find(m => m.id === doc.memberId);
      await handleDirectShare(doc, memberObj ? memberObj.name : '');
      setTimeout(() => resumeLock && resumeLock(), 500);
    }
  };

  const handleActionEdit = (doc) => {
    if (doc) {
      navigation.navigate('DocumentForm', { editMode: true, document: doc, memberId: doc.memberId });
    }
  };

  const handleActionMove = (doc) => {
    if (doc) {
      setActionDoc(doc);
      setSingleMoveModalVisible(true);
    }
  };

  const handleActionDelete = (doc) => {
    if (doc) {
      setActionDoc(doc);
      setSingleDeleteModalVisible(true);
    }
  };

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

  const needsBackup = useMemo(() => {
    if (members.length === 0 && documents.length === 0) return false;
    if (!backupHistory || backupHistory.length === 0) return true;
    
    const lastBackup = backupHistory[0];
    const daysSince = (Date.now() - lastBackup.date) / (1000 * 60 * 60 * 24);
    return daysSince > 30;
  }, [backupHistory, members.length, documents.length]);

  const setQuickStatus = (status) => {
    setFilters(prev => ({ ...prev, status }));
  };
  
  const activeFilterCount = filters.members.length + (filters.sort !== 'dueDate' ? 1 : 0);

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.white }} />
      <SafeAreaView edges={['left', 'right']} style={styles.container}>
      {isFocused && <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />}
      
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

      {loading ? (
        <ReminderListSkeleton count={4} />
      ) : (
      <FlatList
        data={filteredDocs}
        keyExtractor={item => item.id}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        windowSize={5}
        initialNumToRender={8}
        updateCellsBatchingPeriod={50}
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
            onShare={handleActionShare}
            onMove={handleActionMove}
            onEdit={handleActionEdit}
            onDelete={handleActionDelete}
          />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          filteredDocs.length === 0 && nodocsMembers.length === 0 && !needsBackup ? (
            <EmptyState
              icon="bell-check-outline"
              title={t('emptyState.reminders.title', "You're all caught up")}
              subtitle={t('emptyState.reminders.desc', "No actions need your attention right now.")}
            />
          ) : filteredDocs.length === 0 && (filters.status !== 'all' || filters.members.length > 0) ? (
            <EmptyState
              icon="filter-variant-remove"
              title={t('emptyState.noResults.title', 'No Results Found')}
              subtitle={t('emptyState.noResults.desc', 'Try another keyword or adjust your filters.')}
            />
          ) : null
        }
        ListFooterComponent={
          (nodocsMembers.length > 0 || needsBackup) && filters.status === 'all' && filters.members.length === 0 ? (
            <View style={styles.nodocsSection}>
              {filteredDocs.length > 0 && <View style={styles.divider} />}
              <View style={styles.sectionHeader}>
                <Icon name="alert-circle-outline" size={20} color={COLORS.textPrimary} />
                <Text style={[styles.sectionTitle, { fontFamily, color: COLORS.textPrimary }]}>{t('dashboard.urgentAlerts', 'Needs Attention')}</Text>
              </View>
              {nodocsMembers.map(member => (
                <TouchableOpacity
                  key={member.id}
                  style={[styles.attentionCard, { backgroundColor: 'rgba(217, 119, 6, 0.04)', borderColor: 'rgba(217, 119, 6, 0.15)' }]}
                  onPress={() => navigation.navigate('MemberDetail', { memberId: member.id })}
                  activeOpacity={0.7}
                >
                  <View style={[styles.attentionIconWrap, { backgroundColor: 'rgba(217, 119, 6, 0.1)' }]}>
                    <Icon name="alert-circle-outline" size={20} color={COLORS.warningDark} />
                  </View>
                  <View style={styles.attentionContent}>
                    <Text style={[styles.attentionName, { fontFamily }]} numberOfLines={1}>{member.name}</Text>
                    <Text style={[styles.attentionSub, { fontFamily }]}>{t('dashboard.noDocumentsText', 'Missing required documents')}</Text>
                  </View>
                  <View style={styles.reviewBtn}>
                    <Text style={[styles.reviewBtnText, { fontFamily }]}>{t('common.review', 'Review')}</Text>
                  </View>
                </TouchableOpacity>
              ))}

              {needsBackup && (
                <TouchableOpacity
                  style={[styles.attentionCard, { backgroundColor: 'rgba(217, 119, 6, 0.04)', borderColor: 'rgba(217, 119, 6, 0.15)' }]}
                  onPress={() => navigation.navigate('BackupCenter')}
                  activeOpacity={0.7}
                >
                  <View style={[styles.attentionIconWrap, { backgroundColor: 'rgba(217, 119, 6, 0.1)' }]}>
                    <Icon name="cloud-alert" size={20} color={COLORS.warningDark} />
                  </View>
                  <View style={styles.attentionContent}>
                    <Text style={[styles.attentionName, { fontFamily }]} numberOfLines={1}>{t('backupCenter.reminderTitle', 'Backup Recommended')}</Text>
                    <Text style={[styles.attentionSub, { fontFamily }]}>
                      {backupHistory && backupHistory.length > 0
                        ? t('backupCenter.reminderDescOld', "It's been over 30 days since your last backup.")
                        : t('backupCenter.reminderDescNew', "Your vault hasn't been backed up yet.")}
                    </Text>
                  </View>
                  <View style={styles.reviewBtn}>
                    <Text style={[styles.reviewBtnText, { fontFamily }]}>{t('backupCenter.backUpAction', 'Back Up')}</Text>
                  </View>
                </TouchableOpacity>
              )}
            </View>
          ) : null
        }
      />
      )}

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

      <MemberPickerSheet
        visible={singleMoveModalVisible}
        members={members}
        title={t('bulk.moveTitle', { count: 1 })}
        subtitle={null}
        onClose={() => setSingleMoveModalVisible(false)}
        onSelect={(member) => {
          setSingleMoveModalVisible(false);
          if (actionDoc) {
            const updatedDocs = documents.map(d => 
              d.id === actionDoc.id ? { ...d, memberId: member.id } : d
            );
            saveDocuments(updatedDocs);
            showInfo(t('common.moved', 'Moved'));
            setActionDoc(null);
          }
        }}
      />

      <ConfirmModal
        visible={singleDeleteModalVisible}
        title={t('common.delete')}
        message={t('documents.deleteConfirm', 'Are you sure you want to delete this document?')}
        confirmText={t('common.delete')}
        danger
        onConfirm={async () => {
          if (actionDoc) {
            await deleteFile(actionDoc.filePath);
            const newDocs = documents.filter(d => d.id !== actionDoc.id);
            saveDocuments(newDocs);
            showInfo(t('common.deleted', 'Deleted'));
            setSingleDeleteModalVisible(false);
            setActionDoc(null);
          }
        }}
        onCancel={() => setSingleDeleteModalVisible(false)}
      />

    </SafeAreaView>
    </View>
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
    color: COLORS.white,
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
  nodocsSection: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    marginLeft: 8,
  },
  attentionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADIUS.lg,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
  },
  attentionIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  attentionContent: {
    flex: 1,
  },
  attentionName: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  attentionSub: {
    fontSize: 13,
    color: COLORS.warningDark,
    fontWeight: '500',
  },
  reviewBtn: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(217, 119, 6, 0.1)',
    borderRadius: 999,
  },
  reviewBtnText: {
    color: COLORS.warningDark,
    fontSize: 13,
    fontWeight: '600',
  },
});

export default RemindersScreen;
