import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, { FadeInUp, FadeOutDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { COLORS, SHADOWS } from '../constants/theme';
import { useSelectionModeContext, useSelectionStateContext } from '../context/SelectionContext';

const ActionButton = React.memo(({ icon, label, onPress, disabled, color, showBadge, badgeCount }) => {
  const fontFamily = useLanguageFont();
  return (
    <TouchableOpacity 
      style={[styles.actionBtn, disabled && styles.actionBtnDisabled]} 
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Icon name={icon} size={26} color={disabled ? COLORS.textMuted : (color || COLORS.primary)} />
        {showBadge && badgeCount > 0 && !disabled && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badgeCount}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.actionLabel, { fontFamily, color: disabled ? COLORS.textMuted : COLORS.textPrimary }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
});

const BulkActionBar = ({ onDelete, onShare, onMove, onDownload, showMove = false }) => {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  
  const { isSelectionMode } = useSelectionModeContext();
  const { selectedCount } = useSelectionStateContext();

  if (!isSelectionMode) return null;

  const hasSelection = selectedCount > 0;

  return (
    <Animated.View 
      entering={FadeInUp.duration(250)}
      exiting={FadeOutDown.duration(200)}
      style={[styles.container, { bottom: Math.max(insets.bottom + 16, 16) }]}
    >
      <View style={styles.row}>
        <ActionButton 
          icon="delete-outline" 
          label={t('bulk.delete', { count: selectedCount })} 
          color={COLORS.error}
          disabled={!hasSelection}
          onPress={onDelete}
          showBadge={true}
          badgeCount={selectedCount}
        />
        <ActionButton 
          icon="share-outline" 
          label={t('bulk.share')} 
          disabled={!hasSelection}
          onPress={onShare}
        />
        {showMove && (
          <ActionButton 
            icon="folder-move-outline" 
            label={t('bulk.move')} 
            disabled={!hasSelection}
            onPress={onMove}
          />
        )}
        <ActionButton 
          icon="download-outline" 
          label={t('bulk.download')} 
          disabled={!hasSelection}
          onPress={onDownload}
        />
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 16,
    right: 16,
    backgroundColor: COLORS.white,
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 16,
    zIndex: 100,
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  actionBtnDisabled: {
    opacity: 0.6,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.bg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '500',
    textAlign: 'center',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: COLORS.error,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
    paddingHorizontal: 4,
  },
  badgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: '700',
  }
});

export default React.memo(BulkActionBar);
