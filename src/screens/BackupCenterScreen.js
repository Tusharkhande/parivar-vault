import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Text, TouchableOpacity, StatusBar, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import RNFS from 'react-native-fs';
import { format } from 'date-fns';
import { Platform } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';
import Share from 'react-native-share';

import { useAppContext } from '../store';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { createBackup, verifyBackup, restoreBackup, pickRestoreBackupFile, BACKUP_EXPORT_SUBDIR } from '../utils/backup';
import BackupPasswordModal from '../components/BackupPasswordModal';
import ProgressModal from '../components/ui/ProgressModal';
import BackupVerificationSheet from '../components/BackupVerificationSheet';
import { showSuccess, showError } from '../utils/toast';

const BackupHistoryRow = ({ backup, onPress, fontFamily }) => {
  const { t } = useTranslation();
  const isHealthy = backup.status === 'Healthy';
  const isVerifying = backup.status === 'Verifying';
  
  return (
    <TouchableOpacity style={styles.historyRow} onPress={() => onPress(backup)} activeOpacity={0.7} disabled={isVerifying}>
      <View style={[styles.historyIconContainer, { backgroundColor: isVerifying ? COLORS.primary + '15' : (isHealthy ? COLORS.success + '15' : COLORS.warning + '15') }]}>
        {isVerifying ? (
          <ActivityIndicator size="small" color={COLORS.primary} />
        ) : (
          <Icon name={isHealthy ? "shield-check" : "shield-alert"} size={22} color={isHealthy ? COLORS.success : COLORS.warning} />
        )}
      </View>
      <View style={styles.historyInfo}>
        <Text style={[styles.historyDate, { fontFamily }]}>{format(new Date(backup.date), 'MMM dd, yyyy • hh:mm a')}</Text>
        <Text style={[styles.historyMeta, { fontFamily }]}>
          {(backup.size / 1024 / 1024).toFixed(2)} MB • {backup.metadata?.stats?.documents || 0} Docs
          {isVerifying && ` • ${t('backupCenter.verifying', 'Verifying...')}`}
        </Text>
      </View>
      <Icon name="chevron-right" size={24} color={COLORS.textMuted} />
    </TouchableOpacity>
  );
};

const BackupCenterScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();
  const { backupHistory, saveBackupHistory, updateBackupStatus, documents, members, saveDocuments, saveMembers, hasPin, suspendLock, resumeLock } = useAppContext();

  const [passwordModalVisible, setPasswordModalVisible] = useState(false);
  const [modalMode, setModalMode] = useState('create');
  const [selectedRestoreFile, setSelectedRestoreFile] = useState(null);
  
  const [progressVisible, setProgressVisible] = useState(false);
  const [progressValue, setProgressValue] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');

  const [verificationVisible, setVerificationVisible] = useState(false);
  const [verificationResults, setVerificationResults] = useState(null);
  const [sheetMode, setSheetMode] = useState('verify');
  const [restoreFilePath, setRestoreFilePath] = useState(null);

  const lastBackup = backupHistory.length > 0 ? backupHistory[0] : null;

  const handleCreateBackup = () => {
    setModalMode('create');
    setPasswordModalVisible(true);
  };

  const executeCreateBackup = async (password) => {
    setPasswordModalVisible(false);
    setProgressVisible(true);
    setProgressValue(0);
    setProgressLabel(t('backupCenter.initializing', 'Initializing...'));
    
    try {
      const path = await createBackup(password, (val, lbl) => {
        setProgressValue(val);
        setProgressLabel(lbl);
      });
      
      const stat = await RNFS.stat(path);

      const totalDocs = documents.length;
      const totalMembers = members.length;
      const totalNotes = documents.filter(d => d.note).length;
      const totalRelationships = documents.reduce((acc, d) => acc + (d.relatedDocs ? d.relatedDocs.length : 0), 0);

      const newBackupId = Date.now().toString();
      const newHistoryItem = {
        id: newBackupId,
        date: new Date().toISOString(),
        size: stat.size,
        path: path,
        status: 'Verifying',
        metadata: {
          stats: { documents: totalDocs, members: totalMembers, notes: totalNotes, relationships: totalRelationships }
        }
      };

      saveBackupHistory([newHistoryItem, ...backupHistory]);
      
      const fileName = path.split('/').pop();
      if (Platform.OS === 'android') {
        try {
          await ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
            {
              name: fileName,
              parentFolder: BACKUP_EXPORT_SUBDIR,
              mimeType: 'application/octet-stream'
            },
            'Download',
            path
          );
        } catch (err) {
          console.log('Save to Downloads failed:', err);
        }
      }

      setProgressVisible(false);
      showSuccess(t('backupCenter.backupCreated', 'Backup created successfully'));
      
      // Start verification in background without blocking
      runBackgroundVerification(path, password, newBackupId);

      try {
        suspendLock();
        await Share.open({
          url: `file://${path}`,
          type: 'application/octet-stream',
          title: t('backup.shareTitle', 'Share Backup'),
          message: t('backup.shareMessage', 'Here is my Parivar Vault backup file.'),
          filename: fileName
        });
        resumeLock();
      } catch (err) {
        resumeLock();
      }
      
    } catch (err) {
      setProgressVisible(false);
      showError(t('common.error', 'An error occurred'));
      console.error(err);
    }
  };

  const runBackgroundVerification = async (path, password, backupId) => {
    try {
      // Small delay to ensure UI updates before heavy task
      await new Promise(resolve => setTimeout(resolve, 500));
      const verifyRes = await verifyBackup(path, password);
      updateBackupStatus(backupId, verifyRes);
    } catch (err) {
      if (__DEV__) console.error('Background verification failed:', err);
      updateBackupStatus(backupId, {
        status: 'Error',
        issues: { missingFiles: 1, corruptedRecords: 1, invalidRelationships: 0 },
        metadata: { stats: {} }
      });
    }
  };

  const handleRestoreBackup = async () => {
    try {
      suspendLock();
      const res = await pickRestoreBackupFile();
      resumeLock();

      if (res && res.length > 0) {
        setSelectedRestoreFile(res[0]);
        setModalMode('restore');
        setPasswordModalVisible(true);
      }
    } catch (err) {
      resumeLock();
      if (err.code !== 'OPERATION_CANCELED' && err.message !== 'User canceled document picker') {
        showError(t('common.error', 'Error'), t('backup.restoreFailed', 'Failed to read file'));
      }
    }
  };

  const handleVerify = () => {
    setModalMode('verify');
    setPasswordModalVisible(true);
  };

  const executeRestore = async (password, fileToRestore) => {
    setPasswordModalVisible(false);

    const file = fileToRestore || selectedRestoreFile;
    if (!file) return;

    let tempPath = null;
    try {
      tempPath = `${RNFS.CachesDirectoryPath}/temp_restore_${Date.now()}.pvb`;
      if (await RNFS.exists(tempPath)) await RNFS.unlink(tempPath);
      await RNFS.copyFile(file.uri, tempPath);

      setProgressVisible(true);
      setProgressValue(0);
      setProgressLabel(t('backupCenter.restoring', 'Restoring...'));

      const restoredData = await restoreBackup(tempPath, password, (val, lbl) => {
        setProgressValue(val);
        setProgressLabel(lbl);
      });
      
      if (restoredData) {
        saveMembers(restoredData.members);
        saveDocuments(restoredData.documents);
      }
      
      setProgressVisible(false);
      showSuccess(t('backupCenter.restoreSuccess', 'Backup restored successfully'));
      
      setVerificationResults({
        status: 'Healthy',
        issues: { missingFiles: 0, corruptedRecords: 0, invalidRelationships: 0 },
        metadata: restoredData.metadata
      });
      setSheetMode('restore_success');
      setVerificationVisible(true);
    } catch (err) {
      setProgressVisible(false);
      if (err.code !== 'OPERATION_CANCELED') {
        if (err.code === 'AUTH_FAILED' || err.message?.toLowerCase().includes('password') || err.message?.toLowerCase().includes('decrypt')) {
          showError(t('toast.error', 'Error'), t('backup.wrongPassword', 'Incorrect backup password.'));
        } else if (err.translationKey) {
          showError(t('toast.error', 'Error'), t(`backup.${err.translationKey}`, err.message));
        } else if (err.message?.toLowerCase().includes('corrupt') || err.message?.toLowerCase().includes('format') || err.message?.toLowerCase().includes('json')) {
          showError(t('toast.error', 'Error'), t('backup.corruptFormat', 'Corrupted backup file. The file format is invalid.'));
        } else {
          showError(t('common.error', 'An error occurred during restore'));
          if (__DEV__) console.error(err);
        }
      }
    } finally {
      setSelectedRestoreFile(null);
      if (tempPath) {
        RNFS.unlink(tempPath).catch(() => {});
      }
    }
  };

  const executeVerify = async (password) => {
    setPasswordModalVisible(false);
    let tempPath = null;

    try {
      suspendLock();
      const res = await pickRestoreBackupFile();
      resumeLock();

      if (res && res.length > 0) {
        const file = res[0];
        tempPath = `${RNFS.CachesDirectoryPath}/temp_verify_${Date.now()}.pvb`;
        if (await RNFS.exists(tempPath)) await RNFS.unlink(tempPath);
        await RNFS.copyFile(file.uri, tempPath);

        setProgressVisible(true);
        setProgressValue(0);
        setProgressLabel(t('backupCenter.verifying', 'Verifying...'));

        const verifyRes = await verifyBackup(tempPath, password, (val, lbl) => {
          setProgressValue(val);
          setProgressLabel(lbl);
        });

        setProgressVisible(false);
        setVerificationResults(verifyRes);
        setSheetMode('verify');
        setVerificationVisible(true);
      }
    } catch (err) {
      resumeLock();
      setProgressVisible(false);
      if (err.code !== 'OPERATION_CANCELED') {
        if (err.code === 'AUTH_FAILED' || err.message?.toLowerCase().includes('password') || err.message?.toLowerCase().includes('decrypt')) {
          showError(t('toast.error', 'Error'), t('backup.wrongPassword', 'Incorrect backup password.'));
        } else if (err.translationKey) {
          showError(t('toast.error', 'Error'), t(`backup.${err.translationKey}`, err.message));
        } else {
          showError(t('common.error', 'An error occurred during verification'));
          if (__DEV__) console.error(err);
        }
      }
    } finally {
      if (tempPath) {
        RNFS.unlink(tempPath).catch(() => {});
      }
    }
  };

  const handlePasswordSubmit = (password) => {
    if (modalMode === 'create') executeCreateBackup(password);
    if (modalMode === 'restore') executeRestore(password, selectedRestoreFile);
    if (modalMode === 'verify') executeVerify(password);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />
      
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={[styles.headerTitle, { fontFamily }]}>{t('backupCenter.title', 'Backup Center')}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        {/* Dashboard Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View style={styles.summaryIconContainer}>
              <Icon name="cloud-upload" size={28} color={COLORS.primary} />
            </View>
            <View style={styles.summaryTitleContainer}>
              <Text style={[styles.summaryTitle, { fontFamily }]}>
                {t('backupCenter.lastBackup', 'Last Backup')}
              </Text>
              <Text style={[styles.summarySubtitle, { fontFamily }]}>
                {lastBackup ? format(new Date(lastBackup.date), 'MMMM dd, yyyy • hh:mm a') : t('backupCenter.neverBackedUp', 'Never backed up')}
              </Text>
            </View>
          </View>
          
          <View style={styles.summaryStats}>
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { fontFamily }]}>{lastBackup ? lastBackup.metadata?.stats?.documents || 0 : documents.length}</Text>
              <Text style={[styles.statLabel, { fontFamily }]}>{t('home.documents', 'Documents')}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { fontFamily }]}>{lastBackup ? lastBackup.metadata?.stats?.members || 0 : members.length}</Text>
              <Text style={[styles.statLabel, { fontFamily }]}>{t('dashboard.familyMembersSection', 'Members')}</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={[styles.statValue, { fontFamily }]}>{lastBackup ? (lastBackup.size / 1024 / 1024).toFixed(1) + ' MB' : '--'}</Text>
              <Text style={[styles.statLabel, { fontFamily }]}>{t('backupCenter.size', 'Size')}</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsContainer}>
          <TouchableOpacity style={styles.actionButtonPrimary} onPress={handleCreateBackup} activeOpacity={0.8}>
            <Icon name="shield-lock-outline" size={22} color={COLORS.white} />
            <Text style={[styles.actionButtonPrimaryText, { fontFamily }]}>{t('backupCenter.createBackup', 'Create Backup')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButtonSecondary} onPress={handleRestoreBackup} activeOpacity={0.7}>
            <Icon name="cloud-download-outline" size={22} color={COLORS.primary} />
            <Text style={[styles.actionButtonSecondaryText, { fontFamily }]}>{t('backupCenter.restoreBackup', 'Restore Backup')}</Text>
          </TouchableOpacity>
        </View>

        {/* History List */}
        <Text style={[styles.sectionTitle, { fontFamily }]}>{t('backupCenter.history', 'Backup History')}</Text>
        
        {backupHistory.length > 0 ? (
          <View style={styles.historyList}>
            {backupHistory.map((backup, index) => (
              <View key={backup.id}>
                <BackupHistoryRow 
                  backup={backup} 
                  fontFamily={fontFamily}
                  onPress={(b) => navigation.navigate('BackupDetails', { backup: b })}
                />
                {index < backupHistory.length - 1 && <View style={styles.historyDivider} />}
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Icon name="history" size={48} color={COLORS.borderLight} />
            <Text style={[styles.emptyStateText, { fontFamily }]}>{t('backupCenter.noHistory', 'No backup history available.')}</Text>
          </View>
        )}

        <View style={{ height: insets.bottom + 40 }} />
      </ScrollView>

      <BackupPasswordModal
        visible={passwordModalVisible}
        mode={modalMode}
        onClose={() => {
          setPasswordModalVisible(false);
          setSelectedRestoreFile(null);
        }}
        onConfirm={handlePasswordSubmit}
      />

      <ProgressModal
        visible={progressVisible}
        progress={progressValue}
        label={progressLabel}
      />

      <BackupVerificationSheet
        visible={verificationVisible}
        onClose={() => {
          setVerificationVisible(false);
          setRestoreFilePath(null);
        }}
        results={verificationResults}
        mode={sheetMode}
        onRestore={() => {
          setVerificationVisible(false);
          handleRestoreBackup();
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 16 },
  backBtn: { padding: 8, marginLeft: -8 },
  headerTitleContainer: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  scrollContent: { padding: 16 },
  
  summaryCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 20, ...SHADOWS.md, marginBottom: 24, borderWidth: 1, borderColor: COLORS.borderLight },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  summaryIconContainer: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.primary + '15', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  summaryTitleContainer: { flex: 1 },
  summaryTitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 4 },
  summarySubtitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary },
  
  summaryStats: { flexDirection: 'row', justifyContent: 'space-between', backgroundColor: COLORS.bg, padding: 16, borderRadius: RADIUS.lg },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  statLabel: { fontSize: 12, color: COLORS.textSecondary },
  statDivider: { width: 1, backgroundColor: COLORS.borderLight, marginHorizontal: 8 },
  
  actionsContainer: { flexDirection: 'row', gap: 12, marginBottom: 32 },
  actionButtonPrimary: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.primary, paddingVertical: 14, borderRadius: RADIUS.lg, ...SHADOWS.sm },
  actionButtonPrimaryText: { color: COLORS.white, fontSize: 15, fontWeight: '600', marginLeft: 8 },
  actionButtonSecondary: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.white, paddingVertical: 14, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.primary },
  actionButtonSecondaryText: { color: COLORS.primary, fontSize: 15, fontWeight: '600', marginLeft: 8 },
  
  sectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 16, marginLeft: 4 },
  
  historyList: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.borderLight, overflow: 'hidden' },
  historyRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  historyIconContainer: { width: 44, height: 44, borderRadius: 22, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  historyInfo: { flex: 1 },
  historyDate: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 4 },
  historyMeta: { fontSize: 13, color: COLORS.textSecondary },
  historyDivider: { height: 1, backgroundColor: COLORS.borderLight, marginLeft: 76 },
  
  emptyState: { padding: 40, alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.borderLight, borderStyle: 'dashed' },
  emptyStateText: { marginTop: 12, fontSize: 14, color: COLORS.textMuted },
});

export default BackupCenterScreen;
