import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image , StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';
import { version as appVersion } from '../../package.json';

const FeatureRow = ({ icon, title, desc, fontFamily }) => (
  <View style={styles.featureRow}>
    <View style={styles.featureIconWrap}>
      <Icon name={icon} size={22} color={COLORS.primary} />
    </View>
    <View style={styles.featureTextWrap}>
      <Text style={[styles.featureTitle, { fontFamily }]}>{title}</Text>
      <Text style={[styles.featureDesc, { fontFamily }]}>{desc}</Text>
    </View>
  </View>
);

const AboutScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const currentYear = new Date().getFullYear();

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.white }} />
      <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <View style={styles.appBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.appBarTitle, { fontFamily }]}>{t('about.title', 'About ParivarVault')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.logoWrap}>
            <Icon name="shield-account" size={48} color={COLORS.white} />
          </View>
          <Text style={[styles.appName, { fontFamily }]}>ParivarVault</Text>
          <Text style={[styles.tagline, { fontFamily }]}>{t('about.tagline', "Your family's documents, organized in one place.")}</Text>
        </View>

        <Text style={[styles.sectionTitle, { fontFamily }]}>{t('about.title', 'ABOUT PARIVARVAULT').toUpperCase()}</Text>
        <View style={styles.card}>
          <Text style={[styles.descText, { fontFamily }]}>{t('about.desc', 'ParivarVault is designed to help families organize and manage important documents, family information, reminders, and related records in one place securely on their device.')}</Text>
        </View>

        <Text style={[styles.sectionTitle, { fontFamily, marginTop: 24 }]}>{t('about.keyFeatures', 'KEY FEATURES')}</Text>
        <View style={styles.card}>
          <FeatureRow icon="folder-lock-outline" title={t('about.featVault', 'Document Vault')} desc={t('about.featVaultDesc', 'Store and organize documents')} fontFamily={fontFamily} />
          <View style={styles.divider} />
          <FeatureRow icon="account-group-outline" title={t('about.featMembers', 'Family Members')} desc={t('about.featMembersDesc', 'Manage profiles for each family member')} fontFamily={fontFamily} />
          <View style={styles.divider} />
          <FeatureRow icon="magnify" title={t('about.featSearch', 'Search')} desc={t('about.featSearchDesc', 'Quickly find any document')} fontFamily={fontFamily} />
          <View style={styles.divider} />
          <FeatureRow icon="bell-outline" title={t('about.featReminders', 'Reminders')} desc={t('about.featRemindersDesc', 'Keep track of document renewals')} fontFamily={fontFamily} />
          <View style={styles.divider} />
          <FeatureRow icon="cloud-upload-outline" title={t('about.featBackup', 'Backup & Restore')} desc={t('about.featBackupDesc', 'Encrypted local backups')} fontFamily={fontFamily} />
          <View style={styles.divider} />
          <FeatureRow icon="fingerprint" title={t('about.featSecurity', 'PIN & Biometric Security')} desc={t('about.featSecurityDesc', 'Protect your data with strong security')} fontFamily={fontFamily} />
        </View>

        <Text style={[styles.sectionTitle, { fontFamily, marginTop: 24 }]}>{t('about.appInfo', 'APP INFORMATION')}</Text>
        <View style={styles.card}>
          <View style={styles.infoRow}>
            <Text style={[styles.infoLabel, { fontFamily }]}>{t('about.version', 'Version')}</Text>
            <Text style={[styles.infoValue, { fontFamily }]}>{appVersion}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { fontFamily }]}>{t('about.madeFor', 'Made for families.')}</Text>
          <Text style={[styles.footerText, { fontFamily }]}>{t('about.copyright', `© ${currentYear} ParivarVault`).replace('{{year}}', currentYear)}</Text>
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
  
  header: { alignItems: 'center', marginBottom: 32, marginTop: 16 },
  logoWrap: { width: 80, height: 80, borderRadius: 20, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 16, ...SHADOWS.md, shadowOpacity: 0.2 },
  appName: { fontSize: 24, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 8 },
  tagline: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center' },
  
  sectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 8, marginLeft: 4, letterSpacing: 0.5 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.borderLight, overflow: 'hidden', ...SHADOWS.sm, shadowOpacity: 0.03 },
  descText: { fontSize: 15, color: COLORS.textSecondary, lineHeight: 24, padding: 16 },
  
  featureRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  featureIconWrap: { width: 40, height: 40, borderRadius: RADIUS.full, backgroundColor: COLORS.primary + '15', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  featureTextWrap: { flex: 1 },
  featureTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 2 },
  featureDesc: { fontSize: 13, color: COLORS.textSecondary },
  divider: { height: 1, backgroundColor: COLORS.borderLight, marginLeft: 72 },
  
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', padding: 16 },
  infoLabel: { fontSize: 15, color: COLORS.textPrimary, fontWeight: '500' },
  infoValue: { fontSize: 15, color: COLORS.textSecondary },
  
  footer: { alignItems: 'center', marginTop: 32, marginBottom: 16 },
  footerText: { fontSize: 13, color: COLORS.textMuted, marginBottom: 4 }
});

export default AboutScreen;
