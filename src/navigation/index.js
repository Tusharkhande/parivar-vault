import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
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
import MembersScreen from '../screens/MembersScreen';
import MemberPickerSheet from '../components/MemberPickerSheet';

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
      <HomeStack.Screen name="Search" component={SearchScreen} options={{ headerShown: false }} />
      <HomeStack.Screen name="Members" component={MembersScreen} options={{ headerShown: false }} />
      <HomeStack.Screen name="MemberForm" component={MemberFormScreen} options={{ title: t('member.addTitle', 'Add Member') }} />
      <HomeStack.Screen name="MemberDetail" component={MemberDetailScreen} options={{ title: t('home.documents', 'Documents') }} />
    </HomeStack.Navigator>
  );
};

const TAB_CONFIG = {
  HomeTab: { icon: 'home', iconOutline: 'home-outline', labelKey: 'home.title' },
  Vault: { icon: 'folder-multiple', iconOutline: 'folder-multiple-outline', labelKey: 'home.documents' },
  Add: { icon: 'plus', iconOutline: 'plus', labelKey: 'common.add' },
  Reminders: { icon: 'bell', iconOutline: 'bell-outline', labelKey: 'reminders.title' },
  Settings: { icon: 'cog', iconOutline: 'cog-outline', labelKey: 'settings.title' },
};

const MainTabNavigator = ({ navigation }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();
  const { isSelectionMode } = useSelectionContext();
  const { members } = useAppContext();
  const [pickerVisible, setPickerVisible] = useState(false);

  const handleAddPress = () => {
    if (members.length === 0) {
      navigation.navigate('MemberForm');
    } else if (members.length === 1) {
      navigation.navigate('DocumentForm', { memberId: members[0].id, editMode: false });
    } else {
      setPickerVisible(true);
    }
  };

  return (
    <>
      <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, size }) => {
          const config = TAB_CONFIG[route.name];
          return (
            <View style={{
              backgroundColor: focused ? COLORS.primary + '20' : 'transparent',
              width: 64,
              height: 32,
              borderRadius: 16,
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: 4,
            }}>
              <Icon
                name={focused ? config.icon : config.iconOutline}
                size={24}
                color={focused ? COLORS.primaryDark : COLORS.textSecondary}
              />
            </View>
          );
        },
        tabBarLabel: ({ focused }) => {
          const config = TAB_CONFIG[route.name];
          return (
            <Text style={{
              fontSize: 11, fontWeight: focused ? '600' : '500',
              color: focused ? COLORS.textPrimary : COLORS.textSecondary,
              fontFamily,
            }}>
              {t(config.labelKey)}
            </Text>
          );
        },
        headerShown: false,
        tabBarStyle: {
          display: isSelectionMode ? 'none' : 'flex',
          backgroundColor: COLORS.surface,
          borderTopWidth: 0,
          elevation: 8,
          shadowColor: '#0F172A',
          shadowOffset: { width: 0, height: -4 },
          shadowOpacity: 0.04,
          shadowRadius: 12,
          height: 68 + (insets.bottom || 0),
          paddingBottom: insets.bottom || 8,
          paddingTop: 8,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
        },
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeStackNavigator} options={{ title: t('home.title') }} />
      <Tab.Screen name="Vault" component={VaultScreen} />
      <Tab.Screen 
        name="Add" 
        component={View} 
        options={{
          tabBarButton: (props) => (
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={handleAddPress}
              style={{
                top: -16,
                justifyContent: 'center',
                alignItems: 'center',
                flex: 1,
              }}
            >
              <View style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: COLORS.saffron,
                justifyContent: 'center',
                alignItems: 'center',
                shadowColor: COLORS.saffron,
                shadowOffset: { width: 0, height: 4 },
                shadowOpacity: 0.3,
                shadowRadius: 8,
                elevation: 5,
              }}>
                <Icon name="plus" size={32} color={COLORS.white} />
              </View>
            </TouchableOpacity>
          )
        }} 
      />
      <Tab.Screen name="Reminders" component={RemindersScreen} />
      <Tab.Screen name="Settings" component={SettingsScreen} />
    </Tab.Navigator>
    <MemberPickerSheet 
      visible={pickerVisible} members={members} 
      onClose={() => setPickerVisible(false)} 
      onSelect={(member) => { setPickerVisible(false); navigation.navigate('DocumentForm', { memberId: member.id, editMode: false }); }} 
    />
  </>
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
