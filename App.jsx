import React, { useEffect } from 'react';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'react-native';
import { AppProvider } from './src/store';
import RootNavigator from './src/navigation';
import { SelectionProvider } from './src/context/SelectionContext';
import { initFS } from './src/utils/fs';
import { setupNotificationChannel } from './src/utils/notifications';
import { I18nextProvider } from 'react-i18next';
import i18n from './src/i18n';
import notifee, { AndroidImportance } from '@notifee/react-native';
import Toast from 'react-native-toast-message';
import { toastConfig } from './src/constants/toastConfig';
import { showWarning } from './src/utils/toast';
import { storage } from './src/store';
import SplashScreen from 'react-native-splash-screen';

const AppToastWrapper = () => {
  const insets = useSafeAreaInsets();
  return <Toast config={toastConfig} topOffset={Math.max(insets.top + 8, 12)} />;
};

function App() {
  useEffect(() => {
    const savedLang = storage.getString('appLanguage');
    if (savedLang) {
      i18n.changeLanguage(savedLang);
    }
    
    initFS();
    setupNotificationChannel();
    setupEmergencyNotification();
    checkExpiringDocuments();
    SplashScreen.hide();
  }, []);

  const checkExpiringDocuments = () => {
    const today = new Date().toDateString();
    const lastShown = storage.getString('last_expiry_toast_date');
    
    if (lastShown !== today) {
      const docsJson = storage.getString('documents');
      if (docsJson) {
        try {
          const documents = JSON.parse(docsJson);
          const expiringCount = documents.filter(d => {
            if (!d.expiryDate) return false;
            const diff = new Date(d.expiryDate).getTime() - Date.now();
            return diff > 0 && diff < 30 * 24 * 60 * 60 * 1000;
          }).length;
          
          if (expiringCount > 0) {
            setTimeout(() => {
              showWarning('Expiry Alert', `${expiringCount} document(s) expiring within 30 days`);
            }, 1000);
            storage.set('last_expiry_toast_date', today);
          }
        } catch (e) {}
      }
    }
  };

  const setupEmergencyNotification = async () => {
    const channelId = await notifee.createChannel({
      id: 'emergency',
      name: 'Emergency Access',
      importance: AndroidImportance.LOW,
      vibration: false,
    });
    
    await notifee.displayNotification({
      id: 'emergency_shortcut',
      title: 'KutumbDocs Emergency',
      body: 'Tap to quickly access emergency documents',
      android: {
        channelId,
        ongoing: true,
        pressAction: {
          id: 'default',
          launchActivity: 'default',
        },
      },
    });
  };

  return (
    <I18nextProvider i18n={i18n}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
        <AppProvider>
          <SelectionProvider>
            <RootNavigator />
          </SelectionProvider>
        </AppProvider>
        <AppToastWrapper />
      </SafeAreaProvider>
    </I18nextProvider>
  );
}

export default App;
