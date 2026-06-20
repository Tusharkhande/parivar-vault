import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const QuickStatCard = ({ title, count, icon, bgColor, iconColor, onPress }) => {
  const fontFamily = useLanguageFont();
  
  return (
    <TouchableOpacity 
      style={[styles.card, SHADOWS.sm, { backgroundColor: bgColor || COLORS.card }]} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: iconColor + '20' }]}>
        <Icon name={icon} size={24} color={iconColor} />
      </View>
      <Text style={[styles.count, { fontFamily }]}>{count}</Text>
      <Text style={[styles.title, { fontFamily }]} numberOfLines={2}>{title}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: 110,
    padding: 16,
    borderRadius: RADIUS.lg,
    marginRight: 12,
    alignItems: 'flex-start',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  count: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  title: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
    lineHeight: 16,
  },
});

export default QuickStatCard;
