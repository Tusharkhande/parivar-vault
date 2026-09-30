import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform, ScrollView, Linking, Alert , StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';
import { supportConfig } from '../config/support';

const FEEDBACK_TYPES = ['typeSuggestion', 'typeBug', 'typeGeneral'];

const SendFeedbackScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  
  const [selectedType, setSelectedType] = useState(FEEDBACK_TYPES[0]);
  const [feedbackText, setFeedbackText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async () => {
    if (!feedbackText.trim()) {
      setErrorMsg(t('sendFeedback.emptyError', 'Feedback cannot be empty.'));
      return;
    }
    setErrorMsg('');

    if (!supportConfig.email) {
      Alert.alert(
        t('contactSupport.notConfigured', 'Not Configured'),
        t('contactSupport.notConfigured', 'Support email is not currently configured.')
      );
      return;
    }
    
    const subject = `ParivarVault Feedback - ${selectedType.replace('type', '')}`;
    const body = feedbackText;
    const mailtoUrl = `mailto:${supportConfig.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    
    try {
      await Linking.openURL(mailtoUrl);
      setFeedbackText('');
    } catch (error) {
      Alert.alert(t('common.error', 'Error'), t('sendFeedback.emailError', 'Could not open email app.'));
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
        <Text style={[styles.appBarTitle, { fontFamily }]}>{t('sendFeedback.title', 'Send Feedback')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <Text style={[styles.introText, { fontFamily }]}>{t('sendFeedback.intro', 'Help us improve ParivarVault. Tell us what you think.')}</Text>
          
          <Text style={[styles.label, { fontFamily }]}>{t('sendFeedback.feedbackType', 'Feedback Type')}</Text>
          <View style={styles.typeContainer}>
            {FEEDBACK_TYPES.map((type) => (
              <TouchableOpacity
                key={type}
                style={[styles.typeBtn, selectedType === type && styles.typeBtnActive]}
                onPress={() => setSelectedType(type)}
              >
                <Text style={[styles.typeBtnText, { fontFamily }, selectedType === type && styles.typeBtnTextActive]}>
                  {t(`sendFeedback.${type}`, type === 'typeSuggestion' ? 'Suggestion' : type === 'typeBug' ? 'Bug Report' : 'General Feedback')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.label, { fontFamily }]}>{t('sendFeedback.yourFeedback', 'Your Feedback')}</Text>
          <View style={[styles.inputContainer, errorMsg ? styles.inputError : null]}>
            <TextInput
              style={[styles.input, { fontFamily }]}
              multiline
              numberOfLines={6}
              textAlignVertical="top"
              placeholder={t('sendFeedback.placeholder', "Tell us what you'd like us to know...")}
              placeholderTextColor={COLORS.textMuted}
              value={feedbackText}
              onChangeText={(text) => { setFeedbackText(text); setErrorMsg(''); }}
            />
          </View>
          {!!errorMsg && <Text style={[styles.errorText, { fontFamily }]}>{errorMsg}</Text>}

          <TouchableOpacity style={styles.submitBtn} onPress={handleSubmit}>
            <Text style={[styles.submitBtnText, { fontFamily }]}>{t('sendFeedback.send', 'Send Feedback')}</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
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
  
  label: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 8, marginLeft: 4, letterSpacing: 0.5 },
  
  typeContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  typeBtn: {
    paddingVertical: 10, paddingHorizontal: 16, borderRadius: RADIUS.full,
    backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.borderLight,
  },
  typeBtnActive: { backgroundColor: COLORS.primary + '15', borderColor: COLORS.primary },
  typeBtnText: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '500' },
  typeBtnTextActive: { color: COLORS.primary, fontWeight: '600' },
  
  inputContainer: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.borderLight,
    padding: 4, marginBottom: 8, ...SHADOWS.sm, shadowOpacity: 0.03,
  },
  inputError: { borderColor: COLORS.error },
  input: { padding: 12, fontSize: 15, color: COLORS.textPrimary, minHeight: 120 },
  errorText: { color: COLORS.error, fontSize: 13, marginLeft: 4, marginBottom: 16 },
  
  submitBtn: {
    backgroundColor: COLORS.primary, paddingVertical: 14, borderRadius: RADIUS.full,
    alignItems: 'center', marginTop: 24, ...SHADOWS.md, shadowOpacity: 0.15,
  },
  submitBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '600' }
});

export default SendFeedbackScreen;
