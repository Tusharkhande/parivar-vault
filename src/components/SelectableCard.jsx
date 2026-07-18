import React, { useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';

const AnimatedTouchable = Animated.createAnimatedComponent(TouchableOpacity);

const SelectableCard = React.memo(({ 
  isSelectionMode, 
  isSelected, 
  onToggle, 
  onLongPress, 
  onPress, 
  children,
  style
}) => {
  const scale = useSharedValue(1);

  useEffect(() => {
    scale.value = withSpring(isSelectionMode && isSelected ? 0.98 : 1, {
      mass: 0.5,
      damping: 15,
      stiffness: 120,
    });
  }, [isSelectionMode, isSelected]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <AnimatedTouchable
      style={[
        styles.card, 
        style,
        isSelectionMode && isSelected && styles.cardSelected, 
        animatedStyle
      ]}
      activeOpacity={0.7}
      delayLongPress={400}
      onPress={isSelectionMode ? onToggle : onPress}
      onLongPress={isSelectionMode ? null : onLongPress}
    >
      {children}
      {isSelectionMode && (
        <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
          {isSelected && <Icon name="check" size={14} color={COLORS.white} />}
        </View>
      )}
    </AnimatedTouchable>
  );
}, (prev, next) => {
  return prev.isSelected === next.isSelected &&
         prev.isSelectionMode === next.isSelectionMode &&
         prev.children === next.children;
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'transparent',
    ...SHADOWS.sm,
    shadowOpacity: 0.04,
  },
  cardSelected: {
    backgroundColor: COLORS.primary + '0A', // 4-6% opacity approx
    borderColor: 'transparent', // explicitly no border
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.textMuted,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  checkboxSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  }
});

export default SelectableCard;
