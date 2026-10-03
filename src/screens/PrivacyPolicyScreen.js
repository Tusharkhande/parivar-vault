import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';

const Section = ({ title, children, fontFamily }) => (
  <View style={styles.section}>
    <Text style={[styles.sectionTitle, { fontFamily }]}>{title}</Text>
    {children}
  </View>
);

const Paragraph = ({ children, fontFamily, bold }) => (
  <Text style={[styles.paragraph, { fontFamily }, bold && { fontWeight: '700', color: COLORS.textPrimary }]}>
    {children}
  </Text>
);

const Bullet = ({ children, fontFamily }) => (
  <View style={styles.bulletRow}>
    <Text style={styles.bulletPoint}>•</Text>
    <Text style={[styles.paragraph, styles.bulletText, { fontFamily }]}>{children}</Text>
  </View>
);

const PrivacyPolicyScreen = ({ navigation }) => {
  const { t, i18n } = useTranslation();
  const fontFamily = useLanguageFont();

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.white }} />
      <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
        
        <View style={styles.appBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.appBarTitle, { fontFamily }]}>{t('privacyPolicy.title', 'Privacy Policy')}</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
          {i18n.language !== 'en' && (
            <View style={{ backgroundColor: COLORS.warning + '15', padding: 16, borderRadius: 8, marginBottom: 20, borderWidth: 1, borderColor: COLORS.warning + '30' }}>
              <Text style={{ fontSize: 14, color: COLORS.warning, textAlign: 'center', fontWeight: '500', fontFamily }}>
                {t('common.legalDisclaimer', 'For legal accuracy and compliance, this document is only available in English.')}
              </Text>
            </View>
          )}
          <Paragraph fontFamily={fontFamily} bold>Effective Date: October 1, 2026</Paragraph>
          
          <Section title="1. Introduction" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>
              Welcome to ParivarVault. This Privacy Policy explains how your information is handled when you use the ParivarVault Android application. Because your privacy and security are our top priorities, ParivarVault is designed with a strict "Offline First" architecture. We do not collect, transmit, or store your personal data on any external servers.
            </Paragraph>
          </Section>

          <Section title="2. What Information ParivarVault Stores" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>To provide you with a digital document vault, ParivarVault stores information you choose to enter into the app, which may include:</Paragraph>
            <Bullet fontFamily={fontFamily}>Family Member Information: Names, relationships, and avatar photos you provide.</Bullet>
            <Bullet fontFamily={fontFamily}>Documents and Metadata: Physical files (PDFs, images), titles, categories, tags, expiry dates, custom notes, and the relationships you establish between members and documents.</Bullet>
            <Bullet fontFamily={fontFamily}>Photos: Images captured using your device's camera for avatars or document scanning.</Bullet>
            <Bullet fontFamily={fontFamily}>Security and Settings Information: Your 4-digit app PIN, biometric preferences, and lock timeout settings.</Bullet>
          </Section>

          <Section title="3. How Your Information is Stored" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>All data you enter into ParivarVault is stored strictly on your local device:</Paragraph>
            <Bullet fontFamily={fontFamily}>App State & Metadata: Text information, settings, and your PIN are saved locally in the app's internal database (MMKV).</Bullet>
            <Bullet fontFamily={fontFamily}>Local Document Files: Actual PDFs and images are stored within the Android operating system's internal app sandbox.</Bullet>
          </Section>

          <Section title="4. Offline-First Architecture" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>ParivarVault operates entirely offline. The developer of ParivarVault has absolutely no access to your data.</Paragraph>
            <Bullet fontFamily={fontFamily}>No Automated Transmission: We do not automatically upload or sync your data to any cloud service, server, or database.</Bullet>
            <Bullet fontFamily={fontFamily}>No Tracking or Ads: The app contains no analytics trackers, no crash-reporting software, and no advertising SDKs.</Bullet>
          </Section>

          <Section title="5. OCR and Document Scanning" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>
              ParivarVault includes features to scan documents and extract text using Optical Character Recognition (OCR). This entire process is performed securely on your device. We do not send your photos or documents to any cloud service for processing.
            </Paragraph>
          </Section>

          <Section title="6. Notifications" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>
              ParivarVault may send you push notifications to remind you when a document is expiring. These are "local notifications" generated entirely by the app on your device. No external push-notification service or server is used to send these alerts.
            </Paragraph>
          </Section>

          <Section title="7. User-Initiated Sharing" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>Data only leaves ParivarVault if you explicitly choose to share it:</Paragraph>
            <Bullet fontFamily={fontFamily}>Native Sharing: If you choose to export a document, the app uses standard Android sharing features, allowing you to pass the file to another app of your choice.</Bullet>
            <Bullet fontFamily={fontFamily}>Contact Support: If you contact us for help, the app opens your device's default Email or WhatsApp application with a pre-filled template.</Bullet>
            <Paragraph fontFamily={fontFamily}>
              Once you pass information to a third-party app (like an email client, WhatsApp, or a cloud drive), that third party's privacy policy will govern your data.
            </Paragraph>
          </Section>

          <Section title="8. Backups" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>ParivarVault allows you to create manual backups (.kdb files) to secure your data.</Paragraph>
            <Bullet fontFamily={fontFamily}>When you create a backup, the app combines your files and encrypts the archive using AES-256 encryption.</Bullet>
            <Bullet fontFamily={fontFamily}>This encryption is locked using a custom password that you provide at the time of backup.</Bullet>
            <Bullet fontFamily={fontFamily}>Because we have no servers, we do not have a copy of your backup or your backup password. It is entirely your responsibility to store the backup file and remember the password securely.</Bullet>
          </Section>

          <Section title="9. Data Deletion" fontFamily={fontFamily}>
            <Bullet fontFamily={fontFamily}>Deleting Items: When you delete a family member or a document within the app, the associated files are removed from your device's storage.</Bullet>
            <Bullet fontFamily={fontFamily}>Uninstalling the App: If you uninstall ParivarVault, the Android operating system will securely wipe all of your vault data and files from the device. We explicitly instruct Android not to include ParivarVault data in automatic Google Drive device backups.</Bullet>
            <Bullet fontFamily={fontFamily}>Reset All Data: Using the 'Reset All Data' feature permanently removes the ParivarVault database and associated user files stored within the app's private storage, and resets the app to its initial state.</Bullet>
          </Section>

          <Section title="10. Security" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>
              ParivarVault protects your data by relying on the Android operating system's internal app sandbox, which prevents other standard applications from reading your vault files. You can further secure the app using a 4-digit PIN, a lock timeout, and device biometrics (fingerprint/face unlock).
            </Paragraph>
            <Paragraph fontFamily={fontFamily} bold>Security Limitations:</Paragraph>
            <Paragraph fontFamily={fontFamily}>
              While the app restricts access, the data and files stored while using the app are not encrypted at rest by ParivarVault itself. Your 4-digit PIN is stored locally in plain text. Therefore, the security of your data relies heavily on your device's built-in Android encryption (Full Disk Encryption / File Based Encryption) and a strong device lock screen passcode.
            </Paragraph>
          </Section>

          <Section title="11. Children's Privacy" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>ParivarVault is not directed to children. We do not knowingly collect personal information from children through the App. Because ParivarVault operates offline and does not transmit user data to our servers, we do not maintain a server-side database of children's personal information. If you believe that a child has provided personal information through the App in a way that raises a privacy concern, please contact us using the Contact Support options available within the App.</Paragraph>
          </Section>

          <Section title="12. Changes to this Privacy Policy" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>
              We may update this Privacy Policy from time to time. Since the app is offline, we cannot notify you via email or push notifications regarding policy changes. We encourage you to review this policy periodically within the app.
            </Paragraph>
          </Section>

          <Section title="13. Contact Information" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>
              If you have any questions or concerns regarding this Privacy Policy, please contact us through the Contact Support section available in ParivarVault.
            </Paragraph>
            <TouchableOpacity onPress={() => navigation.navigate('ContactSupport')}>
              <Paragraph fontFamily={fontFamily} bold>Open Contact Support → Settings → Help & Support → Contact Support</Paragraph>
            </TouchableOpacity>
          </Section>
          
          <View style={{ height: 40 }} />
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
  scrollView: { flex: 1 },
  content: { padding: 24 },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 12 },
  paragraph: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22, marginBottom: 12 },
  bulletRow: { flexDirection: 'row', marginBottom: 8, alignItems: 'flex-start' },
  bulletPoint: { fontSize: 14, color: COLORS.textSecondary, marginRight: 8, lineHeight: 22 },
  bulletText: { flex: 1, marginBottom: 0 },
});

export default PrivacyPolicyScreen;
