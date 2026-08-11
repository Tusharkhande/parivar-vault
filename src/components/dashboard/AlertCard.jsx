import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';

const AlertCard = ({ type, title, subtitle, onPress }) => {
  const fontFamily = useLanguageFont();
  const { t } = useTranslation();
  
  let bgDark = COLORS.error;
  let iconName = 'alert-circle';
  let btnText = t('dashboard.renewNow');
  
  if (type === 'expiring') {
    bgDark = COLORS.saffron;
    iconName = 'clock-alert-outline';
    btnText = t('common.view');
  } else if (type === 'nodocs') {
    bgDark = COLORS.primary;
    iconName = 'folder-alert-outline';
    btnText = t('dashboard.addDocument');
  }

  return (
    <TouchableOpacity 
      style={styles.card} 
      activeOpacity={0.6}
      onPress={onPress}
    >
      <View style={[styles.iconContainer, { backgroundColor: bgDark + '15' }]}>
        <Icon name={iconName} size={24} color={bgDark} />
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, { fontFamily }]} numberOfLines={2}>{title}</Text>
        <Text style={[styles.subtitle, { fontFamily }]} numberOfLines={1}>{subtitle}</Text>
      </View>
      <View style={[styles.actionBtn, { backgroundColor: bgDark + '10' }]}>
        <Text style={[styles.btnText, { fontFamily, color: bgDark }]}>{btnText}</Text>
        <Icon name="chevron-right" size={16} color={bgDark} style={{ marginLeft: 2 }} />
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 300,
    padding: 16,
    borderRadius: RADIUS.xl,
    marginRight: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.02,
    shadowRadius: 8,
    elevation: 1,
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
    marginLeft: 8,
  },
  btnText: {
    fontSize: 11,
    fontWeight: '700',
  },
});

export default AlertCard;
