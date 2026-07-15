import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Text, ScrollView, Image, Modal, TouchableWithoutFeedback, StatusBar, BackHandler } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import RNFS from 'react-native-fs';
import { useAppContext } from '../store';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS, RELATION_COLORS, SELECTION } from '../constants/theme';
import { CATEGORIES, getCategoryTransKey } from '../constants/templates';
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

const CATEGORY_ICONS = {
  'Aadhaar': 'card-account-details',
  'PAN': 'card-account-details-outline',
  'Passport': 'passport',
  'Voter ID': 'vote',
  'Driving Licence': 'car',
  'Ration Card': 'food-variant',
  'Property Papers': 'home-city',
  'Electricity Bill': 'lightning-bolt',
  'Vehicle RC': 'car-key',
  'Pollution Certificate': 'leaf',
  'Insurance Policy': 'shield-check',
  'School/College Certificate': 'school',
  'Medical Record': 'medical-bag',
  'Other': 'file-document',
};

const DocCard = React.memo(({ item, isSelectionMode, isSelected, onToggle, onLongPress, onShare, t, fontFamily, navigation }) => {
  const [isLarge, setIsLarge] = useState(false);

  useEffect(() => {
    let isMounted = true;
    if (item.filePath) {
      RNFS.stat(item.filePath.replace('file://', ''))
        .then(stat => {
          if (isMounted && parseInt(stat.size, 10) > 10 * 1024 * 1024) {
            setIsLarge(true);
          }
        }).catch(() => { });
    }
    return () => { isMounted = false };
  }, [item.filePath]);

  const catColor = CATEGORY_COLORS[item.category] || COLORS.textSecondary;
  const isExpired = item.expiryDate && new Date(item.expiryDate).getTime() < Date.now();
  const catTransKey = getCategoryTransKey(item.category);
  const catTranslated = t(`documents.categories.${catTransKey}`, item.category);

  return (
    <TouchableOpacity
      style={[styles.docCard, SHADOWS.sm]}
      activeOpacity={0.7}
      delayLongPress={400}
      onPress={isSelectionMode ? onToggle : () => navigation.navigate('DocumentViewer', { documentId: item.id })}
      onLongPress={isSelectionMode ? null : onLongPress}
    >
      {isSelectionMode && isSelected && (
        <View style={[StyleSheet.absoluteFill, styles.selectedOverlay]} />
      )}
      <View style={styles.docContent}>
        <View style={styles.docRow}>
          <Icon name={CATEGORY_ICONS[item.category] || 'file-document'} size={24} color={COLORS.textSecondary} />
          <View style={styles.docInfo}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <View style={[styles.catDot, { backgroundColor: catColor }]} />
              <Text style={[styles.docName, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
            </View>
            <Text style={[styles.docDate, { fontFamily }]}>{formatDate(item.dateAdded)}</Text>
          </View>
          {!isSelectionMode && (
            <TouchableOpacity style={{ padding: 4 }} onPress={onShare}>
              <Icon name="share-variant" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.docBadges}>
          <View style={[styles.catBadge, { backgroundColor: catColor + '15' }]}>
            <Text style={[styles.catBadgeText, { color: catColor, fontFamily }]}>{catTranslated}</Text>
          </View>
          {isExpired && (
            <View style={[styles.catBadge, { backgroundColor: COLORS.errorSoft }]}>
              <Text style={[styles.catBadgeText, { color: COLORS.error, fontFamily }]}>Expired</Text>
            </View>
          )}
          {item.isEmergencyDoc && (
            <View style={[styles.catBadge, { backgroundColor: COLORS.warningSoft }]}>
              <Text style={[styles.catBadgeText, { color: COLORS.warning, fontFamily }]}>Emergency</Text>
            </View>
          )}
          {isLarge && (
            <View style={[styles.catBadge, { backgroundColor: COLORS.warningSoft }]}>
              <Text style={[styles.catBadgeText, { color: COLORS.warning, fontFamily }]}>Large File</Text>
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}, (prev, next) => {
  return prev.isSelected === next.isSelected &&
    prev.isSelectionMode === next.isSelectionMode &&
    prev.item === next.item;
});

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

  const relationColor = RELATION_COLORS[member.relation] || COLORS.indigo;
  const relationTranslated = t(`member.relations.${member.relation.toLowerCase()}`, member.relation);

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: relationColor }} />
      <StatusBar barStyle="light-content" backgroundColor={relationColor} translucent={false} />

      <SelectionHeader allSelectableIds={filteredDocs.map(d => d.id)} />

      {/* Member Banner */}
      <View style={[styles.banner, { marginTop: - 20, backgroundColor: relationColor }]}>
        <View style={styles.bannerContent}>
          <View style={styles.bannerAvatar}>
            {member.avatarPath ? (
              <Image source={{ uri: member.avatarPath }} style={styles.bannerAvatarImage} />
            ) : (
              <Text style={[styles.bannerInitials, { fontFamily }]}>{getInitials(member.name)}</Text>
            )}
          </View>
          <View style={styles.bannerInfo}>
            <Text style={[styles.bannerName, { fontFamily }]}>{member.name}</Text>
            <Text style={[styles.bannerRelation, { fontFamily }]}>{relationTranslated} • {member.dob ? formatDate(member.dob) : 'No DOB'}</Text>
            <Text style={[styles.bannerDocs, { fontFamily }]}>{t('storage.documents', { count: memberDocs.length })}</Text>
          </View>
          <View style={styles.bannerActions}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => navigation.navigate('MemberForm', { editMode: true, member })}
            >
              <Icon name="pencil" size={20} color={COLORS.white} />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => setDeleteModal(true)}
            >
              <Icon name="delete" size={20} color={COLORS.errorSoft} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Category Chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll} contentContainerStyle={styles.chipContent}>
        {['All', ...CATEGORIES].map(cat => {
          const isActive = selectedCategory === cat;
          const isAll = cat === 'All';
          const catTransKey = isAll ? 'all' : getCategoryTransKey(cat);
          const catLabel = isAll ? cat : t(`documents.categories.${catTransKey}`, cat);
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, isActive && styles.chipActive]}
              onPress={() => setSelectedCategory(cat)}
            >
              <Text style={[styles.chipText, { fontFamily }, isActive && styles.chipTextActive]}>{catLabel}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Document List */}
      {filteredDocs.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Icon name="file-document-outline" size={48} color={COLORS.textMuted} />
          <Text style={[styles.emptyText, { fontFamily }]}>{t('documents.noDocuments')}</Text>
          <Text style={[styles.emptySubtext, { fontFamily }]}>{t('documents.noDocumentsSubtitle')}</Text>
        </View>
      ) : (
        <FlatList
          data={filteredDocs}
          keyExtractor={item => item.id}
          removeClippedSubviews={true}
          maxToRenderPerBatch={10}
          windowSize={10}
          initialNumToRender={8}
          getItemLayout={(data, index) => ({ length: 96, offset: 96 * index, index })}
          renderItem={({ item }) => (
            <DocCard
              item={item}
              isSelectionMode={isSelectionMode}
              isSelected={isSelected(item.id)}
              onToggle={() => toggleSelection(item.id)}
              onLongPress={() => enterSelectionMode(item.id)}
              onShare={async () => {
                suspendLock();
                await handleDirectShare(item, member.name);
                setTimeout(() => resumeLock(), 500);
              }}
              t={t}
              fontFamily={fontFamily}
              navigation={navigation}
            />
          )}
          contentContainerStyle={styles.list}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* FAB */}
      {!isSelectionMode && (
        <TouchableOpacity
          style={[styles.fab, SHADOWS.lg]}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('DocumentForm', { memberId })}
        >
          <LinearGradient colors={['#F97316', '#EA6C00']} style={styles.fabGradient}>
            <Icon name="plus" size={26} color={COLORS.white} />
          </LinearGradient>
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

      {/* Context Menu Modal */}
      <Modal visible={!!contextMenuDoc} transparent animationType="fade" onRequestClose={() => setContextMenuDoc(null)}>
        <TouchableWithoutFeedback onPress={() => setContextMenuDoc(null)}>
          <View style={styles.contextOverlay}>
            <TouchableWithoutFeedback>
              <View style={[styles.contextMenu, SHADOWS.lg]}>
                <Text style={[styles.contextTitle, { fontFamily }]}>{contextMenuDoc?.name}</Text>
                <View style={styles.contextDivider} />
                <TouchableOpacity style={styles.contextItem} onPress={() => { const d = contextMenuDoc; setContextMenuDoc(null); navigation.navigate('DocumentViewer', { documentId: d.id }); }}>
                  <Icon name="eye-outline" size={20} color={COLORS.textPrimary} />
                  <Text style={[styles.contextItemText, { fontFamily }]}>{t('common.view')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.contextItem} onPress={() => { const d = contextMenuDoc; setContextMenuDoc(null); navigation.navigate('DocumentForm', { editMode: true, document: d, memberId: d.memberId }); }}>
                  <Icon name="pencil" size={20} color={COLORS.textPrimary} />
                  <Text style={[styles.contextItemText, { fontFamily }]}>{t('common.edit')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.contextItem} onPress={async () => {
                  const d = contextMenuDoc;
                  setContextMenuDoc(null);
                  suspendLock();
                  await handleDirectShare(d, member.name);
                  setTimeout(() => resumeLock(), 500);
                }}>
                  <Icon name="share-variant" size={20} color={COLORS.textPrimary} />
                  <Text style={[styles.contextItemText, { fontFamily }]}>{t('common.share')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.contextItem} onPress={() => { setContextMenuDoc(null); showInfo('Go to Document Viewer to delete'); }}>
                  <Icon name="delete" size={20} color={COLORS.error} />
                  <Text style={[styles.contextItemText, { color: COLORS.error, fontFamily }]}>{t('common.delete')}</Text>
                </TouchableOpacity>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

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
  banner: { paddingBottom: 20, paddingHorizontal: 20 },
  bannerContent: { flexDirection: 'row', alignItems: 'center' },
  bannerAvatar: {
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: 'rgba(255,255,255,0.25)',
    justifyContent: 'center', alignItems: 'center',
    overflow: 'hidden',
  },
  bannerAvatarImage: { width: 56, height: 56, borderRadius: 28 },
  bannerInitials: { fontSize: 22, fontWeight: '700', color: COLORS.white },
  bannerInfo: { marginLeft: 14, flex: 1 },
  bannerName: { fontSize: 20, fontWeight: '700', color: COLORS.white },
  bannerRelation: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  bannerDocs: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 2 },
  bannerActions: { flexDirection: 'row', gap: 4, alignSelf: 'flex-start' },
  actionBtn: { padding: 8 },
  chipScroll: { maxHeight: 33, marginTop: 12 },
  chipContent: { paddingHorizontal: 16, gap: 8 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 7,
    borderRadius: 999, backgroundColor: COLORS.white,
    borderWidth: 1, borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.indigo, borderColor: COLORS.indigo },
  chipText: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.white },
  list: { padding: 16, paddingBottom: 100 },
  docCard: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.lg,
    flexDirection: 'row', marginBottom: 12, overflow: 'hidden',
    borderWidth: 1, borderColor: 'transparent',
  },
  selectedOverlay: {
    backgroundColor: SELECTION.overlayColor,
    opacity: SELECTION.overlayOpacity,
    borderRadius: RADIUS.lg,
    borderWidth: SELECTION.borderWidth,
    borderColor: SELECTION.borderColor,
    zIndex: 5,
  },
  docContent: { flex: 1, padding: 16 },
  docRow: { flexDirection: 'row', alignItems: 'center' },
  docInfo: { marginLeft: 12, flex: 1 },
  catDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  docName: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, flex: 1 },
  docDate: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  docBadges: { flexDirection: 'row', marginTop: 8, gap: 6 },
  catBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  catBadgeText: { fontSize: 11, fontWeight: '600' },
  emptyContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 16, fontWeight: '600', color: COLORS.textSecondary, marginTop: 12 },
  emptySubtext: { fontSize: 13, color: COLORS.textMuted, marginTop: 4 },
  fab: { position: 'absolute', right: 20, bottom: 20, borderRadius: 28 },
  fabGradient: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center' },
  contextOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  contextMenu: { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, width: '100%', maxWidth: 300, padding: 16 },
  contextTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 12, textAlign: 'center' },
  contextDivider: { height: 1, backgroundColor: COLORS.borderLight, marginBottom: 8 },
  contextItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, gap: 12 },
  contextItemText: { fontSize: 15, fontWeight: '500', color: COLORS.textPrimary },
});

export default MemberDetailScreen;
