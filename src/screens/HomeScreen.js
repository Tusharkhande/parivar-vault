import React, { useState, useCallback } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, Dimensions, Image, StatusBar, RefreshControl, Pressable } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';

import { useAppContext } from '../store';
import { COLORS, RELATION_COLORS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { getQuickStats, getUrgentAlerts, getCategoryBreakdown, getRecentActivity, getRecentDocuments } from '../utils/dashboardUtils';

import ActivityRow from '../components/dashboard/ActivityRow';
import MemberPickerSheet from '../components/MemberPickerSheet';

const { width } = Dimensions.get('window');

const getGreeting = (t) => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return t('dashboard.goodMorning');
  if (hour >= 12 && hour < 17) return t('dashboard.goodAfternoon');
  if (hour >= 17 && hour < 21) return t('dashboard.goodEvening');
  return t('dashboard.goodNight');
};

const getInitials = (name) => name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?';

const HomeScreen = ({ navigation }) => {
  const isFocused = useIsFocused();
  const { members, documents } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  
  const [stats, setStats] = useState({ totalDocs: 0, totalMembers: 0, valid: 0, expiring: 0, expired: 0, storageStr: '0 B' });
  const [alerts, setAlerts] = useState([]);
  const [activities, setActivities] = useState([]);
  const [recentDocs, setRecentDocs] = useState([]);
  const [pickerVisible, setPickerVisible] = useState(false);

  const loadData = async () => {
    try {
      const statsData = await getQuickStats(members, documents);
      setStats(statsData);
      setAlerts(getUrgentAlerts(documents, members));
      setActivities(getRecentActivity());
      setRecentDocs(getRecentDocuments(documents));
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

  const handleAddDocument = () => {
    if (members.length === 1) {
      navigation.navigate('DocumentForm', { memberId: members[0].id, editMode: false });
    } else {
      setPickerVisible(true);
    }
  };

  // Sub-components
  const ActionBtn = ({ label, icon, onPress, isPrimary }) => {
    const bgTint = isPrimary ? COLORS.saffron : 'transparent';
    const iconColor = isPrimary ? COLORS.white : COLORS.primary;
    const labelColor = isPrimary ? COLORS.white : COLORS.primary;
    const borderStyle = isPrimary ? { borderWidth: 0 } : { borderWidth: 1, borderColor: 'rgba(0,0,0,0.1)' };

    return (
      <Pressable 
        style={({ pressed }) => [styles.actionBtn, { backgroundColor: bgTint, transform: [{ scale: pressed ? 0.97 : 1 }] }, borderStyle]} 
        onPress={onPress}
      >
        <Icon name={icon} size={20} color={iconColor} />
        <Text style={[styles.actionLabel, { fontFamily, color: labelColor }]} numberOfLines={1}>{label}</Text>
      </Pressable>
    );
  };

  const RecentDocRow = ({ doc }) => {
    const member = members.find(m => m.id === doc.memberId);
    let timeStr = '';
    try { timeStr = formatDistanceToNow(doc.updatedAt || doc.createdAt, { addSuffix: true }); } catch (e) {}
    
    return (
      <Pressable 
        style={({ pressed }) => [styles.recentDocRow, { backgroundColor: pressed ? 'rgba(0,0,0,0.02)' : COLORS.white }]} 
        onPress={() => navigation.navigate('DocumentViewer', { documentId: doc.id })}
      >
        <View style={styles.recentDocIcon}>
          <Icon name="file-document-outline" size={24} color={COLORS.primary} />
        </View>
        <View style={styles.recentDocInfo}>
          <Text style={[styles.recentDocName, { fontFamily }]} numberOfLines={1}>{doc.name}</Text>
          <Text style={[styles.recentDocMeta, { fontFamily }]}>{member ? member.name : 'Unknown'} • {timeStr}</Text>
        </View>
        <Icon name="chevron-right" size={20} color={COLORS.textMuted} />
      </Pressable>
    );
  };

  const StatCell = ({ label, value, icon, isAlert }) => (
    <View style={styles.statCell}>
      <Icon name={icon} size={20} color={isAlert ? COLORS.saffron : COLORS.textSecondary} style={styles.statCellIcon} />
      <Text style={[styles.statCellValue, { fontFamily, color: isAlert ? COLORS.saffron : COLORS.textPrimary }]} numberOfLines={1}>{value}</Text>
      <Text style={[styles.statCellLabel, { fontFamily }]} numberOfLines={1}>{label}</Text>
    </View>
  );

  const AvatarChip = ({ item }) => {
    const relationColor = RELATION_COLORS[item.relation] || COLORS.primary;
    const memberDocs = documents.filter(d => d.memberId === item.id);
    return (
      <Pressable 
        style={({ pressed }) => [styles.avatarChip, { transform: [{ scale: pressed ? 0.97 : 1 }] }]} 
        onPress={() => navigation.navigate('MemberDetail', { memberId: item.id })}
      >
        {item.avatarPath ? (
          <Image source={{ uri: item.avatarPath }} style={styles.avatarImageSmall} />
        ) : (
          <View style={[styles.avatarInitialsWrap, { backgroundColor: relationColor + '15' }]}>
            <Text style={[styles.avatarInitialsSmall, { color: relationColor, fontFamily }]}>{getInitials(item.name)}</Text>
          </View>
        )}
        <View style={styles.avatarChipText}>
          <Text style={[styles.avatarChipName, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
          <Text style={[styles.avatarChipCount, { fontFamily }]}>{memberDocs.length} docs</Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: '#111827' }} /> 
      {isFocused && <StatusBar barStyle="light-content" backgroundColor="#111827" translucent={false} />}
      
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 60 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.saffron]} />}
      >
        {/* 1. HERO HEADER */}
        <View style={styles.headerWrapper}>
          <LinearGradient 
            colors={['#111827', '#1E3A8A']} 
            style={styles.heroHeader}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
          >
            {/* Subtle background texture */}
            <Icon name="shield-half-full" size={200} color="rgba(255,255,255,0.04)" style={{ position: 'absolute', right: -50, top: -40, transform: [{ rotate: '15deg' }] }} />
            
            <View style={styles.heroTop}>
              <View>
                <Text style={[styles.greeting, { fontFamily }]}>{getGreeting(t)}</Text>
                <View style={styles.vaultStatusRow}>
                  <Icon name="shield-check" size={16} color="rgba(255,255,255,0.8)" />
                  <Text style={[styles.vaultStatus, { fontFamily }]}>Your family's vault is secure</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => navigation.navigate('Reminders')} style={styles.bellBtn} activeOpacity={0.6}>
                <Icon name="bell-outline" size={24} color={COLORS.white} />
                {alerts.filter(a => a.type === 'expiring').length > 0 && <View style={styles.badge} />}
              </TouchableOpacity>
            </View>
          </LinearGradient>
          
          {/* FLOATING SEARCH BAR */}
          <View style={styles.searchBarWrapper}>
            <TouchableOpacity style={styles.searchBar} onPress={() => navigation.navigate('Search')} activeOpacity={0.9}>
              <Icon name="magnify" size={24} color={COLORS.textSecondary} />
              <Text style={[styles.searchText, { fontFamily }]}>{t('search.placeholder', 'Search documents...')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.mainContent}>
          
          {/* DASHBOARD STATUS CARD */}
          {alerts.length > 0 && (
            <View style={[styles.section, styles.statusSection]}>
              {(() => {
                const hasError = alerts.some(a => a.type === 'expired' || a.type === 'nodocs');
                const statusState = hasError ? 'error' : 'warning';
                
                let config = {};
                if (statusState === 'error') {
                  config = {
                    cardStyle: styles.statusCardError,
                    iconWrapStyle: styles.statusIconWrapError,
                    icon: 'alert-circle',
                    iconColor: '#DC2626',
                    title: t('dashboard.statusWarningTitle', { count: alerts.length }, `${alerts.length} actions pending`),
                    subtitle: t('dashboard.statusWarningSub', 'Tap to review reminders'),
                  };
                } else {
                  config = {
                    cardStyle: styles.statusCardWarning,
                    iconWrapStyle: styles.statusIconWrapWarning,
                    icon: 'alert',
                    iconColor: '#D97706',
                    title: t('dashboard.statusWarningTitle', { count: alerts.length }, `${alerts.length} actions pending`),
                    subtitle: t('dashboard.statusWarningSub', 'Tap to review reminders'),
                  };
                }
                
                return (
                  <TouchableOpacity 
                    activeOpacity={0.8}
                    style={[styles.statusCard, config.cardStyle]}
                    onPress={() => navigation.navigate('Reminders')}
                  >
                    <View style={[styles.statusIconWrap, config.iconWrapStyle]}>
                      <Icon name={config.icon} size={20} color={config.iconColor} />
                    </View>
                    <View style={styles.statusContent}>
                      <Text style={[styles.statusTitle, { fontFamily, color: COLORS.textPrimary }]}>
                        {config.title}
                      </Text>
                      <Text style={[styles.statusSubtitle, { fontFamily }]}>
                        {config.subtitle}
                      </Text>
                    </View>
                    <Icon name="chevron-right" size={20} color={COLORS.textMuted} style={styles.statusChevron} />
                  </TouchableOpacity>
                );
              })()}
            </View>
          )}

          {/* 2. QUICK ACTIONS (COMPACT CHIPS) */}
          <View style={[styles.section, styles.actionsSection]}>
            <View style={styles.actionsGrid}>
              <ActionBtn label={t('home.addDocument', 'Add Document')} icon="plus" onPress={handleAddDocument} isPrimary={true} />
              <ActionBtn label={t('member.addTitle', 'Add Member')} icon="account-plus" onPress={() => navigation.navigate('MemberForm')} isPrimary={false} />
            </View>
          </View>

          {/* 3. VAULT OVERVIEW */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { fontFamily }]}>{t('dashboard.overview', 'Overview')}</Text>
            </View>
            <View style={styles.overviewGrid}>
              <View style={styles.overviewRow}>
                <StatCell label={t('dashboard.totalDocuments')} value={stats.totalDocs} icon="file-document-multiple-outline" />
                <StatCell label={t('dashboard.familyMembersSection')} value={stats.totalMembers} icon="account-group-outline" />
              </View>
              <View style={styles.overviewRow}>
                <StatCell label={t('home.expiringSoon')} value={stats.expiring} icon="clock-alert-outline" isAlert={stats.expiring > 0} />
                <StatCell label={t('dashboard.storageUsed')} value={stats.storageStr} icon="database-outline" />
              </View>
            </View>
          </View>

          {/* 4. FAMILY MEMBERS */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { fontFamily, marginBottom: 0 }]}>{t('dashboard.familyMembersSection')}</Text>
              <TouchableOpacity onPress={() => navigation.navigate('Members')} activeOpacity={0.6}>
                <Text style={[styles.viewAllText, { fontFamily }]}>{t('common.viewAll', 'View All')}</Text>
              </TouchableOpacity>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.familyScroll}>
              {members.length === 0 ? (
                <Text style={[styles.emptyText, { fontFamily }]}>{t('home.noMembers')}</Text>
              ) : (
                [...members]
                  .sort((a, b) => {
                    if (a.relation === 'Self') return -1;
                    if (b.relation === 'Self') return 1;
                    return 0;
                  })
                  .map(m => <AvatarChip key={m.id} item={m} />)
              )}
            </ScrollView>
          </View>

          {/* 5. RECENT DOCUMENTS (ABOVE ACTIVITY) */}
          {recentDocs.length > 0 && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { fontFamily }]}>{t('home.recentDocuments', 'Recent Documents')}</Text>
              </View>
              <View style={styles.recentDocsContainer}>
                {recentDocs.map((doc, index) => (
                  <View key={doc.id}>
                    <RecentDocRow doc={doc} />
                    {index < recentDocs.length - 1 && <View style={styles.dividerLight} />}
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* 6. RECENT ACTIVITY (LIGHTWEIGHT FEED) */}
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { fontFamily }]}>{t('dashboard.recentActivity')}</Text>
            </View>
            <View style={styles.timelineContainer}>
              {activities.length === 0 ? (
                <Text style={[styles.emptyText, { fontFamily, paddingHorizontal: 24 }]}>{t('dashboard.noActivity')}</Text>
              ) : (
                activities.slice(0, 5).map((act, idx) => (
                  <View key={act.id}>
                    <ActivityRow activity={act} />
                    {idx < activities.slice(0, 5).length - 1 && <View style={styles.feedDivider} />}
                  </View>
                ))
              )}
            </View>
          </View>

        </View>
      </ScrollView>

      <MemberPickerSheet 
        visible={pickerVisible} members={members} 
        onClose={() => setPickerVisible(false)} 
        onSelect={(member) => { setPickerVisible(false); navigation.navigate('DocumentForm', { memberId: member.id, editMode: false }); }} 
        onAddMember={() => { setPickerVisible(false); navigation.navigate('MemberForm'); }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  
  // Hero Header & Floating Search
  headerWrapper: { position: 'relative', marginBottom: 36 },
  heroHeader: { paddingHorizontal: 24, paddingTop: 32, paddingBottom: 68 }, // Increased bottom padding
  heroTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 34, fontWeight: '700', color: COLORS.white, letterSpacing: -0.5, marginBottom: 4 }, // 34 Bold
  vaultStatusRow: { flexDirection: 'row', alignItems: 'center' },
  vaultStatus: { fontSize: 14, color: 'rgba(255,255,255,0.9)', fontWeight: '500', marginLeft: 6 },
  bellBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.1)', justifyContent: 'center', alignItems: 'center' },
  badge: { position: 'absolute', top: 12, right: 12, width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.saffron, borderWidth: 2, borderColor: '#1E3A8A' },
  
  searchBarWrapper: { position: 'absolute', bottom: -28, left: 24, right: 24, zIndex: 10 },
  searchBar: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: 24, paddingHorizontal: 20, height: 56, shadowColor: '#000', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.04, shadowRadius: 16, elevation: 4 }, // Softer shadow, better floating
  searchText: { marginLeft: 12, fontSize: 16, color: COLORS.textMuted, fontWeight: '400' }, // Better placeholder typography
  
  // Layout & Typography
  mainContent: { paddingTop: 16 },
  section: { marginBottom: 36 },
  actionsSection: { marginBottom: 24, marginTop: 4 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 24, marginBottom: 12 },
  sectionTitle: { fontSize: 20, fontWeight: '600', color: COLORS.textPrimary, letterSpacing: -0.3 }, // 20 SemiBold
  viewAllText: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  
  // Quick Actions Grid (Material 3 Chips)
  actionsGrid: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 24, gap: 12 },
  actionBtn: { flex: 1, height: 52, borderRadius: 26, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  actionLabel: { fontSize: 15, fontWeight: '600', marginLeft: 8 },

  // Vault Overview
  overviewGrid: { paddingHorizontal: 24, gap: 12 },
  overviewRow: { flexDirection: 'row', gap: 12 },
  statCell: { flex: 1, backgroundColor: COLORS.white, borderRadius: 16, padding: 14, borderWidth: 1, borderColor: 'rgba(0,0,0,0.04)' },
  statCellIcon: { marginBottom: 8, opacity: 0.8 },
  statCellValue: { fontSize: 28, fontWeight: '700', letterSpacing: -1, marginBottom: 2 },
  statCellLabel: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '500' },

  // Family Avatars
  familyScroll: { paddingHorizontal: 24, gap: 12 }, // Better spacing
  avatarChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, padding: 10, paddingRight: 20, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(0,0,0,0.04)' }, // Reduced chip padding
  avatarImageSmall: { width: 48, height: 48, borderRadius: 24, backgroundColor: COLORS.bg }, // Slightly larger avatar
  avatarInitialsWrap: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  avatarInitialsSmall: { fontSize: 18, fontWeight: '700' },
  avatarChipText: { marginLeft: 14 },
  avatarChipName: { fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, letterSpacing: -0.2, marginBottom: 2 }, // Bold member names
  avatarChipCount: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '400' },
  
  // Recent Docs
  recentDocsContainer: { marginHorizontal: 24, backgroundColor: COLORS.white, borderRadius: 18, borderWidth: 1, borderColor: 'rgba(0,0,0,0.04)', overflow: 'hidden' },
  recentDocRow: { flexDirection: 'row', alignItems: 'center', padding: 16 },
  recentDocIcon: { width: 44, height: 44, borderRadius: 12, backgroundColor: COLORS.primary + '08', justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  recentDocInfo: { flex: 1, marginRight: 16 },
  recentDocName: { fontSize: 16, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 4, letterSpacing: -0.2 },
  recentDocMeta: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '400' },
  dividerLight: { height: 1, backgroundColor: 'rgba(0,0,0,0.03)', marginLeft: 76 },
  
  // Timeline Activity (Lightweight Feed)
  timelineContainer: { marginHorizontal: 24 }, // Removed heavy border/background
  feedDivider: { height: 1, backgroundColor: 'rgba(0,0,0,0.03)', marginVertical: 4 }, // Lighter dividers
  
  // Misc
  emptyText: { color: COLORS.textMuted, fontSize: 14, fontWeight: '400' },
  
  // Dashboard Status Card
  statusSection: { paddingHorizontal: 24, marginBottom: 32 },
  statusCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16, borderWidth: 1 },
  statusCardError: { backgroundColor: 'rgba(220, 38, 38, 0.06)', borderColor: 'rgba(220, 38, 38, 0.12)' },
  statusCardWarning: { backgroundColor: 'rgba(217, 119, 6, 0.06)', borderColor: 'rgba(217, 119, 6, 0.12)' },
  statusIconWrap: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 16 },
  statusIconWrapError: { backgroundColor: 'rgba(220, 38, 38, 0.12)' },
  statusIconWrapWarning: { backgroundColor: 'rgba(217, 119, 6, 0.12)' },
  statusContent: { flex: 1 },
  statusTitle: { fontSize: 15, fontWeight: '700', marginBottom: 2, letterSpacing: -0.2 },
  statusSubtitle: { fontSize: 13, color: COLORS.textMuted, fontWeight: '400' },
  statusChevron: { marginLeft: 12, opacity: 0.6 },
});

export default HomeScreen;
