import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Modal, TouchableWithoutFeedback, Dimensions, TouchableOpacity } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, Easing, useSharedValue } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const { height } = Dimensions.get('window');

const BottomSheetContainer = ({ visible, onClose, title, subtitle, children }) => {
  const insets = useSafeAreaInsets();
  const fontFamily = useLanguageFont();
  const [isVisible, setIsVisible] = useState(visible);
  
  const translateY = useSharedValue(height);
  const bgOpacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      setIsVisible(true);
      bgOpacity.value = withTiming(1, { duration: 190 });
      translateY.value = withTiming(0, { duration: 190, easing: Easing.out(Easing.cubic) });
    } else {
      bgOpacity.value = withTiming(0, { duration: 180 });
      translateY.value = withTiming(height, { duration: 180, easing: Easing.in(Easing.cubic) });
      const timeout = setTimeout(() => setIsVisible(false), 180);
      return () => clearTimeout(timeout);
    }
  }, [visible]);

  const handleClose = useCallback(() => {
    onClose && onClose();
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
            <Animated.View 
              style={[
                styles.sheet, 
                { paddingBottom: Math.max(insets.bottom + 16, 28) }, 
                sheetStyle
              ]}
            >
              <View style={styles.handleWrap}>
                <View style={styles.handle} />
              </View>

              {!!title && (
                <View style={styles.header}>
                  <View style={styles.headerTextWrap}>
                    <Text style={[styles.title, { fontFamily }]}>{title}</Text>
                    {!!subtitle && (
                      <Text style={[styles.subtitle, { fontFamily }]}>{subtitle}</Text>
                    )}
                  </View>
                  {!!onClose && (
                    <TouchableOpacity
                      style={styles.closeBtn}
                      onPress={handleClose}
                      hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                      activeOpacity={0.7}
                    >
                      <Icon name="close" size={20} color={COLORS.textSecondary} />
                    </TouchableOpacity>
                  )}
                </View>
              )}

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
    backgroundColor: 'rgba(0, 0, 0, 0.52)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 8, // Reduced top padding above title slightly
    paddingHorizontal: 24,
    width: '100%',
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 8,
  },
  handleWrap: {
    width: '100%',
    alignItems: 'center', // Align drag handle perfectly with center
    marginBottom: 10, // Reduced spacing above title
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#CBD5E1',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 24, // Increased spacing between subtitle and first card by 4dp
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default BottomSheetContainer;
