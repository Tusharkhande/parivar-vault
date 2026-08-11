import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const TYPE_CONFIG = {
  success: {
    icon: 'check-circle',
    color: COLORS.success, // Green circular icon
  },
  error: {
    icon: 'close-circle',
    color: COLORS.error, // Red circular icon
  },
  warning: {
    icon: 'alert-circle',
    color: COLORS.warningDark, // Amber circular icon
  },
  info: {
    icon: 'information',
    color: COLORS.info, // Blue circular icon
  },
};

const AppSnackbar = React.memo(({ type = 'info', text1, text2, actionText, onAction }) => {
  const fontFamily = useLanguageFont();
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.info;

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Icon name={config.icon} size={20} color={config.color} />
      </View>

      <View style={styles.textContainer}>
        {!!text1 && (
          <Text style={[styles.title, { fontFamily }]} numberOfLines={1}>
            {text1}
          </Text>
        )}
        {!!text2 && (
          <Text style={[styles.message, { fontFamily }]} numberOfLines={1}>
            {text2}
          </Text>
        )}
      </View>

      {!!actionText && (
        <TouchableOpacity activeOpacity={0.7} onPress={onAction} style={styles.actionButton}>
          <Text style={[styles.actionText, { fontFamily }]}>{actionText}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '88%',
    maxWidth: 440,
    minHeight: 56,
    maxHeight: 64,
    marginHorizontal: 22,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 3,
  },
  iconContainer: {
    marginRight: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 14,
    fontWeight: '500', // Medium font weight (500-600)
    color: COLORS.textPrimary,
  },
  message: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  actionButton: {
    marginLeft: 10,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
    textTransform: 'uppercase',
  },
});

export default AppSnackbar;
