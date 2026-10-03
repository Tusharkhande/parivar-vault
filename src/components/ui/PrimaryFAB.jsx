import React, { useEffect } from 'react';
import { StyleSheet, TouchableOpacity } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS } from '../../constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const PrimaryFAB = ({ onPress, visible = true, icon = "plus", bottomOffset = 16, rightOffset = 24 }) => {
  const insets = useSafeAreaInsets();
  
  // Initialize to 1 if visible, 0 if not.
  const progress = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    progress.value = withSpring(visible ? 1 : 0, { damping: 18, stiffness: 150 });
  }, [visible, progress]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: (1 - progress.value) * 100 },
      { scale: 0.5 + (progress.value * 0.5) }
    ],
    opacity: progress.value,
  }));

  return (
    <Animated.View 
      pointerEvents={visible ? 'auto' : 'none'}
      style={[
        styles.fab, 
        { 
          bottom: Math.max(insets.bottom + bottomOffset, 24),
          right: rightOffset
        },
        animatedStyle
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
