import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const EmptyState = ({ 
  icon, 
  title, 
  subtitle, 
  actionText, 
  onAction,
  secondaryActionText,
  onSecondaryAction,
  compact = false 
}) => {
  const fontFamily = useLanguageFont();
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <Animated.View style={[styles.container, compact && styles.containerCompact, { opacity: fadeAnim }]}>
      
      {icon ? (
        <View style={[styles.iconWrap, compact && styles.iconWrapCompact]}>
          <Icon name={icon} size={compact ? 32 : 64} color={COLORS.primaryLighter} />
        </View>
      ) : null}

      <Text style={[styles.title, compact && styles.titleCompact, { fontFamily }]}>{title}</Text>
      
      {subtitle ? (
        <Text style={[styles.subtitle, compact && styles.subtitleCompact, { fontFamily }]}>{subtitle}</Text>
      ) : null}

      {actionText && onAction ? (
        <TouchableOpacity style={[styles.actionBtn, compact && styles.actionBtnCompact]} onPress={onAction}>
          <Text style={[styles.actionText, compact && styles.actionTextCompact, { fontFamily }]}>{actionText}</Text>
        </TouchableOpacity>
      ) : null}

      {secondaryActionText && onSecondaryAction ? (
        <TouchableOpacity style={styles.secondaryBtn} onPress={onSecondaryAction}>
          <Text style={[styles.secondaryText, { fontFamily }]}>{secondaryActionText}</Text>
        </TouchableOpacity>
      ) : null}
      
    </Animated.View>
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
  containerCompact: {
    flex: 0,
    marginTop: 0,
    padding: 24,
    paddingVertical: 32,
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
  iconWrapCompact: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginBottom: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  titleCompact: {
    fontSize: 16,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 24,
  },
  subtitleCompact: {
    fontSize: 13,
    marginBottom: 16,
    lineHeight: 18,
  },
  actionBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
  },
  actionBtnCompact: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  actionText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '600',
  },
  actionTextCompact: {
    fontSize: 14,
  },
  secondaryBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 8,
  },
  secondaryText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  },
});

export default EmptyState;
