import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, useSharedValue } from 'react-native-reanimated';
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

  const translateY = useSharedValue(200);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isSelectionMode) {
      setIsVisible(true);
      translateY.value = withTiming(0, { duration: 250 });
    } else {
      translateY.value = withTiming(200, { duration: 200 });
      // Delay unmount to allow animation to complete
      const timeout = setTimeout(() => setIsVisible(false), 200);
      return () => clearTimeout(timeout);
    }
  }, [isSelectionMode]);

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!isVisible) return null;

  const hasSelection = selectedCount > 0;

  return (
    <Animated.View style={[styles.container, { paddingBottom: insets.bottom || 16 }, barStyle, SHADOWS.lg]}>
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
          icon="share-variant-outline" 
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
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 16,
    paddingHorizontal: 16,
    zIndex: 100,
    borderTopWidth: 1,
    borderColor: COLORS.borderLight,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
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
