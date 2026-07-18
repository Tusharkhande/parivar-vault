import React from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import Animated, { SlideInDown, FadeOut } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS } from '../../constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PrimaryFAB = ({ onPress, visible = true, icon = "plus", bottomOffset = 16, rightOffset = 24 }) => {
  const insets = useSafeAreaInsets();

  if (!visible) return null;

  return (
    <Animated.View 
      entering={SlideInDown.duration(400).delay(300)} 
      exiting={FadeOut.duration(200)}
      style={[
        styles.fab, 
        { 
          bottom: Math.max(insets.bottom + bottomOffset, 24),
          right: rightOffset
        }
      ]}
    >
      <TouchableOpacity 
        style={styles.fabInner}
        activeOpacity={0.8}
        onPress={onPress}
      >
        <Icon name={icon} size={28} color={COLORS.white} />
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    ...SHADOWS.md,
  },
  fabInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default PrimaryFAB;
