import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, Text, TouchableOpacity, StatusBar, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import RNFS from 'react-native-fs';
import { format } from 'date-fns';
import Share from 'react-native-share';

import { useAppContext } from '../store';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { verifyBackup } from '../utils/backup';
import PinModal from '../components/ui/PinModal';
import ProgressModal from '../components/ui/ProgressModal';
import BackupVerificationSheet from '../components/BackupVerificationSheet';
import PrimaryButton from '../components/ui/PrimaryButton';
import { showSuccess, showError } from '../utils/toast';

const DetailRow = ({ label, value, fontFamily }) => (
  <View style={styles.detailRow}>
    <Text style={[styles.detailLabel, { fontFamily }]}>{label}</Text>
    <Text style={[styles.detailValue, { fontFamily }]}>{value}</Text>
  </View>
);

const BackupDetailsScreen = ({ route, navigation }) => {
  const { backup } = route.params;
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();
  const { backupHistory, saveBackupHistory, hasPin, suspendLock, resumeLock } = useAppContext();

  const [pinVisible, setPinVisible] = useState(false);
  const [progressVisible, setProgressVisible] = useState(false);
  const [progressValue, setProgressValue] = useState(0);
  const [progressLabel, setProgressLabel] = useState('');
  
  const [verificationVisible, setVerificationVisible] = useState(false);
  const [verificationResults, setVerificationResults] = useState(null);

  const isHealthy = backup.status === 'Healthy';
  const meta = backup.metadata;

  const handleVerify = () => {
    if (hasPin) {
      setPinVisible(true);
    } else {
      executeVerify('0000');
    }
  };

  const executeVerify = async (password) => {
    setPinVisible(false);
    setProgressVisible(true);
    setProgressValue(0);
    setProgressLabel(t('backupCenter.verifying', 'Verifying Backup...'));

    try {
      const verifyRes = await verifyBackup(backup.path, password, (val, lbl) => {
        setProgressValue(val);
        setProgressLabel(lbl);
      });
      
      setProgressVisible(false);
      setVerificationResults(verifyRes);
      setVerificationVisible(true);

      // Update status in history if changed
      if (verifyRes.status !== backup.status) {
        const newHistory = backupHistory.map(b => 
          b.id === backup.id ? { ...b, status: verifyRes.status, metadata: verifyRes.metadata } : b
        );
        saveBackupHistory(newHistory);
      }
    } catch (err) {
      setProgressVisible(false);
      showError(err.message === 'Incorrect password or corrupted backup file' 
        ? t('settings.wrongPin', 'Incorrect PIN') 
        : t('common.error', 'Failed to read backup'));
    }
  };

  const handleDelete = () => {
    Alert.alert(
      t('common.delete', 'Delete'),
      t('backupCenter.deleteConfirm', 'Are you sure you want to delete this backup file?'),
      [
        { text: t('common.cancel', 'Cancel'), style: 'cancel' },
        { 
          text: t('common.delete', 'Delete'), 
          style: 'destructive',
          onPress: async () => {
            try {
              if (await RNFS.exists(backup.path)) {
                await RNFS.unlink(backup.path);
              }
              const newHistory = backupHistory.filter(b => b.id !== backup.id);
              saveBackupHistory(newHistory);
              showSuccess(t('backupCenter.backupDeleted', 'Backup deleted'));
              navigation.goBack();
            } catch (err) {
              showError(t('common.error', 'Failed to delete backup'));
            }
          }
        }
      ]
    );
  };

  const handleShare = async () => {
    try {
      const fileName = backup.path.split('/').pop();
      suspendLock();
      await Share.open({
        url: `file://${backup.path}`,
        type: 'application/octet-stream',
        title: t('backup.shareTitle', 'Share Backup'),
        message: t('backup.shareMessage', 'Here is my Parivar Vault backup file.'),
        filename: fileName
      });
      resumeLock();
    } catch (err) {
      resumeLock();
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />
      
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={[styles.headerTitle, { fontFamily }]}>{t('backupCenter.backupDetails', 'Backup Details')}</Text>
        </View>
        <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete}>
          <Icon name="trash-can-outline" size={24} color={COLORS.error} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        
        <View style={styles.statusCard}>
          <View style={[styles.iconWrapper, { backgroundColor: isHealthy ? COLORS.success + '15' : COLORS.error + '15' }]}>
            <Icon name={isHealthy ? "shield-check" : "shield-alert"} size={40} color={isHealthy ? COLORS.success : COLORS.error} />
          </View>
          <Text style={[styles.statusTitle, { fontFamily }]}>
            {isHealthy ? t('backupCenter.statusHealthy', 'Backup Verified') : t('backupCenter.statusIssues', 'Issues Detected')}
          </Text>
          <Text style={[styles.statusSubtitle, { fontFamily }]}>
            {format(new Date(backup.date), 'MMMM dd, yyyy • hh:mm a')}
          </Text>
        </View>

        <Text style={[styles.sectionTitle, { fontFamily }]}>{t('backupCenter.contents', 'Contents')}</Text>
        <View style={styles.card}>
          <DetailRow label={t('home.documents', 'Documents')} value={meta?.stats?.documents || 0} fontFamily={fontFamily} />
          <View style={styles.divider} />
          <DetailRow label={t('dashboard.familyMembersSection', 'Family Members')} value={meta?.stats?.members || 0} fontFamily={fontFamily} />
          <View style={styles.divider} />
          <DetailRow label={t('documents.notes', 'Notes')} value={meta?.stats?.notes || 0} fontFamily={fontFamily} />
          <View style={styles.divider} />
          <DetailRow label={t('documents.relatedDocs', 'Related Documents')} value={meta?.stats?.relationships || 0} fontFamily={fontFamily} />
        </View>

        <Text style={[styles.sectionTitle, { fontFamily }]}>{t('backupCenter.systemInfo', 'System Information')}</Text>
        <View style={styles.card}>
          <DetailRow label={t('backupCenter.size', 'Size')} value={`${(backup.size / 1024 / 1024).toFixed(2)} MB`} fontFamily={fontFamily} />
          <View style={styles.divider} />
          <DetailRow label={t('backupCenter.appVersion', 'App Version')} value={meta?.appVersion || 'Legacy'} fontFamily={fontFamily} />
          <View style={styles.divider} />
          <DetailRow label={t('backupCenter.formatVersion', 'Format Version')} value={meta?.backupVersion || '1.0'} fontFamily={fontFamily} />
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom || 20 }]}>
        <PrimaryButton 
          title={t('common.share', 'Share')} 
          icon="share-variant"
          onPress={handleShare} 
        />
        <TouchableOpacity style={styles.secondaryBtn} onPress={handleVerify}>
          <Icon name="shield-search" size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
          <Text style={[styles.secondaryBtnText, { fontFamily }]}>{t('backupCenter.verifyAgain', 'Verify Again')}</Text>
        </TouchableOpacity>
      </View>

      <PinModal
        visible={pinVisible}
        onClose={() => setPinVisible(false)}
        onSuccess={executeVerify}
        title={t('settings.enterPin', 'Enter App PIN')}
      />

      <ProgressModal
        visible={progressVisible}
        progress={progressValue}
        label={progressLabel}
      />

      <BackupVerificationSheet
        visible={verificationVisible}
        onClose={() => setVerificationVisible(false)}
        results={verificationResults}
        mode="verify"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight, backgroundColor: COLORS.white },
  backBtn: { padding: 8, marginLeft: -8 },
  deleteBtn: { padding: 8, marginRight: -8 },
  headerTitleContainer: { flex: 1, alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  scrollContent: { padding: 20 },
  
  statusCard: { alignItems: 'center', marginBottom: 32, marginTop: 16 },
  iconWrapper: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center', marginBottom: 16 },
  statusTitle: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 8 },
  statusSubtitle: { fontSize: 14, color: COLORS.textSecondary },

  sectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 12, marginLeft: 4 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.borderLight, overflow: 'hidden', marginBottom: 24 },
  
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  detailLabel: { fontSize: 15, color: COLORS.textSecondary },
  detailValue: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  divider: { height: 1, backgroundColor: COLORS.borderLight },
  
  footer: { padding: 20, backgroundColor: COLORS.white, borderTopWidth: 1, borderTopColor: COLORS.borderLight },
  secondaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: 16, marginTop: 8 },
  secondaryBtnText: { fontSize: 16, fontWeight: '600', color: COLORS.primary },
});

export default BackupDetailsScreen;
