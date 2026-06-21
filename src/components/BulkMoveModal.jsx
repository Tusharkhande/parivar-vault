import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TouchableWithoutFeedback, FlatList, Image } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { COLORS, SHADOWS, RADIUS, RELATION_COLORS } from '../constants/theme';
import { useAppContext } from '../store';

const BulkMoveModal = ({ visible, onClose, onMove, selectedCount }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const { members } = useAppContext();

  const getInitials = (name) => name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);

  const renderMember = ({ item }) => {
    const relColor = RELATION_COLORS[item.relation] || COLORS.indigo;
    const relationTranslated = t(`member.relations.${item.relation.toLowerCase()}`, item.relation);

    return (
      <TouchableOpacity 
        style={styles.memberCard} 
        onPress={() => onMove(item.id)}
        activeOpacity={0.7}
      >
        <View style={[styles.avatar, { backgroundColor: relColor + '15' }]}>
          {item.avatarPath ? (
            <Image source={{ uri: item.avatarPath }} style={styles.avatarImg} />
          ) : (
            <Text style={[styles.avatarInitials, { color: relColor, fontFamily }]}>
              {getInitials(item.name)}
            </Text>
          )}
        </View>
        <View style={styles.memberInfo}>
          <Text style={[styles.memberName, { fontFamily }]}>{item.name}</Text>
          <Text style={[styles.memberRelation, { fontFamily }]}>{relationTranslated}</Text>
        </View>
        <Icon name="chevron-right" size={20} color={COLORS.textMuted} />
      </TouchableOpacity>
    );
  };

  if (!visible) return null;

  return (
    <Modal visible={true} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.modal}>
              <View style={styles.header}>
                <Text style={[styles.title, { fontFamily }]}>{t('bulk.moveTitle', { count: selectedCount })}</Text>
                <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                  <Icon name="close" size={24} color={COLORS.textSecondary} />
                </TouchableOpacity>
              </View>
              
              <FlatList
                data={members}
                keyExtractor={item => item.id}
                renderItem={renderMember}
                contentContainerStyle={styles.list}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  <Text style={[styles.emptyText, { fontFamily }]}>No members found</Text>
                }
              />
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  modal: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    maxHeight: '80%',
    ...SHADOWS.lg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  closeBtn: {
    padding: 4,
    marginRight: -4,
  },
  list: {
    padding: 8,
  },
  memberCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: RADIUS.lg,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    fontSize: 16,
    fontWeight: '700',
  },
  memberInfo: {
    flex: 1,
    marginLeft: 12,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  memberRelation: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  emptyText: {
    textAlign: 'center',
    color: COLORS.textMuted,
    padding: 24,
  }
});

export default BulkMoveModal;
