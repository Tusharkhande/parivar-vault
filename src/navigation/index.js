import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

import { useAppContext } from '../store';
import { COLORS } from '../constants/theme';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useSelectionContext } from '../context/SelectionContext';

// Screens
import PinScreen from '../screens/PinScreen';
import HomeScreen from '../screens/HomeScreen';
import SettingsScreen from '../screens/SettingsScreen';
import MemberFormScreen from '../screens/MemberFormScreen';
import MemberDetailScreen from '../screens/MemberDetailScreen';
import DocumentFormScreen from '../screens/DocumentFormScreen';
import DocumentViewerScreen from '../screens/DocumentViewerScreen';
import VaultScreen from '../screens/VaultScreen';
import RemindersScreen from '../screens/RemindersScreen';
import EmergencyScreen from '../screens/EmergencyScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import SearchScreen from '../screens/SearchScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const HomeStack = createNativeStackNavigator();

const HomeStackNavigator = () => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  return (
    <HomeStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: COLORS.primary },
        headerTintColor: COLORS.white,
        headerTitleStyle: { fontWeight: '600', fontFamily },
      }}
    >
      <HomeStack.Screen name="HomeMain" component={HomeScreen} options={{ headerShown: false }} />
      <HomeStack.Screen name="MemberForm" component={MemberFormScreen} options={{ title: t('member.addTitle', 'Add Member') }} />
      <HomeStack.Screen name="MemberDetail" component={MemberDetailScreen} options={{ title: t('home.documents', 'Documents') }} />
    </HomeStack.Navigator>
  );
};

const TAB_CONFIG = {
  HomeTab: { icon: 'home', iconOutline: 'home-outline', labelKey: 'home.title' },
  Search: { icon: 'magnify', iconOutline: 'magnify', labelKey: 'search.title' },
  Vault: { icon: 'safe-square', iconOutline: 'safe-square-outline', labelKey: 'documents.title' },
  Reminders: { icon: 'bell', iconOutline: 'bell-outline', labelKey: 'reminders.title' },
  Settings: { icon: 'cog', iconOutline: 'cog-outline', labelKey: 'settings.title' },
};

const MainTabNavigator = () => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();
  const { isSelectionMode } = useSelectionContext();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, size }) => {
          const config = TAB_CONFIG[route.name];
          return (
            <Icon
              name={focused ? config.icon : config.iconOutline}
              size={22}
              color={focused ? COLORS.accent : COLORS.textMuted}
            />
          );
        },
        tabBarLabel: ({ focused }) => {
          const config = TAB_CONFIG[route.name];
          return (
            <Text style={{
              fontSize: 11, fontWeight: focused ? '600' : '400',
              color: focused ? COLORS.accent : COLORS.textMuted,
              marginTop: -2,
              fontFamily
            }}>
              {t(config.labelKey)}
            </Text>
          );
        },
        headerShown: false,
        tabBarStyle: {
          display: isSelectionMode ? 'none' : 'flex',
          backgroundColor: COLORS.white,
          borderTopWidth: 0,
          elevation: 8,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.06,
          shadowRadius: 8,
        },
        tabBarItemStyle: {
          paddingVertical: 6,
        },
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeStackNavigator} options={{ title: t('home.title') }} />
      <Tab.Screen name="Search" component={SearchScreen} options={{ unmountOnBlur: true }} />
      <Tab.Screen name="Vault" component={VaultScreen} />
      <Tab.Screen name="Reminders" component={RemindersScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
  );
};

const RootNavigator = () => {
  const { hasOnboarded, hasPin, isUnlocked, isEmergencyMode } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  return (
    <NavigationContainer>
      {!hasOnboarded ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        </Stack.Navigator>
      ) : !hasPin ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Pin" component={PinScreen} />
        </Stack.Navigator>
      ) : isEmergencyMode ? (
        <Stack.Navigator screenOptions={{
          headerStyle: { backgroundColor: '#DC2626' },
          headerTintColor: COLORS.white,
        }}>
          <Stack.Screen name="Emergency" component={EmergencyScreen} options={{ headerShown: false }} />
          <Stack.Screen name="DocumentViewer" component={DocumentViewerScreen} options={{ title: t('documents.title', 'View Document') }} />
        </Stack.Navigator>
      ) : (
        <Stack.Navigator screenOptions={{
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: COLORS.white,
          headerTitleStyle: { fontWeight: '600', fontFamily },
        }}>
          <Stack.Screen name="Main" component={MainTabNavigator} options={{ headerShown: false }} />
          <Stack.Screen name="DocumentViewer" component={DocumentViewerScreen} options={{ title: t('common.view', 'View Document') }} />
          <Stack.Screen name="DocumentForm" component={DocumentFormScreen} options={{ title: t('documents.uploadFile', 'Upload Document') }} />
        </Stack.Navigator>
      )}

      {hasPin && !isUnlocked && (
        <View style={[StyleSheet.absoluteFill, { zIndex: 9999, elevation: 9999 }]}>
          <PinScreen isOverlay />
        </View>
      )}
    </NavigationContainer>
  );
};

export default RootNavigator;
