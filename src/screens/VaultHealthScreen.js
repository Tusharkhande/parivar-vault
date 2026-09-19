import React, { useState, useMemo, useCallback } from 'react';
import { View, StyleSheet, ScrollView, Text, TouchableOpacity, StatusBar } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../store';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { computeVaultHealth, computeMemberHealth } from '../utils/healthUtils';
import MemberAvatar from '../components/ui/MemberAvatar';
import EmptyState from '../components/ui/EmptyState';
import RecommendationManagerSheet from '../components/RecommendationManagerSheet';

const FilterChip = ({ label, active, onPress, fontFamily }) => (
  <TouchableOpacity 
    style={[styles.filterChip, active && styles.filterChipActive]} 
    onPress={onPress}
    activeOpacity={0.7}
  >
    <Text style={[styles.filterChipText, { fontFamily }, active && styles.filterChipTextActive]}>
      {label}
    </Text>
  </TouchableOpacity>
);

const MemberHealthCard = ({ memberHealth, t, fontFamily, navigation, onManageRecommendations }) => {
  const [expanded, setExpanded] = useState(false);
  const { member, completionPercentage, missingCategories, expiringDocs, recommendations, status } = memberHealth;
  
  const hasIssues = missingCategories.length > 0 || expiringDocs.length > 0;
  
  return (
    <View style={styles.memberCard}>
      <TouchableOpacity 
        style={styles.memberCardHeader} 
        onPress={() => setExpanded(!expanded)}
        activeOpacity={0.7}
      >
        <MemberAvatar member={member} size={48} />
        <View style={styles.memberCardInfo}>
          <Text style={[styles.memberName, { fontFamily }]} numberOfLines={1}>{member.name}</Text>
          <View style={styles.memberCardMetaRow}>
            <View style={[styles.statusBadge, status === 'complete' ? styles.statusComplete : styles.statusAttention]}>
              <Text style={[styles.statusBadgeText, { fontFamily }, status === 'complete' ? styles.statusCompleteText : styles.statusAttentionText]}>
                {completionPercentage}%
              </Text>
            </View>
            {missingCategories.length > 0 && (
              <Text style={[styles.metaText, { fontFamily, color: COLORS.error }]}>
                • {t('health.missingCount', { count: missingCategories.length }, `${missingCategories.length} Missing`)}
              </Text>
            )}
            {expiringDocs.length > 0 && (
              <Text style={[styles.metaText, { fontFamily, color: COLORS.warning }]}>
                • {t('health.expiringCount', { count: expiringDocs.length }, `${expiringDocs.length} Expiring`)}
              </Text>
            )}
            {status === 'complete' && (
              <Text style={[styles.metaText, { fontFamily, color: COLORS.success }]}>
                • {t('health.complete', 'Complete')}
              </Text>
            )}
          </View>
        </View>
        <Icon name={expanded ? "chevron-up" : "chevron-down"} size={24} color={COLORS.textMuted} />
      </TouchableOpacity>
      
      {expanded && (
        <View style={styles.memberCardContent}>
          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressBarBg}>
              <View 
                style={[
                  styles.progressBarFill, 
                  { 
                    width: `${completionPercentage}%`,
                    backgroundColor: completionPercentage === 100 ? COLORS.success : COLORS.primary 
                  }
                ]} 
              />
            </View>
          </View>
          
          {recommendations.length > 0 ? (
            <View style={styles.recommendationsList}>
              <Text style={[styles.sectionTitle, { fontFamily, marginBottom: 8 }]}>
                {t('health.recommendationsTitle', 'Recommendations')}
              </Text>
              {recommendations.map((rec, index) => (
                <View key={index} style={styles.recommendationRow}>
                  <Icon 
                    name={rec.type === 'missing' ? 'file-hidden' : 'clock-alert-outline'} 
                    size={20} 
                    color={rec.type === 'missing' ? COLORS.error : COLORS.warning} 
                  />
                  <Text style={[styles.recommendationText, { fontFamily }]}>
                    {rec.text}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.noIssuesContainer}>
              <Icon name="check-decagram" size={24} color={COLORS.success} />
              <Text style={[styles.noIssuesText, { fontFamily }]}>
                {t('health.perfectScore', 'Your vault is perfectly healthy!')}
              </Text>
            </View>
          )}
          
          <View style={styles.actionButtonsRow}>
            <TouchableOpacity 
              style={[styles.actionBtn, styles.actionBtnOutline]}
              onPress={() => navigation.navigate('MemberDetail', { memberId: member.id })}
            >
              <Text style={[styles.actionBtnOutlineText, { fontFamily }]}>
                {t('common.view', 'View')} Profile
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.actionBtn, styles.actionBtnPrimary]}
              onPress={() => onManageRecommendations(member)}
            >
              <Text style={[styles.actionBtnPrimaryText, { fontFamily }]}>
                {t('health.manageRecommendations', 'Manage Recommendations')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const VaultHealthScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();
  const { members, documents, saveMembers } = useAppContext();
  
  const [filter, setFilter] = useState('All'); // 'All', 'Needs Attention', 'Complete', 'Expiring', 'Missing'
  const [manageMember, setManageMember] = useState(null);

  const handleSaveOverrides = (overrides) => {
    if (!manageMember) return;
    
    const updatedMembers = members.map(m => {
      if (m.id === manageMember.id) {
        return { ...m, healthOverrides: overrides };
      }
      return m;
    });
    
    saveMembers(updatedMembers);
  };

  const healthData = useMemo(() => {
    return computeVaultHealth(members, documents, t);
  }, [members, documents, t]);

  const filteredMembers = useMemo(() => {
    if (!healthData) return [];
    
    return healthData.memberHealths.filter(mh => {
      switch (filter) {
        case 'Needs Attention':
          return mh.status === 'attention';
        case 'Complete':
          return mh.status === 'complete';
        case 'Expiring':
          return mh.expiringDocs.length > 0;
        case 'Missing':
          return mh.missingCategories.length > 0;
        default:
          return true;
      }
    });
  }, [healthData, filter]);

  if (!healthData) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <EmptyState
          icon="shield-alert-outline"
          title={t('health.title', 'Vault Health')}
          subtitle={t('picker.noMembers', 'No family members yet')}
          actionText={t('picker.addBtn', 'Add Member')}
          onAction={() => navigation.navigate('MemberForm')}
        />
      </View>
    );
  }

  const { overallScore, totalMissing, totalExpiring } = healthData;

  const scoreColor = overallScore >= 80 ? COLORS.success : overallScore >= 50 ? COLORS.warning : COLORS.error;
  const scoreBgColor = overallScore >= 80 ? COLORS.success + '15' : overallScore >= 50 ? COLORS.warning + '15' : COLORS.error + '15';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bg} />
      
      <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerTitleContainer}>
          <Text style={[styles.headerTitle, { fontFamily }]}>{t('health.title', 'Vault Health')}</Text>
          <Text style={[styles.headerSubtitle, { fontFamily }]}>{t('health.subtitle', 'Family document completeness')}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Overall Score Card */}
        <View style={styles.scoreCard}>
          <View style={styles.scoreHeader}>
            <View style={[styles.scoreCircle, { backgroundColor: scoreBgColor, borderColor: scoreColor }]}>
              <Text style={[styles.scoreValue, { fontFamily, color: scoreColor }]}>{overallScore}%</Text>
            </View>
            <View style={styles.scoreInfo}>
              <Text style={[styles.scoreTitle, { fontFamily }]}>{t('health.completion', { percent: overallScore }, `${overallScore}% Complete`)}</Text>
              <Text style={[styles.scoreSubtitle, { fontFamily }]}>{t('health.totalDocs', { count: documents.length }, `${documents.length} Documents`)}</Text>
            </View>
          </View>
          
          <View style={styles.metricsRow}>
            <View style={styles.metricItem}>
              <View style={[styles.metricIconContainer, { backgroundColor: COLORS.error + '15' }]}>
                <Icon name="file-hidden" size={20} color={COLORS.error} />
              </View>
              <View>
                <Text style={[styles.metricValue, { fontFamily }]}>{totalMissing}</Text>
                <Text style={[styles.metricLabel, { fontFamily }]}>{t('health.missingDocs', 'Missing Documents')}</Text>
              </View>
            </View>
            <View style={styles.metricItem}>
              <View style={[styles.metricIconContainer, { backgroundColor: COLORS.warning + '15' }]}>
                <Icon name="clock-alert-outline" size={20} color={COLORS.warning} />
              </View>
              <View>
                <Text style={[styles.metricValue, { fontFamily }]}>{totalExpiring}</Text>
                <Text style={[styles.metricLabel, { fontFamily }]}>{t('health.expiringDocs', 'Expiring Documents')}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Filters */}
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContent}
        >
          <FilterChip label={t('health.allMembers', 'All Members')} active={filter === 'All'} onPress={() => setFilter('All')} fontFamily={fontFamily} />
          <FilterChip label={t('health.needsAttention', 'Needs Attention')} active={filter === 'Needs Attention'} onPress={() => setFilter('Needs Attention')} fontFamily={fontFamily} />
          <FilterChip label={t('health.complete', 'Complete')} active={filter === 'Complete'} onPress={() => setFilter('Complete')} fontFamily={fontFamily} />
          <FilterChip label={t('health.expiringDocs', 'Expiring Documents')} active={filter === 'Expiring'} onPress={() => setFilter('Expiring')} fontFamily={fontFamily} />
          <FilterChip label={t('health.missingDocs', 'Missing Documents')} active={filter === 'Missing'} onPress={() => setFilter('Missing')} fontFamily={fontFamily} />
        </ScrollView>

        {/* Member Cards */}
        <View style={styles.membersList}>
          {filteredMembers.length > 0 ? (
            filteredMembers.map(mh => (
              <MemberHealthCard 
                key={mh.member.id} 
                memberHealth={mh} 
                t={t} 
                fontFamily={fontFamily} 
                navigation={navigation}
                onManageRecommendations={setManageMember}
              />
            ))
          ) : (
            <View style={styles.emptyFilterContainer}>
              <Icon name="check-circle-outline" size={48} color={COLORS.textMuted} />
              <Text style={[styles.emptyFilterText, { fontFamily }]}>
                {t('health.noIssues', 'No issues found')}
              </Text>
            </View>
          )}
        </View>
        
        <View style={{ height: insets.bottom + 40 }} />
      </ScrollView>

      <RecommendationManagerSheet
        visible={!!manageMember}
        member={manageMember}
        onClose={() => setManageMember(null)}
        onSave={handleSaveOverrides}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: COLORS.bg,
  },
  backBtn: {
    padding: 8,
    marginLeft: -8,
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  headerSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  scrollContent: {
    paddingTop: 8,
  },
  scoreCard: {
    marginHorizontal: 16,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 20,
    ...SHADOWS.md,
    marginBottom: 20,
  },
  scoreHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  scoreCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  scoreValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  scoreInfo: {
    flex: 1,
  },
  scoreTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  scoreSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    paddingTop: 16,
  },
  metricItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  metricIconContainer: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  metricLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  filterScroll: {
    maxHeight: 44,
    marginBottom: 16,
  },
  filterContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceVariant,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  filterChipActive: {
    backgroundColor: COLORS.primary + '15',
    borderColor: COLORS.primary,
  },
  filterChipText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  filterChipTextActive: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  membersList: {
    paddingHorizontal: 16,
    gap: 12,
  },
  memberCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  memberCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  memberCardInfo: {
    flex: 1,
    marginLeft: 12,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  memberCardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
  },
  statusComplete: {
    backgroundColor: COLORS.success + '15',
  },
  statusAttention: {
    backgroundColor: COLORS.warning + '15',
  },
  statusCompleteText: {
    color: COLORS.success,
    fontSize: 12,
    fontWeight: '600',
  },
  statusAttentionText: {
    color: COLORS.warning,
    fontSize: 12,
    fontWeight: '600',
  },
  metaText: {
    fontSize: 12,
  },
  memberCardContent: {
    padding: 16,
    paddingTop: 0,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    backgroundColor: COLORS.bg,
  },
  progressContainer: {
    marginTop: 16,
    marginBottom: 16,
  },
  progressBarBg: {
    height: 8,
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  recommendationsList: {
    backgroundColor: COLORS.white,
    padding: 12,
    borderRadius: RADIUS.lg,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  recommendationRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: 8,
    gap: 8,
  },
  recommendationText: {
    flex: 1,
    fontSize: 14,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  noIssuesContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.success + '15',
    padding: 12,
    borderRadius: RADIUS.lg,
    marginBottom: 16,
  },
  noIssuesText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.success,
  },
  viewProfileBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderRadius: RADIUS.md,
  },
  viewProfileBtnText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  },
  emptyFilterContainer: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyFilterText: {
    marginTop: 16,
    fontSize: 15,
    color: COLORS.textMuted,
  },
  actionButtonsRow: {
    flexDirection: 'column',
    gap: 8,
  },
  actionBtn: {
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: RADIUS.md,
  },
  actionBtnOutline: {
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    backgroundColor: COLORS.white,
  },
  actionBtnOutlineText: {
    color: COLORS.textPrimary,
    fontSize: 15,
    fontWeight: '600',
  },
  actionBtnPrimary: {
    backgroundColor: COLORS.primary + '15',
  },
  actionBtnPrimaryText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  }
});

export default React.memo(VaultHealthScreen);
