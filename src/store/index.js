import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState, View, Text, ActivityIndicator, TouchableOpacity, StyleSheet } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import i18n from '../i18n';
import RNFS from 'react-native-fs';
import { deleteFile, resetFS } from '../utils/fs';
import { logActivity } from '../utils/dashboardUtils';
import { getStorageBreakdown } from '../utils/storageUtils';
import { recoverStaleTransaction } from '../utils/backup';
import { initVaultGuard, markVaultReady, markVaultRecoveryFailed } from '../utils/vaultGuard';
import { COLORS, RADIUS } from '../constants/theme';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

export const storage = createMMKV();

// Synchronously ensure MMKV consistency before initializing React states
const staleJournalStr = storage.getString('restore_tx_journal');
const hasInitialStaleJournal = !!staleJournalStr;
initVaultGuard(hasInitialStaleJournal);

try {
  if (staleJournalStr) {
    const journal = JSON.parse(staleJournalStr);
    if (journal.stage === 'METADATA_COMMITTING' && journal.intendedMembers && journal.intendedDocuments) {
      storage.set('members', journal.intendedMembers);
      storage.set('documents', journal.intendedDocuments);
      journal.stage = 'COMMITTED';
      storage.set('restore_tx_journal', JSON.stringify(journal));
    } else if (journal.stage !== 'COMMITTED' && journal.status !== 'committed' && journal.previousMembers && journal.previousDocuments) {
      storage.set('members', journal.previousMembers);
      storage.set('documents', journal.previousDocuments);
    }
  }
} catch (e) {
  // Ignore parse error
}

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const initialHasStaleJournal = hasInitialStaleJournal;
  const [recoveryStatus, setRecoveryStatus] = useState(initialHasStaleJournal ? 'recovering' : 'ready');

  const [members, setMembers] = useState(() => {
    const s = storage.getString('members');
    return s ? JSON.parse(s) : [];
  });
  const [documents, setDocuments] = useState(() => {
    const s = storage.getString('documents');
    return s ? JSON.parse(s) : [];
  });
  const [hasPin, setHasPin] = useState(!!storage.getString('app_pin'));
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isBiometricEnabled, setIsBiometricEnabled] = useState(storage.getBoolean('biometric_enabled') || false);

  // Phase 3 states
  const [lockTimeout, setLockTimeout] = useState(storage.getString('lock_timeout') || '30s');
  const [language, setLanguage] = useState(() => {
    const s = storage.getString('language');
    if (s) i18n.changeLanguage(s);
    return s || 'en';
  });
  const [hasOnboarded, setHasOnboarded] = useState(storage.getBoolean('hasOnboarded') || false);

  const [backupHistory, setBackupHistory] = useState(() => {
    const s = storage.getString('backup_history');
    return s ? JSON.parse(s) : [];
  });

  const [storageStats, setStorageStats] = useState(null);

  // Run startup transaction recovery if journal exists
  const runRecovery = async () => {
    try {
      setRecoveryStatus('recovering');
      await recoverStaleTransaction();
      const sMembers = storage.getString('members');
      const sDocs = storage.getString('documents');
      setMembers(sMembers ? JSON.parse(sMembers) : []);
      setDocuments(sDocs ? JSON.parse(sDocs) : []);
      markVaultReady();
      setRecoveryStatus('ready');
    } catch (err) {
      if (__DEV__) console.error('App startup recovery failed:', err);
      markVaultRecoveryFailed(err);
      setRecoveryStatus('failed');
    }
  };

  useEffect(() => {
    if (initialHasStaleJournal) {
      runRecovery();
    }
  }, []);

  // Update storage stats whenever members or documents change (only if recovery is ready)
  useEffect(() => {
    if (recoveryStatus !== 'ready') return;
    let isMounted = true;
    const updateStorage = async () => {
      const stats = await getStorageBreakdown(members, documents, true);
      if (isMounted) {
        setStorageStats(stats);
      }
    };
    updateStorage();
    return () => { isMounted = false; };
  }, [members, documents, recoveryStatus]);

  // Background timer ref
  const lastActiveRef = useRef(Date.now());
  const isUnlockedRef = useRef(isUnlocked);
  const isLockSuspendedRef = useRef(false);

  useEffect(() => {
    isUnlockedRef.current = isUnlocked;
  }, [isUnlocked]);

  // Auto-heal broken avatar paths (only if recovery is ready)
  useEffect(() => {
    if (recoveryStatus !== 'ready') return;
    const healAvatars = async () => {
      let changed = false;
      const healedMembers = await Promise.all(members.map(async m => {
        if (m.avatarPath) {
          const exists = await RNFS.exists(m.avatarPath);
          if (!exists) {
            changed = true;
            const { avatarPath, ...rest } = m;
            return rest;
          }
        }
        return m;
      }));
      if (changed) {
        setMembers(healedMembers);
        storage.set('members', JSON.stringify(healedMembers));
      }
    };
    if (members.length > 0) {
      healAvatars();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recoveryStatus]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        storage.set('backgroundedAt', Date.now());
      } else if (nextAppState === 'active') {
        const bgTime = storage.getNumber('backgroundedAt');
        if (bgTime) {
          const bgDuration = Date.now() - bgTime;
          let timeoutMs = 0; // immediate
          if (lockTimeout === '30s') timeoutMs = 30 * 1000;
          if (lockTimeout === '1m') timeoutMs = 60 * 1000;
          if (lockTimeout === '5m') timeoutMs = 5 * 60 * 1000;
          
          if (lockTimeout !== 'never' && bgDuration > timeoutMs && isUnlockedRef.current && !isLockSuspendedRef.current) {
            setIsUnlocked(false);
          }

          // Clear suspension automatically once safely active
          if (isLockSuspendedRef.current) {
            setTimeout(() => {
              isLockSuspendedRef.current = false;
            }, 1000);
          }
        }
      }
    });
    return () => subscription.remove();
  }, [lockTimeout]);



  const toggleBiometric = (enabled) => {
    setIsBiometricEnabled(enabled);
    storage.set('biometric_enabled', enabled);
  };

  const saveMembers = (newMembers) => {
    if (recoveryStatus !== 'ready') return;
    try {
      setMembers(newMembers);
      storage.set('members', JSON.stringify(newMembers));
    } catch (err) {
      if (__DEV__) console.error('Failed to save members:', err);
    }
  };

  const saveDocuments = (newDocs) => {
    if (recoveryStatus !== 'ready') return;
    try {
      // Auto-clean orphaned relatedDocs (enforce bidirectional links cleanup on deletion)
      const validDocIds = new Set(newDocs.map(d => d.id));
      const cleanedDocs = newDocs.map(doc => {
        if (doc.relatedDocs && doc.relatedDocs.length > 0) {
          const validRelations = doc.relatedDocs.filter(id => validDocIds.has(id));
          if (validRelations.length !== doc.relatedDocs.length) {
            return { ...doc, relatedDocs: validRelations };
          }
        }
        return doc;
      });

      setDocuments(cleanedDocs);
      storage.set('documents', JSON.stringify(cleanedDocs));
      storage.remove('storageBreakdownTime');
    } catch (err) {
      if (__DEV__) console.error('Failed to save documents:', err);
    }
  };

  const saveBackupHistory = (newHistory) => {
    if (recoveryStatus !== 'ready') return;
    setBackupHistory(newHistory);
    storage.set('backup_history', JSON.stringify(newHistory));
  };

  const updateBackupStatus = (backupId, verifyRes) => {
    if (recoveryStatus !== 'ready') return;
    setBackupHistory(prevHistory => {
      const newHistory = prevHistory.map(b => 
        b.id === backupId ? { ...b, status: verifyRes.status, metadata: verifyRes.metadata } : b
      );
      storage.set('backup_history', JSON.stringify(newHistory));
      return newHistory;
    });
  };

  const deleteMember = async (memberId) => {
    if (recoveryStatus !== 'ready') return;
    try {
      const member = members.find(m => m.id === memberId);
      if (member && member.avatarPath) {
        await deleteFile(member.avatarPath);
      }
      const memberDocs = documents.filter(d => d.memberId === memberId);
      for (const doc of memberDocs) {
        if (doc.filePath) {
          await deleteFile(doc.filePath);
        }
      }
      const newDocs = documents.filter(d => d.memberId !== memberId);
      saveDocuments(newDocs);
      const newMembers = members.filter(m => m.id !== memberId);
      saveMembers(newMembers);
      if (member) {
        logActivity('memberDeleted', { member: member.name });
      }
    } catch (err) {
      if (__DEV__) console.error('Failed to delete member:', err);
    }
  };

  const savePin = (pin) => {
    storage.set('app_pin', pin);
    setHasPin(true);
    setIsUnlocked(true); // Unlock immediately after setting
  };

  const verifyPin = (pin) => {
    if (pin === storage.getString('app_pin')) {
      setIsUnlocked(true);
      return true;
    }
    return false;
  };

  const unlockApp = () => {
    setIsUnlocked(true);
  };

  const lockApp = () => {
    setIsUnlocked(false);
  };

  const suspendLock = () => {
    isLockSuspendedRef.current = true;
  };

  const resumeLock = () => {
    // Add a slight delay. Also check if the app is active, 
    // because some intents (like Share) might resolve prematurely.
    setTimeout(() => {
      if (AppState.currentState === 'active') {
        isLockSuspendedRef.current = false;
      }
    }, 1500);
  };



  const setLockTimeoutValue = (val) => {
    setLockTimeout(val);
    storage.set('lock_timeout', val);
  };

  const setLanguageValue = (lang) => {
    setLanguage(lang);
    storage.set('language', lang);
    i18n.changeLanguage(lang);
  };

  const completeOnboarding = () => {
    setHasOnboarded(true);
    storage.set('hasOnboarded', true);
  };

  const resetApp = async () => {
    storage.clearAll();
    await resetFS();
    setMembers([]);
    setDocuments([]);
    setHasPin(false);
    setIsUnlocked(false);
    setIsBiometricEnabled(false);
    setLockTimeout('immediate');
    setHasOnboarded(false);
    setBackupHistory([]);
  };

  if (recoveryStatus === 'recovering') {
    return (
      <View style={recoveryStyles.container}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={recoveryStyles.title}>
          {i18n.t('recovery.recoveringTitle', 'Restoring Vault State')}
        </Text>
        <Text style={recoveryStyles.desc}>
          {i18n.t('recovery.recoveringDesc', 'Recovering from an interrupted operation. Please wait...')}
        </Text>
      </View>
    );
  }

  if (recoveryStatus === 'failed') {
    return (
      <View style={recoveryStyles.container}>
        <Icon name="shield-alert-outline" size={56} color={COLORS.danger || '#EF4444'} />
        <Text style={recoveryStyles.title}>
          {i18n.t('recovery.errorTitle', 'Recovery Needed')}
        </Text>
        <Text style={recoveryStyles.desc}>
          {i18n.t('recovery.errorDesc', 'An interrupted operation was detected. Tap below to safely restore vault integrity.')}
        </Text>
        <TouchableOpacity style={recoveryStyles.button} onPress={runRecovery} activeOpacity={0.8}>
          <Text style={recoveryStyles.buttonText}>
            {i18n.t('recovery.retryButton', 'Retry Recovery')}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <AppContext.Provider
      value={{
        members,
        saveMembers,
        deleteMember,
        documents,
        saveDocuments,
        hasPin,
        isUnlocked,
        savePin,
        verifyPin,
        unlockApp,
        lockApp,
        suspendLock,
        resumeLock,
        isBiometricEnabled,
        toggleBiometric,
        lockTimeout,
        setLockTimeoutValue,
        language,
        setLanguageValue,
        hasOnboarded,
        completeOnboarding,
        resetApp,
        backupHistory,
        saveBackupHistory,
        updateBackupStatus,
        storageStats,
        recoveryStatus,
        retryRecovery: runRecovery,
      }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);

const recoveryStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 20,
    textAlign: 'center',
  },
  desc: {
    fontSize: 14,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 20,
    maxWidth: 280,
  },
  button: {
    marginTop: 24,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: RADIUS.md || 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
