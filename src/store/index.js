import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import { createMMKV } from 'react-native-mmkv';
import i18n from '../i18n';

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

  // Background timer ref
  const lastActiveRef = useRef(Date.now());
  const isUnlockedRef = useRef(isUnlocked);
  const isLockSuspendedRef = useRef(false);

  useEffect(() => {
    isUnlockedRef.current = isUnlocked;
  }, [isUnlocked]);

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
    setMembers(newMembers);
    storage.set('members', JSON.stringify(newMembers));
  };

  const saveDocuments = (newDocs) => {
    setDocuments(newDocs);
    storage.set('documents', JSON.stringify(newDocs));
    storage.remove('storageBreakdownTime');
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
    }, 500);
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
  };

  return (
    <AppContext.Provider
      value={{
        members,
        saveMembers,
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
      }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => useContext(AppContext);
