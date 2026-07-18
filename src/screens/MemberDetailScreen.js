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
import { useBulkActions } from '../hooks/useBulkActions';
import { useFocusEffect } from '@react-navigation/native';
import DocumentCard from '../components/DocumentCard';
import CategoryChips from '../components/CategoryChips';
import MemberActionSheet from '../components/MemberActionSheet';

// Replaced by components

const MemberDetailScreen = ({ route, navigation }) => {
  const { memberId } = route.params;
  const { members, saveMembers, documents, saveDocuments, suspendLock, resumeLock } = useAppContext();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [deleteModal, setDeleteModal] = useState(false);
  const [contextMenuDoc, setContextMenuDoc] = useState(null);

  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const { isSelectionMode, exitSelectionMode, enterSelectionMode } = useSelectionModeContext();
  const { isSelected, toggleSelection, selectedCount } = useSelectionStateContext();
  const { progress, hideProgress, handleDelete, handleShareIndividually, handleShareZip, handleDownload } = useBulkActions();

  const [shareSheetVisible, setShareSheetVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [memberActionSheetVisible, setMemberActionSheetVisible] = useState(false);

  const member = members.find(m => m.id === memberId);
  const memberDocs = documents.filter(d => d.memberId === memberId);
  const filteredDocs = selectedCategory === 'All'
    ? memberDocs
    : memberDocs.filter(d => d.category === selectedCategory);

  const getInitials = (name) => name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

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
        <TouchableOpacity style={styles.iconBtn} onPress={() => setMemberActionSheetVisible(true)}>
          <Icon name="dots-vertical" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Profile Header */}
      <View style={[styles.profileHeader, isSelectionMode && { opacity: 0 }]} pointerEvents={isSelectionMode ? 'none' : 'auto'}>
        <View style={styles.profileAvatarWrap}>
          {member.avatarPath ? (
            <Image source={{ uri: member.avatarPath }} style={styles.profileAvatar} />
          ) : (
            <Text style={[styles.profileInitials, { fontFamily }]}>{getInitials(member.name)}</Text>
          )}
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
        <View style={styles.emptyContainer}>
          <Image source={require('../assets/images/logo_icon.png')} style={styles.watermark} resizeMode="contain" />
          <Icon name="file-search-outline" size={48} color={COLORS.textMuted} />
          <Text style={[styles.emptyText, { fontFamily }]}>{t('documents.noDocumentsYet', 'No documents yet')}</Text>
          <Text style={[styles.emptySubtext, { fontFamily }]}>{t('documents.addFirstDoc', 'Use the + button to add the first document for this member.')}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredDocs}
          keyExtractor={item => item.id}
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          windowSize={10}
          initialNumToRender={8}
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
            />
          )}
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(insets.bottom + 88, 104) }]}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Floating Action Button */}
      {!isSelectionMode && (
        <TouchableOpacity
          style={[styles.fab, { bottom: Math.max(insets.bottom + 48, 48) }]}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('DocumentForm', { memberId })}
          accessibilityLabel={t('documents.addDoc', 'Add Document')}
        >
          <Icon name="plus" size={28} color={COLORS.white} />
        </TouchableOpacity>
      )}

      <ConfirmModal
        visible={deleteModal}
        title={t('common.delete')}
        message={t('member.deleteConfirm', { name: member.name }) + ' ' + t('member.deleteWarning')}
        confirmText={t('common.delete')}
        danger
        onConfirm={handleDeleteMember}
        onCancel={() => setDeleteModal(false)}
      />

      <MemberActionSheet
        visible={memberActionSheetVisible}
        member={member}
        onClose={() => setMemberActionSheetVisible(false)}
        onView={() => {}} 
        onEdit={() => {
          setMemberActionSheetVisible(false);
          navigation.navigate('MemberForm', { editMode: true, member });
        }}
        onDelete={() => {
          setMemberActionSheetVisible(false);
          setDeleteModal(true);
        }}
      />

      <BulkActionBar
        showMove={false}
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

      <BulkProgressSheet
        visible={progress.visible}
        title={progress.title}
        message={progress.message}
        current={progress.current}
        total={progress.total}
        isComplete={progress.isComplete}
        onClose={hideProgress}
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
    backgroundColor: COLORS.white,
    paddingHorizontal: 24,
    paddingBottom: 4,
    paddingTop: 8,
  },
  profileAvatarWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
    borderWidth: 1.5,
    borderColor: COLORS.primary + '30',
  },
  profileAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
  },
  profileInitials: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.primary,
  },
  profileRelation: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '500',
    marginBottom: 6,
    textAlign: 'center',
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
