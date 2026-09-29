import React, { useMemo, useCallback } from 'react';
import { View, StyleSheet, FlatList, Modal, Text, TouchableOpacity, TouchableWithoutFeedback } from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import BottomSheetContainer from './ui/BottomSheetContainer';
import MemberListItem from './ui/MemberListItem';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';

const MemberPickerSheet = ({ 
  visible, 
  members, 
  onClose, 
  onSelect, 
  title, 
  subtitle, 
  onAddMember,
  selectedMemberId,
  selectedId,
}) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const sortedMembers = useMemo(() => {
    return [...members].sort((a, b) => {
      if (a.relation === 'Self') return -1;
      if (b.relation === 'Self') return 1;
      return 0;
    });
  }, [members]);

  const handleSelect = useCallback((member) => {
    onClose();
    setTimeout(() => {
      onSelect(member);
    }, 250);
  }, [onClose, onSelect]);

  const renderItem = useCallback(({ item }) => {
    const isSelected = item.id === selectedMemberId || item.id === selectedId;
    return (
      <MemberListItem 
        member={item} 
        isSelected={isSelected}
        trailingIcon={isSelected ? 'check-circle' : 'chevron-right'}
        onPress={() => handleSelect(item)} 
      />
    );
  }, [selectedMemberId, selectedId, handleSelect]);

  const displayTitle = title || t('picker.chooseMember', 'Choose Member');
  const displaySubtitle = subtitle !== null ? (subtitle || t('picker.whoFor', 'Who is this document for?')) : null;

  if (members.length === 0) {
    return (
      <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback>
              <View style={styles.dialogCard}>
                <View style={styles.dialogIconWrap}>
                  <Icon name="account-group-outline" size={32} color={COLORS.primary} />
                </View>
                <Text style={[styles.dialogTitle, { fontFamily }]}>
                  {t('picker.noMembersTitle', 'Add a family member first')}
                </Text>
                <Text style={[styles.dialogMessage, { fontFamily }]}>
                  {t('picker.noMembersMessage', 'Documents need to be linked to a family member. Add your first family member before uploading a document.')}
                </Text>
                <View style={styles.dialogActions}>
                  <TouchableOpacity 
                    style={[styles.dialogBtn, styles.dialogBtnCancel]} 
                    onPress={onClose}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.cancel', 'Cancel')}
                  >
                    <Text style={[styles.dialogBtnCancelText, { fontFamily }]}>
                      {t('common.cancel', 'Cancel')}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.dialogBtn, styles.dialogBtnPrimary]} 
                    onPress={() => {
                      onClose();
                      setTimeout(() => {
                        onAddMember && onAddMember();
                      }, 100);
                    }}
                    activeOpacity={0.7}
                    accessibilityRole="button"
                    accessibilityLabel={t('picker.addBtn', 'Add Member')}
                  >
                    <Text style={[styles.dialogBtnPrimaryText, { fontFamily }]}>
                      {t('picker.addBtn', 'Add Member')}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>
    );
  }

  return (
    <BottomSheetContainer
      visible={visible}
      onClose={onClose}
      title={displayTitle}
      subtitle={displaySubtitle}
    >
      <View style={styles.content}>
        <FlatList
          data={sortedMembers}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          initialNumToRender={10}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={true}
          updateCellsBatchingPeriod={50}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
        />
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    minHeight: 160,
    maxHeight: 460,
  },
  listContainer: {
    paddingBottom: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dialogCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 24,
    width: '100%',
    alignItems: 'center',
    ...SHADOWS.md,
  },
  dialogIconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary + '15',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  dialogTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 8,
    textAlign: 'center',
  },
  dialogMessage: {
    fontSize: 15,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  dialogActions: {
    flexDirection: 'row',
    width: '100%',
    gap: 12,
  },
  dialogBtn: {
    flex: 1,
    height: 48,
    borderRadius: RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dialogBtnCancel: {
    backgroundColor: COLORS.surfaceVariant,
  },
  dialogBtnCancelText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  dialogBtnPrimary: {
    backgroundColor: COLORS.saffron,
  },
  dialogBtnPrimaryText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.white,
  },
});

export default React.memo(MemberPickerSheet);
