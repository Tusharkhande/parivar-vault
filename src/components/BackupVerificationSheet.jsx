import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import BottomSheetContainer from './ui/BottomSheetContainer';
import PrimaryButton from './ui/PrimaryButton';

const StatRow = ({ icon, label, value, hasError, fontFamily }) => (
  <View style={styles.statRow}>
    <View style={styles.statLabelRow}>
      <Icon name={icon} size={18} color={hasError ? COLORS.error : COLORS.textSecondary} />
      <Text style={[styles.statLabel, { fontFamily, color: hasError ? COLORS.error : COLORS.textSecondary }]}>{label}</Text>
    </View>
    <View style={styles.statValueRow}>
      <Text style={[styles.statValue, { fontFamily, color: hasError ? COLORS.error : COLORS.textPrimary }]}>{value}</Text>
      {!hasError && <Icon name="check-circle" size={16} color={COLORS.success} style={{ marginLeft: 6 }} />}
    </View>
  </View>
);

const BackupVerificationSheet = ({ visible, onClose, results, mode = 'verify', onRestore }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  if (!results) return null;

  const { status, issues, metadata } = results;
  const isHealthy = status === 'Healthy';

  return (
    <BottomSheetContainer visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <View style={styles.headerTitleContainer}>
          <Text style={[styles.title, { fontFamily }]}>
            {mode === 'restored' ? t('backupCenter.restoreSuccess', 'Restore Complete') : t('backupCenter.verificationResult', 'Verification Result')}
          </Text>
        </View>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Icon name="close" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={[styles.statusCard, isHealthy ? styles.statusCardHealthy : styles.statusCardIssues]}>
          <Icon 
            name={isHealthy ? 'shield-check' : 'shield-alert'} 
            size={40} 
            color={isHealthy ? COLORS.success : COLORS.error} 
          />
          <Text style={[styles.statusTitle, { fontFamily, color: isHealthy ? COLORS.success : COLORS.error }]}>
            {mode === 'restored' 
              ? t('backupCenter.statusRestored', 'Backup Restored') 
              : (isHealthy ? t('backupCenter.statusHealthy', 'Backup Verified') : t('backupCenter.statusIssues', 'Issues Detected'))}
          </Text>
          <Text style={[styles.statusDesc, { fontFamily }]}>
            {mode === 'restored'
              ? t('backupCenter.restoredDesc', 'Your documents and members have been successfully merged into your vault.')
              : (isHealthy 
                ? t('backupCenter.healthyDesc', 'Integrity check passed. This backup is safe to restore.')
                : t('backupCenter.issuesDesc', 'This backup contains issues. Restoring may result in missing data.'))}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { fontFamily }]}>{t('backupCenter.contents', 'Contents')}</Text>
          <View style={styles.card}>
            <StatRow icon="file-document-outline" label={t('home.documents', 'Documents')} value={metadata?.stats?.documents || 0} fontFamily={fontFamily} />
            <View style={styles.divider} />
            <StatRow icon="account-group-outline" label={t('dashboard.familyMembersSection', 'Family Members')} value={metadata?.stats?.members || 0} fontFamily={fontFamily} />
            <View style={styles.divider} />
            <StatRow icon="note-text-outline" label={t('documents.notes', 'Notes')} value={metadata?.stats?.notes || 0} fontFamily={fontFamily} />
            <View style={styles.divider} />
            <StatRow icon="link-variant" label={t('documents.relatedDocs', 'Related Documents')} value={metadata?.stats?.relationships || 0} fontFamily={fontFamily} />
          </View>
        </View>

        {mode !== 'restored' && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { fontFamily }]}>{t('backupCenter.integrityCheck', 'Integrity Check')}</Text>
            <View style={styles.card}>
              <StatRow 
                icon="file-hidden" 
                label={t('backupCenter.missingFiles', 'Missing Files')} 
                value={issues?.missingFiles || 0} 
                hasError={issues?.missingFiles > 0} 
                fontFamily={fontFamily} 
              />
              <View style={styles.divider} />
              <StatRow 
                icon="alert-circle-outline" 
                label={t('backupCenter.corruptedRecords', 'Corrupted Records')} 
                value={issues?.corruptedRecords || 0} 
                hasError={issues?.corruptedRecords > 0} 
                fontFamily={fontFamily} 
              />
              <View style={styles.divider} />
              <StatRow 
                icon="link-off" 
                label={t('backupCenter.invalidLinks', 'Invalid Links')} 
                value={issues?.invalidRelationships || 0} 
                hasError={issues?.invalidRelationships > 0} 
                fontFamily={fontFamily} 
              />
            </View>
          </View>
        )}

        <View style={{ height: 24 }} />
      </ScrollView>

      <View style={styles.footer}>
        {mode === 'restore' ? (
          <View style={styles.restoreActions}>
            <TouchableOpacity 
              style={[styles.actionBtn, styles.actionBtnOutline]} 
              onPress={onClose}
            >
              <Text style={[styles.actionBtnOutlineText, { fontFamily }]}>{t('common.cancel', 'Cancel')}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.actionBtn, styles.actionBtnPrimary, !isHealthy && { backgroundColor: COLORS.error }]} 
              onPress={onRestore}
            >
              <Text style={[styles.actionBtnPrimaryText, { fontFamily, color: COLORS.white }]}>
                {isHealthy ? t('backupCenter.restore', 'Restore Backup') : t('backupCenter.restoreAnyway', 'Restore Anyway')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <PrimaryButton 
            title={t('common.done', 'Done')} 
            onPress={onClose} 
          />
        )}
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  headerTitleContainer: { flex: 1 },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  closeBtn: { padding: 8, backgroundColor: COLORS.surfaceVariant, borderRadius: 20 },
  content: { maxHeight: '80%', padding: 20 },
  
  statusCard: { padding: 20, borderRadius: RADIUS.xl, alignItems: 'center', marginBottom: 24 },
  statusCardHealthy: { backgroundColor: COLORS.success + '15' },
  statusCardIssues: { backgroundColor: COLORS.error + '15' },
  statusTitle: { fontSize: 18, fontWeight: '700', marginTop: 12, marginBottom: 4 },
  statusDesc: { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 },
  
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 12 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.borderLight, overflow: 'hidden' },
  statRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  statLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  statLabel: { fontSize: 15, fontWeight: '500' },
  statValueRow: { flexDirection: 'row', alignItems: 'center' },
  statValue: { fontSize: 16, fontWeight: '600' },
  divider: { height: 1, backgroundColor: COLORS.borderLight },
  
  footer: { padding: 20, borderTopWidth: 1, borderTopColor: COLORS.borderLight, backgroundColor: COLORS.bg },
  restoreActions: { flexDirection: 'row', gap: 12 },
  actionBtn: { flex: 1, paddingVertical: 14, alignItems: 'center', borderRadius: RADIUS.full },
  actionBtnOutline: { borderWidth: 1, borderColor: COLORS.borderLight, backgroundColor: COLORS.white },
  actionBtnOutlineText: { color: COLORS.textPrimary, fontSize: 15, fontWeight: '600' },
  actionBtnPrimary: { backgroundColor: COLORS.primary },
  actionBtnPrimaryText: { fontSize: 15, fontWeight: '600' },
});

export default BackupVerificationSheet;
