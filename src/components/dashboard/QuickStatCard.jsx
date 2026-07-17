import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const QuickStatCard = ({ title, count, icon, bgColor, iconColor, onPress }) => {
  const fontFamily = useLanguageFont();
  
  return (
    <TouchableOpacity 
      style={[styles.card, SHADOWS.sm]} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Icon name={icon} size={20} color={iconColor || COLORS.textPrimary} />
      </View>
      <Text style={[styles.count, { fontFamily }]}>{count}</Text>
      <Text style={[styles.title, { fontFamily }]} numberOfLines={1}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 105,
    padding: 12,
    borderRadius: RADIUS.lg,
    marginRight: 12,
    alignItems: 'flex-start',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  iconContainer: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  count: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 2,
    letterSpacing: -0.5,
  },
  title: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
    lineHeight: 16,
  },
});

export default QuickStatCard;
