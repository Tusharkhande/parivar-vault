import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, Dimensions, Image, StatusBar, RefreshControl } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';

import { useAppContext } from '../store';
import { COLORS, SHADOWS, RADIUS, RELATION_COLORS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { calculateHealthScore, getQuickStats, getUrgentAlerts, getCategoryBreakdown, getRecentActivity } from '../utils/dashboardUtils';

import HealthScoreRing from '../components/dashboard/HealthScoreRing';
import QuickStatCard from '../components/dashboard/QuickStatCard';
import AlertCard from '../components/dashboard/AlertCard';
import ActivityRow from '../components/dashboard/ActivityRow';
import CategoryBar from '../components/dashboard/CategoryBar';
import QuickActionCard from '../components/dashboard/QuickActionCard';
import MemberPickerSheet from '../components/MemberPickerSheet';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48 - 12) / 2;

const getGreeting = (t) => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return t('dashboard.goodMorning');
  if (hour >= 12 && hour < 17) return t('dashboard.goodAfternoon');
  if (hour >= 17 && hour < 21) return t('dashboard.goodEvening');
  return t('dashboard.goodNight');
};

const HomeScreen = ({ navigation }) => {
  const { members, documents } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [healthScore, setHealthScore] = useState({ score: 0, valid: 0, expiring: 0, expired: 0 });
  const [stats, setStats] = useState({ totalDocs: 0, totalMembers: 0, valid: 0, expiring: 0, expired: 0, storageStr: '0 B' });
  const [alerts, setAlerts] = useState([]);
  const [activities, setActivities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [pickerVisible, setPickerVisible] = useState(false);

  const loadData = async () => {
    try {
      const scoreData = calculateHealthScore(members, documents);
      setHealthScore(scoreData);
      
      const statsData = await getQuickStats(members, documents);
      setStats(statsData);
      
      setAlerts(getUrgentAlerts(documents, members));
      setActivities(getRecentActivity());
      setCategories(getCategoryBreakdown(documents));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [members, documents])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const expiringIn30DaysCount = alerts.filter(a => a.type === 'expiring').length;

  const handleAddDocument = () => {
    if (members.length === 0) {
      navigation.navigate('MemberForm');
    } else if (members.length === 1) {
      navigation.navigate('DocumentForm', { memberId: members[0].id, editMode: false });
    } else {
      setPickerVisible(true);
    }
  };

  const getInitials = (name) => {
    return name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?';
  };

  const getMemberHealth = (memberId) => {
    const memberDocs = documents.filter(d => d.memberId === memberId);
    if (memberDocs.length === 0) return 'gray';
    
    const now = Date.now();
    const DAY_MS = 24 * 60 * 60 * 1000;
    let hasExpired = false;
    let hasExpiring = false;

    memberDocs.forEach(doc => {
      if (!doc.expiryDate) return;
      const days = (new Date(doc.expiryDate).getTime() - now) / DAY_MS;
      if (days < 0) hasExpired = true;
      else if (days <= 30) hasExpiring = true;
    });

    if (hasExpired) return 'red';
    if (hasExpiring) return 'orange';
    return 'green';
  };

  const MemberCard = ({ item }) => {
    const memberDocs = documents.filter(d => d.memberId === item.id);
    const relationColor = RELATION_COLORS[item.relation] || COLORS.indigo;
    const relationTranslated = t(`member.relations.${item.relation.toLowerCase()}`, item.relation);
    
    const healthStatus = getMemberHealth(item.id);
    const dotColor = healthStatus === 'green' ? '#16A34A' : healthStatus === 'orange' ? '#F97316' : healthStatus === 'red' ? '#DC2626' : '#9CA3AF';

    return (
      <TouchableOpacity
        style={[styles.memberCard, SHADOWS.sm]}
        activeOpacity={0.7}
        onPress={() => navigation.navigate('MemberDetail', { memberId: item.id })}
      >
        <View style={[styles.healthDot, { backgroundColor: dotColor }]} />
        
        {item.avatarPath ? (
          <View style={styles.avatarContainer}>
            <View style={[styles.avatarRing, { borderColor: relationColor }]}>
              <View style={styles.avatarImageWrap}>
                <Image source={{ uri: item.avatarPath }} style={styles.avatarImage} />
              </View>
            </View>
          </View>
        ) : (
          <LinearGradient colors={[relationColor, relationColor + 'CC']} style={styles.avatarGradient}>
            <Text style={[styles.avatarInitials, { fontFamily }]}>{getInitials(item.name)}</Text>
          </LinearGradient>
        )}
        <Text style={[styles.memberName, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
        <View style={[styles.relationPill, { backgroundColor: relationColor + '18' }]}>
          <Text style={[styles.relationText, { color: relationColor, fontFamily }]}>{relationTranslated}</Text>
        </View>
        <View style={styles.docCountBadge}>
          <Text style={[styles.docCountText, { fontFamily }]}>{memberDocs.length} docs</Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#3730A3']} />}
      >
        {/* SECTION A - GREETING HEADER */}
        <LinearGradient colors={['#4F46E5', '#3730A3']} style={[styles.header, { paddingTop: insets.top + 16 }]}>
          <View style={styles.headerTop}>
            <View>
              <Text style={[styles.greeting, { fontFamily }]}>{getGreeting(t)}</Text>
              <Text style={[styles.secureText, { fontFamily }]}>{t('dashboard.vaultSecure')}</Text>
            </View>
            <TouchableOpacity style={styles.bellBtn} onPress={() => navigation.navigate('Reminders')}>
              <Icon name="bell-outline" size={24} color={COLORS.white} />
              {expiringIn30DaysCount > 0 && (
                <View style={styles.badge}>
                  <Text style={[styles.badgeText, { fontFamily }]}>{expiringIn30DaysCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          </View>
          <View style={styles.pillRow}>
            <Text style={[styles.pillText, { fontFamily }]}>👨‍👩‍👧 {members.length}</Text>
            <Text style={styles.pillDiv}>|</Text>
            <Text style={[styles.pillText, { fontFamily }]}>📄 {documents.length}</Text>
            <Text style={styles.pillDiv}>|</Text>
            <Text style={[styles.pillText, { fontFamily }]}>⚠️ {stats.expiring + stats.expired}</Text>
          </View>
        </LinearGradient>

        <View style={styles.content}>
          {/* SECTION B - HEALTH SCORE CARD */}
          <HealthScoreRing score={healthScore.score} valid={healthScore.valid} expiring={healthScore.expiring} expired={healthScore.expired} />

          {/* SECTION C - QUICK STATS ROW */}
          <Text style={[styles.sectionTitle, { fontFamily }]}>{t('dashboard.quickStats')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statsScroll}>
            <QuickStatCard title={t('dashboard.totalDocuments')} count={stats.totalDocs} icon="folder-multiple" iconColor={COLORS.indigo} onPress={() => navigation.navigate('Vault')} />
            <QuickStatCard title={t('dashboard.validDocuments')} count={stats.valid} icon="check-decagram" iconColor="#16A34A" bgColor="#F0FDF4" onPress={() => navigation.navigate('Search', { filter: 'Valid' })} />
            <QuickStatCard title={t('home.expiringSoon')} count={stats.expiring} icon="clock-alert" iconColor="#F97316" bgColor="#FFF7ED" onPress={() => navigation.navigate('Reminders')} />
            {stats.expired > 0 && (
              <QuickStatCard title={t('dashboard.expiredDocuments')} count={stats.expired} icon="close-octagon" iconColor="#DC2626" bgColor="#FEF2F2" onPress={() => navigation.navigate('Search', { filter: 'Expired' })} />
            )}
            <QuickStatCard title={t('dashboard.storageUsed')} count={stats.storageStr} icon="database" iconColor="#0284C7" onPress={() => navigation.navigate('Settings')} />
          </ScrollView>

          {/* SECTION D - URGENT ALERTS STRIP */}
          {alerts.length > 0 && (
            <>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: COLORS.error, marginBottom: 0, fontFamily }]}>{t('dashboard.urgentAlerts')}</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Reminders')}>
                  <Text style={[styles.seeAllText, { fontFamily }]}>{t('dashboard.seeAll')}</Text>
                </TouchableOpacity>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.alertsScroll}>
                {alerts.map(alert => (
                  <AlertCard 
                    key={alert.id} 
                    type={alert.type} 
                    title={alert.title} 
                    subtitle={alert.type === 'nodocs' ? t('dashboard.noDocuments') : alert.subtitle} 
                    onPress={() => {
                      if (alert.type === 'nodocs') navigation.navigate('DocumentForm', { memberId: alert.memberId, editMode: false });
                      else navigation.navigate('DocumentViewer', { documentId: alert.docId });
                    }} 
                  />
                ))}
              </ScrollView>
            </>
          )}

          {/* SECTION E - FAMILY MEMBERS GRID */}
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { marginBottom: 0, fontFamily }]}>{t('dashboard.familyMembersSection')}</Text>
            <TouchableOpacity style={styles.addSmallBtn} onPress={() => navigation.navigate('MemberForm')}>
              <Text style={[styles.addSmallBtnText, { fontFamily }]}>{t('common.add')} +</Text>
            </TouchableOpacity>
          </View>
          
          {members.length === 0 ? (
            <View style={styles.emptyMembers}>
              <Icon name="account-group" size={48} color={COLORS.border} />
              <Text style={[styles.emptyMembersText, { fontFamily }]}>{t('home.noMembers')}</Text>
              <TouchableOpacity style={styles.addMemberBtn} onPress={() => navigation.navigate('MemberForm')}>
                <Text style={[styles.addMemberBtnText, { fontFamily }]}>{t('home.addMember')}</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.membersGrid}>
              {members.map(m => <MemberCard key={m.id} item={m} />)}
            </View>
          )}

          {/* SECTION F - RECENT ACTIVITY */}
          <Text style={[styles.sectionTitle, { fontFamily }]}>{t('dashboard.recentActivity')}</Text>
          <View style={styles.activityCard}>
            {activities.length === 0 ? (
              <Text style={[styles.emptyText, { fontFamily }]}>{t('dashboard.noActivity')}</Text>
            ) : (
              activities.slice(0, 5).map((act) => <ActivityRow key={act.id} activity={act} />)
            )}
          </View>

          {/* SECTION G - CATEGORY BREAKDOWN */}
          {categories.length > 0 && (
            <>
              <Text style={[styles.sectionTitle, { fontFamily }]}>{t('dashboard.categoryBreakdown')}</Text>
              <View style={styles.categoryCard}>
                {categories.slice(0, 6).map((cat) => (
                  <CategoryBar 
                    key={cat.category} 
                    item={cat} 
                    maxCount={categories[0]?.count || 1} 
                    onPress={() => navigation.navigate('Search', { category: cat.category })}
                  />
                ))}
                {categories.length > 6 && (
                  <Text style={[styles.moreCatText, { fontFamily }]}>{t('dashboard.moreCategories', { count: categories.length - 6 })}</Text>
                )}
              </View>
            </>
          )}

          {/* SECTION H - QUICK ACTIONS */}
          <Text style={[styles.sectionTitle, { fontFamily }]}>{t('dashboard.quickActions')}</Text>
          <View style={styles.actionsGrid}>
            <QuickActionCard title={t('dashboard.addDocument')} subtitle={t('dashboard.noDocuments')} icon="plus-circle" color={COLORS.success} onPress={handleAddDocument} />
            <QuickActionCard title={t('dashboard.searchDocuments')} subtitle={t('dashboard.findDocFast')} icon="magnify" color={COLORS.indigo} onPress={() => navigation.navigate('Search')} />
            <QuickActionCard title={t('dashboard.shareDocument')} subtitle={t('dashboard.shareWithFamily')} icon="share-variant" color={COLORS.saffron} onPress={() => navigation.navigate('Search')} />
            <QuickActionCard title={t('dashboard.backupVault')} subtitle={t('dashboard.keepDataSafe')} icon="cloud-upload" color="#0284C7" onPress={() => navigation.navigate('Settings')} />
          </View>
        </View>
      </ScrollView>

      <MemberPickerSheet 
        visible={pickerVisible} 
        members={members} 
        onClose={() => setPickerVisible(false)} 
        onSelect={(member) => {
          setPickerVisible(false);
          navigation.navigate('DocumentForm', { memberId: member.id, editMode: false });
        }} 
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { paddingHorizontal: 20, paddingBottom: 24, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 24, fontWeight: '700', color: COLORS.white },
  secureText: { fontSize: 14, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  bellBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center', alignItems: 'center' },
  badge: { position: 'absolute', top: 4, right: 4, backgroundColor: COLORS.error, minWidth: 18, height: 18, borderRadius: 9, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 4 },
  badgeText: { color: COLORS.white, fontSize: 10, fontWeight: '700' },
  pillRow: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.15)', alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, marginTop: 16, alignItems: 'center' },
  pillText: { color: COLORS.white, fontSize: 13, fontWeight: '600' },
  pillDiv: { color: 'rgba(255,255,255,0.4)', marginHorizontal: 8 },
  content: { paddingTop: 24, paddingHorizontal: 0 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 16, marginBottom: 12 },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary, marginHorizontal: 16, marginBottom: 12 },
  seeAllText: { fontSize: 13, fontWeight: '600', color: COLORS.indigo },
  statsScroll: { paddingHorizontal: 16, paddingBottom: 24 },
  alertsScroll: { paddingHorizontal: 16, paddingBottom: 24 },
  addSmallBtn: { backgroundColor: COLORS.indigo + '15', paddingHorizontal: 12, paddingVertical: 6, borderRadius: RADIUS.md },
  addSmallBtnText: { color: COLORS.indigo, fontSize: 13, fontWeight: '700' },
  membersGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, gap: 12, marginBottom: 24, justifyContent: 'space-between' },
  memberCard: { width: CARD_WIDTH, backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, alignItems: 'center' },
  healthDot: { position: 'absolute', top: 12, right: 12, width: 10, height: 10, borderRadius: 5 },
  avatarGradient: { width: 56, height: 56, borderRadius: 28, justifyContent: 'center', alignItems: 'center', marginBottom: 10 },
  avatarContainer: { marginBottom: 10 },
  avatarRing: { width: 60, height: 60, borderRadius: 30, borderWidth: 2, justifyContent: 'center', alignItems: 'center' },
  avatarImageWrap: { width: 52, height: 52, borderRadius: 26, overflow: 'hidden' },
  avatarImage: { flex: 1, backgroundColor: COLORS.indigoSoft },
  avatarInitials: { fontSize: 20, fontWeight: '700', color: COLORS.white },
  memberName: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  relationPill: { paddingHorizontal: 10, paddingVertical: 2, borderRadius: 999, marginTop: 4 },
  relationText: { fontSize: 11, fontWeight: '600' },
  docCountBadge: { marginTop: 8, backgroundColor: COLORS.bg, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  docCountText: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  emptyMembers: { marginHorizontal: 16, backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 24, alignItems: 'center', marginBottom: 24 },
  emptyMembersText: { fontSize: 15, color: COLORS.textSecondary, marginTop: 12, marginBottom: 16 },
  addMemberBtn: { backgroundColor: COLORS.indigo, paddingHorizontal: 20, paddingVertical: 10, borderRadius: RADIUS.lg },
  addMemberBtnText: { color: COLORS.white, fontWeight: '600' },
  activityCard: { marginHorizontal: 16, backgroundColor: COLORS.white, borderRadius: RADIUS.xl, paddingHorizontal: 16, paddingBottom: 12, marginBottom: 24 },
  emptyText: { textAlign: 'center', color: COLORS.textMuted, paddingVertical: 20 },
  categoryCard: { marginHorizontal: 16, backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 16, marginBottom: 24 },
  moreCatText: { textAlign: 'center', fontSize: 12, color: COLORS.textMuted, marginTop: 8 },
  actionsGrid: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 16, justifyContent: 'space-between' },
});

export default HomeScreen;
