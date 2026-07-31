import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const TYPE_CONFIG = {
  success: {
    icon: 'check-circle',
    color: '#16A34A', // Green circular icon
  },
  error: {
    icon: 'close-circle',
    color: '#DC2626', // Red circular icon
  },
  warning: {
    icon: 'alert-circle',
    color: '#D97706', // Amber circular icon
  },
  info: {
    icon: 'information',
    color: '#2563EB', // Blue circular icon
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
        <TouchableOpacity
          style={styles.actionButton}
          onPress={onAction}
          activeOpacity={0.7}
        >
          <Text style={[styles.actionText, { fontFamily }]}>
            {actionText}
          </Text>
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
    shadowColor: '#000',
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
    color: '#1E293B',
  },
  message: {
    fontSize: 13,
    color: '#64748B',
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
