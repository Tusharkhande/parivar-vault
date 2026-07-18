import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, TextInput, Switch, Modal, StatusBar, Platform, Linking } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext, storage } from '../store';
import { deleteFile } from '../utils/fs';
import { useTranslation } from 'react-i18next';
import { createBackup, restoreBackup } from '../utils/backup';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { getStorageBreakdown, findLargeAndDuplicateFiles } from '../utils/storageUtils';
import { pick } from '@react-native-documents/picker';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';
import ConfirmModal from '../components/ConfirmModal';
import { showSuccess, showError, showInfo } from '../utils/toast';
import { formatDate } from '../utils/dateUtils';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { logActivity } from '../utils/dashboardUtils';
import Share from 'react-native-share';
import { useIsFocused } from '@react-navigation/native';
import LanguagePickerSheet from '../components/LanguagePickerSheet';

const SettingItem = ({ icon, title, subtitle, right, onPress, danger, fontFamily }) => (
  <TouchableOpacity style={styles.settingItem} onPress={onPress} activeOpacity={onPress ? 0.6 : 1}>
    <View style={[styles.settingIcon, { backgroundColor: danger ? COLORS.error + '15' : COLORS.primary + '10' }]}>
      <Icon name={icon} size={22} color={danger ? COLORS.error : COLORS.primary} />
    </View>
    <View style={styles.settingInfo}>
      <Text style={[styles.settingTitle, danger && { color: COLORS.error }, { fontFamily }]} numberOfLines={1}>{title}</Text>
      {subtitle && <Text style={[styles.settingSub, { fontFamily }]} numberOfLines={1}>{subtitle}</Text>}
    </View>
    {right || (onPress && <Icon name="chevron-right" size={20} color={COLORS.textMuted} />)}
  </TouchableOpacity>
);

const SectionCard = ({ title, children, fontFamily }) => (
  <View style={styles.sectionWrap}>
    <Text style={[styles.sectionHeader, { fontFamily }]}>{title}</Text>
    <View style={styles.card}>
      {children}
    </View>
  </View>
);

