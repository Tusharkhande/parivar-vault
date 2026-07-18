import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const DetailRow = ({ label, value, valueIcon, valueIconColor, valueColor, showDivider = false }) => {
  const fontFamily = useLanguageFont();

  return (
    <>
      <View style={styles.listRow}>
        <Text style={[styles.listLabel, { fontFamily }]}>{label}</Text>
        <View style={styles.listValueContainer}>
          {valueIcon && (
            <Icon 
              name={valueIcon} 
              size={16} 
              color={valueIconColor || COLORS.textSecondary} 
              style={{ marginRight: 6 }} 
            />
          )}
          <Text 
            style={[
              styles.listValue, 
              { fontFamily },
              valueColor ? { color: valueColor } : null
            ]} 
            numberOfLines={1}
          >
            {value || '—'}
          </Text>
        </View>
      </View>
      {showDivider && <View style={styles.divider} />}
    </>
  );
};

const styles = StyleSheet.create({
  listRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  listLabel: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '500',
    flex: 1,
  },
  listValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 2,
    justifyContent: 'flex-end',
  },
  listValue: {
    fontSize: 15,
    color: COLORS.textPrimary,
    fontWeight: '600',
    textAlign: 'right',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
  },
});

export default DetailRow;
