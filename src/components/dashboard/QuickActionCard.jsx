import React from 'react';
import { TouchableOpacity, View, Text, StyleSheet, Dimensions } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const { width } = Dimensions.get('window');
const CARD_WIDTH = (width - 48) / 2; // 2 columns with 16 padding on sides and 16 between

const QuickActionCard = ({ title, subtitle, icon, color, onPress }) => {
  const fontFamily = useLanguageFont();

  return (
    <TouchableOpacity 
      style={[styles.card, SHADOWS.sm]} 
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: color + '10' }]}>
        <Icon name={icon} size={28} color={color} />
      </View>
      <Text style={[styles.title, { fontFamily }]} numberOfLines={1}>{title}</Text>
      <Text style={[styles.subtitle, { fontFamily }]} numberOfLines={2}>{subtitle}</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    width: CARD_WIDTH,
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
});

export default QuickActionCard;
