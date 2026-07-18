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
import DocumentCard from '../components/DocumentCard';
import CategoryChips from '../components/CategoryChips';

// Replaced by DocumentCard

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
      navigation.navigate('DocumentForm', { editMode: true, document: actionDoc, memberId: actionDoc.memberId });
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
      <CategoryChips
        selectedCategories={filters.categories}
        isSelectionMode={isSelectionMode}
        onCategoryPress={(cat) => {
          const isActive = filters.categories.includes(cat);
          const newCats = isActive 
            ? filters.categories.filter(c => c !== cat)
            : [...filters.categories, cat];
          setFilters({ ...filters, categories: newCats });
        }}
        onClear={() => setFilters({ ...filters, categories: [] })}
      />

      {/* DOCUMENT LIST */}
      <FlatList
        data={filteredDocs}
        keyExtractor={item => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: 100 + insets.bottom }]}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <DocumentCard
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
// Extracted into components
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 15, color: COLORS.textMuted, marginTop: 12 },
  watermark: { position: 'absolute', top: 20, width: 80, height: 80, opacity: 0.05 },
});

export default VaultScreen;
