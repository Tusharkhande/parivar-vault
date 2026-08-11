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
    maxHeight: '92%',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 20,
  },
  handleWrap: {
    width: '100%',
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 4,
  },
  handle: {
    width: 36,
    height: 4,
    backgroundColor: COLORS.borderMedium,
    borderRadius: 2,
  },
  header: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 16,
  },
  title: {
    fontSize: 21,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default BottomSheetContainer;
