import React from 'react';
import { Text, StyleSheet } from 'react-native';
import { COLORS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';

const ParivarVaultText = ({ style, fontSize = 24 }) => {
  const fontFamily = useLanguageFont();

  return (
    <Text style={[styles.container, { fontFamily, fontSize }, style]}>
      <Text style={{ color: COLORS.accent, fontWeight: '800' }}>Parivar</Text>
      <Text style={{ color: COLORS.primary, fontWeight: '800' }}>Vault</Text>
    </Text>
  );
};

const styles = StyleSheet.create({
  container: {
    letterSpacing: -0.5,
  },
});

export default ParivarVaultText;
