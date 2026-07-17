import React, { useMemo, useCallback, useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ScrollView, Text, StatusBar, Image, BackHandler } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import RNFS from 'react-native-fs';
import { useAppContext } from '../store';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS, SELECTION } from '../constants/theme';
import { useTranslation } from 'react-i18next';
import { getCategoryTransKey, CATEGORIES } from '../constants/templates';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useSelectionModeContext, useSelectionStateContext } from '../context/SelectionContext';
import SelectionHeader from '../components/SelectionHeader';
import BulkActionBar from '../components/BulkActionBar';
import BulkShareSheet from '../components/BulkShareSheet';
import BulkProgressSheet from '../components/BulkProgressSheet';
import BulkMoveModal from '../components/BulkMoveModal';
import ConfirmModal from '../components/ConfirmModal';
import { useBulkActions } from '../hooks/useBulkActions';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import DocumentActionSheet from '../components/DocumentActionSheet';
import SearchFilterSheet from '../components/SearchFilterSheet';
import { formatDate } from '../utils/dateUtils';
import { handleDirectShare } from '../utils/shareUtils';

const CATEGORY_ICONS = {
  aadhaar: 'card-account-details-outline',
  pan: 'card-text-outline',
  passport: 'passport',
  voterId: 'badge-account-outline',
  drivingLicence: 'card-account-details-star-outline',
  rationCard: 'book-open-page-variant-outline',
  propertyPapers: 'home-city-outline',
  electricityBill: 'lightning-bolt-outline',
  vehicleRc: 'car-info',
  pollutionCert: 'leaf-circle-outline',
  insurance: 'shield-car-outline',
  schoolCert: 'school-outline',
  medicalRecord: 'medical-bag',
  other: 'file-document-outline'
};

