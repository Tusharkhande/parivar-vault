import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, CATEGORY_COLORS, RADIUS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';
import { getCategoryTransKey } from '../../constants/templates';

const CategoryBar = ({ item, maxCount, onPress }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const catColor = CATEGORY_COLORS[item.category] || COLORS.indigo;
  const widthPercent = Math.max(10, (item.count / maxCount) * 100);
  
  const catTransKey = getCategoryTransKey(item.category);
  const catTranslated = t(`documents.categories.${catTransKey}`, item.category);

  return (
    <TouchableOpacity style={styles.container} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.iconBox}>
        <Icon name="folder-text-outline" size={20} color={COLORS.textSecondary} />
      </View>
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={[styles.label, { fontFamily }]} numberOfLines={1}>{catTranslated}</Text>
          <Text style={[styles.count, { fontFamily }]}>{item.count}</Text>
        </View>
        <View style={styles.barBg}>
          <View style={[styles.barFill, { width: `${widthPercent}%`, backgroundColor: catColor }]} />
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconBox: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  content: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  count: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  barBg: {
    height: 4,
    backgroundColor: COLORS.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 2,
    backgroundColor: COLORS.textPrimary,
  },
});

export default CategoryBar;
