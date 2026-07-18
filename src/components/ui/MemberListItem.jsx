import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../../hooks/useLanguageFont';
import { COLORS, SHADOWS, RADIUS, RELATION_COLORS } from '../../constants/theme';
import MemberAvatar from './MemberAvatar';

const MemberListItem = ({ member, onPress, trailingIcon = null }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  
  if (!member) return null;

  const relationColor = RELATION_COLORS[member.relation] || COLORS.indigo;

  return (
    <Pressable 
      style={({ pressed }) => [
        styles.container, 
        pressed && styles.containerPressed
      ]} 
      onPress={onPress}
      android_ripple={{ color: 'rgba(0,0,0,0.06)' }}
    >
      <MemberAvatar member={member} size={44} color={relationColor} />
      
      <View style={styles.info}>
        <Text style={[styles.name, { fontFamily }]} numberOfLines={1}>
          {member.name}
        </Text>
        <Text style={[styles.relation, { fontFamily, color: relationColor }]}>
          {t(`relations.${member.relation.toLowerCase()}`, member.relation)}
        </Text>
      </View>
      
      {trailingIcon && (
        <Icon name={trailingIcon} size={20} color={COLORS.border} />
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: RADIUS.lg,
    backgroundColor: COLORS.white,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
    ...SHADOWS.sm,
    shadowOpacity: 0.05,
    height: 68, // Fixed height for consistency
  },
  containerPressed: {
    backgroundColor: '#F8FAFC',
  },
  info: {
    flex: 1,
    marginLeft: 14,
    justifyContent: 'center',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  relation: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
});

export default React.memo(MemberListItem);
