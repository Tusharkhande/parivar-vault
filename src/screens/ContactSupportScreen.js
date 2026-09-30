import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, StatusBar, Linking, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';
import { supportConfig } from '../config/support';

const ContactSupportScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const handleWhatsApp = async () => {
    const configuredNumber = supportConfig.whatsapp;
    
    if (!configuredNumber) {
      Alert.alert(
        t('contactSupport.notConfigured', 'Not Configured'),
        t('contactSupport.whatsappNotConfigured', 'WhatsApp support number is not currently configured.')
      );
      return;
    }
    
    const message = t('contactSupport.whatsappPrefill', 'Hi, I need help with ParivarVault.');
    const url = `whatsapp://send?phone=${configuredNumber}&text=${encodeURIComponent(message)}`;
    
    try {
      const supported = await Linking.canOpenURL(url);
      if (supported) {
        await Linking.openURL(url);
      } else {
        Alert.alert(t('common.error', 'Error'), t('contactSupport.whatsappNotInstalled', 'WhatsApp is not installed on your device.'));
      }
    } catch (error) {
      Alert.alert(t('common.error', 'Error'), t('contactSupport.whatsappError', 'Could not open WhatsApp.'));
    }
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.white }} />
      <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <View style={styles.appBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.appBarTitle, { fontFamily }]}>{t('contactSupport.title', 'Contact Support')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.introTitle, { fontFamily }]}>{t('contactSupport.intro', 'Need help with ParivarVault?')}</Text>
        <Text style={[styles.introText, { fontFamily }]}>{t('contactSupport.desc', 'Get in touch with us if you have a question, found a problem, or need assistance.')}</Text>
        
        <View style={styles.sectionWrap}>
          <Text style={[styles.sectionHeader, { fontFamily }]}>{t('contactSupport.contactOptions', 'CONTACT OPTIONS')}</Text>
          <View style={styles.card}>
            <TouchableOpacity 
              style={styles.settingItem}
              onPress={() => supportConfig.email ? Linking.openURL(`mailto:${supportConfig.email}`) : null}
              disabled={!supportConfig.email}
            >
              <View style={[styles.settingIcon, { backgroundColor: COLORS.primary + '10' }]}>
                <Icon name="email-outline" size={22} color={COLORS.primary} />
              </View>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { fontFamily }]}>{t('contactSupport.emailSupport', 'Email Support')}</Text>
                {supportConfig.email ? (
                  <Text style={[styles.settingSub, { fontFamily }]}>{supportConfig.email}</Text>
                ) : (
                  <Text style={[styles.settingSub, { fontFamily, color: COLORS.error }]}>{t('contactSupport.notConfigured', 'Not Configured')}</Text>
                )}
              </View>
              <Icon name="chevron-right" size={20} color={COLORS.border} />
            </TouchableOpacity>

            <View style={styles.divider} />

            <TouchableOpacity 
              style={styles.settingItem}
              onPress={handleWhatsApp}
            >
              <View style={[styles.settingIcon, { backgroundColor: '#25D366' + '15' }]}>
                <Icon name="whatsapp" size={22} color="#25D366" />
              </View>
              <View style={styles.settingInfo}>
                <Text style={[styles.settingTitle, { fontFamily }]}>{t('contactSupport.whatsappSupport', 'WhatsApp Support')}</Text>
                <Text style={[styles.settingSub, { fontFamily }]}>{t('contactSupport.whatsappDesc', 'Chat with us on WhatsApp')}</Text>
              </View>
              <Icon name="chevron-right" size={20} color={COLORS.border} />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerTitle, { fontFamily }]}>{t('contactSupport.beforeContacting', 'BEFORE CONTACTING SUPPORT')}</Text>
          <Text style={[styles.footerDesc, { fontFamily }]}>{t('contactSupport.checkHelpCenter', 'Check the Help Center for answers to common questions.')}</Text>
          
          <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('HelpCenter')}>
            <Icon name="help-circle-outline" size={20} color={COLORS.primary} style={styles.actionIcon} />
            <Text style={[styles.actionText, { fontFamily }]}>{t('contactSupport.openHelpCenter', 'Open Help Center')}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  appBar: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: 16, backgroundColor: COLORS.white,
    borderBottomWidth: 1, borderBottomColor: COLORS.borderLight,
  },
  backBtn: { padding: 8, marginLeft: -8 },
  appBarTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  content: { padding: 16, paddingBottom: 40 },
  
  introTitle: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 8 },
  introText: { fontSize: 15, color: COLORS.textSecondary, marginBottom: 24, lineHeight: 22 },
  
  sectionWrap: { marginBottom: 32 },
  sectionHeader: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 8, marginLeft: 4, letterSpacing: 0.5 },
  card: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.borderLight,
    overflow: 'hidden', ...SHADOWS.sm, shadowOpacity: 0.03
  },
  settingItem: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: COLORS.white },
  settingIcon: { width: 36, height: 36, borderRadius: RADIUS.full, justifyContent: 'center', alignItems: 'center', marginRight: 12 },
  settingInfo: { flex: 1 },
  settingTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 2 },
  settingSub: { fontSize: 13, color: COLORS.textSecondary },
  divider: { height: 1, backgroundColor: COLORS.borderLight, marginLeft: 64 },
  
  footer: { alignItems: 'center', backgroundColor: COLORS.white, padding: 24, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.sm, shadowOpacity: 0.03 },
  footerTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 8, letterSpacing: 0.5 },
  footerDesc: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 16, lineHeight: 20 },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.primary + '15',
    paddingVertical: 12, paddingHorizontal: 20, borderRadius: RADIUS.full,
  },
  actionIcon: { marginRight: 8 },
  actionText: { fontSize: 15, fontWeight: '600', color: COLORS.primary }
});

export default ContactSupportScreen;
