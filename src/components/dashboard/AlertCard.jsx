import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';

const AlertCard = ({ type, title, subtitle, onPress }) => {
  const fontFamily = useLanguageFont();
  const { t } = useTranslation();
  
  let bgColors = [COLORS.errorSoft, COLORS.error];
  let iconName = 'alert-circle';
  let btnText = t('dashboard.renewNow');
  
  if (type === 'expiring') {
    bgColors = [COLORS.saffron + '20', COLORS.saffron];
    iconName = 'clock-alert-outline';
    btnText = t('common.view');
  } else if (type === 'nodocs') {
    bgColors = [COLORS.indigo + '20', COLORS.indigo];
    iconName = 'folder-alert-outline';
    btnText = t('dashboard.addDocument');
  }

  const [bgLight, bgDark] = bgColors;

  return (
    <View style={[styles.card, SHADOWS.sm, { backgroundColor: bgLight }]}>
      <View style={[styles.iconContainer, { backgroundColor: bgDark }]}>
        <Icon name={iconName} size={22} color={COLORS.white} />
      </View>
      <View style={styles.content}>
        <Text style={[styles.title, { fontFamily, color: bgDark }]} numberOfLines={2}>{title}</Text>
        <Text style={[styles.subtitle, { fontFamily }]} numberOfLines={1}>{subtitle}</Text>
      </View>
      <TouchableOpacity 
        style={[styles.btn, { backgroundColor: bgDark }]} 
        onPress={onPress}
      >
        <Text style={[styles.btnText, { fontFamily }]}>{btnText}</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 280,
    padding: 16,
    borderRadius: RADIUS.lg,
    marginRight: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  btn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.md,
    marginLeft: 8,
  },
  btnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default AlertCard;
