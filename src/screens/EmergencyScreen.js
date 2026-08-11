import React, { useState, useMemo } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Text, StatusBar } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useAppContext } from '../store';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS, GRADIENTS } from '../constants/theme';
import { handleDirectShare } from '../utils/shareUtils';
import { getCategoryTransKey } from '../constants/templates';

const EmergencyScreen = ({ navigation }) => {
  const { documents, members, lockApp, suspendLock, resumeLock } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const emergencyDocs = useMemo(() => {
    return documents.filter(doc => doc.isEmergencyDoc);
  }, [documents]);

  const renderItem = React.useCallback(({ item }) => {
    const member = members.find(m => m.id === item.memberId);
    const catColor = CATEGORY_COLORS[item.category] || COLORS.indigo;
    
    const catTransKey = getCategoryTransKey(item.category);
    const catTranslated = t(`documents.categories.${catTransKey}`, item.category);

    return (
      <TouchableOpacity
        style={[styles.card, SHADOWS.sm]}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('DocumentViewer', { documentId: item.id })}
      >
        <View style={[styles.cardBorder, { backgroundColor: catColor }]} />
        <View style={styles.cardContent}>
          <Text style={[styles.cardTitle, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
          <View style={styles.cardMeta}>
            <View style={[styles.badge, { backgroundColor: catColor + '15' }]}>
              <Text style={[styles.badgeText, { color: catColor, fontFamily }]}>{catTranslated}</Text>
            </View>
          </View>
          {member && <Text style={[styles.cardSub, { fontFamily }]}>{member.name}</Text>}
        </View>
        <TouchableOpacity style={{ padding: 14, justifyContent: 'center' }} onPress={async () => {
          suspendLock();
          await handleDirectShare(item, member ? member.name : 'Member');
          setTimeout(() => resumeLock(), 500);
        }}>
          <Icon name="share-variant" size={24} color={COLORS.error} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  }, [members, navigation, t, fontFamily, suspendLock, resumeLock]);

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.error }} />
      <StatusBar barStyle="light-content" backgroundColor={COLORS.error} translucent={false} />
      <LinearGradient colors={GRADIENTS.emergency} style={[styles.header, { paddingTop: 16 }]}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Icon name="alert-decagram" size={24} color={COLORS.white} />
            <Text style={[styles.headerTitle, { fontFamily }]}>{t('emergency.title')}</Text>
          </View>
          <TouchableOpacity style={styles.exitBtn} onPress={lockApp}>
            <Text style={[styles.exitText, { fontFamily }]}>{t('common.close')}</Text>
          </TouchableOpacity>
        </View>
        <Text style={[styles.headerSub, { fontFamily }]}>{t('emergency.subtitle')}</Text>
      </LinearGradient>

      <FlatList
        data={emergencyDocs}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        initialNumToRender={10}
        maxToRenderPerBatch={10}
        windowSize={5}
        removeClippedSubviews={true}
        updateCellsBatchingPeriod={50}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="file-lock-outline" size={48} color={COLORS.textMuted} />
            <Text style={[styles.emptyText, { fontFamily }]}>{t('emergency.noDocs')}</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingBottom: 16, paddingHorizontal: 20 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: { fontSize: 20, fontWeight: '700', color: COLORS.white },
  headerSub: { fontSize: 13, color: 'rgba(255,255,255,0.7)', marginTop: 4 },
  exitBtn: { backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999 },
  exitText: { fontSize: 14, fontWeight: '600', color: COLORS.white },
  list: { padding: 16 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, flexDirection: 'row', marginBottom: 10, overflow: 'hidden' },
  cardBorder: { width: 4 },
  cardContent: { flex: 1, padding: 14 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  cardMeta: { flexDirection: 'row', marginTop: 6, gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  cardSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 15, color: COLORS.textMuted, marginTop: 12 },
});

export default EmergencyScreen;
