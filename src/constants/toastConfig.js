import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS } from './theme';

const BaseToast = ({ text1, text2, icon, color }) => (
  <View style={[styles.toastContainer, SHADOWS.sm, { borderLeftColor: color }]}>
    <View style={styles.iconContainer}>
      <Icon name={icon} size={24} color={color} />
    </View>
    <View style={styles.textContainer}>
      <Text style={styles.title}>{text1}</Text>
      {text2 ? <Text style={styles.subtitle}>{text2}</Text> : null}
    </View>
  </View>
);

export const toastConfig = {
  success: ({ text1, text2 }) => <BaseToast text1={text1} text2={text2} icon="check-circle" color={COLORS.success} />,
  error: ({ text1, text2 }) => <BaseToast text1={text1} text2={text2} icon="close-circle" color={COLORS.error} />,
  warning: ({ text1, text2 }) => <BaseToast text1={text1} text2={text2} icon="alert-circle" color={COLORS.warning} />,
  info: ({ text1, text2 }) => <BaseToast text1={text1} text2={text2} icon="information" color={COLORS.indigo} />,
};

const styles = StyleSheet.create({
  toastContainer: {
    flexDirection: 'row',
    width: '90%',
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.lg,
    borderLeftWidth: 6,
    padding: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  iconContainer: {
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
