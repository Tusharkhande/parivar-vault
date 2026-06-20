import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS } from '../../constants/theme';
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

const ActivityRow = ({ activity }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const { icon, color } = getActivityConfig(activity.type);

  const text = t(`dashboard.${activity.type}`, activity.params);
  
  let timeStr = '';
  try {
    timeStr = formatDistanceToNow(activity.timestamp, { addSuffix: true });
  } catch(e) {}

  return (
    <View style={styles.container}>
      <View style={[styles.iconContainer, { backgroundColor: color + '15' }]}>
        <Icon name={icon} size={20} color={color} />
      </View>
      <View style={styles.content}>
        <Text style={[styles.text, { fontFamily }]} numberOfLines={2}>{text}</Text>
        <Text style={[styles.time, { fontFamily }]}>{timeStr}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  text: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '500',
    lineHeight: 20,
  },
  time: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 2,
  },
});

export default ActivityRow;