const DocListTile = React.memo(({ item, isSelectionMode, isSelected, onToggle, onLongPress, members, t, fontFamily, navigation }) => {
  const member = members.find(m => m.id === item.memberId);
  const isExpired = item.expiryDate && new Date(item.expiryDate).getTime() < Date.now();
  const catColor = CATEGORY_COLORS[item.category] || COLORS.textSecondary;
  const iconName = CATEGORY_ICONS[item.category] || 'file-document-outline';

  const [isLarge, setIsLarge] = useState(false);
  
  useEffect(() => {
    let isMounted = true;
    if (item.filePath) {
      RNFS.stat(item.filePath.replace('file://', ''))
        .then(stat => {
          if (isMounted && parseInt(stat.size, 10) > 10 * 1024 * 1024) {
            setIsLarge(true);
          }
        }).catch(() => {});
    }
    return () => { isMounted = false };
  }, [item.filePath]);

  const catTransKey = getCategoryTransKey(item.category);
  const catTranslated = t(`documents.categories.${catTransKey}`, item.category);

  return (
    <TouchableOpacity
      style={[styles.listTile, isSelectionMode && isSelected && styles.listTileSelected]}
      activeOpacity={0.7}
      delayLongPress={400}
      onPress={isSelectionMode ? () => onToggle(item.id) : () => navigation.navigate('DocumentViewer', { documentId: item.id })}
      onLongPress={isSelectionMode ? null : () => onLongPress(item)}
    >
      <View style={[styles.tileIconWrap, { backgroundColor: catColor + '15' }]}>
        <Icon name={iconName} size={24} color={catColor} />
      </View>
      <View style={styles.tileContent}>
        <Text style={[styles.tileTitle, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
        <Text style={[styles.tileOwner, { fontFamily }]} numberOfLines={1}>
          {member ? member.name : t('common.unknown', 'Unknown')} • {formatDate(item.dateAdded)}
        </Text>
        <View style={styles.tileBadges}>
          <View style={[styles.badge, { backgroundColor: catColor + '15' }]}>
            <Text style={[styles.badgeText, { color: catColor, fontFamily }]}>{catTranslated}</Text>
          </View>
          {isExpired && (
            <View style={[styles.badge, { backgroundColor: COLORS.errorSoft }]}>
              <Text style={[styles.badgeText, { color: COLORS.error, fontFamily }]}>Expired</Text>
            </View>
          )}
          {isLarge && (
            <View style={[styles.badge, { backgroundColor: COLORS.warningSoft }]}>
              <Text style={[styles.badgeText, { color: COLORS.warning, fontFamily }]}>Large File</Text>
            </View>
          )}
        </View>
      </View>
      {!isSelectionMode && (
        <Icon name="chevron-right" size={20} color={COLORS.border} style={styles.chevron} />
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

const VaultScreen = ({ navigation }) => {
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const { documents, members, suspendLock, resumeLock } = useAppContext();
  const { isSelectionMode, exitSelectionMode, enterSelectionMode } = useSelectionModeContext();
  const { isSelected, toggleSelection, selectedCount } = useSelectionStateContext();
  const { progress, hideProgress, handleDelete, handleShareIndividually, handleShareZip, handleDownload, handleMove } = useBulkActions();

  const [shareSheetVisible, setShareSheetVisible] = useState(false);
  const [moveModalVisible, setMoveModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const [actionSheetVisible, setActionSheetVisible] = useState(false);
  const [actionDoc, setActionDoc] = useState(null);

  const [filters, setFilters] = useState({
    types: ['document'],
    categories: [],
    members: [],
    status: 'all',
    sort: 'newest'
  });

  const filteredDocs = useMemo(() => {
    let result = [...documents];

    if (filters.categories.length > 0) {
      result = result.filter(d => filters.categories.includes(d.category));
    }
    if (filters.members.length > 0) {
      result = result.filter(d => filters.members.includes(d.memberId));
    }
    
    const now = Date.now();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    
    if (filters.status === 'valid') {
      result = result.filter(d => !d.expiryDate || new Date(d.expiryDate).getTime() >= now);
    } else if (filters.status === 'expired') {
      result = result.filter(d => d.expiryDate && new Date(d.expiryDate).getTime() < now);
    } else if (filters.status === 'expiring') {
      result = result.filter(d => d.expiryDate && new Date(d.expiryDate).getTime() >= now && (new Date(d.expiryDate).getTime() - now) < thirtyDaysMs);
    }

    result.sort((a, b) => {
      if (filters.sort === 'newest') return b.dateAdded - a.dateAdded;
      if (filters.sort === 'az') return a.name.localeCompare(b.name);
      if (filters.sort === 'za') return b.name.localeCompare(a.name);
      if (filters.sort === 'expiring') {
        if (!a.expiryDate && !b.expiryDate) return 0;
        if (!a.expiryDate) return 1;
        if (!b.expiryDate) return -1;
        return new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime();
      }
      return 0; // fallback for relevance or other missing sorts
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

  const handleLongPress = useCallback((doc) => {
    setActionDoc(doc);
    setActionSheetVisible(true);
  }, []);

  const handleActionSelectMultiple = () => {
    if (actionDoc) enterSelectionMode(actionDoc.id);
  };

  const handleActionShare = async () => {
    if (actionDoc) {
      const member = members.find(m => m.id === actionDoc.memberId);
      suspendLock();
      await handleDirectShare(actionDoc, member ? member.name : '');
      setTimeout(() => resumeLock(), 500);
    }
  };

  const handleActionEdit = () => {
    if (actionDoc) {
      navigation.navigate('DocumentForm', { editMode: true, documentId: actionDoc.id, memberId: actionDoc.memberId });
    }
  };

  const handleActionMove = () => {
    if (actionDoc) {
      enterSelectionMode(actionDoc.id);
      setTimeout(() => setMoveModalVisible(true), 100);
    }
  };

  const handleActionDelete = () => {
    if (actionDoc) {
      enterSelectionMode(actionDoc.id);
      setTimeout(() => setDeleteModalVisible(true), 100);
    }
  };

  const activeFilterCount = filters.categories.length + filters.members.length + (filters.status !== 'all' ? 1 : 0);

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.white }} /> 
      {isFocused && <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />}
      
      <SelectionHeader allSelectableIds={filteredDocs.map(d => d.id)} />

      {/* APP BAR */}
      <View style={[styles.appBar, isSelectionMode && { opacity: 0 }]} pointerEvents={isSelectionMode ? 'none' : 'auto'}>
          <Text style={[styles.appBarTitle, { fontFamily }]}>{t('documents.title', 'Documents')}</Text>
          <View style={styles.appBarActions}>
            <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('HomeTab', { screen: 'Search' })}>
              <Icon name="magnify" size={26} color={COLORS.textPrimary} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.iconBtn} onPress={() => setFilterSheetVisible(true)}>
              <Icon name="filter-variant" size={26} color={COLORS.textPrimary} />
              {activeFilterCount > 0 && (
                <View style={styles.filterBadge}>
                  <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
      </View>

      {/* CATEGORY CHIPS */}
      <View style={[styles.chipsWrapper, isSelectionMode && { opacity: 0 }]} pointerEvents={isSelectionMode ? 'none' : 'auto'}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            <TouchableOpacity 
              style={[styles.chip, filters.categories.length === 0 && styles.chipActive]}
              onPress={() => setFilters({ ...filters, categories: [] })}
            >
              <Text style={[styles.chipText, filters.categories.length === 0 && styles.chipTextActive, { fontFamily }]}>{t('documents.all', 'All')}</Text>
            </TouchableOpacity>
            {CATEGORIES.map(cat => {
              const isActive = filters.categories.includes(cat);
              const transKey = getCategoryTransKey(cat);
              const catColor = CATEGORY_COLORS[cat] || COLORS.textSecondary;
              
              return (
                <TouchableOpacity 
                  key={cat} 
                  style={[styles.chip, isActive && { backgroundColor: catColor + '20', borderColor: catColor }]}
                  onPress={() => {
                    const newCats = isActive 
                      ? filters.categories.filter(c => c !== cat)
                      : [...filters.categories, cat];
                    setFilters({ ...filters, categories: newCats });
                  }}
                >
                  <Text style={[styles.chipText, isActive && { color: catColor, fontWeight: '600' }, { fontFamily }]}>
                    {t(`documents.categories.${transKey}`, cat)}
                  </Text>
                </TouchableOpacity>
              )
            })}
          </ScrollView>
      </View>

      {/* DOCUMENT LIST */}
      <FlatList
        data={filteredDocs}
        keyExtractor={item => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: 100 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <DocListTile
            item={item}
            isSelectionMode={isSelectionMode}
            isSelected={isSelected(item.id)}
            onToggle={toggleSelection}
            onLongPress={handleLongPress}
            members={members}
            t={t}
            fontFamily={fontFamily}
            navigation={navigation}
          />
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Image source={require('../assets/images/logo_icon.png')} style={styles.watermark} resizeMode="contain" />
            <Icon name="file-search-outline" size={48} color={COLORS.textMuted} />
            <Text style={[styles.emptyText, { fontFamily }]}>{t('documents.noDocuments')}</Text>
          </View>
        }
      />

      {/* SHEETS & MODALS */}
      <DocumentActionSheet
        visible={actionSheetVisible}
        document={actionDoc}
        onClose={() => setActionSheetVisible(false)}
        onSelectMultiple={handleActionSelectMultiple}
        onShare={handleActionShare}
        onEdit={handleActionEdit}
        onMove={handleActionMove}
        onDelete={handleActionDelete}
      />

      <SearchFilterSheet
        visible={filterSheetVisible}
        onClose={() => setFilterSheetVisible(false)}
        filters={filters}
        setFilters={setFilters}
        members={members}
        hideTypes={true}
      />

      <BulkActionBar 
        showMove={true}
        onDelete={() => setDeleteModalVisible(true)}
        onShare={() => setShareSheetVisible(true)}
        onMove={() => setMoveModalVisible(true)}
        onDownload={handleDownload}
      />

      <BulkShareSheet
        visible={shareSheetVisible}
        onClose={() => setShareSheetVisible(false)}
        onZip={() => { setShareSheetVisible(false); handleShareZip(); }}
        onIndividual={() => { setShareSheetVisible(false); handleShareIndividually(); }}
        onDownload={() => { setShareSheetVisible(false); handleDownload(); }}
      />

      <BulkProgressSheet
        visible={progress.visible}
        title={progress.title}
        message={progress.message}
        current={progress.current}
        total={progress.total}
        isComplete={progress.isComplete}
        onClose={hideProgress}
      />

      <BulkMoveModal
        visible={moveModalVisible}
        onClose={() => setMoveModalVisible(false)}
        selectedCount={selectedCount}
        onMove={(memberId) => {
          setMoveModalVisible(false);
          handleMove(memberId);
        }}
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 16,
    backgroundColor: COLORS.white,
  },
  appBarTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
  },
  appBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.bg,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: COLORS.saffron,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.white,
  },
  filterBadgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '700',
  },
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
  list: { padding: 16 },
  listTile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 14,
    marginBottom: 8,
    ...SHADOWS.sm,
    shadowOpacity: 0.04,
  },
  listTileSelected: {
    backgroundColor: COLORS.primary + '0A',
    borderColor: COLORS.primary,
    borderWidth: 1,
  },
  tileIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  tileContent: {
    flex: 1,
  },
  tileTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  tileMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  tileOwner: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '400',
  },
  tileBadges: {
    flexDirection: 'row',
    gap: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  chevron: {
    marginLeft: 12,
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
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 15, color: COLORS.textMuted, marginTop: 12 },
  watermark: { position: 'absolute', top: 20, width: 80, height: 80, opacity: 0.05 },
});

export default VaultScreen;
