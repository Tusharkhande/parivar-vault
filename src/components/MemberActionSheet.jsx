import React from 'react';
import { View, StyleSheet, TouchableOpacity, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import BottomSheetContainer from './ui/BottomSheetContainer';
import ActionSheetHeader from './ui/ActionSheetHeader';
import ActionRow from './ui/ActionRow';

const MemberActionSheet = ({ visible, member, onClose, onView, onEdit, onDelete }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const handleAction = (action) => {
    if (action) {
      action();
    }
    onClose();
  };

  return (
    <BottomSheetContainer visible={visible} onClose={onClose}>
      {member && (
        <View style={styles.headerContainer}>
          <ActionSheetHeader 
            title={member.name} 
            subtitle={t(`relations.${member.relation.toLowerCase()}`, member.relation)} 
            icon="account-outline" 
            iconColor={COLORS.primary} 
          />
        </View>
      )}

      <View style={styles.actions}>
        <ActionRow 
          icon="pencil" 
          title={t('member.editMember', 'Edit Member')} 
          onPress={() => handleAction(onEdit)} 
          color={COLORS.primary} 
        />

        <View style={styles.divider} />

        <ActionRow 
          icon="delete" 
          title={t('member.deleteMember', 'Delete Member')} 
          subtitle={t('member.deleteWarningSubtitle', 'Remove this member and all associated documents.')} 
          onPress={() => handleAction(onDelete)} 
          destructive 
        />
      </View>
      
      <View style={styles.cancelWrap}>
        <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
          <Text style={[styles.cancelText, { fontFamily }]}>{t('common.cancel', 'Cancel')}</Text>
        </TouchableOpacity>
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    marginBottom: 8,
  },
  actions: {
    paddingBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 8,
    marginHorizontal: 24,
  },
  cancelWrap: {
    paddingHorizontal: 24,
    paddingTop: 8,
    paddingBottom: 16,
  },
  cancelBtn: {
    backgroundColor: COLORS.surfaceVariant,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  }
});

export default MemberActionSheet;
