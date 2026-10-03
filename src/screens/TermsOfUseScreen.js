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

const TermsOfUseScreen = ({ navigation }) => {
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
          <Text style={[styles.appBarTitle, { fontFamily }]}>{t('termsOfUse.title', 'Terms of Use')}</Text>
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

          <Section title="1. Acceptance of Terms" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>By downloading, installing, or using the ParivarVault Android application ("the App"), you agree to be bound by these Terms of Use. If you do not agree to these terms, do not use the App.</Paragraph>
          </Section>

          <Section title="2. Description of ParivarVault" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>ParivarVault is a locally-hosted, offline digital vault utility designed to help users organize and manage family documents, relationships, and reminders securely on their personal Android devices.</Paragraph>
          </Section>

          <Section title="3. User Responsibility for Information" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>You are entirely responsible for the information, documents, and photos you enter, store, or manage within the App. You agree that you have the legal right and necessary permissions to store any documents or personal information related to third parties (such as family members) on your device.</Paragraph>
          </Section>

          <Section title="4. No Cloud Synchronization or Automatic Recovery" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>ParivarVault operates strictly offline. We do not synchronize, upload, or back up your data to any servers or cloud services. Consequently, the developer cannot recover, restore, or access your data under any circumstances.</Paragraph>
          </Section>

          <Section title="5. PIN Responsibility" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>You may secure the App using a 4-digit PIN. There is no "Forgot PIN" or password recovery feature. If you forget your PIN, you will be permanently locked out of the App. The developer cannot bypass your PIN or recover your data.</Paragraph>
          </Section>

          <Section title="6. Backup Password Responsibility" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>When generating manual backups, you will be required to provide a password to encrypt the backup file. The developer cannot recover this password. If you lose or forget the password used to create a backup, that backup file cannot be restored or decrypted.</Paragraph>
          </Section>

          <Section title="7. Backup Responsibility and Risk of Data Loss" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>Because ParivarVault is an offline application, your data lives only on your physical device unless you explicitly export it. It is solely your responsibility to regularly create manual backups and store those backup files safely (e.g., on an external hard drive, USB, or secure cloud drive).</Paragraph>
          </Section>

          <Section title="8. User-Initiated Sharing and Export" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>The App allows you to export documents, share backups, and contact support using third-party services (such as Email or WhatsApp) via the Android sharing system. When you use these features, you acknowledge that you are moving data outside of ParivarVault's control and assume all associated risks.</Paragraph>
          </Section>

          <Section title="9. Security Limitations" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>ParivarVault restricts access to the App interface via a PIN or biometrics and stores files within the Android app sandbox. However, the App does not provide application-level encryption at rest for its standard database or internal files. You acknowledge that you must rely on your device's built-in operating system encryption and a strong device lock-screen password to protect your data if your device is compromised.</Paragraph>
          </Section>

          <Section title="10. No Guarantees Against Data Loss" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>You agree that the developer of ParivarVault is not responsible for any data loss, data corruption, or unauthorized access to your information resulting from:</Paragraph>
            <Bullet fontFamily={fontFamily}>Loss, theft, or physical destruction of your device.</Bullet>
            <Bullet fontFamily={fontFamily}>Accidental deletion of the App or your files.</Bullet>
            <Bullet fontFamily={fontFamily}>Software bugs, operating system updates, or hardware failures.</Bullet>
            <Bullet fontFamily={fontFamily}>Malware, rooting, or unauthorized access to your device.</Bullet>
            <Bullet fontFamily={fontFamily}>Forgetting your App PIN or Backup Password.</Bullet>
          </Section>

          <Section title="11. Important Disclaimer Regarding Professional Services" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>ParivarVault is a document management and storage utility. It is not a substitute for professional medical, legal, financial, or government record-keeping services. You should always retain original physical copies of essential legal, medical, and financial documents.</Paragraph>
          </Section>

          <Section title="12. Acceptable Use" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>You agree not to use the App to store, manage, or share illegal, illicit, or unauthorized materials. You agree not to attempt to reverse engineer, decompile, or otherwise tamper with the App's security mechanisms.</Paragraph>
          </Section>

          <Section title="13. Intellectual Property" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>All rights, title, and interest in and to the App (excluding the personal data and documents you upload) are and will remain the exclusive property of the developer.</Paragraph>
          </Section>

          <Section title="14. Third-Party Applications and Services" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>The App may interact with external applications (such as email clients, WhatsApp, or file managers) through native Android intents. The developer does not endorse and is not responsible for the privacy practices, functionality, or terms of third-party applications.</Paragraph>
          </Section>

          <Section title="15. Availability and Changes to the App" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>The developer reserves the right to modify, suspend, or discontinue the App or any of its features at any time without notice.</Paragraph>
          </Section>

          <Section title="16. Limitation of Liability" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT SHALL THE DEVELOPER BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING BUT NOT LIMITED TO LOSS OF DATA, LOSS OF PROFITS, OR BUSINESS INTERRUPTION, ARISING OUT OF OR IN CONNECTION WITH YOUR USE OR INABILITY TO USE THE APP, EVEN IF THE DEVELOPER HAS BEEN ADVISED OF THE POSSIBILITY OF SUCH DAMAGES.</Paragraph>
          </Section>

          <Section title="17. Changes to Terms" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>We may update these Terms of Use at any time. Changes will be updated within the App. Your continued use of the App following any modifications constitutes your acceptance of the revised Terms.</Paragraph>
          </Section>

          <Section title="18. Contact Information" fontFamily={fontFamily}>
            <Paragraph fontFamily={fontFamily}>For any questions regarding these Terms of Use, please contact us through the Contact Support section available in ParivarVault.</Paragraph>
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

export default TermsOfUseScreen;
