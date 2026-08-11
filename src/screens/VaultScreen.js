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
import EmptyState from '../components/ui/EmptyState';
import BulkShareSheet from '../components/BulkShareSheet';
import BulkProgressSheet from '../components/BulkProgressSheet';
import MemberPickerSheet from '../components/MemberPickerSheet';
import ConfirmModal from '../components/ConfirmModal';
import { useBulkActions } from '../hooks/useBulkActions';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import SearchFilterSheet from '../components/SearchFilterSheet';
import { formatDate } from '../utils/dateUtils';
import { handleDirectShare } from '../utils/shareUtils';
import DocumentCard from '../components/DocumentCard';
import CategoryChips from '../components/CategoryChips';
import { deleteFile } from '../utils/fs';
import { showInfo } from '../utils/toast';
import { DocumentListSkeleton } from '../components/ui/Skeleton';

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
  const { saveDocuments } = useAppContext();

  const [shareSheetVisible, setShareSheetVisible] = useState(false);
  const [moveModalVisible, setMoveModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);
  
  const [singleMoveModalVisible, setSingleMoveModalVisible] = useState(false);
  const [singleDeleteModalVisible, setSingleDeleteModalVisible] = useState(false);
  const [actionDoc, setActionDoc] = useState(null);

  const [addPickerVisible, setAddPickerVisible] = useState(false);

  const handleAddDocument = () => {
    if (members.length === 1) {
      navigation.navigate('DocumentForm', { memberId: members[0].id, editMode: false });
    } else {
      setAddPickerVisible(true);
    }
  };

  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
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
    enterSelectionMode(doc.id);
  }, [enterSelectionMode]);

  const handleActionShare = async (doc) => {
    if (doc) {
      suspendLock();
      const member = members.find(m => m.id === doc.memberId);
      await handleDirectShare(doc, member ? member.name : '');
      setTimeout(() => resumeLock(), 500);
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
      {loading ? (
        <DocumentListSkeleton count={5} />
      ) : (
      <FlatList
        data={filteredDocs}
        keyExtractor={item => item.id}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={true}
        updateCellsBatchingPeriod={50}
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
            onShare={handleActionShare}
            onMove={handleActionMove}
            onEdit={handleActionEdit}
            onDelete={handleActionDelete}
          />
        )}
        ListEmptyComponent={
          documents.length === 0 ? (
            <EmptyState 
              icon="file-document-outline"
              title={t('emptyState.documents.title', 'No Documents Yet')}
              subtitle={t('emptyState.documents.desc', "Start building your family's secure vault by adding your first document.")}
              actionText={t('home.addDocument', 'Add Document')}
              onAction={handleAddDocument}
            />
          ) : (
            <EmptyState 
              icon="file-search-outline"
              title={t('emptyState.category.title', 'No Documents in this Category')}
              subtitle={t('emptyState.category.desc', 'Try another category or add a new document.')}
              actionText={t('common.clearFilters', 'Clear Filters')}
              onAction={() => setFilters({ types: ['document'], categories: [], members: [], status: 'all', sort: 'newest' })}
              secondaryActionText={t('home.addDocument', 'Add Document')}
              onSecondaryAction={handleAddDocument}
            />
          )
        }
      />
      )}

      {/* SHEETS & MODALS */}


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

      <MemberPickerSheet
        visible={moveModalVisible}
        members={members}
        title={t('bulk.moveTitle', { count: selectedCount })}
        subtitle={null}
        onClose={() => setMoveModalVisible(false)}
        onSelect={(member) => {
          setMoveModalVisible(false);
          handleMove(member.id);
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
      <MemberPickerSheet
        visible={addPickerVisible} 
        members={members} 
        title={t('documents.selectMemberTitle', 'Select Family Member')}
        subtitle={null}
        onClose={() => setAddPickerVisible(false)} 
        onSelect={(member) => { 
          setAddPickerVisible(false); 
          navigation.navigate('DocumentForm', { memberId: member.id, editMode: false }); 
        }} 
        onAddMember={() => { 
          setAddPickerVisible(false); 
          navigation.navigate('MemberForm'); 
        }}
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
  filterBadgeText: {
    color: COLORS.white,
    fontSize: 9,
    fontWeight: '700',
  }
});

export default VaultScreen;
