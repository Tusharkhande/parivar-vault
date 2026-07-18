import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const ActionRow = ({ 
  icon, 
  title, 
  subtitle, 
  onPress, 
  color = COLORS.primary, 
  destructive = false, 
  showChevron = false 
}) => {
  const fontFamily = useLanguageFont();
  
  const activeColor = destructive ? COLORS.error : color;
  const bgColor = destructive ? COLORS.error + '15' : activeColor + '15';

  return (
    <TouchableOpacity style={styles.actionBtn} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.iconWrap, { backgroundColor: bgColor }]}>
        <Icon name={icon} size={22} color={activeColor} />
      </View>
      <View style={styles.textWrap}>
        <Text style={[styles.actionText, { fontFamily, color: destructive ? COLORS.error : COLORS.textPrimary }]}>
          {title}
        </Text>
        {subtitle && (
          <Text style={[styles.actionSubtitle, { fontFamily }]}>
            {subtitle}
          </Text>
        )}
      </View>
      {showChevron && (
        <Icon name="chevron-right" size={24} color={COLORS.textMuted} />
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 24,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  textWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  actionText: {
    fontSize: 16,
    fontWeight: '600',
  },
  actionSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});

export default ActionRow;
