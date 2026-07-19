import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const BottomNavigationItem = React.memo(({ focused, icon, iconOutline, label }) => {
  const fontFamily = useLanguageFont();

  const iconName = focused ? icon : iconOutline;
  const iconColor = focused ? COLORS.primaryDark : COLORS.textMuted;
  const textColor = focused ? COLORS.primaryDark : COLORS.textMuted;
  const bgColor = focused ? COLORS.primary + '15' : 'transparent';
  const textWeight = focused ? '600' : '500';

  return (
    <View style={styles.container}>
      <View style={[styles.iconContainer, { backgroundColor: bgColor, width: focused ? 48 : 32 }]}>
        <Icon
          name={iconName}
          size={24}
          color={iconColor}
        />
      </View>
      <Text style={[styles.label, { color: textColor, fontFamily, fontWeight: textWeight }]}>
        {label}
      </Text>
    </View>
  );
}, (prevProps, nextProps) => {
  return prevProps.focused === nextProps.focused && prevProps.label === nextProps.label;
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60, // Fixed width for consistent spacing
  },
  iconContainer: {
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  label: {
    fontSize: 10,
  }
});

export default BottomNavigationItem;
