import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, BackHandler } from 'react-native';
import Animated, { useAnimatedStyle, withTiming, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { COLORS } from '../constants/theme';
import { useSelectionModeContext, useSelectionStateContext } from '../context/SelectionContext';

const SelectionHeader = ({ allSelectableIds }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();
  
  const { isSelectionMode, exitSelectionMode } = useSelectionModeContext();
  const { selectedIds, selectedCount, selectAll, deselectAll } = useSelectionStateContext();

  const translateY = useSharedValue(-100);
  const opacity = useSharedValue(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isSelectionMode) {
      setIsVisible(true);
      translateY.value = withTiming(0, { duration: 200 });
      opacity.value = withTiming(1, { duration: 200 });
    } else {
      translateY.value = withTiming(-100, { duration: 200 });
      opacity.value = withTiming(0, { duration: 200 });
      const timeout = setTimeout(() => setIsVisible(false), 200);
      return () => clearTimeout(timeout);
    }
  }, [isSelectionMode]);

  const headerStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
    opacity: opacity.value,
  }));

  if (!isVisible) return null;

  const allSelected = allSelectableIds && allSelectableIds.length > 0 && 
                      allSelectableIds.every(id => selectedIds.has(id));

  const handleSelectToggle = () => {
    if (allSelected) {
      deselectAll();
    } else if (allSelectableIds) {
      selectAll(allSelectableIds);
    }
  };

  return (
    <Animated.View style={[styles.header, { paddingTop: insets.top }, headerStyle]}>
      <TouchableOpacity style={styles.btn} onPress={exitSelectionMode} activeOpacity={0.7}>
        <Icon name="close" size={24} color={COLORS.white} />
        <Text style={[styles.btnText, { fontFamily }]}>{t('bulk.cancel', 'Cancel')}</Text>
      </TouchableOpacity>
      
      <Text style={[styles.title, { fontFamily }]}>
        {t('bulk.selected', { count: selectedCount })}
      </Text>
      
      <TouchableOpacity style={styles.btn} onPress={handleSelectToggle} activeOpacity={0.7}>
        <Text style={[styles.btnText, { fontFamily, fontWeight: '600' }]}>
          {allSelected ? t('bulk.deselectAll', 'Deselect All') : t('bulk.selectAll', 'Select All')}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    zIndex: 100,
    elevation: 10,
    height: 60 + 44, // rough approx matching normal header + safe area
  },
  title: {
    color: COLORS.white,
    fontSize: 18,
    fontWeight: '600',
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    marginHorizontal: -8,
  },
  btnText: {
    color: COLORS.white,
    fontSize: 15,
    marginLeft: 4,
  }
});

export default React.memo(SelectionHeader);
