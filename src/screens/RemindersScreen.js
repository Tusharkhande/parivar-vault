import React, { useMemo } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Text, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppContext } from '../store';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { formatDate } from '../utils/dateUtils';
import { getCategoryTransKey } from '../constants/templates';

const RemindersScreen = ({ navigation }) => {
  const { documents, members } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const expiringDocs = useMemo(() => {
    return documents
      .filter(doc => doc.expiryDate)
      .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
  }, [documents]);

  const renderItem = ({ item }) => {
    const member = members.find(m => m.id === item.memberId);
    const expiryTime = new Date(item.expiryDate).getTime();
    const isExpired = expiryTime < Date.now();
    const daysLeft = Math.ceil((expiryTime - Date.now()) / (1000 * 60 * 60 * 24));
    
    const catTransKey = getCategoryTransKey(item.category);
    const catTranslated = t(`documents.categories.${catTransKey}`, item.category);

    return (
      <TouchableOpacity
        style={[styles.card, SHADOWS.sm, isExpired && styles.cardExpired]}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('DocumentViewer', { documentId: item.id })}
      >
        <View style={styles.cardLeft}>
          <Icon name={isExpired ? 'alert-circle' : 'clock-outline'} size={24} color={isExpired ? COLORS.error : COLORS.saffron} />
        </View>
        <View style={styles.cardContent}>
          <Text style={[styles.cardTitle, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
          {member && <Text style={[styles.cardSub, { fontFamily }]}>{member.name} • {catTranslated}</Text>}
          <Text style={[styles.expiryLabel, { fontFamily, color: isExpired ? COLORS.error : COLORS.saffron }]}>
            {isExpired ? t('reminders.expiredDaysAgo', { days: Math.abs(daysLeft) }) : daysLeft === 0 ? t('reminders.expiresToday') : t('reminders.expiresIn', { days: daysLeft })}
          </Text>
        </View>
        <Text style={[styles.dateText, { fontFamily }]}>{formatDate(item.expiryDate)}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <View style={styles.header}>
        <Icon name="bell-ring-outline" size={22} color={COLORS.saffron} />
        <Text style={[styles.headerTitle, { fontFamily }]}>{t('reminders.title')}</Text>
      </View>
      <FlatList
        data={expiringDocs}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="check-circle-outline" size={48} color={COLORS.success} />
            <Text style={[styles.emptyText, { fontFamily }]}>{t('reminders.noReminders')}</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, paddingTop: 16, gap: 8 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.textPrimary },
  list: { paddingHorizontal: 16, paddingBottom: 100 },
  card: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.lg,
    flexDirection: 'row', alignItems: 'center', padding: 14, marginBottom: 10,
  },
  cardExpired: { borderWidth: 1, borderColor: COLORS.error + '30' },
  cardLeft: { marginRight: 12 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  cardSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  expiryLabel: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  dateText: { fontSize: 12, color: COLORS.textMuted },
  empty: { alignItems: 'center', marginTop: 80 },
  emptyText: { fontSize: 15, color: COLORS.textMuted, marginTop: 12 },
});

export default RemindersScreen;
