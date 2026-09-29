import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import i18n from '../i18n';
import RNFS from 'react-native-fs';
import { deleteFile } from '../utils/fs';
import { logActivity } from '../utils/dashboardUtils';
import { getStorageBreakdown } from '../utils/storageUtils';

export const storage = createMMKV();

export const AppContext = createContext();

export const AppProvider = ({ children }) => {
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
  const [isEmergencyMode, setIsEmergencyMode] = useState(false);
  const [emergencyPin, setEmergencyPin] = useState(storage.getString('emergency_pin') || null);
  const [lockTimeout, setLockTimeout] = useState(storage.getString('lock_timeout') || 'immediate');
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

  // Update storage stats whenever members or documents change
  useEffect(() => {
    let isMounted = true;
    const updateStorage = async () => {
      const stats = await getStorageBreakdown(members, documents, true);
      if (isMounted) {
        setStorageStats(stats);
      }
    };
    updateStorage();
    return () => { isMounted = false; };
  }, [members, documents]);

  // Background timer ref
  const lastActiveRef = useRef(Date.now());
  const isUnlockedRef = useRef(isUnlocked);
  const isLockSuspendedRef = useRef(false);

  useEffect(() => {
    isUnlockedRef.current = isUnlocked;
  }, [isUnlocked]);

  // Auto-heal broken avatar paths (e.g. after restoring backup)
  useEffect(() => {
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
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', nextAppState => {
      if (nextAppState === 'background' || nextAppState === 'inactive') {
        storage.set('backgroundedAt', Date.now());
      } else if (nextAppState === 'active') {
        const bgTime = storage.getNumber('backgroundedAt');
        if (bgTime) {
          const bgDuration = Date.now() - bgTime;
          let timeoutMs = 0; // immediate
          if (lockTimeout === '1m') timeoutMs = 60 * 1000;
          if (lockTimeout === '5m') timeoutMs = 5 * 60 * 1000;
          if (lockTimeout === '15m') timeoutMs = 15 * 60 * 1000;

          if (bgDuration > timeoutMs && isUnlockedRef.current && !isLockSuspendedRef.current) {
            setIsUnlocked(false);
            setIsEmergencyMode(false);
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
    try {
      setMembers(newMembers);
      storage.set('members', JSON.stringify(newMembers));
    } catch (err) {
      if (__DEV__) console.error('Failed to save members:', err);
    }
  };

  const saveDocuments = (newDocs) => {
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
    setBackupHistory(newHistory);
    storage.set('backup_history', JSON.stringify(newHistory));
  };

  const updateBackupStatus = (backupId, verifyRes) => {
    setBackupHistory(prevHistory => {
      const newHistory = prevHistory.map(b => 
        b.id === backupId ? { ...b, status: verifyRes.status, metadata: verifyRes.metadata } : b
      );
      storage.set('backup_history', JSON.stringify(newHistory));
      return newHistory;
    });
  };

  const deleteMember = async (memberId) => {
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
      setIsEmergencyMode(false);
      return true;
    }
    if (emergencyPin && pin === emergencyPin) {
      setIsUnlocked(true);
      setIsEmergencyMode(true);
      return true;
    }
    return false;
  };

  const unlockApp = () => {
    setIsUnlocked(true);
    setIsEmergencyMode(false);
  };

  const lockApp = () => {
    setIsUnlocked(false);
    setIsEmergencyMode(false);
  };

  const suspendLock = () => {
    isLockSuspendedRef.current = true;
  };

  const resumeLock = () => {
    // Add a slight delay to allow the AppState 'active' event 
    // to fire before we remove the suspension flag.
    setTimeout(() => {
      isLockSuspendedRef.current = false;
    }, 1500);
  };



  const setEmergencyPinValue = (pin) => {
    setEmergencyPin(pin);
    if (pin === null) {
      storage.remove('emergency_pin');
    } else {
      storage.set('emergency_pin', pin);
    }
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

  const resetApp = () => {
    storage.clearAll();
    setMembers([]);
    setDocuments([]);
    setHasPin(false);
    setIsUnlocked(false);
    setIsBiometricEnabled(false);
    setIsEmergencyMode(false);
    setEmergencyPin(null);
    setLockTimeout('immediate');
    setHasOnboarded(false);
    setBackupHistory([]);
  };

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
        isEmergencyMode,
        emergencyPin,
        setEmergencyPinValue,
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
        storageStats
      }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);
