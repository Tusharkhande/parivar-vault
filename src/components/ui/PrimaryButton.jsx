import React from 'react';
import { StyleSheet, TouchableOpacity, Text } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import { COLORS, RADIUS, GRADIENTS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const PrimaryButton = ({ title, onPress, disabled, loading, style, textStyle }) => {
  const fontFamily = useLanguageFont();
  
  return (
    <TouchableOpacity
      activeOpacity={0.8}
      onPress={onPress}
      disabled={disabled || loading}
      style={style}
    >
      <LinearGradient
        colors={disabled ? GRADIENTS.disabled : GRADIENTS.primary}
        style={styles.btn}
      >
        <Text style={[styles.btnText, { fontFamily }, textStyle]}>
          {loading ? '...' : title}
        </Text>
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  btn: {
    borderRadius: RADIUS.lg,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default PrimaryButton;
