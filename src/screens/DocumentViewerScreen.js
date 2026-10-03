import React, { useLayoutEffect, useState, useEffect } from 'react';
import { View, StyleSheet, Image, ScrollView, TouchableOpacity, Text, StatusBar, Modal, TextInput, useWindowDimensions, Dimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Pdf from 'react-native-pdf';
import ImageZoom from 'react-native-image-pan-zoom';
import { useAppContext, storage } from '../store';
import { DOCUMENT_TEMPLATES, getCategoryTransKey } from '../constants/templates';
import { deleteFile } from '../utils/fs';
import { handleDirectShare, saveToDownloads } from '../utils/shareUtils';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS } from '../constants/theme';
import ConfirmModal from '../components/ConfirmModal';
import MemberPickerSheet from '../components/MemberPickerSheet';
import OverflowMenu from '../components/ui/OverflowMenu';
import OverflowMenuItem from '../components/ui/OverflowMenuItem';
import { showSuccess, showInfo } from '../utils/toast';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { formatDate } from '../utils/dateUtils';
import { logActivity } from '../utils/dashboardUtils';
import DetailRow from '../components/ui/DetailRow';
import { DocumentViewerSkeleton } from '../components/ui/Skeleton';
import DocumentPickerSheet from '../components/DocumentPickerSheet';
import { syncRelationships } from '../utils/documentUtils';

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

