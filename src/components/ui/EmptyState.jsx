import React from 'react';
import { View, Text, StyleSheet, Image, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const EmptyState = ({ icon, image, title, subtitle, actionText, onAction }) => {
  const fontFamily = useLanguageFont();

  return (
    <View style={styles.container}>
      {image ? (
        <Image source={image} style={styles.watermark} resizeMode="contain" />
      ) : null}
      
      {icon ? (
        <View style={styles.iconWrap}>
          <Icon name={icon} size={64} color={COLORS.primaryLighter} />
        </View>
      ) : null}

      <Text style={[styles.title, { fontFamily }]}>{title}</Text>
      
      {subtitle ? (
        <Text style={[styles.subtitle, { fontFamily }]}>{subtitle}</Text>
      ) : null}

      {actionText && onAction ? (
        <TouchableOpacity style={styles.actionBtn} onPress={onAction}>
          <Text style={[styles.actionText, { fontFamily }]}>{actionText}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    marginTop: 64,
  },
  watermark: {
    width: 200,
    height: 200,
    position: 'absolute',
    opacity: 0.03,
    top: '30%',
  },
  iconWrap: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  actionBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
  },
  actionText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
});

export default EmptyState;
