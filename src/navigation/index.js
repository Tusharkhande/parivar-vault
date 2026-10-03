import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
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
import LanguageSelectionScreen from '../screens/LanguageSelectionScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import SearchScreen from '../screens/SearchScreen';
import MembersScreen from '../screens/MembersScreen';
import VaultHealthScreen from '../screens/VaultHealthScreen';
import BackupCenterScreen from '../screens/BackupCenterScreen';
import BackupDetailsScreen from '../screens/BackupDetailsScreen';
import PlaceholderScreen from '../screens/PlaceholderScreen';
import HelpCenterScreen from '../screens/HelpCenterScreen';
import ContactSupportScreen from '../screens/ContactSupportScreen';
import SendFeedbackScreen from '../screens/SendFeedbackScreen';
import RateAppScreen from '../screens/RateAppScreen';
import PrivacyPolicyScreen from '../screens/PrivacyPolicyScreen';
import TermsOfUseScreen from '../screens/TermsOfUseScreen';
import AboutScreen from '../screens/AboutScreen';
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
    </HomeStack.Navigator>
  );
};

import BottomNavigationItem from '../components/ui/BottomNavigationItem';
import FloatingActionButton from '../components/ui/FloatingActionButton';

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
    if (members.length === 1) {
      navigation.navigate('DocumentForm', { memberId: members[0].id, editMode: false });
    } else {
      setPickerVisible(true);
    }
  };

  return (
    <>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          lazy: false, // Preloads tabs in background so first switch is instant and lag-free
          tabBarIcon: ({ focused }) => {
            const config = TAB_CONFIG[route.name];
            if (!config) return null;
            return (
              <BottomNavigationItem
                focused={focused}
                icon={config.icon}
                iconOutline={config.iconOutline}
                label={t(config.labelKey)}
              />
            );
          },
          tabBarShowLabel: false, // label is handled inside BottomNavigationItem
          headerShown: false,
          tabBarStyle: {
            display: isSelectionMode ? 'none' : 'flex',
            backgroundColor: COLORS.surface,
            borderTopWidth: 0,
            borderTopLeftRadius: 16,
            borderTopRightRadius: 16,
            elevation: 8,
            shadowColor: '#0F172A',
            shadowOffset: { width: 0, height: -4 },
            shadowOpacity: 0.04,
            shadowRadius: 12,
            height: 72 + (insets.bottom || 0),
            paddingBottom: insets.bottom || 12,
            paddingTop: 10,
            position: 'absolute', // To allow rounded corners to overlay nicely
          },
          tabBarItemStyle: {
            paddingVertical: 2,
          },
        })}
      >
        <Tab.Screen name="HomeTab" component={HomeStackNavigator} />
        <Tab.Screen name="Vault" component={VaultScreen} />
        <Tab.Screen
          name="Add"
          component={View}
          options={{
            tabBarButton: (props) => (
              <FloatingActionButton onPress={handleAddPress} />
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
        onAddMember={() => { setPickerVisible(false); navigation.navigate('MemberForm'); }}
      />
    </>
  );
};

const RootNavigator = () => {
  const { hasOnboarded, hasPin, isUnlocked } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  return (
    <NavigationContainer>
      {!hasOnboarded ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="LanguageSelection" component={LanguageSelectionScreen} />
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        </Stack.Navigator>
      ) : !hasPin ? (
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Pin" component={PinScreen} />
        </Stack.Navigator>
      ) : (
        <Stack.Navigator screenOptions={{
          headerStyle: { backgroundColor: COLORS.primary },
          headerTintColor: COLORS.white,
          headerTitleStyle: { fontWeight: '600', fontFamily },
        }}>
          <Stack.Screen name="Main" component={MainTabNavigator} options={{ headerShown: false }} />
          <Stack.Screen name="MemberDetail" component={MemberDetailScreen} options={{ headerShown: false }} />
          <Stack.Screen name="MemberForm" component={MemberFormScreen} options={{ title: t('member.addTitle', 'Add Member') }} />
          <Stack.Screen name="DocumentViewer" component={DocumentViewerScreen} options={{ headerShown: false }} />
          <Stack.Screen name="DocumentForm" component={DocumentFormScreen} options={{ title: t('documents.uploadFile', 'Upload Document') }} />
          <Stack.Screen name="VaultHealth" component={VaultHealthScreen} options={{ headerShown: false }} />
          <Stack.Screen name="BackupCenter" component={BackupCenterScreen} options={{ headerShown: false }} />
          <Stack.Screen name="BackupDetails" component={BackupDetailsScreen} options={{ headerShown: false }} />
          <Stack.Screen name="Placeholder" component={PlaceholderScreen} options={{ headerShown: false }} />
          <Stack.Screen name="HelpCenter" component={HelpCenterScreen} options={{ headerShown: false }} />
          <Stack.Screen name="ContactSupport" component={ContactSupportScreen} options={{ headerShown: false }} />
          <Stack.Screen name="SendFeedback" component={SendFeedbackScreen} options={{ headerShown: false }} />
          <Stack.Screen name="RateApp" component={RateAppScreen} options={{ headerShown: false }} />
          <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} options={{ headerShown: false }} />
          <Stack.Screen name="TermsOfUse" component={TermsOfUseScreen} options={{ headerShown: false }} />
          <Stack.Screen name="About" component={AboutScreen} options={{ headerShown: false }} />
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