const DocumentViewerScreen = ({ route, navigation }) => {
  const { documentId } = route.params;
  const { documents, saveDocuments, members, suspendLock, resumeLock } = useAppContext();
  
  const [deleteModal, setDeleteModal] = useState(false);
  const [moveModalVisible, setMoveModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mediaError, setMediaError] = useState(false);
  const [noteModalVisible, setNoteModalVisible] = useState(false);
  const [deleteNoteModal, setDeleteNoteModal] = useState(false);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [docPickerVisible, setDocPickerVisible] = useState(false);

  const handleSaveNote = () => {
    if (!doc) return;
    const trimmedNote = editingNoteText.trim();
    const updatedDoc = { ...doc, note: trimmedNote, lastModified: Date.now() };
    const newDocs = documents.map(d => d.id === doc.id ? updatedDoc : d);
    saveDocuments(newDocs);
    setNoteModalVisible(false);
    logActivity('docUpdated', { doc: doc.name });
    showSuccess(t('common.success', 'Success'), t('notes.noteSaved', 'Note saved'));
  };

  const handleSaveRelatedDocs = (selectedIds) => {
    if (!doc) return;
    const syncedDocs = syncRelationships(doc.id, selectedIds, documents);
    saveDocuments(syncedDocs);
  };

  const handleDeleteNote = () => {
    if (!doc) return;
    setDeleteNoteModal(false);
    const updatedDoc = { ...doc, note: '', lastModified: Date.now() };
    saveDocuments(documents.map(d => d.id === doc.id ? updatedDoc : d));
    logActivity('docUpdated', { doc: doc.name });
    showInfo(t('notes.noteDeleted', 'Note deleted'));
  };

  useEffect(() => {
    // Native SurfaceViews (used by react-native-pdf) and intensive pan responders can glitch
    // or render as dark blocks if mounted while the React Navigation transition animation is still running.
    // We defer mounting the actual document preview until the interaction (transition) is complete.
    let isCancelled = false;
    let fallbackTimer;

    const task = requestIdleCallback(() => {
      if (!isCancelled) {
        clearTimeout(fallbackTimer);
        setLoading(false);
      }
    });

    // Fallback just in case the interaction event queue gets stuck
    fallbackTimer = setTimeout(() => {
      if (!isCancelled) setLoading(false);
    }, 800);

    return () => {
      isCancelled = true;
      cancelIdleCallback(task);
      clearTimeout(fallbackTimer);
    };
  }, []);

  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();

  const doc = documents.find(d => d.id === documentId);
  const member = members.find(m => m.id === doc?.memberId);
  const memberName = member?.name || 'Member';



  const handleEdit = () => {
    navigation.navigate('DocumentForm', { memberId: doc.memberId, editMode: true, document: doc });
  };

  const executeDelete = async () => {
    setDeleteModal(false);
    try {
      if (doc.filePath) await deleteFile(doc.filePath);
      const newDocs = documents.filter(d => d.id !== doc.id);
      saveDocuments(newDocs);
      logActivity('docDeleted', { doc: doc.name });
      showInfo(t('documents.deleted', { name: doc.name }));
      navigation.goBack();
    } catch (err) {
      if (__DEV__) console.error(err);
      showError(t('toast.error', 'Error'), t('documents.deleteError', 'Could not delete document. Please try again.'));
    }
  };

  const handleShare = async () => {
    suspendLock();
    try {
      await handleDirectShare(doc, memberName);
    } catch (err) {
      if (__DEV__) console.error(err);
      showError(t('toast.error', 'Error'), t('documents.shareError', 'Could not share document. Please check file permissions.'));
    } finally {
      setTimeout(() => resumeLock(), 500);
    }
  };

  const handleExecuteMove = (newMemberId) => {
    setMoveModalVisible(false);
    if (!doc || doc.memberId === newMemberId) return;

    try {
      const newDocs = documents.map(d => 
        d.id === doc.id ? { ...d, memberId: newMemberId } : d
      );
      saveDocuments(newDocs);
      const targetMember = members.find(m => m.id === newMemberId);
      logActivity('docMoved', { doc: doc.name, to: targetMember?.name || 'Member' });
      showInfo(t('documents.moved', { defaultValue: 'Document moved to ' + (targetMember?.name || 'Member') }));
    } catch (err) {
      if (__DEV__) console.error(err);
      showError(t('toast.error', 'Error'), t('documents.moveError', 'Could not move document.'));
    }
  };

  if (!doc) {
    return (
      <View style={styles.center}>
        <Icon name="file-alert-outline" size={48} color={COLORS.textMuted} />
        <Text style={[styles.notFound, { fontFamily }]}>{t('documents.notFound', 'Document not found')}</Text>
      </View>
    );
  }

  const getFieldLabel = (key) => {
    if (!DOCUMENT_TEMPLATES[doc.category]) return key;
    const fieldDef = DOCUMENT_TEMPLATES[doc.category].fields.find(f => f.id === key);
    if (!fieldDef) return key;
    const keyStr = key.toLowerCase().replace(/[^a-zA-Z]/g, '');
    return t(`documents.fields.${keyStr}`, fieldDef.label);
  };

  const catColor = CATEGORY_COLORS[doc.category] || COLORS.indigo;
  const catTransKey = getCategoryTransKey(doc.category);
  const catTranslated = t(`documents.categories.${catTransKey}`, doc.category);

  const relatedDocsList = React.useMemo(() => {
    if (!doc?.relatedDocs || doc.relatedDocs.length === 0) return [];
    return documents.filter(d => doc.relatedDocs.includes(d.id));
  }, [doc?.relatedDocs, documents]);

  const pdfSource = React.useMemo(() => {
    let uri = doc.filePath;
    if (uri && !uri.startsWith('file://') && !uri.startsWith('http')) uri = `file://${uri}`;
    return { uri, cache: true };
  }, [doc.filePath]);

  const imageSource = React.useMemo(() => {
    let uri = doc.filePath;
    if (uri && !uri.startsWith('file://') && !uri.startsWith('http')) uri = `file://${uri}`;
    return { uri, cache: 'force-cache' };
  }, [doc.filePath]);

  // Status Indicators
  const lastShareStr = React.useMemo(() => {
    try {
      const historyStr = storage.getString('shareHistory');
      if (!historyStr) return null;
      const history = JSON.parse(historyStr);
      const docLogs = history.filter(h => h.documentId === doc.id);
      if (docLogs.length > 0) {
        const last = docLogs[0];
        const diffDays = Math.floor((Date.now() - last.sharedAt) / (1000 * 60 * 60 * 24));

        let timeAgo = '';
        if (diffDays === 0) timeAgo = t('share.today');
        else if (diffDays === 1) timeAgo = t('share.yesterday');
        else timeAgo = t('share.daysAgo', { count: diffDays });

        return t('share.lastShared', { time: timeAgo, app: t(`share.${last.sharedVia.toLowerCase()}`, last.sharedVia) });
      }
    } catch (e) {}
    return null;
  }, [doc.id, t]);

  const isExpiringSoon = doc.expiryDate && (new Date(doc.expiryDate).getTime() - Date.now() < 90 * 24 * 60 * 60 * 1000);
  const isExpired = doc.expiryDate && (new Date(doc.expiryDate).getTime() < Date.now());

  if (!doc || loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <View style={[styles.appBar, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
        <DocumentViewerSkeleton />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      
      {/* App Bar (Overlay or fixed) */}
      <View style={[styles.appBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.appBarTitle, { fontFamily }]} numberOfLines={1}>{doc.name}</Text>
        <View style={styles.iconBtn}>
          <OverflowMenu triggerIcon={<Icon name="dots-vertical" size={24} color={COLORS.textPrimary} />}>
            <OverflowMenuItem icon="share-outline" title={t('common.share', 'Share')} onPress={handleShare} />
            <OverflowMenuItem icon="pencil-outline" title={t('common.edit', 'Edit')} onPress={handleEdit} />
            <OverflowMenuItem icon="folder-move-outline" title={t('common.move', 'Move')} onPress={() => setMoveModalVisible(true)} />
            <View style={{ height: 1, backgroundColor: COLORS.borderLight, marginVertical: 4 }} />
            <OverflowMenuItem icon="delete-outline" title={t('common.delete', 'Delete')} onPress={() => setDeleteModal(true)} destructive />
          </OverflowMenu>
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Preview Card */}
        <View style={styles.previewContainer}>
          {mediaError ? (
            <View style={[styles.previewMedia, styles.errorBox]}>
              <Icon name="file-alert-outline" size={48} color={COLORS.warningDark} />
              <Text style={[styles.errorTitle, { fontFamily }]}>{t('documents.fileErrorTitle', 'Unable to display document')}</Text>
              <Text style={[styles.errorSub, { fontFamily }]}>{t('documents.fileErrorSub', 'The file may be corrupted, missing, or password-protected.')}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={() => setMediaError(false)}>
                <Icon name="refresh" size={16} color={COLORS.primary} />
                <Text style={[styles.retryText, { fontFamily }]}>{t('common.retry', 'Retry')}</Text>
              </TouchableOpacity>
            </View>
          ) : doc.type === 'pdf' ? (
            <Pdf source={pdfSource} style={styles.previewMedia} fitPolicy={2} horizontal={true} onError={() => setMediaError(true)} />
          ) : (
            <View style={styles.previewMedia}>
              <ImageZoom 
                cropWidth={width - 24}
                cropHeight={404}
                imageWidth={width - 24}
                imageHeight={404}
                minScale={1}
                maxScale={4}
                enableCenterFocus={true}
                pinchToZoom={true}
                panToMove={true}
                doubleClickInterval={250}
              >
                <Image source={imageSource} style={styles.image} resizeMode="contain" onError={() => setMediaError(true)} />
              </ImageZoom>
            </View>
          )}
        </View>

        {/* Compact Action Row */}
        <View style={styles.quickActionsRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleShare}>
            <Icon name="share-outline" size={24} color={COLORS.textPrimary} />
            <Text style={[styles.actionText, { fontFamily }]}>{t('common.share', 'Share')}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={handleEdit}>
            <Icon name="pencil-outline" size={24} color={COLORS.textPrimary} />
            <Text style={[styles.actionText, { fontFamily }]}>{t('common.edit', 'Edit')}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={() => saveToDownloads(doc.filePath, doc.name, memberName)}>
            <Icon name="download-outline" size={24} color={COLORS.textPrimary} />
            <Text style={[styles.actionText, { fontFamily }]}>{t('common.save', 'Save')}</Text>
          </TouchableOpacity>
        </View>

        {/* Material 3 List Rows */}
        <View style={styles.listContainer}>
          <DetailRow 
            label={t('documents.category', 'Category')} 
            value={catTranslated} 
            icon={CATEGORY_ICONS[doc.category] || 'file-document-outline'} 
            showDivider={true} 
          />
          <DetailRow 
            label={t('documents.fields.owner', 'Family Member')} 
            value={memberName} 
            showDivider={!!doc.expiryDate || (doc.fields && Object.keys(doc.fields).length > 0)} 
          />
          {doc.expiryDate && (
            <DetailRow 
              label={t('documents.expiryDate', 'Expiry Date')}
              value={formatDate(doc.expiryDate)}
              icon={isExpired ? 'alert-circle-outline' : isExpiringSoon ? 'alert-outline' : null}
              valueColor={isExpired ? COLORS.error : isExpiringSoon ? COLORS.warning : undefined}
              showDivider={doc.fields && Object.keys(doc.fields).length > 0}
            />
          )}
          {/* Dynamic Fields */}
          {doc.fields && Object.keys(doc.fields).length > 0 && (
            <>
              {Object.entries(doc.fields).map(([key, value], idx, arr) => (
                <DetailRow 
                  key={key}
                  label={getFieldLabel(key)}
                  value={value || '—'}
                  showDivider={idx < arr.length - 1}
                />
              ))}
            </>
          )}
        </View>

        {/* Secure Notes Section */}
        {doc?.note && doc.note.trim().length > 0 ? (
          <View style={styles.notesCard}>
            <View style={styles.notesCardHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon name="shield-lock-outline" size={20} color={COLORS.primary} />
                <Text style={[styles.notesCardTitle, { fontFamily }]}>
                  {t('notes.title', 'Notes')}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <TouchableOpacity
                  style={styles.notesIconBtn}
                  onPress={() => {
                    setEditingNoteText(doc.note || '');
                    setNoteModalVisible(true);
                  }}
                  accessibilityLabel={t('notes.editNote', 'Edit Note')}
                >
                  <Icon name="pencil-outline" size={20} color={COLORS.textSecondary} />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.notesIconBtn}
                  onPress={() => setDeleteNoteModal(true)}
                  accessibilityLabel={t('notes.deleteNote', 'Delete Note')}
                >
                  <Icon name="trash-can-outline" size={20} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            </View>
            <Text style={[styles.notesCardText, { fontFamily }]}>
              {doc.note}
            </Text>
          </View>
        ) : (
          <View style={[styles.notesCard, styles.notesCardEmpty]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Icon name="shield-lock-outline" size={20} color={COLORS.textMuted} />
              <Text style={[styles.notesCardTitle, { fontFamily, color: COLORS.textSecondary }]}>
                {t('notes.title', 'Notes')}
              </Text>
            </View>
            <Text style={[styles.noNotesText, { fontFamily }]}>
              {t('notes.noNotes', 'No notes added')}
            </Text>
            <TouchableOpacity
              style={styles.addNoteBtn}
              onPress={() => {
                setEditingNoteText('');
                setNoteModalVisible(true);
              }}
              accessibilityLabel={t('notes.addNote', 'Add Note')}
            >
              <Icon name="plus" size={16} color={COLORS.primary} />
              <Text style={[styles.addNoteBtnText, { fontFamily }]}>
                {t('notes.addNote', 'Add Note')}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Related Documents Section */}
        {relatedDocsList.length > 0 ? (
          <View style={styles.notesCard}>
            <View style={styles.notesCardHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Icon name="link-variant" size={20} color={COLORS.textMuted} />
                <Text style={[styles.notesCardTitle, { fontFamily }]}>
                  {t('relatedDocs.title', 'Related Documents')}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.notesIconBtn}
                onPress={() => setDocPickerVisible(true)}
                accessibilityLabel={t('relatedDocs.manageLinks', 'Manage Links')}
              >
                <Icon name="pencil-outline" size={20} color={COLORS.primary} />
              </TouchableOpacity>
            </View>

            <View style={styles.relatedDocsCard}>
              {relatedDocsList.map((relDoc, index) => {
                const relCatTransKey = getCategoryTransKey(relDoc.category);
                const relCatTranslated = t(`documents.categories.${relCatTransKey}`, relDoc.category);
                const relMember = members.find(m => m.id === relDoc.memberId);
                
                return (
                  <View key={relDoc.id}>
                    <TouchableOpacity 
                      style={styles.relatedDocRow} 
                      onPress={() => navigation.push('DocumentViewer', { documentId: relDoc.id })}
                      activeOpacity={0.7}
                    >
                      <View style={styles.relatedDocIcon}>
                        <Icon name="file-document-outline" size={20} color={COLORS.primary} />
                      </View>
                      <View style={styles.relatedDocInfo}>
                        <Text style={[styles.relatedDocName, { fontFamily }]} numberOfLines={1}>{relDoc.name}</Text>
                        <Text style={[styles.relatedDocMeta, { fontFamily }]} numberOfLines={1}>
                          {relMember ? relMember.name : t('common.unknown', 'Unknown')} • {relCatTranslated}
                        </Text>
                      </View>
                      <Icon name="chevron-right" size={20} color={COLORS.textMuted} />
                    </TouchableOpacity>
                    {index < relatedDocsList.length - 1 && <View style={styles.dividerLight} />}
                  </View>
                );
              })}
            </View>
          </View>
        ) : (
          <View style={[styles.notesCard, styles.notesCardEmpty]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <Icon name="link-variant" size={20} color={COLORS.textMuted} />
              <Text style={[styles.notesCardTitle, { fontFamily, color: COLORS.textSecondary }]}>
                {t('relatedDocs.title', 'Related Documents')}
              </Text>
            </View>
            <Text style={[styles.noNotesText, { fontFamily }]}>
              {t('relatedDocs.noRelatedDocs', 'No related documents')}
            </Text>
            <TouchableOpacity
              style={styles.addNoteBtn}
              onPress={() => setDocPickerVisible(true)}
              accessibilityLabel={t('relatedDocs.linkDocuments', 'Link Documents')}
            >
              <Icon name="link-plus" size={16} color={COLORS.primary} />
              <Text style={[styles.addNoteBtnText, { fontFamily }]}>
                {t('relatedDocs.linkDocuments', 'Link Documents')}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={{ height: insets.bottom + 40 }} />
      </ScrollView>

      {/* Member Picker for Move Action */}
      <MemberPickerSheet
        visible={moveModalVisible}
        members={members}
        title={t('bulk.moveTitle', { count: 1 }, 'Move Document')}
        subtitle={t('bulk.moveBody', 'Select a family member to move this document to')}
        onClose={() => setMoveModalVisible(false)}
        onSelect={(newMember) => handleExecuteMove(newMember.id)}
      />

      <DocumentPickerSheet
        visible={docPickerVisible}
        allDocuments={documents}
        members={members}
        currentDocId={doc?.id}
        initialSelectedIds={doc?.relatedDocs || []}
        onClose={() => setDocPickerVisible(false)}
        onSave={handleSaveRelatedDocs}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        visible={deleteModal}
        title={t('common.delete')}
        message={t('documents.deleteConfirm', 'Are you sure you want to delete this document?')}
        confirmText={t('common.delete')}
        danger
        onConfirm={executeDelete}
        onCancel={() => setDeleteModal(false)}
      />

      {/* Delete Note Confirmation Modal */}
      <ConfirmModal
        visible={deleteNoteModal}
        title={t('notes.deleteNote', 'Delete Note')}
        message={t('notes.deleteConfirm', 'Are you sure you want to delete this note?')}
        confirmText={t('common.delete', 'Delete')}
        danger
        onConfirm={handleDeleteNote}
        onCancel={() => setDeleteNoteModal(false)}
      />

      {/* Note Edit Modal */}
      <Modal
        visible={noteModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setNoteModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.noteModalContent}>
            <View style={styles.noteModalHeader}>
              <Text style={[styles.noteModalTitle, { fontFamily }]}>
                {doc?.note && doc.note.trim().length > 0 ? t('notes.editNote', 'Edit Note') : t('notes.addNote', 'Add Note')}
              </Text>
              <TouchableOpacity onPress={() => setNoteModalVisible(false)}>
                <Icon name="close" size={24} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>
            
            <View style={styles.noteInputContainer}>
              <TextInput
                style={[styles.noteModalInput, { fontFamily }]}
                value={editingNoteText}
                onChangeText={setEditingNoteText}
                maxLength={1000}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
                placeholder={t('notes.placeholder', 'Add private notes or instructions for this document...')}
                placeholderTextColor={COLORS.textMuted}
                autoFocus
              />
              <Text style={[styles.modalCharCounter, { fontFamily }]}>
                {t('notes.charCounter', { count: editingNoteText.length, max: 1000 }, `${editingNoteText.length}/1000`)}
              </Text>
            </View>

            <View style={styles.noteModalActions}>
              <TouchableOpacity
                style={styles.noteModalCancelBtn}
                onPress={() => setNoteModalVisible(false)}
              >
                <Text style={[styles.noteModalCancelText, { fontFamily }]}>
                  {t('common.cancel', 'Cancel')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.noteModalSaveBtn}
                onPress={handleSaveNote}
              >
                <Text style={[styles.noteModalSaveText, { fontFamily }]}>
                  {t('common.save', 'Save')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: COLORS.bg 
  },
  center: { 
    flex: 1, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  notFound: { 
    fontSize: 16, 
    color: COLORS.textMuted, 
    marginTop: 12 
  },
  
  // Standard App Bar
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingBottom: 12,
    backgroundColor: COLORS.bg,
  },
  appBarTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  iconBtn: {
    padding: 8,
    width: 40,
  },
  scrollContent: {
    paddingBottom: 40,
  },
  
  // Edge-to-Edge Preview
  previewContainer: {
    width: '100%',
    height: 420,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
  },
  previewMedia: {
    flex: 1,
    width: '100%',
    height: '100%',
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceVariant,
  },
  errorBox: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 12,
    textAlign: 'center',
  },
  errorSub: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 6,
    textAlign: 'center',
    lineHeight: 20,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: RADIUS.full,
    marginTop: 16,
    ...SHADOWS.sm,
  },
  retryText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
    marginLeft: 6,
  },
  pdf: { 
    flex: 1, 
    width: Dimensions.get('window').width 
  },
  image: { 
    flex: 1, 
    width: '100%', 
    height: '100%' 
  },
  
  // Quick Actions
  quickActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'center',
    marginBottom: 24,
    paddingHorizontal: 8,
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 72,
    height: 64,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '500',
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  
  // Material 3 List Rows
  listContainer: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    paddingHorizontal: 20,
    ...SHADOWS.sm,
  },
  notFound: {
    marginTop: 16,
    fontSize: 16,
    color: COLORS.textMuted,
  },
  notesCard: {
    marginTop: 16,
    padding: 16,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  notesCardEmpty: {
    alignItems: 'flex-start',
  },
  notesCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  notesCardTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  notesCardText: {
    fontSize: 14,
    lineHeight: 22,
    color: COLORS.textPrimary,
  },
  noNotesText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 12,
  },
  notesIconBtn: {
    padding: 6,
    borderRadius: RADIUS.sm,
  },
  addNoteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    backgroundColor: COLORS.primary + '15',
    borderRadius: RADIUS.md,
  },
  addNoteBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  noteModalContent: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 20,
    ...SHADOWS.lg,
  },
  noteModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  noteModalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  noteInputContainer: {
    marginBottom: 16,
  },
  noteModalInput: {
    minHeight: 130,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    padding: 12,
    fontSize: 15,
    color: COLORS.textPrimary,
    backgroundColor: COLORS.surfaceVariant + '30',
  },
  modalCharCounter: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'right',
    marginTop: 6,
  },
  noteModalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  noteModalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: RADIUS.md,
  },
  noteModalCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  noteModalSaveBtn: {
    paddingVertical: 10,
    paddingHorizontal: 22,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
  },
  noteModalSaveText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  relatedDocsCard: {
    marginHorizontal: -16,
    marginBottom: -8,
  },
  relatedDocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  relatedDocIcon: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  relatedDocInfo: {
    flex: 1,
    marginRight: 12,
  },
  relatedDocName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  relatedDocMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
  }
});

export default DocumentViewerScreen;
