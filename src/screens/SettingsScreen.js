import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, TextInput, Switch, Modal, StatusBar, Image, Platform, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAppContext, storage } from '../store';
import { deleteFile } from '../utils/fs';
import { useTranslation } from 'react-i18next';
import { createBackup, restoreBackup } from '../utils/backup';
import ReactNativeBlobUtil from 'react-native-blob-util';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, Easing } from 'react-native-reanimated';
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

  const [storageStats, setStorageStats] = useState(null);
  const [manageStorageModal, setManageStorageModal] = useState(false);
  const [shareHistoryModal, setShareHistoryModal] = useState(false);
  const [largeFiles, setLargeFiles] = useState([]);
  const [missingFiles, setMissingFiles] = useState([]);
  const [duplicates, setDuplicates] = useState([]);

  const progress = useSharedValue(0);

  React.useEffect(() => {
    loadStorageStats();
  }, [documents, members]);

  React.useEffect(() => {
    if (storageStats) {
      const maxBytes = 1073741824; // 1 GB
      progress.value = withTiming(Math.min((storageStats.totalBytes / maxBytes) * 100, 100), {
        duration: 1000,
        easing: Easing.out(Easing.exp),
      });
    }
  }, [storageStats]);

  const loadStorageStats = async () => {
    const stats = await getStorageBreakdown(members, documents);
    setStorageStats(stats);
  };

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value}%`,
  }));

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
    setManageStorageModal(false);
  };

  const handleClearData = () => {
    setClearDataModal(true);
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
      
      // Let the Modal fully mount before starting heavy blocking tasks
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
      
      // Let the Modal fully mount before starting heavy blocking tasks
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
      else showError(t('backup.restoreFailed')); console.log(e);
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

  const languages = [
    { code: 'en', name: 'English', flag: '🇬🇧' },
    { code: 'hi', name: 'हिन्दी', flag: '🇮🇳' },
    { code: 'mr', name: 'मराठी', flag: '🇮🇳' },
    { code: 'ta', name: 'தமிழ்', flag: '🇮🇳' },
    { code: 'te', name: 'తెలుగు', flag: '🇮🇳' }
  ];

  const SettingItem = ({ icon, title, subtitle, right, onPress, danger }) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress} activeOpacity={onPress ? 0.6 : 1}>
      <View style={[styles.settingIcon, { backgroundColor: danger ? COLORS.error + '10' : COLORS.primary + '10' }]}>
        <Icon name={icon} size={18} color={danger ? COLORS.error : COLORS.primary} />
      </View>
      <View style={styles.settingInfo}>
        <Text style={[styles.settingTitle, danger && { color: COLORS.error }, { fontFamily }]}>{title}</Text>
        {subtitle && <Text style={[styles.settingSub, { fontFamily }]}>{subtitle}</Text>}
      </View>
      {right || (onPress && <Icon name="chevron-right" size={20} color={COLORS.textMuted} />)}
    </TouchableOpacity>
  );

  const SectionHeader = ({ title }) => (
    <Text style={[styles.sectionHeader, { fontFamily }]}>{title}</Text>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      {isFocused && <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />}
      <ScrollView contentContainerStyle={styles.content}>
      <SectionHeader title={t('settings.language').toUpperCase()} />
      <View style={[styles.section, SHADOWS.sm, { padding: 16 }]}>
        <Text style={{ fontFamily, fontSize: 13, color: COLORS.textMuted, marginBottom: 12 }}>{t('settings.selectLanguage')}</Text>
        <View style={styles.languageGrid}>
          {languages.map((lang) => {
            const isActive = language === lang.code;
            return (
              <TouchableOpacity
                key={lang.code}
                style={[styles.languageCard, isActive && styles.languageCardActive]}
                onPress={() => changeLanguage(lang.code)}
              >
                <Text style={{ fontSize: 20, marginBottom: 4 }}>{lang.flag}</Text>
                <Text style={[styles.languageCardText, isActive && { color: COLORS.primary, fontWeight: '700' }]}>{lang.name}</Text>
                {isActive && (
                  <View style={styles.activeCheck}>
                    <Icon name="check-circle" size={16} color={COLORS.primary} />
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <SectionHeader title={t('settings.security').toUpperCase()} />
      <View style={[styles.section, SHADOWS.sm]}>
        <SettingItem
          icon="fingerprint"
          title={t('settings.biometrics')}
          subtitle=""
          right={
            <Switch
              value={isBiometricEnabled}
              onValueChange={(val) => {
                toggleBiometric(val);
                if (val) showSuccess(t('toast.settingSaved'));
                else showInfo(t('toast.settingSaved'));
              }}
              trackColor={{ false: COLORS.border, true: COLORS.primary + '60' }}
              thumbColor={isBiometricEnabled ? COLORS.primary : '#f4f3f4'}
            />
          }
        />
        <View style={styles.divider} />
        <SettingItem
          icon="alert-decagram-outline"
          title={t('settings.changePin')}
          subtitle={emergencyPin ? t('common.done') : ''}
          onPress={() => setPinModal(true)}
        />
        <View style={styles.divider} />
        <SettingItem
          icon="timer-lock-outline"
          title={t('settings.lockTimeout')}
          subtitle={lockTimeout === 'immediate' ? t('settings.timeoutOptions.immediately') : lockTimeout === '1m' ? t('settings.timeoutOptions.after1min') : lockTimeout === '15m' ? t('settings.timeoutOptions.after15mins') : t('settings.timeoutOptions.after5mins')}
          onPress={() => setTimeoutModal(true)}
        />
      </View>

      <SectionHeader title={t('settings.data').toUpperCase()} />
      <View style={[styles.section, SHADOWS.sm]}>
        <SettingItem
          icon="cloud-upload-outline"
          title={t('settings.backup')}
          onPress={() => { setIsRestoring(false); setBackupModal(true); }}
        />
        <View style={styles.divider} />
        <SettingItem
          icon="cloud-download-outline"
          title={t('settings.restore')}
          onPress={() => { setIsRestoring(true); setBackupModal(true); }}
        />
        <View style={styles.divider} />
        <SettingItem
          icon="history"
          title={t('settings.shareHistory')}
          onPress={() => setShareHistoryModal(true)}
        />
      </View>

      <SectionHeader title={t('settings.storage').toUpperCase()} />
      <View style={[styles.section, SHADOWS.sm, { padding: 16 }]}>
        {!storageStats ? (
          <Text style={{color: COLORS.textMuted, fontFamily}}>{t('common.loading')}</Text>
        ) : (
          <View>
            <Text style={{fontFamily, fontSize: 13, fontWeight: '600', color: COLORS.textPrimary}}>{t('settings.storageUsed')}</Text>
            <Text style={{fontFamily, fontSize: 28, fontWeight: '700', color: COLORS.primary, marginVertical: 4}}>{storageStats.formattedTotal}</Text>
            <Text style={{fontFamily, fontSize: 12, color: COLORS.textMuted}}>{t('storage.documents', { count: documents.length })}</Text>
            
            <View style={{height: 8, backgroundColor: COLORS.borderLight, borderRadius: 4, marginTop: 12, overflow: 'hidden'}}>
              <Animated.View style={[{height: '100%', backgroundColor: COLORS.primary, borderRadius: 4}, progressStyle]} />
            </View>
            <Text style={{fontFamily, fontSize: 11, color: COLORS.textSecondary, marginTop: 6}}>{storageStats.formattedTotal} {t('storage.of')} 1 GB</Text>

            <View style={{marginTop: 20}}>
              <Text style={{fontFamily, fontSize: 13, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 12}}>{t('storage.byMember')}</Text>
              {storageStats.membersList.map(m => (
                <TouchableOpacity key={m.memberId} style={{flexDirection: 'row', alignItems: 'center', marginBottom: 16}} onPress={() => navigation.navigate('HomeTab', { screen: 'MemberDetail', params: { memberId: m.memberId } })}>
                  <View style={{width: 32, height: 32, borderRadius: 16, backgroundColor: m.color + '20', justifyContent: 'center', alignItems: 'center', marginRight: 12}}>
                    <Text style={{color: m.color, fontWeight: '700', fontSize: 12, fontFamily}}>{m.name[0]}</Text>
                  </View>
                  <View style={{flex: 1}}>
                    <Text style={{fontFamily, fontSize: 14, fontWeight: '500', color: COLORS.textPrimary}}>{m.name}</Text>
                    <View style={{height: 4, backgroundColor: COLORS.borderLight, borderRadius: 2, marginTop: 6, overflow: 'hidden', width: '100%'}}>
                       <View style={{height: '100%', backgroundColor: m.color, width: `${Math.max(m.percentage, 2)}%`}} />
                    </View>
                  </View>
                  <Text style={{fontFamily, fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginLeft: 12}}>{m.formatted}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <TouchableOpacity style={{marginTop: 8, paddingVertical: 12, backgroundColor: COLORS.primaryLighter, borderRadius: 8, alignItems: 'center'}} onPress={handleManageStorage}>
              <Text style={{fontFamily, color: COLORS.primary, fontWeight: '600'}}>{t('settings.manageStorage')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <SectionHeader title={t('settings.dangerZone').toUpperCase()} />
      <View style={[styles.section, SHADOWS.sm]}>
        <SettingItem icon="delete-forever" title={t('settings.resetAll')} danger onPress={handleClearData} />
      </View>

      {/* About */}
      <View style={styles.aboutSection}>
        <Image source={require('../assets/images/logo.png')} style={{width: 120, height: 45, marginBottom: 8}} resizeMode="contain" />
        <Text style={[styles.aboutVersion, { fontFamily }]}>{t('settings.version')} 1.0.0</Text>
        <Text style={[styles.aboutSub, { fontFamily }]}>{t('settings.madeInIndia')}</Text>
      </View>

      {/* Emergency PIN Modal */}
      <Modal visible={pinModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, SHADOWS.lg]}>
            <Text style={[styles.modalTitle, { fontFamily }]}>{t('settings.changePin')}</Text>
            <Text style={[styles.modalSub, { fontFamily }]}>{t('auth.enterPin')}</Text>
            <TextInput
              style={[styles.modalInput, { fontFamily }]}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              value={newEmergencyPin}
              onChangeText={setNewEmergencyPin}
              placeholder="PIN"
              placeholderTextColor={COLORS.textMuted}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalBtnSecondary} onPress={() => { setEmergencyPinValue(null); setPinModal(false); }}>
                <Text style={[styles.modalBtnSecondaryText, { fontFamily }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnPrimary}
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
          <View style={[styles.modalContent, SHADOWS.lg]}>
            <Text style={[styles.modalTitle, { fontFamily }]}>{t('settings.lockTimeout')}</Text>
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
                <Icon name={lockTimeout === val ? 'radiobox-marked' : 'radiobox-blank'} size={20} color={lockTimeout === val ? COLORS.primary : COLORS.textMuted} />
                <Text style={[styles.radioLabel, { fontFamily }, lockTimeout === val && { color: COLORS.primary }]}>
                  {val === 'immediate' ? t('settings.timeoutOptions.immediately') : val === '1m' ? t('settings.timeoutOptions.after1min') : val === '15m' ? t('settings.timeoutOptions.after15mins') : t('settings.timeoutOptions.after5mins')}
                </Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.modalCancel} onPress={() => setTimeoutModal(false)}>
              <Text style={[styles.modalCancelText, { fontFamily }]}>{t('common.cancel')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Backup Modal */}
      <Modal visible={backupModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, SHADOWS.lg]}>
            <Text style={[styles.modalTitle, { fontFamily }]}>{isRestoring ? t('backup.restoreTitle') : t('backup.createBackup')}</Text>
            <Text style={[styles.modalSub, { fontFamily }]}>{isRestoring ? t('backup.restorePassword') : t('backup.backupPassword')}</Text>
            <TextInput
              style={[styles.modalInput, { fontFamily }]}
              secureTextEntry
              value={backupPwd}
              onChangeText={setBackupPwd}
              placeholder="Password"
              placeholderTextColor={COLORS.textMuted}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.modalBtnSecondary} onPress={() => setBackupModal(false)}>
                <Text style={[styles.modalBtnSecondaryText, { fontFamily }]}>{t('common.cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalBtnPrimary} onPress={isRestoring ? handleRestore : handleCreateBackup}>
                <Text style={[styles.modalBtnPrimaryText, { fontFamily }]}>{t('common.confirm')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Manage Storage Modal */}
      <Modal visible={manageStorageModal} transparent animationType="slide">
        <View style={[styles.modalOverlay, { justifyContent: 'flex-end', padding: 0 }]}>
          <View style={[styles.modalContent, { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, maxHeight: '80%' }]}>
            <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16}}>
              <Text style={[styles.modalTitle, { fontFamily }]}>{t('settings.manageStorage')}</Text>
              <TouchableOpacity onPress={() => setManageStorageModal(false)}>
                <Icon name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}>
              {missingFiles.length === 0 && largeFiles.length === 0 && duplicates.length === 0 && (
                <View style={{alignItems: 'center', justifyContent: 'center', paddingVertical: 40}}>
                  <Icon name="check-circle-outline" size={48} color={COLORS.success} style={{marginBottom: 16}} />
                  <Text style={{fontFamily, fontSize: 16, fontWeight: '600', color: COLORS.textPrimary}}>{t('storage.optimized', 'Looking good!')}</Text>
                  <Text style={{fontFamily, fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginTop: 8}}>{t('storage.optimizedDesc', 'Your storage is fully optimized. No large or missing files found.')}</Text>
                </View>
              )}

              {missingFiles.length > 0 && (
                <View style={{marginBottom: 20}}>
                  <Text style={{fontFamily, fontSize: 14, fontWeight: '600', color: COLORS.error, marginBottom: 8}}>{t('storage.missingFile')} ({missingFiles.length})</Text>
                  {missingFiles.map(doc => (
                    <View key={doc.id} style={{flexDirection: 'row', alignItems: 'center', marginBottom: 12, padding: 12, backgroundColor: COLORS.errorSoft, borderRadius: 8}}>
                      <View style={{flex: 1}}>
                        <Text style={{fontFamily, fontSize: 14, fontWeight: '500', color: COLORS.error}}>{doc.name}</Text>
                      </View>
                      <TouchableOpacity onPress={() => handleDeleteFile(doc)} style={{padding: 6, backgroundColor: COLORS.white, borderRadius: 6}}>
                        <Text style={{fontFamily, fontSize: 12, fontWeight: '600', color: COLORS.error}}>{t('common.delete')}</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {largeFiles.length > 0 && (
                <View style={{marginBottom: 20}}>
                  <Text style={{fontFamily, fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 8}}>Large Files</Text>
                  {largeFiles.map(doc => (
                    <View key={doc.id} style={{flexDirection: 'row', alignItems: 'center', marginBottom: 12, padding: 12, backgroundColor: COLORS.bg, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border}}>
                      <View style={{flex: 1}}>
                        <Text style={{fontFamily, fontSize: 14, fontWeight: '500', color: COLORS.textPrimary}}>{doc.name}</Text>
                        <Text style={{fontFamily, fontSize: 12, color: COLORS.textSecondary}}>{doc.formatted}</Text>
                      </View>
                      <TouchableOpacity onPress={() => handleDeleteFile(doc)} style={{padding: 6, backgroundColor: COLORS.errorSoft, borderRadius: 6}}>
                        <Text style={{fontFamily, fontSize: 12, fontWeight: '600', color: COLORS.error}}>{t('common.delete')}</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}

              {duplicates.length > 0 && (
                <View style={{marginBottom: 20}}>
                  <Text style={{fontFamily, fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 8}}>Duplicates</Text>
                  {duplicates.map(doc => (
                    <View key={doc.id} style={{flexDirection: 'row', alignItems: 'center', marginBottom: 12, padding: 12, backgroundColor: COLORS.bg, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border}}>
                      <View style={{flex: 1}}>
                        <Text style={{fontFamily, fontSize: 14, fontWeight: '500', color: COLORS.textPrimary}}>{doc.name}</Text>
                      </View>
                      <TouchableOpacity onPress={() => handleDeleteFile(doc)} style={{padding: 6, backgroundColor: COLORS.errorSoft, borderRadius: 6}}>
                        <Text style={{fontFamily, fontSize: 12, fontWeight: '600', color: COLORS.error}}>{t('common.delete')}</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Share History Modal */}
      <Modal visible={shareHistoryModal} transparent animationType="slide">
        <View style={[styles.modalOverlay, { justifyContent: 'flex-end', padding: 0 }]}>
          <View style={[styles.modalContent, { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, maxHeight: '80%' }]}>
            <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16}}>
              <Text style={[styles.modalTitle, { fontFamily }]}>{t('settings.shareHistory')}</Text>
              <TouchableOpacity onPress={() => setShareHistoryModal(false)}>
                <Icon name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}>
              {(() => {
                const historyStr = storage.getString('shareHistory');
                if (!historyStr) return <Text style={{fontFamily, textAlign: 'center', color: COLORS.textMuted, marginTop: 20}}>Empty</Text>;
                const history = JSON.parse(historyStr);
                if (history.length === 0) return <Text style={{fontFamily, textAlign: 'center', color: COLORS.textMuted, marginTop: 20}}>Empty</Text>;
                return history.map(item => (
                  <View key={item.id} style={{flexDirection: 'row', alignItems: 'center', marginBottom: 12, padding: 12, backgroundColor: COLORS.bg, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border}}>
                    <View style={{width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primaryLighter, justifyContent: 'center', alignItems: 'center', marginRight: 12}}>
                      <Icon name="share-variant" size={20} color={COLORS.primary} />
                    </View>
                    <View style={{flex: 1}}>
                      <Text style={{fontFamily, fontSize: 14, fontWeight: '600', color: COLORS.textPrimary}} numberOfLines={1}>{item.documentName}</Text>
                      <Text style={{fontFamily, fontSize: 12, color: COLORS.textSecondary}}>{item.memberName} • via {t(`share.${item.sharedVia.toLowerCase()}`, item.sharedVia)}</Text>
                      <Text style={{fontFamily, fontSize: 11, color: COLORS.textMuted, marginTop: 2}}>{formatDate(item.sharedAt, 'dd MMM yyyy, hh:mm a')}</Text>
                    </View>
                  </View>
                ));
              })()}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Clear Data Modal */}
      <ConfirmModal
        visible={clearDataModal}
        title={t('settings.resetAll')}
        message={t('settings.resetConfirm')}
        confirmText={t('common.delete')}
        danger
        onConfirm={executeClearData}
        onCancel={() => setClearDataModal(false)}
      />

      {/* Share Backup Modal */}
      <ConfirmModal
        visible={shareBackupModalVisible}
        title={t('backup.backupSuccess', 'Backup Successful')}
        message={
          <Text>
            {t('backup.savedMessage1', 'Your backup has been securely saved to the ')}
            <Text style={{ fontWeight: 'bold', color: COLORS.textPrimary }}>Downloads/ParivarVault/Backup</Text>
            {t('backup.savedMessage2', ' folder.\n\nWould you like to share this backup file now?')}
          </Text>
        }
        confirmText={t('common.yes', 'Yes, Share')}
        cancelText={t('common.no', 'No')}
        onConfirm={async () => {
          setShareBackupModalVisible(false);
          suspendLock();
          try {
            await Share.open({
              url: `file://${generatedBackupPath}`,
              title: t('backup.createBackup', 'Save Backup'),
              filename: generatedBackupFileName,
              saveToFiles: true
            });
          } catch (e) {
            if (e.message !== 'User did not share') {
              showError(t('backup.backupFailed'));
            }
          }
          resumeLock();
          showSuccess(t('backup.backupSuccess'));
        }}
        onCancel={() => {
          setShareBackupModalVisible(false);
          showSuccess(t('backup.backupSuccess'));
        }}
      />
      </ScrollView>

      {/* Loading Overlay */}
      <Modal transparent visible={isProcessing} animationType="none">
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color={COLORS.primary} style={{ transform: [{ scale: 1.5 }] }} />
          <Text style={[styles.loadingText, { fontFamily }]}>{loadingMessage}</Text>
          <Text style={{ fontFamily, color: COLORS.white, marginTop: 8, fontSize: 13, opacity: 0.8 }}>{loadingProgress}%</Text>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 16, paddingBottom: 100 },
  sectionHeader: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, letterSpacing: 0.5, marginTop: 24, marginBottom: 8, marginLeft: 4 },
  section: { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, overflow: 'hidden' },
  settingItem: { flexDirection: 'row', alignItems: 'center', padding: 14 },
  settingIcon: { width: 36, height: 36, borderRadius: 10, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  settingInfo: { flex: 1 },
  settingTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  settingSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 1 },
  divider: { height: 1, backgroundColor: COLORS.borderLight, marginLeft: 62 },
  aboutSection: { alignItems: 'center', marginTop: 32, marginBottom: 40 },
  aboutTitle: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  aboutVersion: { fontSize: 13, color: COLORS.textMuted, marginTop: 4 },
  aboutSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  languageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  languageCard: {
    width: '48%',
    backgroundColor: COLORS.bg,
    borderRadius: RADIUS.md,
    padding: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  languageCardActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLighter },
  languageCardText: { fontSize: 14, color: COLORS.textPrimary, fontFamily: 'Poppins' },
  activeCheck: { position: 'absolute', top: 6, right: 6 },
  // Modals
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalContent: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 24, width: '100%' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 4 },
  modalSub: { fontSize: 13, color: COLORS.textMuted, marginBottom: 16 },
  modalInput: {
    backgroundColor: COLORS.bg, borderRadius: RADIUS.md,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
    color: COLORS.textPrimary, borderWidth: 1, borderColor: COLORS.border, marginBottom: 16,
  },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  modalBtnSecondary: { paddingHorizontal: 16, paddingVertical: 10 },
  modalBtnSecondaryText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  modalBtnPrimary: { backgroundColor: COLORS.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: RADIUS.md },
  modalBtnPrimaryText: { fontSize: 14, fontWeight: '600', color: COLORS.white },
  radioRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, gap: 10 },
  radioRowActive: {},
  radioLabel: { fontSize: 15, fontWeight: '500', color: COLORS.textPrimary },
  modalCancel: { alignItems: 'center', marginTop: 12 },
  modalCancelText: { fontSize: 14, fontWeight: '600', color: COLORS.textMuted },
  loadingOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 24,
    fontSize: 15,
    color: COLORS.white,
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});

export default SettingsScreen;
