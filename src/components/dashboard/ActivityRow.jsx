import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';

const getActivityConfig = (type) => {
  switch (type) {
    case 'docAdded': return { icon: 'file-document-plus', color: COLORS.success };
    case 'docUpdated': return { icon: 'file-document-edit', color: COLORS.indigo };
    case 'docDeleted': return { icon: 'delete', color: COLORS.error };
    case 'docShared': return { icon: 'share-variant', color: COLORS.saffron };
    case 'memberAdded': return { icon: 'account-plus', color: COLORS.success };
    case 'memberUpdated': return { icon: 'account-edit', color: COLORS.indigo };
    case 'backupCreated': return { icon: 'cloud-check', color: COLORS.success };
    default: return { icon: 'history', color: COLORS.textMuted };
  }
};

const getActivityDetails = (type, params, t) => {
  switch (type) {
    case 'docAdded': return { action: t('common.add', 'Added'), target: params.doc };
    case 'docUpdated': return { action: t('common.update', 'Updated'), target: params.doc };
    case 'docDeleted': return { action: t('common.delete', 'Deleted'), target: params.doc };
    case 'docShared': return { action: t('common.share', 'Shared'), target: params.doc };
    case 'memberAdded': return { action: t('common.add', 'Added'), target: params.member };
    case 'memberUpdated': return { action: t('common.update', 'Updated'), target: params.member };
    case 'backupCreated': return { action: t('dashboard.backupCreated', 'Backup Created'), target: 'System' };
    default: return { action: t(`dashboard.${type}`, params), target: null };
  }
};

const ActivityRow = ({ activity }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const { icon, color } = getActivityConfig(activity.type);
  const { action, target } = getActivityDetails(activity.type, activity.params || {}, t);
  
  let timeStr = '';
  try {
    timeStr = formatDistanceToNow(activity.timestamp, { addSuffix: true });
  } catch(e) {}

  return (
    <View style={styles.container}>
      <View style={[styles.iconContainer, { backgroundColor: color ? color + '08' : COLORS.primary + '08' }]}>
        <Icon name={icon} size={20} color={color || COLORS.primary} />
      </View>
      <View style={styles.content}>
        <Text style={[styles.actionText, { fontFamily }]} numberOfLines={1}>{action}</Text>
        {target && <Text style={[styles.targetText, { fontFamily }]} numberOfLines={1}>{target}</Text>}
        <Text style={[styles.timeText, { fontFamily }]}>{timeStr}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary + '08',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
  },
  actionText: {
    fontSize: 15,
    color: COLORS.textPrimary,
    fontWeight: '600', // SemiBold
    letterSpacing: -0.2,
    marginBottom: 2,
  },
  targetText: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500', // Medium
    marginBottom: 4,
  },
  timeText: {
    fontSize: 12,
    color: COLORS.textMuted,
    fontWeight: '400', // Regular
  },
});

export default ActivityRow;
