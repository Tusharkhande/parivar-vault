import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, useSharedValue } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { SELECTION } from '../constants/theme';

const DocumentCheckbox = React.memo(({ isSelected, isVisible }) => {
  const opacity = useSharedValue(isVisible ? 1 : 0);
  const checkOpacity = useSharedValue(isSelected ? 1 : 0);

  useEffect(() => {
    opacity.value = withTiming(isVisible ? 1 : 0, { duration: 150 });
  }, [isVisible]);

  useEffect(() => {
    checkOpacity.value = withTiming(isSelected ? 1 : 0, { duration: 120 });
  }, [isSelected]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: opacity.value
  }));

  const checkStyle = useAnimatedStyle(() => ({
    opacity: checkOpacity.value
  }));

  return (
    <Animated.View style={[styles.checkbox, containerStyle, isSelected && styles.checkboxSelected]}>
      <Animated.View style={checkStyle}>
        <Icon name="check" size={14} color="white" />
      </Animated.View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  checkbox: {
    position: 'absolute',
    top: SELECTION.checkboxOffset,
    left: SELECTION.checkboxOffset,
    width: SELECTION.checkboxSize,
    height: SELECTION.checkboxSize,
    borderRadius: SELECTION.checkboxSize / 2,
    borderWidth: 2,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'white',
    zIndex: 10,
  },
  checkboxSelected: {
    borderColor: SELECTION.borderColor,
    backgroundColor: SELECTION.overlayColor
  }
});

export default DocumentCheckbox;
