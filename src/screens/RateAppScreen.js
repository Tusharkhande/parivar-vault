import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Linking, Alert , StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';

const RateAppScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const [rating, setRating] = useState(0);

  const handleRatePlayStore = async () => {
    try {
      const url = 'market://details?id=com.parivarvault';
      const webUrl = 'https://play.google.com/store/apps/details?id=com.parivarvault';
      
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        const canOpenWeb = await Linking.canOpenURL(webUrl);
        if (canOpenWeb) {
          await Linking.openURL(webUrl);
        } else {
          Alert.alert(t('common.error', 'Error'), t('rateApp.unavailable', 'Play Store link is currently unavailable.'));
        }
      }
    } catch (e) {
      Alert.alert(t('common.error', 'Error'), t('rateApp.unavailable', 'Play Store link is currently unavailable.'));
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
        <Text style={[styles.appBarTitle, { fontFamily }]}>{t('rateApp.title', 'Rate ParivarVault')}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.card}>
          <View style={styles.iconWrap}>
            <Icon name="star-face" size={64} color={COLORS.primary} />
          </View>
          <Text style={[styles.enjoyingText, { fontFamily }]}>{t('rateApp.enjoying', 'Enjoying ParivarVault?')}</Text>
          <Text style={[styles.descText, { fontFamily }]}>{t('rateApp.desc', "We'd love to hear what you think. Your feedback helps us improve the app.")}</Text>
          
          <View style={styles.starsContainer}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity key={star} onPress={() => setRating(star)} style={styles.starBtn}>
                <Icon name={star <= rating ? "star" : "star-outline"} size={44} color={star <= rating ? COLORS.primary : COLORS.borderLight} />
              </TouchableOpacity>
            ))}
          </View>
          
          <Text style={[styles.shareExpText, { fontFamily }]}>{t('rateApp.shareExp', "If you'd like to share your experience, you can leave a review on Google Play.")}</Text>
          
          <TouchableOpacity style={styles.submitBtn} onPress={handleRatePlayStore}>
            <Icon name="google-play" size={20} color={COLORS.white} style={styles.submitIcon} />
            <Text style={[styles.submitBtnText, { fontFamily }]}>{t('rateApp.ratePlayStore', 'Rate on Google Play')}</Text>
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
  
  card: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.xl, borderWidth: 1, borderColor: COLORS.borderLight,
    padding: 32, alignItems: 'center', ...SHADOWS.sm, shadowOpacity: 0.03, marginTop: 16
  },
  iconWrap: { width: 100, height: 100, borderRadius: RADIUS.full, backgroundColor: COLORS.primary + '15', justifyContent: 'center', alignItems: 'center', marginBottom: 24 },
  enjoyingText: { fontSize: 22, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 12, textAlign: 'center' },
  descText: { fontSize: 15, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 22, marginBottom: 32 },
  
  starsContainer: { flexDirection: 'row', gap: 8, marginBottom: 32 },
  starBtn: { padding: 4 },
  
  shareExpText: { fontSize: 14, color: COLORS.textMuted, textAlign: 'center', lineHeight: 20, marginBottom: 24, paddingHorizontal: 16 },
  
  submitBtn: {
    flexDirection: 'row', backgroundColor: COLORS.primary, paddingVertical: 14, paddingHorizontal: 24, borderRadius: RADIUS.full,
    alignItems: 'center', ...SHADOWS.md, shadowOpacity: 0.15, width: '100%', justifyContent: 'center'
  },
  submitIcon: { marginRight: 8 },
  submitBtnText: { color: COLORS.white, fontSize: 16, fontWeight: '600' }
});

export default RateAppScreen;
