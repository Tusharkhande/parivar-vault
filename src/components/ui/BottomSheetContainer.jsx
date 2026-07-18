import React, { useEffect, useState, useCallback } from 'react';
import { View, StyleSheet, Modal, TouchableWithoutFeedback, Dimensions } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, Easing, useSharedValue, runOnJS } from 'react-native-reanimated';
import { COLORS, RADIUS } from '../../constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height } = Dimensions.get('window');

const BottomSheetContainer = ({ visible, onClose, children }) => {
  const insets = useSafeAreaInsets();
  const [isVisible, setIsVisible] = useState(visible);
  
  const translateY = useSharedValue(height);
  const bgOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setIsVisible(true);
      bgOpacity.value = withTiming(1, { duration: 250 });
      translateY.value = withTiming(0, { duration: 300, easing: Easing.out(Easing.poly(4)) });
    } else {
      bgOpacity.value = withTiming(0, { duration: 200 });
      translateY.value = withTiming(height, { duration: 200, easing: Easing.in(Easing.poly(4)) });
      const timeout = setTimeout(() => setIsVisible(false), 200);
      return () => clearTimeout(timeout);
    }
  }, [visible]);

  const handleClose = useCallback(() => {
    onClose();
  }, [onClose]);

  const bgStyle = useAnimatedStyle(() => ({
    opacity: bgOpacity.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!isVisible) return null;

  return (
    <Modal visible={isVisible} transparent animationType="none" onRequestClose={handleClose}>
      <TouchableWithoutFeedback onPress={handleClose}>
        <Animated.View style={[styles.overlay, bgStyle]}>
          <TouchableWithoutFeedback>
            <Animated.View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 24) }, sheetStyle]}>
              <View style={styles.handleWrap}>
                <View style={styles.handle} />
              </View>
              {children}
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    paddingTop: 12,
    paddingHorizontal: 20,
    width: '100%',
    maxHeight: '90%',
  },
  handleWrap: {
    alignItems: 'center',
    marginBottom: 20,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.border,
  },
});

export default BottomSheetContainer;
