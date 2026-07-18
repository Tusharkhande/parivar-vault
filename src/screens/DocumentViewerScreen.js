import React, { useLayoutEffect, useState } from 'react';
import { View, StyleSheet, Image, Dimensions, ScrollView, TouchableOpacity, Text, StatusBar } from 'react-native';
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
import DocumentActionSheet from '../components/DocumentActionSheet';
import BulkMoveModal from '../components/BulkMoveModal';
import { showInfo } from '../utils/toast';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { formatDate } from '../utils/dateUtils';
import { logActivity } from '../utils/dashboardUtils';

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
  const [actionSheetVisible, setActionSheetVisible] = useState(false);
  const [moveModalVisible, setMoveModalVisible] = useState(false);

  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const doc = documents.find(d => d.id === documentId);
  const member = members.find(m => m.id === doc?.memberId);
  const memberName = member?.name || 'Member';

  useLayoutEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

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
    }
  };

  const handleShare = async () => {
    suspendLock();
    await handleDirectShare(doc, memberName);
    setTimeout(() => resumeLock(), 500);
  };

  const handleExecuteMove = (newMemberId) => {
    setMoveModalVisible(false);
    if (!doc || doc.memberId === newMemberId) return;

    const newDocs = documents.map(d => 
      d.id === doc.id ? { ...d, memberId: newMemberId } : d
    );
    saveDocuments(newDocs);
    const targetMember = members.find(m => m.id === newMemberId);
    logActivity('docMoved', { doc: doc.name, to: targetMember?.name || 'Member' });
    showInfo(t('documents.moved', { defaultValue: 'Document moved to ' + (targetMember?.name || 'Member') }));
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

  // Status Indicators
  let lastShareStr = null;
  const historyStr = storage.getString('shareHistory');
  if (historyStr) {
    const history = JSON.parse(historyStr);
    const docLogs = history.filter(h => h.documentId === doc.id);
    if (docLogs.length > 0) {
      const last = docLogs[0];
      const diffDays = Math.floor((Date.now() - last.sharedAt) / (1000 * 60 * 60 * 24));

      let timeAgo = '';
      if (diffDays === 0) timeAgo = t('share.today');
      else if (diffDays === 1) timeAgo = t('share.yesterday');
      else timeAgo = t('share.daysAgo', { count: diffDays });

      lastShareStr = t('share.lastShared', { time: timeAgo, app: t(`share.${last.sharedVia.toLowerCase()}`, last.sharedVia) });
    }
  }

  const isExpiringSoon = doc.expiryDate && (new Date(doc.expiryDate).getTime() - Date.now() < 90 * 24 * 60 * 60 * 1000);
  const isExpired = doc.expiryDate && (new Date(doc.expiryDate).getTime() < Date.now());

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      
      {/* App Bar (Overlay or fixed) */}
      <View style={[styles.appBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.appBarTitle, { fontFamily }]} numberOfLines={1}>{doc.name}</Text>
        <TouchableOpacity style={styles.iconBtn} onPress={() => setActionSheetVisible(true)}>
          <Icon name="dots-vertical" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Preview Card */}
        <View style={styles.previewContainer}>
          {doc.type === 'pdf' ? (
            <Pdf source={{ uri: doc.filePath, cache: true }} style={styles.previewMedia} fitPolicy={2} horizontal={true} />
          ) : (
            <View style={styles.previewMedia}>
              <ImageZoom 
                cropWidth={Dimensions.get('window').width - 24}
                cropHeight={404}
                imageWidth={Dimensions.get('window').width - 24}
                imageHeight={404}
                minScale={1}
                maxScale={4}
                enableCenterFocus={true}
                pinchToZoom={true}
                panToMove={true}
                doubleClickInterval={250}
              >
                <Image source={{ uri: doc.filePath }} style={styles.image} resizeMode="contain" />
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
          
          <View style={styles.listRow}>
            <Text style={[styles.listLabel, { fontFamily }]}>{t('documents.category', 'Category')}</Text>
            <View style={styles.listValueContainer}>
              <Icon name={CATEGORY_ICONS[doc.category] || 'file-document-outline'} size={18} color={COLORS.textSecondary} style={{ marginRight: 6 }} />
              <Text style={[styles.listValue, { fontFamily }]} numberOfLines={1}>{catTranslated}</Text>
            </View>
          </View>
          <View style={styles.divider} />

          <View style={styles.listRow}>
            <Text style={[styles.listLabel, { fontFamily }]}>{t('documents.fields.owner', 'Family Member')}</Text>
            <Text style={[styles.listValue, { fontFamily }]} numberOfLines={1}>{memberName}</Text>
          </View>

          {doc.expiryDate && (
            <>
              <View style={styles.divider} />
              <View style={styles.listRow}>
                <Text style={[styles.listLabel, { fontFamily }]}>{t('documents.expiryDate', 'Expiry Date')}</Text>
                <View style={styles.listValueContainer}>
                  {isExpired && <Icon name="alert-circle-outline" size={16} color={COLORS.error} style={{ marginRight: 4 }} />}
                  {isExpiringSoon && !isExpired && <Icon name="alert-outline" size={16} color={COLORS.warning} style={{ marginRight: 4 }} />}
                  <Text style={[styles.listValue, { fontFamily, color: isExpired ? COLORS.error : isExpiringSoon ? COLORS.warning : COLORS.textPrimary }]} numberOfLines={1}>{formatDate(doc.expiryDate)}</Text>
                </View>
              </View>
            </>
          )}

          {/* Dynamic Fields */}
          {doc.fields && Object.keys(doc.fields).length > 0 && (
            <>
              {Object.entries(doc.fields).map(([key, value]) => (
                <React.Fragment key={key}>
                  <View style={styles.divider} />
                  <View style={styles.listRow}>
                    <Text style={[styles.listLabel, { fontFamily }]}>{getFieldLabel(key)}</Text>
                    <Text style={[styles.listValue, { fontFamily }]} numberOfLines={1}>{value || '—'}</Text>
                  </View>
                </React.Fragment>
              ))}
            </>
          )}

        </View>

        <View style={{ height: insets.bottom + 40 }} />
      </ScrollView>

      {/* Overflow Menu Action Sheet */}
      <DocumentActionSheet
        visible={actionSheetVisible}
        document={doc}
        onClose={() => setActionSheetVisible(false)}
        onShare={handleShare}
        onEdit={handleEdit}
        onMove={() => {
          setActionSheetVisible(false);
          setTimeout(() => setMoveModalVisible(true), 100);
        }}
        onDelete={() => setDeleteModal(true)}
      />

      {/* Move Document Modal */}
      <BulkMoveModal
        visible={moveModalVisible}
        onClose={() => setMoveModalVisible(false)}
        selectedCount={1}
        onMove={handleExecuteMove}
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
    paddingHorizontal: 8,
  },
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  listLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    flex: 1,
  },
  listValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 2,
    justifyContent: 'flex-end',
  },
  listValue: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight + '80',
    marginHorizontal: 16,
  },
});

export default DocumentViewerScreen;
