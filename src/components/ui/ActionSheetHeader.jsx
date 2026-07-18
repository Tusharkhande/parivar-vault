import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const ActionSheetHeader = ({ title, subtitle, icon, iconColor = COLORS.primary }) => {
  const fontFamily = useLanguageFont();

  return (
    <View style={styles.header}>
      {icon && (
        <View style={[styles.iconWrap, { backgroundColor: iconColor + '15' }]}>
          <Icon name={icon} size={24} color={iconColor} />
        </View>
      )}
      <View style={styles.textWrap}>
        <Text style={[styles.title, { fontFamily }]} numberOfLines={1}>{title}</Text>
        {subtitle && (
          <Text style={[styles.subtitle, { fontFamily }]} numberOfLines={1}>{subtitle}</Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 20,
    paddingTop: 8,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  textWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
});

export default ActionSheetHeader;
