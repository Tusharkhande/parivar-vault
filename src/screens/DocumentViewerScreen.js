import React, { useLayoutEffect, useState } from 'react';
import { View, StyleSheet, Image, Dimensions, ScrollView, TouchableOpacity, Text, StatusBar } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Pdf from 'react-native-pdf';
import { useAppContext } from '../store';
import { DOCUMENT_TEMPLATES, getCategoryTransKey } from '../constants/templates';
import { deleteFile, copyDocumentToAppStorage } from '../utils/fs';
import { handleDirectShare, saveToDownloads } from '../utils/shareUtils';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS } from '../constants/theme';
import ConfirmModal from '../components/ConfirmModal';
import { showInfo } from '../utils/toast';
import { storage } from '../store';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { formatDate } from '../utils/dateUtils';
import { logActivity } from '../utils/dashboardUtils';

const DocumentViewerScreen = ({ route, navigation }) => {
  const { documentId } = route.params;
  const { documents, saveDocuments, members, suspendLock, resumeLock } = useAppContext();
  const [deleteModal, setDeleteModal] = useState(false);

  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const doc = documents.find(d => d.id === documentId);
  const member = members.find(m => m.id === doc?.memberId);
  const memberName = member?.name || 'Member';

  useLayoutEffect(() => {
    if (doc) {
      navigation.setOptions({
        headerRight: () => (
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <TouchableOpacity onPress={async () => {
              suspendLock();
              await handleDirectShare(doc, memberName);
              setTimeout(() => resumeLock(), 500);
            }} style={{ padding: 8, marginRight: 8 }}>
              <Icon name="share-variant" size={24} color={COLORS.white} />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleEdit} style={{ padding: 8 }}>
              <Icon name="pencil" size={24} color={COLORS.white} />
            </TouchableOpacity>
          </View>
        ),
      });
    }
  }, [navigation, doc, memberName]);

  const handleEdit = () => {
    navigation.navigate('DocumentForm', { memberId: doc.memberId, editMode: true, document: doc });
  };

  const handleDelete = () => {
    setDeleteModal(true);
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

  // Find last share log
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

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      {/* Viewer */}
      <View style={styles.viewerContainer}>
        {doc.type === 'pdf' ? (
          <Pdf source={{ uri: doc.filePath, cache: true }} style={styles.pdf} fitPolicy={0} />
        ) : (
          <Image source={{ uri: doc.filePath }} style={styles.image} resizeMode="contain" />
        )}
      </View>

      {/* Details Panel */}
      <ScrollView style={styles.detailsPanel}>
        <View style={styles.detailsHeader}>
          <Text style={[styles.docName, { fontFamily }]}>{doc.name}</Text>
          <View style={[styles.catBadge, { backgroundColor: catColor + '15' }]}>
            <Text style={[styles.catBadgeText, { color: catColor, fontFamily }]}>{catTranslated}</Text>
          </View>
        </View>

        {lastShareStr && (
          <View style={styles.shareRow}>
            <Icon name="share-variant" size={14} color={COLORS.textSecondary} />
            <Text style={[styles.shareText, { fontFamily }]}>{lastShareStr}</Text>
          </View>
        )}

        {doc.expiryDate && (
          <View style={styles.expiryRow}>
            <Icon name="calendar-clock" size={16} color={COLORS.error} />
            <Text style={[styles.expiryText, { fontFamily }]}>{t('documents.expiresOn', { date: formatDate(doc.expiryDate), defaultValue: 'Expires on {{date}}' })}</Text>
          </View>
        )}

        {doc.fields && Object.keys(doc.fields).length > 0 && (
          <View style={styles.fieldsSection}>
            <View style={styles.divider} />
            <Text style={[styles.sectionTitle, { fontFamily }]}>{t('documents.documentDetails', 'Document Details')}</Text>
            {Object.entries(doc.fields).map(([key, value]) => (
              <View key={key} style={styles.fieldRow}>
                <Text style={[styles.fieldLabel, { fontFamily }]}>{getFieldLabel(key)}</Text>
                <Text style={[styles.fieldValue, { fontFamily }]}>{value || '—'}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Bottom Action Bar */}
      <View style={[
          styles.bottomBar,
          {
            height: 45 + (insets.bottom || 0),
            paddingBottom: insets.bottom || 8,
          },
        ]}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('DocumentForm', { editMode: true, document: doc, memberId: doc.memberId })}>
          <Icon name="pencil" size={24} color={COLORS.indigo} />
          <Text style={[styles.actionText, { fontFamily }]}>{t('common.edit')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={async () => {
          suspendLock();
          await handleDirectShare(doc, memberName);
          setTimeout(() => resumeLock(), 500);
        }}>
          <View style={[styles.actionIcon]}>
            <Icon name="share-variant" size={24} color={COLORS.indigo} />
          </View>
          <Text style={[styles.actionText, { fontFamily, color: COLORS.indigo }]}>{t('common.share')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={() => saveToDownloads(doc.filePath, doc.name, memberName)}>
          <Icon name="download" size={24} color={COLORS.indigo} />
          <Text style={[styles.actionText, { fontFamily }]}>{t('common.save')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionBtn} onPress={handleDelete}>
          <Icon name="delete" size={24} color={COLORS.error} />
          <Text style={[styles.actionText, { color: COLORS.error, fontFamily }]}>{t('common.delete')}</Text>
        </TouchableOpacity>
      </View>

      <ConfirmModal
        visible={deleteModal}
        title={t('common.delete')}
        message={t('documents.deleteConfirm', 'Are you sure you want to delete this document?')}
        confirmText={t('common.delete')}
        danger
        onConfirm={executeDelete}
        onCancel={() => setDeleteModal(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  notFound: { fontSize: 16, color: COLORS.textMuted, marginTop: 12 },
  viewerContainer: { flex: 2, backgroundColor: '#1E293B' },
  pdf: { flex: 1, width: Dimensions.get('window').width },
  image: { flex: 1, width: '100%', height: '100%' },
  detailsPanel: {
    flex: 1, backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl,
    marginTop: -16, padding: 20,
  },
  detailsHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  docName: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, flex: 1 },
  catBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  catBadgeText: { fontSize: 12, fontWeight: '600' },
  shareRow: { flexDirection: 'row', alignItems: 'center', marginTop: 4, gap: 4 },
  shareText: { fontSize: 12, color: COLORS.textSecondary },
  expiryRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 },
  expiryText: { fontSize: 13, fontWeight: '600', color: COLORS.error },
  fieldsSection: { marginTop: 8 },
  divider: { height: 1, backgroundColor: COLORS.border, marginVertical: 16 },
  sectionTitle: { fontSize: 14, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  fieldRow: { marginBottom: 12 },
  fieldLabel: { fontSize: 12, color: COLORS.textMuted, marginBottom: 2 },
  fieldValue: { fontSize: 15, fontWeight: '500', color: COLORS.textPrimary },
  bottomBar: {
    flexDirection: 'row', justifyContent: 'space-around', backgroundColor: COLORS.white,
    paddingVertical: 12, paddingBottom: 24, borderTopWidth: 1, borderTopColor: COLORS.border,
     shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.1, shadowRadius: 12,
  },
  actionBtn: { alignItems: 'center', justifyContent: 'center', minWidth: 64 },
  actionText: { fontSize: 11, fontWeight: '500', color: COLORS.textSecondary, marginTop: 4 },
});

export default DocumentViewerScreen;
