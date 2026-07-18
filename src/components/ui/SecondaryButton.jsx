import React from 'react';
import { StyleSheet, TouchableOpacity, Text } from 'react-native';
import { COLORS, RADIUS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const SecondaryButton = ({ title, onPress, disabled, loading, style, textStyle }) => {
  const fontFamily = useLanguageFont();
  
  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      disabled={disabled || loading}
      style={[styles.btn, disabled && styles.btnDisabled, style]}
    >
      <Text style={[styles.btnText, { fontFamily }, textStyle]}>
        {loading ? '...' : title}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  btn: {
    borderRadius: RADIUS.lg,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  btnDisabled: {
    opacity: 0.5,
  },
  btnText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
});

export default SecondaryButton;
