import React from 'react';
import { TouchableOpacity, StyleSheet, View } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS } from '../../constants/theme';

const FloatingActionButton = React.memo(({ onPress, icon = 'plus' }) => {
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      style={styles.wrapper}
    >
      <View style={styles.fab}>
        <Icon name={icon} size={32} color={COLORS.white} />
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    top: -16, // Elevate above the tab bar
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12, // Provides breathing room to adjacent tabs
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: COLORS.saffron,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: COLORS.saffron,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
});

export default FloatingActionButton;
