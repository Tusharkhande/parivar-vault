import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../../hooks/useLanguageFont';
import { COLORS, SHADOWS, RELATION_COLORS } from '../../constants/theme';
import MemberAvatar from './MemberAvatar';

const MemberListItem = ({ member, onPress, isSelected = false, trailingIcon = 'chevron-right' }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  
  if (!member) return null;

  const relationColor = RELATION_COLORS[member.relation] || COLORS.indigo;

  return (
    <Pressable 
      style={({ pressed }) => [
        styles.container,
        isSelected && styles.containerSelected,
        pressed && styles.containerPressed
      ]} 
      onPress={onPress}
      android_ripple={{ color: 'rgba(26, 58, 107, 0.08)' }}
    >
      <MemberAvatar member={member} size={48} color={relationColor} />
      
      <View style={styles.info}>
        <Text 
          style={[
            styles.name, 
            { fontFamily }, 
            isSelected && styles.nameSelected
          ]} 
          numberOfLines={1}
        >
          {member.name}
        </Text>
        <Text style={[styles.relation, { fontFamily, color: relationColor }]}>
          {t(`relations.${member.relation.toLowerCase()}`, member.relation)}
        </Text>
      </View>
      
      {trailingIcon ? (
        <Icon 
          name={isSelected ? 'check-circle' : trailingIcon} 
          size={22} 
          color={isSelected ? COLORS.primary : 'rgba(0, 0, 0, 0.35)'} 
        />
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#FFFFFF', // Pure white background
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.07)', // 6-8% border opacity
    ...SHADOWS.sm,
    shadowOpacity: 0.02,
    height: 62,
  },
  containerSelected: {
    borderColor: COLORS.primary,
    borderWidth: 1.5,
    backgroundColor: '#EFF6FF',
  },
  containerPressed: {
    backgroundColor: '#F0F7FF', // Subtle light navy tint on pressed
  },
  info: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'center',
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
    letterSpacing: -0.2,
  },
  nameSelected: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  relation: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
});

export default React.memo(MemberListItem);
