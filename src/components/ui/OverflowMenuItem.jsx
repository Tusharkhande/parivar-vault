import React from 'react';
import { Text, TouchableOpacity, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const OverflowMenuItem = ({ icon, title, onPress, destructive }) => {
  const fontFamily = useLanguageFont();

  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      {icon && (
        <Icon 
          name={icon} 
          size={20} 
          color={destructive ? COLORS.error : COLORS.textSecondary} 
          style={styles.menuIcon}
        />
      )}
      <Text style={[
        styles.menuText, 
        { fontFamily },
        destructive && { color: COLORS.error }
      ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  menuIcon: {
    marginRight: 12,
  },
  menuText: {
    fontSize: 15,
    color: COLORS.textPrimary,
    fontWeight: '500',
  }
});

export default OverflowMenuItem;
