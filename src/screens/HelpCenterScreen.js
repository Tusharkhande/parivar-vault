import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, LayoutAnimation, UIManager, Platform , StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental && !global.nativeFabricUIManager) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const FAQRow = ({ question, answer, fontFamily }) => {
  const [expanded, setExpanded] = useState(false);

  const toggleExpand = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <View style={styles.faqContainer}>
      <TouchableOpacity style={styles.faqHeader} onPress={toggleExpand} activeOpacity={0.7}>
        <Text style={[styles.faqQuestion, { fontFamily }]}>{question}</Text>
        <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={24} color={COLORS.textSecondary} />
      </TouchableOpacity>
      {expanded && (
        <View style={styles.faqAnswerContainer}>
          <Text style={[styles.faqAnswer, { fontFamily }]}>{answer}</Text>
        </View>
      )}
    </View>
  );
};

const FAQCategory = ({ title, faqs, fontFamily }) => {
  return (
    <View style={styles.categoryContainer}>
      <Text style={[styles.categoryTitle, { fontFamily }]}>{title}</Text>
      <View style={styles.card}>
        {faqs.map((faq, index) => (
          <React.Fragment key={index}>
            <FAQRow question={faq.q} answer={faq.a} fontFamily={fontFamily} />
            {index < faqs.length - 1 && <View style={styles.divider} />}
          </React.Fragment>
        ))}
      </View>
    </View>
  );
};

const HelpCenterScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const categories = [
    {
      title: t('helpCenter.gettingStarted', 'GETTING STARTED'),
      faqs: [
        { q: t('helpCenter.qWhatIs', 'What is ParivarVault?'), a: t('helpCenter.aWhatIs', 'ParivarVault is a local application to help families organize and manage important documents securely on their device.') },
        { q: t('helpCenter.qAddMember', 'How do I add a family member?'), a: t('helpCenter.aAddMember', "Go to the Family tab and tap the '+' button to add a new family member.") },
        { q: t('helpCenter.qAddDoc', 'How do I add a document?'), a: t('helpCenter.aAddDoc', "Navigate to the Documents tab and tap the '+' button, or select a member and add a document under their profile.") }
      ]
    },
    {
      title: t('helpCenter.documents', 'DOCUMENTS'),
      faqs: [
        { q: t('helpCenter.qFindDoc', 'How do I find a document?'), a: t('helpCenter.aFindDoc', 'Use the search bar at the top of the Home or Documents screen to search by name or category.') },
        { q: t('helpCenter.qViewDoc', 'How do I view a document?'), a: t('helpCenter.aViewDoc', 'Tap on any document in the list to open the Document Viewer.') },
        { q: t('helpCenter.qOrganizeDoc', 'How do I organize documents?'), a: t('helpCenter.aOrganizeDoc', 'Documents are automatically organized by Family Member and Category. You can also move documents between members.') }
      ]
    },
    {
      title: t('helpCenter.reminders', 'REMINDERS'),
      faqs: [
        { q: t('helpCenter.qRemindersWork', 'How do reminders work?'), a: t('helpCenter.aRemindersWork', 'You can set custom reminders or rely on automatic expiry reminders for documents with expiry dates.') },
        { q: t('helpCenter.qUpcomingReminders', 'Where can I see upcoming reminders?'), a: t('helpCenter.aUpcomingReminders', 'View all your upcoming alerts in the Reminders tab.') }
      ]
    },
    {
      title: t('helpCenter.security', 'SECURITY'),
      faqs: [
        { q: t('helpCenter.qChangePin', 'How do I change my PIN?'), a: t('helpCenter.aChangePin', 'Go to Settings > Change PIN, enter your current PIN, and then create a new one.') },
        { q: t('helpCenter.qBiometric', 'How does biometric unlock work?'), a: t('helpCenter.aBiometric', 'If your device supports fingerprints or face unlock, you can enable Biometric Unlock in Settings to skip entering your PIN.') },
        { q: t('helpCenter.qLock', 'When does the vault lock?'), a: t('helpCenter.aLock', 'The app locks automatically based on your Lock Timeout setting when sent to the background.') }
      ]
    },
    {
      title: t('helpCenter.backupRestore', 'BACKUP & RESTORE'),
      faqs: [
        { q: t('helpCenter.qBackup', 'How do I create a backup?'), a: t('helpCenter.aBackup', 'Go to Settings > Backup Center > Create Backup. This creates an encrypted ZIP file that you can save externally.') },
        { q: t('helpCenter.qRestore', 'How do I restore my vault?'), a: t('helpCenter.aRestore', 'Go to Settings > Backup Center > Restore Backup, select your backup file, and enter the password you used to create it.') }
      ]
    },
    {
      title: t('helpCenter.settings', 'SETTINGS'),
      faqs: [
        { q: t('helpCenter.qLang', 'How do I change the app language?'), a: t('helpCenter.aLang', 'Go to Settings > Language to choose your preferred language.') },
        { q: t('helpCenter.qLockTimeout', 'How do I change the lock timeout?'), a: t('helpCenter.aLockTimeout', 'Go to Settings > Lock Timeout and select your preferred duration.') },
        { q: t('helpCenter.qReset', 'What happens when I reset all data?'), a: t('helpCenter.aReset', 'Reset All Data permanently deletes all family members, documents, and settings from your device. It cannot be undone.') }
      ]
    }
  ];

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.white }} />
      <SafeAreaView edges={['left', 'right', 'bottom']} style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      <View style={styles.appBar}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.appBarTitle, { fontFamily }]}>{t('helpCenter.title', 'Help Center')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={[styles.introText, { fontFamily }]}>{t('helpCenter.intro', 'Find answers to common questions about using ParivarVault.')}</Text>
        
        {categories.map((cat, idx) => (
          <FAQCategory key={idx} title={cat.title} faqs={cat.faqs} fontFamily={fontFamily} />
        ))}

        <View style={styles.footer}>
          <Text style={[styles.footerTitle, { fontFamily }]}>{t('helpCenter.stillNeedHelp', 'STILL NEED HELP?')}</Text>
          <Text style={[styles.footerDesc, { fontFamily }]}>{t('helpCenter.cantFind', "Can't find what you're looking for?")}</Text>
          
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('ContactSupport')}>
              <Icon name="email-outline" size={20} color={COLORS.primary} style={styles.actionIcon} />
              <Text style={[styles.actionText, { fontFamily }]}>{t('helpCenter.openContactSupport', 'Contact Support')}</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.actionBtn} onPress={() => navigation.navigate('SendFeedback')}>
              <Icon name="message-alert-outline" size={20} color={COLORS.primary} style={styles.actionIcon} />
              <Text style={[styles.actionText, { fontFamily }]}>{t('helpCenter.openSendFeedback', 'Send Feedback')}</Text>
            </TouchableOpacity>
          </View>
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
  introText: { fontSize: 15, color: COLORS.textSecondary, marginBottom: 24, lineHeight: 22 },
  
  categoryContainer: { marginBottom: 24 },
  categoryTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 8, marginLeft: 4, letterSpacing: 0.5 },
  card: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.borderLight,
    overflow: 'hidden', ...SHADOWS.sm, shadowOpacity: 0.03,
  },
  faqContainer: { backgroundColor: COLORS.white },
  faqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  faqQuestion: { flex: 1, fontSize: 15, fontWeight: '500', color: COLORS.textPrimary, marginRight: 16 },
  faqAnswerContainer: { padding: 16, paddingTop: 0, paddingRight: 32 },
  faqAnswer: { fontSize: 14, color: COLORS.textSecondary, lineHeight: 22 },
  divider: { height: 1, backgroundColor: COLORS.borderLight, marginLeft: 16 },
  
  footer: { marginTop: 16, alignItems: 'center' },
  footerTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 4, letterSpacing: 0.5 },
  footerDesc: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 16 },
  actionRow: { flexDirection: 'row', gap: 12 },
  actionBtn: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white,
    paddingVertical: 10, paddingHorizontal: 16, borderRadius: RADIUS.full,
    borderWidth: 1, borderColor: COLORS.borderLight, ...SHADOWS.sm, shadowOpacity: 0.03
  },
  actionIcon: { marginRight: 6 },
  actionText: { fontSize: 14, fontWeight: '600', color: COLORS.primary }
});

export default HelpCenterScreen;
