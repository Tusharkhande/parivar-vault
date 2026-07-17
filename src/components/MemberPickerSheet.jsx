import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, FlatList, Image, TouchableWithoutFeedback } from 'react-native';
import Animated, { useSharedValue, useAnimatedStyle, withTiming, withSpring, runOnJS } from 'react-native-reanimated';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, RELATION_COLORS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useTranslation } from 'react-i18next';

const MemberPickerSheet = ({ visible, members, onClose, onSelect }) => {
  const [internalVisible, setInternalVisible] = useState(false);
  const translateY = useSharedValue(500);
  const opacity = useSharedValue(0);
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  useEffect(() => {
    if (visible) {
      setInternalVisible(true);
      translateY.value = withTiming(0, { duration: 250 });
      opacity.value = withTiming(1, { duration: 250 });
    } else {
      translateY.value = withTiming(500, { duration: 250 }, (isFinished) => {
        if (isFinished) runOnJS(setInternalVisible)(false);
      });
      opacity.value = withTiming(0, { duration: 250 });
    }
  }, [visible]);

  const handleClose = () => {
    translateY.value = withTiming(500, { duration: 250 }, (isFinished) => {
      if (isFinished) runOnJS(onClose)();
    });
    opacity.value = withTiming(0, { duration: 250 });
  };

  const handleSelect = (member) => {
    translateY.value = withTiming(500, { duration: 250 }, (isFinished) => {
      if (isFinished) {
        runOnJS(setInternalVisible)(false);
        runOnJS(onSelect)(member);
      }
    });
    opacity.value = withTiming(0, { duration: 250 });
  };

  const backdropStyle = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const sheetStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));

  if (!internalVisible && !visible) return null;

  const getInitials = (n) => n ? n.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={handleClose}>
          <Animated.View style={[styles.backdrop, backdropStyle]} />
        </TouchableWithoutFeedback>
        <Animated.View style={[styles.sheet, sheetStyle]}>
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { fontFamily }]}>{t('dashboard.selectMember')}</Text>
              <Text style={[styles.subtitle, { fontFamily }]}>{t('dashboard.selectMemberSubtitle')}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Icon name="close" size={24} color={COLORS.textSecondary} />
            </TouchableOpacity>
          </View>
          
          <FlatList
            data={members}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const relationColor = RELATION_COLORS[item.relation] || COLORS.indigo;
              return (
                <TouchableOpacity 
                  style={[styles.memberRow, SHADOWS.sm]} 
                  onPress={() => handleSelect(item)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.avatar, { backgroundColor: relationColor + '20' }]}>
                    {item.avatarPath ? (
                      <Image source={{ uri: item.avatarPath }} style={styles.avatarImg} />
                    ) : (
                      <Text style={[styles.avatarText, { color: relationColor, fontFamily }]}>{getInitials(item.name)}</Text>
                    )}
                  </View>
                  <View style={styles.memberInfo}>
                    <Text style={[styles.memberName, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
                    <Text style={[styles.memberRelation, { fontFamily, color: relationColor }]}>
                      {t(`relations.${item.relation.toLowerCase()}`, item.relation)}
                    </Text>
                  </View>
                  <Icon name="chevron-right" size={20} color={COLORS.border} />
                </TouchableOpacity>
              );
            }}
          />
        </Animated.View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: RADIUS['2xl'],
    borderTopRightRadius: RADIUS['2xl'],
    paddingHorizontal: 20,
    paddingTop: 24,
    paddingBottom: 40,
    maxHeight: '80%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  closeBtn: {
    padding: 4,
    backgroundColor: COLORS.bg,
    borderRadius: 20,
  },
  list: {
    paddingBottom: 20,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 12,
    borderRadius: RADIUS.lg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.03)',
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '700',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  memberRelation: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
});

export default MemberPickerSheet;