const SettingsScreen = ({ navigation }) => {
  const isFocused = useIsFocused();
  const {
    lockApp, members, saveMembers, documents, saveDocuments, verifyPin,
    isBiometricEnabled, toggleBiometric,
    emergencyPin, setEmergencyPinValue,
    lockTimeout, setLockTimeoutValue,
    language, setLanguageValue,
    resetApp,
    suspendLock, resumeLock,
  } = useAppContext();
  
  const { t, i18n } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const [pinModal, setPinModal] = useState(false);
  const [newEmergencyPin, setNewEmergencyPin] = useState('');
  const [timeoutModal, setTimeoutModal] = useState(false);
  const [backupModal, setBackupModal] = useState(false);
  const [backupPwd, setBackupPwd] = useState('');
  const [isRestoring, setIsRestoring] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [clearDataModal, setClearDataModal] = useState(false);
  const [shareBackupModalVisible, setShareBackupModalVisible] = useState(false);
  const [generatedBackupPath, setGeneratedBackupPath] = useState('');
  const [generatedBackupFileName, setGeneratedBackupFileName] = useState('');
  const [languageSheetVisible, setLanguageSheetVisible] = useState(false);

  const [storageStats, setStorageStats] = useState(null);
  const [manageStorageModal, setManageStorageModal] = useState(false);
  const [shareHistoryModal, setShareHistoryModal] = useState(false);
  const [largeFiles, setLargeFiles] = useState([]);
  const [missingFiles, setMissingFiles] = useState([]);
  const [duplicates, setDuplicates] = useState([]);

  useEffect(() => {
    loadStorageStats();
  }, [documents, members]);

  const loadStorageStats = async () => {
    const stats = await getStorageBreakdown(members, documents);
    setStorageStats(stats);
  };

  const handleManageStorage = async () => {
    const { largeFiles: lf, missingFiles: mf, duplicates: df } = await findLargeAndDuplicateFiles(documents);
    setLargeFiles(lf);
    setMissingFiles(mf);
    setDuplicates(df);
    setManageStorageModal(true);
  };

  const handleDeleteFile = async (doc) => {
    if (doc.filePath) await deleteFile(doc.filePath);
    const newDocs = documents.filter(d => d.id !== doc.id);
    saveDocuments(newDocs);
    showSuccess(t('common.delete'), `${doc.name} ${t('common.delete')}`);
  };

  const executeClearData = async () => {
    setClearDataModal(false);
    for (const doc of documents) { if (doc.filePath) await deleteFile(doc.filePath); }
    for (const member of members) { if (member.avatarPath) await deleteFile(member.avatarPath); }
    resetApp();
    showInfo(t('settings.resetAll'), t('common.done'));
  };

  const handleCreateBackup = async () => {
    if (!backupPwd || backupPwd.length < 4) { showError(t('common.error', 'Error'), t('backup.passwordLength', 'PIN must be at least 4 digits')); return; }
    if (!verifyPin(backupPwd)) { showError(t('common.error', 'Error'), t('pin.wrongPin', 'Incorrect PIN')); return; }
    
    try {
      setBackupModal(false);
      setLoadingProgress(0);
      setLoadingMessage(t('backup.backupStarted', 'Starting backup...'));
      setIsProcessing(true);
      
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const backupPath = await createBackup(backupPwd, (progress, message) => {
        setLoadingProgress(progress);
        setLoadingMessage(t(`backup.progress.${message}`, message));
      });
      
      const fileName = backupPath.split('/').pop();
      
      if (Platform.OS === 'android') {
        try {
          await ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
            {
              name: fileName,
              parentFolder: 'ParivarVault/Backup',
              mimeType: 'application/octet-stream'
            },
            'Download',
            backupPath
          );
        } catch (err) {
          console.log('Save to Downloads failed:', err);
        }
      }

      setGeneratedBackupPath(backupPath);
      setGeneratedBackupFileName(fileName);
      setShareBackupModalVisible(true);
      logActivity('backupCreated');
    } catch (e) { 
      if (e.message !== 'User did not share') {
        showError(t('backup.backupFailed')); 
      }
    } finally {
      setIsProcessing(false);
    }
    setBackupPwd('');
  };

  const handleRestore = async () => {
    if (!backupPwd) { showError(t('common.close'), t('backup.wrongPassword')); return; }
    try {
      setBackupModal(false);
      suspendLock();
      const res = await pick({
        mode: 'import',
        allowMultiSelection: false,
        copyTo: 'cachesDirectory',
      });
      setLoadingProgress(0);
      setLoadingMessage(t('backup.restoreStarted', 'Starting restore...'));
      setIsProcessing(true);
      
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const file = res[0];
      const filePath = file.fileCopyUri ? file.fileCopyUri.replace('file://', '') : file.uri;
      const restoredData = await restoreBackup(filePath, backupPwd, (progress, message) => {
        setLoadingProgress(progress);
        setLoadingMessage(t(`backup.progress.${message}`, message));
      });
      
      if (restoredData) {
        if (restoredData.members) saveMembers(restoredData.members);
        if (restoredData.documents) saveDocuments(restoredData.documents);
      }

      resumeLock();
      logActivity('backupRestored');
      showSuccess(t('backup.restoreSuccess'));
    } catch (e) { 
      resumeLock();
      if (e.message?.includes('password')) showError(t('backup.wrongPassword'));
      else showError(t('backup.restoreFailed'));
    } finally {
      setIsProcessing(false);
    }
    setBackupPwd('');
  };

  const changeLanguage = (lang) => {
    i18n.changeLanguage(lang);
    setLanguageValue(lang);
    storage.set('appLanguage', lang);
    showInfo(t('toast.languageUpdated'));
  };

  const handleShareApp = async () => {
    try {
      await Share.open({
        title: 'Share Parivar Vault',
        message: 'Store and manage your family\'s important documents securely with Parivar Vault!',
      });
    } catch (error) {
      console.log(error);
    }
  };

  const renderDivider = () => <View style={styles.divider} />;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      {isFocused && <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />}
      
      {/* APP BAR */}
      <View style={styles.appBar}>
        <Text style={[styles.appBarTitle, { fontFamily }]}>{t('tab.settings', 'Settings')}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        
        <SectionCard title={t('settings.vault', 'VAULT')} fontFamily={fontFamily}>
          <SettingItem
            icon="cloud-upload-outline"
            title={t('settings.backup')}
            fontFamily={fontFamily}
            onPress={() => { setIsRestoring(false); setBackupModal(true); }}
          />
          {renderDivider()}
          <SettingItem
            icon="cloud-download-outline"
            title={t('settings.restore')}
            fontFamily={fontFamily}
            onPress={() => { setIsRestoring(true); setBackupModal(true); }}
          />
          {renderDivider()}
          <SettingItem
            icon="database-outline"
            title={t('settings.manageStorage', 'Manage Storage')}
            subtitle={storageStats ? `${storageStats.formattedTotal} used` : t('common.loading')}
            fontFamily={fontFamily}
            onPress={handleManageStorage}
          />
          {renderDivider()}
          <SettingItem
            icon="history"
            title={t('settings.shareHistory')}
            fontFamily={fontFamily}
            onPress={() => setShareHistoryModal(true)}
          />
        </SectionCard>

        <SectionCard title={t('settings.appearance', 'APPEARANCE')} fontFamily={fontFamily}>
          <SettingItem
            icon="translate"
            title={t('settings.language')}
            subtitle={language === 'hi' ? 'हिन्दी' : language === 'mr' ? 'मराठी' : language === 'ta' ? 'தமிழ்' : language === 'te' ? 'తెలుగు' : 'English'}
            fontFamily={fontFamily}
            onPress={() => setLanguageSheetVisible(true)}
          />
        </SectionCard>

        <SectionCard title={t('settings.security')} fontFamily={fontFamily}>
          <SettingItem
            icon="fingerprint"
            title={t('settings.biometrics')}
            fontFamily={fontFamily}
            right={
              <Switch
                value={isBiometricEnabled}
                onValueChange={(val) => {
                  toggleBiometric(val);
                  if (val) showSuccess(t('toast.settingSaved'));
                  else showInfo(t('toast.settingSaved'));
                }}
                trackColor={{ false: COLORS.borderLight, true: COLORS.primary + '60' }}
                thumbColor={isBiometricEnabled ? COLORS.primary : '#f4f3f4'}
              />
            }
          />
          {renderDivider()}
          <SettingItem
            icon="lock-reset"
            title={t('settings.changePin')}
            fontFamily={fontFamily}
            onPress={() => setPinModal(true)}
          />
          {renderDivider()}
          <SettingItem
            icon="timer-outline"
            title={t('settings.lockTimeout')}
            subtitle={lockTimeout === 'immediate' ? t('settings.timeoutOptions.immediately') : lockTimeout === '1m' ? t('settings.timeoutOptions.after1min') : lockTimeout === '15m' ? t('settings.timeoutOptions.after15mins') : t('settings.timeoutOptions.after5mins')}
            fontFamily={fontFamily}
            onPress={() => setTimeoutModal(true)}
          />
          {renderDivider()}
          <SettingItem
            icon="delete-forever-outline"
            title={t('settings.resetAll')}
            danger
            fontFamily={fontFamily}
            onPress={() => setClearDataModal(true)}
          />
        </SectionCard>

        <SectionCard title={t('settings.about', 'ABOUT')} fontFamily={fontFamily}>
          <SettingItem
            icon="share-variant-outline"
            title={t('settings.shareApp', 'Share App')}
            fontFamily={fontFamily}
            onPress={handleShareApp}
          />
          {renderDivider()}
          <SettingItem
            icon="information-outline"
            title={t('settings.version')}
            subtitle="1.0.0"
            fontFamily={fontFamily}
            right={<View />}
          />
        </SectionCard>

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Language Bottom Sheet */}
      <LanguagePickerSheet 
        visible={languageSheetVisible}
        onClose={() => setLanguageSheetVisible(false)}
        currentLanguage={language}
        onChangeLanguage={changeLanguage}
      />

      {/* Clear Data Modal */}
      <ConfirmModal
        visible={clearDataModal}
        title={t('settings.resetAll')}
        message={t('settings.resetAllDesc', 'This will delete all documents and family members. This action cannot be undone.')}
        confirmText={t('common.delete')}
        danger
        onConfirm={executeClearData}
        onCancel={() => setClearDataModal(false)}
      />

      {/* Emergency PIN Modal */}
      <Modal visible={pinModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={[styles.modalIconWrap, { backgroundColor: COLORS.primary + '15' }]}>
                <Icon name="lock-reset" size={24} color={COLORS.primary} />
              </View>
              <Text style={[styles.modalTitle, { fontFamily }]}>{t('settings.changePin')}</Text>
            </View>
            <Text style={[styles.modalDesc, { fontFamily }]}>{t('auth.enterPin')}</Text>
            <TextInput
              style={[styles.modalInput, { fontFamily }]}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              value={newEmergencyPin}
              onChangeText={setNewEmergencyPin}
              placeholder="* * * *"
              placeholderTextColor={COLORS.textMuted}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalBtnSecondary} onPress={() => { setEmergencyPinValue(null); setPinModal(false); }}>
                <Text style={[styles.modalBtnSecondaryText, { fontFamily }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtnPrimary, newEmergencyPin.length !== 4 && { opacity: 0.5 }]}
                disabled={newEmergencyPin.length !== 4}
                onPress={() => { if (newEmergencyPin.length === 4) { setEmergencyPinValue(newEmergencyPin); setPinModal(false); showSuccess(t('toast.settingSaved')); } }}
              >
                <Text style={[styles.modalBtnPrimaryText, { fontFamily }]}>{t('common.save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Timeout Modal */}
      <Modal visible={timeoutModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={[styles.modalIconWrap, { backgroundColor: COLORS.primary + '15' }]}>
                <Icon name="timer-outline" size={24} color={COLORS.primary} />
              </View>
              <Text style={[styles.modalTitle, { fontFamily }]}>{t('settings.lockTimeout')}</Text>
            </View>
            <View style={styles.radioGroup}>
              {['immediate', '1m', '5m', '15m'].map(val => (
                <TouchableOpacity
                  key={val}
                  style={[styles.radioRow, lockTimeout === val && styles.radioRowActive]}
                  onPress={() => { 
                    setLockTimeoutValue(val); 
                    setTimeoutModal(false); 
                    showSuccess(t('toast.settingSaved'));
                  }}
                >
                  <Text style={[styles.radioLabel, { fontFamily }, lockTimeout === val && { color: COLORS.primary, fontWeight: '600' }]}>
                    {val === 'immediate' ? t('settings.timeoutOptions.immediately') : val === '1m' ? t('settings.timeoutOptions.after1min') : val === '15m' ? t('settings.timeoutOptions.after15mins') : t('settings.timeoutOptions.after5mins')}
                  </Text>
                  <Icon name={lockTimeout === val ? 'radiobox-marked' : 'radiobox-blank'} size={24} color={lockTimeout === val ? COLORS.primary : COLORS.border} />
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity style={styles.modalBtnSecondary} onPress={() => setTimeoutModal(false)}>
              <Text style={[styles.modalBtnSecondaryText, { fontFamily }]}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Backup Modal */}
      <Modal visible={backupModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <View style={[styles.modalIconWrap, { backgroundColor: COLORS.primary + '15' }]}>
                <Icon name={isRestoring ? 'cloud-download-outline' : 'cloud-upload-outline'} size={24} color={COLORS.primary} />
              </View>
              <Text style={[styles.modalTitle, { fontFamily }]}>{isRestoring ? t('backup.restoreTitle') : t('backup.createBackup')}</Text>
            </View>
            <Text style={[styles.modalDesc, { fontFamily }]}>{isRestoring ? t('backup.restorePassword') : t('backup.backupPassword')}</Text>
            <TextInput
              style={[styles.modalInput, { fontFamily }]}
              secureTextEntry
              value={backupPwd}
              onChangeText={setBackupPwd}
              placeholder="PIN"
              keyboardType="number-pad"
              maxLength={4}
              placeholderTextColor={COLORS.textMuted}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalBtnSecondary} onPress={() => setBackupModal(false)}>
                <Text style={[styles.modalBtnSecondaryText, { fontFamily }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.modalBtnPrimary, backupPwd.length < 4 && { opacity: 0.5 }]} disabled={backupPwd.length < 4} onPress={isRestoring ? handleRestore : handleCreateBackup}>
                <Text style={[styles.modalBtnPrimaryText, { fontFamily }]}>{t('common.confirm')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Processing Backup overlay (Keep simple) */}
      <Modal visible={isProcessing} transparent animationType="fade">
        <View style={styles.processingOverlay}>
          <View style={styles.processingContent}>
            <Text style={[styles.processingTitle, { fontFamily }]}>{loadingMessage}</Text>
            {loadingProgress > 0 && <Text style={[styles.processingSub, { fontFamily }]}>{Math.round(loadingProgress)}%</Text>}
          </View>
        </View>
      </Modal>

      {/* Share Backup Success Modal */}
      <ConfirmModal
        visible={shareBackupModalVisible}
        title={t('backup.backupCreated', 'Backup Created')}
        message={t('backup.shareDesc', 'Your backup has been securely created. Keep it safe!')}
        confirmText={t('common.share', 'Share')}
        cancelText={t('common.close', 'Close')}
        onConfirm={() => {
          setShareBackupModalVisible(false);
          Share.open({ url: 'file://' + generatedBackupPath, title: 'Export Parivar Vault Backup' })
            .catch(() => {});
        }}
        onCancel={() => setShareBackupModalVisible(false)}
      />

      {/* Share History Bottom Sheet */}
      <Modal visible={shareHistoryModal} transparent animationType="slide">
        <View style={styles.sheetOverlay}>
          <View style={styles.sheetContent}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { fontFamily }]}>{t('settings.shareHistory')}</Text>
              <TouchableOpacity onPress={() => setShareHistoryModal(false)} style={styles.closeBtn}>
                <Icon name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetScroll}>
              {(() => {
                const historyStr = storage.getString('shareHistory');
                if (!historyStr) return <Text style={[styles.emptyText, { fontFamily }]}>Empty</Text>;
                const history = JSON.parse(historyStr);
                if (history.length === 0) return <Text style={[styles.emptyText, { fontFamily }]}>Empty</Text>;
                return history.map(item => (
                  <View key={item.id} style={styles.historyCard}>
                    <View style={styles.historyIcon}>
                      <Icon name="share-variant" size={20} color={COLORS.primary} />
                    </View>
                    <View style={styles.historyInfo}>
                      <Text style={[styles.historyTitle, { fontFamily }]}>{item.docName}</Text>
                      <Text style={[styles.historySub, { fontFamily }]}>Shared {formatDate(item.timestamp)}</Text>
                    </View>
                  </View>
                ));
              })()}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Manage Storage Bottom Sheet */}
      <Modal visible={manageStorageModal} transparent animationType="slide">
        <View style={styles.sheetOverlay}>
          <View style={styles.sheetContent}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { fontFamily }]}>{t('settings.manageStorage')}</Text>
              <TouchableOpacity onPress={() => setManageStorageModal(false)} style={styles.closeBtn}>
                <Icon name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.sheetScroll}>
              {missingFiles.length === 0 && largeFiles.length === 0 && duplicates.length === 0 && (
                <View style={styles.emptyState}>
                  <View style={styles.emptyIconWrap}>
                    <Icon name="check-circle-outline" size={64} color={COLORS.success} />
                  </View>
                  <Text style={[styles.emptyTitle, { fontFamily }]}>{t('storage.optimized', 'Looking good!')}</Text>
                  <Text style={[styles.emptyDesc, { fontFamily }]}>{t('storage.optimizedDesc', 'Your storage is fully optimized. No large or missing files found.')}</Text>
                </View>
              )}

              {missingFiles.length > 0 && (
                <View style={styles.storageGroup}>
                  <Text style={[styles.storageGroupTitle, { color: COLORS.error, fontFamily }]}>{t('storage.missingFile')} ({missingFiles.length})</Text>
                  {missingFiles.map(doc => (
                    <View key={doc.id} style={[styles.storageCard, { borderColor: COLORS.error + '30', backgroundColor: COLORS.error + '05' }]}>
                      <View style={styles.storageCardInfo}>
                        <Text style={[styles.storageCardName, { color: COLORS.error, fontFamily }]}>{doc.name}</Text>
                      </View>
                      <TouchableOpacity onPress={() => handleDeleteFile(doc)} style={styles.storageDeleteBtn}>
                        <Text style={[styles.storageDeleteText, { fontFamily }]}>{t('common.delete')}</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {largeFiles.length > 0 && (
                <View style={styles.storageGroup}>
                  <Text style={[styles.storageGroupTitle, { fontFamily }]}>Large Files</Text>
                  {largeFiles.map(doc => (
                    <View key={doc.id} style={styles.storageCard}>
                      <View style={styles.storageCardInfo}>
                        <Text style={[styles.storageCardName, { fontFamily }]}>{doc.name}</Text>
                        <Text style={[styles.storageCardSub, { fontFamily }]}>{doc.formatted}</Text>
                      </View>
                      <TouchableOpacity onPress={() => handleDeleteFile(doc)} style={styles.storageDeleteBtn}>
                        <Text style={[styles.storageDeleteText, { fontFamily }]}>{t('common.delete')}</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {duplicates.length > 0 && (
                <View style={styles.storageGroup}>
                  <Text style={[styles.storageGroupTitle, { fontFamily }]}>Duplicates</Text>
                  {duplicates.map(doc => (
                    <View key={doc.id} style={styles.storageCard}>
                      <View style={styles.storageCardInfo}>
                        <Text style={[styles.storageCardName, { fontFamily }]}>{doc.name}</Text>
                      </View>
                      <TouchableOpacity onPress={() => handleDeleteFile(doc)} style={styles.storageDeleteBtn}>
                        <Text style={[styles.storageDeleteText, { fontFamily }]}>{t('common.delete')}</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  appBar: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  appBarTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  content: {
    padding: 16,
  },
  sectionWrap: {
    marginBottom: 24,
  },
  sectionHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 8,
    marginLeft: 4,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    overflow: 'hidden',
    ...SHADOWS.sm,
    shadowOpacity: 0.03,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: COLORS.white,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginLeft: 56,
  },
  settingIcon: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
    justifyContent: 'center',
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  settingSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  
  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    width: '100%',
    ...SHADOWS.lg,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  modalIconWrap: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  modalDesc: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  modalInput: {
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    borderRadius: RADIUS.lg,
    padding: 16,
    fontSize: 20,
    textAlign: 'center',
    letterSpacing: 8,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 24,
  },
  modalBtns: {
    flexDirection: 'row',
    gap: 12,
  },
  modalBtnSecondary: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnSecondaryText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  modalBtnPrimary: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  modalBtnPrimaryText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
  
  // Radio
  radioGroup: {
    marginBottom: 24,
  },
  radioRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  radioRowActive: {
    borderBottomColor: COLORS.primary + '30',
  },
  radioLabel: {
    fontSize: 16,
    color: COLORS.textPrimary,
  },

  // Sheets
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheetContent: {
    backgroundColor: COLORS.bg,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    maxHeight: '85%',
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  closeBtn: {
    padding: 4,
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: RADIUS.full,
  },
  sheetScroll: {
    padding: 20,
    paddingBottom: 40,
  },
  
  // History & Storage Cards
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: RADIUS.lg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  historyIcon: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  historyInfo: {
    flex: 1,
  },
  historyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  historySub: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.textMuted,
    marginTop: 40,
    fontSize: 16,
  },
  
  // Storage specific
  storageGroup: {
    marginBottom: 24,
  },
  storageGroupTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  storageCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: RADIUS.lg,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  storageCardInfo: {
    flex: 1,
    paddingRight: 12,
  },
  storageCardName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  storageCardSub: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  storageDeleteBtn: {
    backgroundColor: COLORS.error + '15',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
  },
  storageDeleteText: {
    color: COLORS.error,
    fontWeight: '600',
    fontSize: 13,
  },
  
  // Processing Overlay
  processingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  processingContent: {
    backgroundColor: COLORS.card,
    padding: 32,
    borderRadius: RADIUS.xl,
    alignItems: 'center',
    minWidth: 200,
  },
  processingTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  processingSub: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.primary,
  },
  
  emptyState: {
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 20,
  },
  emptyIconWrap: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
    ...SHADOWS.sm,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  emptyDesc: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: 32,
  },
});

export default SettingsScreen;
