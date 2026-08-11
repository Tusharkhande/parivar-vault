import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Text, ScrollView, Image, Modal, TouchableWithoutFeedback, StatusBar, BackHandler } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import RNFS from 'react-native-fs';
import { useAppContext } from '../store';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, SELECTION } from '../constants/theme';
import ConfirmModal from '../components/ConfirmModal';
import { handleDirectShare } from '../utils/shareUtils';
import { showInfo } from '../utils/toast';
import { deleteFile } from '../utils/fs';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { formatDate } from '../utils/dateUtils';
import { useSelectionModeContext, useSelectionStateContext } from '../context/SelectionContext';
import SelectionHeader from '../components/SelectionHeader';
import BulkActionBar from '../components/BulkActionBar';
import BulkShareSheet from '../components/BulkShareSheet';
import BulkProgressSheet from '../components/BulkProgressSheet';
import MemberPickerSheet from '../components/MemberPickerSheet';
import { useBulkActions } from '../hooks/useBulkActions';
import { useFocusEffect } from '@react-navigation/native';
import CategoryChips from '../components/CategoryChips';
import OverflowMenu from '../components/ui/OverflowMenu';
import OverflowMenuItem from '../components/ui/OverflowMenuItem';
import EmptyState from '../components/ui/EmptyState';
import PrimaryFAB from '../components/ui/PrimaryFAB';
import MemberAvatar from '../components/ui/MemberAvatar';
import DocumentCard from '../components/DocumentCard';
import { MemberDetailSkeleton } from '../components/ui/Skeleton';

// Replaced by components

