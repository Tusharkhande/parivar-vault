import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, BackHandler } from 'react-native';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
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

  if (!isSelectionMode) return null;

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
    <Animated.View 
      entering={FadeInDown.duration(200)}
      exiting={FadeOutUp.duration(200)}
      style={[styles.header, { paddingTop: Math.max(insets.top, 16) }]}
    >
      <TouchableOpacity style={styles.iconBtn} onPress={exitSelectionMode} activeOpacity={0.7}>
        <Icon name="close" size={24} color={COLORS.textPrimary} />
      </TouchableOpacity>
      
      <Text style={[styles.title, { fontFamily }]}>
        {t('bulk.selected', { count: selectedCount })}
      </Text>
      
      {allSelectableIds && allSelectableIds.length > 1 ? (
        <TouchableOpacity style={styles.textBtn} onPress={handleSelectToggle} activeOpacity={0.7}>
          <Text style={[styles.btnText, { fontFamily }]}>
            {allSelected ? t('bulk.deselectAll', 'Deselect All') : t('bulk.selectAll', 'Select All')}
          </Text>
        </TouchableOpacity>
      ) : (
        <View style={{ width: 40 }} />
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    zIndex: 100,
    elevation: 4,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: '600',
  },
  iconBtn: {
    padding: 8,
    marginHorizontal: -8,
  },
  textBtn: {
    padding: 8,
    marginRight: -8,
  },
  btnText: {
    color: COLORS.primary,
    fontSize: 15,
    fontWeight: '600',
  }
});

export default React.memo(SelectionHeader);
