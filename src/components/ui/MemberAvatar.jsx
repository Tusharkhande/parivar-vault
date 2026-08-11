import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { COLORS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const getInitials = (name) => {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
};

const MemberAvatar = ({ member, size = 80, style, color = COLORS.primary, fallbackColor }) => {
  const fontFamily = useLanguageFont();
  
  const width = size;
  const height = size;
  const borderRadius = size / 2;
  const fontSize = size * 0.35;
  
  const bgColor = fallbackColor || (color + '15');

  return (
    <View style={[{ width, height, borderRadius, backgroundColor: bgColor }, styles.container, style]}>
      {member?.avatarPath ? (
        <Image source={{ uri: member.avatarPath, cache: 'force-cache' }} style={styles.image} resizeMode="cover" />
      ) : (
        <Text style={[styles.initials, { fontFamily, fontSize, color }]}>
          {getInitials(member?.name)}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  initials: {
    fontWeight: '700',
  },
});

export default React.memo(MemberAvatar);