const MemberDetailScreen = ({ route, navigation }) => {
  const { memberId } = route.params;
  const { members, saveMembers, documents, saveDocuments, suspendLock, resumeLock } = useAppContext();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [deleteModal, setDeleteModal] = useState(false);
  const [contextMenuDoc, setContextMenuDoc] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const { isSelectionMode, exitSelectionMode, enterSelectionMode } = useSelectionModeContext();
  const { isSelected, toggleSelection, selectedCount } = useSelectionStateContext();
  const { progress, hideProgress, handleDelete, handleShareIndividually, handleShareZip, handleDownload, handleMove } = useBulkActions();

  const [shareSheetVisible, setShareSheetVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [moveModalVisible, setMoveModalVisible] = useState(false);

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

  const member = members.find(m => m.id === memberId);
  const memberDocs = documents.filter(d => d.memberId === memberId);
  const filteredDocs = selectedCategory === 'All'
    ? memberDocs
    : memberDocs.filter(d => d.category === selectedCategory);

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



  if (!member) return null;

  const handleDeleteMember = async () => {
    setDeleteModal(false);
    if (member.avatarPath) await deleteFile(member.avatarPath);
    for (const doc of memberDocs) {
      if (doc.filePath) await deleteFile(doc.filePath);
    }
    const newDocs = documents.filter(d => d.memberId !== memberId);
    saveDocuments(newDocs);
    const newMembers = members.filter(m => m.id !== memberId);
    saveMembers(newMembers);
    showInfo(t('member.deleted', { name: member.name }));
    navigation.goBack();
  };

  const relationTranslated = t(`relations.${member.relation.toLowerCase()}`, member.relation);

  if (!member || loading) {
    return (
      <View style={styles.container}>
        <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.white }} />
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} translucent={false} />
        <View style={styles.appBar}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
        <MemberDetailSkeleton />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.white }} />
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} translucent={false} />

      <SelectionHeader allSelectableIds={filteredDocs.map(d => d.id)} />

      {/* Standard App Bar */}
      <View style={[styles.appBar, isSelectionMode && { opacity: 0 }]} pointerEvents={isSelectionMode ? 'none' : 'auto'}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.appBarTitle, { fontFamily }]} numberOfLines={1}>{member.name}</Text>
        
        <OverflowMenu triggerIcon={
          <View style={styles.iconBtn}>
            <Icon name="dots-vertical" size={24} color={COLORS.textPrimary} />
          </View>
        }>
          <OverflowMenuItem icon="pencil" title={t('member.editMember', 'Edit Member')} onPress={() => navigation.navigate('MemberForm', { editMode: true, member })} />
          <View style={{ height: 1, backgroundColor: COLORS.borderLight, marginVertical: 4 }} />
          <OverflowMenuItem icon="delete" title={t('member.deleteMember', 'Delete Member')} onPress={() => setDeleteModal(true)} destructive />
        </OverflowMenu>
      </View>

      {/* Profile Header */}
      <View style={[styles.profileHeader, isSelectionMode && { opacity: 0 }]} pointerEvents={isSelectionMode ? 'none' : 'auto'}>
        <View style={styles.profileAvatarWrap}>
          <MemberAvatar member={member} size={88} color={COLORS.primary} />
        </View>
        <Text style={[styles.profileRelation, { fontFamily }]}>{relationTranslated}</Text>
        
        <View style={styles.profileMetaRow}>
          <Icon name="calendar-month" size={16} color={COLORS.textSecondary} />
          <Text style={[styles.profileMetaText, { fontFamily }]}>{member.dob ? formatDate(member.dob) : t('common.noDob', 'No DOB')}</Text>
          <Text style={[styles.profileMetaDot, { fontFamily }]}>•</Text>
          <Icon name="file-document-outline" size={16} color={COLORS.textSecondary} />
          <Text style={[styles.profileMetaText, { fontFamily }]}>
            {memberDocs.length === 1 
              ? t('documents.count_one', '1 Document') 
              : t('documents.count_other', '{{count}} Documents', { count: memberDocs.length })}
          </Text>
        </View>
      </View>

      {/* Category Chips */}
      <CategoryChips
        selectedCategories={selectedCategory === 'All' ? [] : [selectedCategory]}
        isSelectionMode={isSelectionMode}
        onCategoryPress={(cat) => setSelectedCategory(selectedCategory === cat ? 'All' : cat)}
        onClear={() => setSelectedCategory('All')}
      />

      {/* Document List */}
      {filteredDocs.length === 0 ? (
        <EmptyState 
          icon="file-search-outline"
          image={require('../assets/images/logo_icon.png')}
          title={t('documents.noDocumentsYet', 'No documents yet')}
          subtitle={t('documents.addFirstDoc', 'Use the + button to add the first document for this member.')}
        />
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
            <DocumentCard
              item={item}
              isSelectionMode={isSelectionMode}
              isSelected={isSelected(item.id)}
              onToggle={() => toggleSelection(item.id)}
              onLongPress={() => enterSelectionMode(item.id)}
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
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(insets.bottom + 88, 104) }]}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Floating Action Button */}
      <PrimaryFAB
        visible={!isSelectionMode}
        onPress={() => navigation.navigate('DocumentForm', { memberId })}
        bottomOffset={48}
      />

      <ConfirmModal
        visible={deleteModal}
        title={t('common.delete')}
        message={t('member.deleteConfirm', { name: member.name }) + ' ' + t('member.deleteWarning')}
        confirmText={t('common.delete')}
        danger
        onConfirm={handleDeleteMember}
        onCancel={() => setDeleteModal(false)}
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

      {/* Delete confirmation for bulk delete, named differently from member deleteModal */}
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
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: COLORS.white,
    justifyContent: 'space-between',
  },
  appBarTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
    textAlign: 'center',
  },
  iconBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
  },
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  profileAvatarWrap: {
    marginBottom: 16,
  },
  profileRelation: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '500',
    paddingBottom: 24,
  },
  profileMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  profileMetaText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
    textAlign: 'center',
    marginLeft: 6,
  },
  profileMetaDot: {
    fontSize: 14,
    color: COLORS.textMuted,
    marginHorizontal: 8,
  },
  fab: {
    position: 'absolute',
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.lg,
    elevation: 6,
  },
  list: { padding: 16 },
  emptyContainer: { 
    alignItems: 'center',
    paddingHorizontal: 32,
    marginTop: 60,
  },
  watermark: { 
    position: 'absolute', 
    top: 20, 
    width: 80, 
    height: 80, 
    opacity: 0.05 
  },
  emptyText: { 
    fontSize: 15, 
    color: COLORS.textMuted, 
    marginTop: 12, 
    textAlign: 'center' 
  },
  emptySubtext: { 
    fontSize: 14, 
    color: COLORS.textSecondary, 
    textAlign: 'center', 
    marginTop: 4, 
    marginBottom: 24, 
    lineHeight: 20 
  }
});

export default MemberDetailScreen;
