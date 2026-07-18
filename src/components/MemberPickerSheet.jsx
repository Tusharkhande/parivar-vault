import React, { useMemo, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import BottomSheetContainer from './ui/BottomSheetContainer';
import MemberListItem from './ui/MemberListItem';
import EmptyState from './ui/EmptyState';
import { COLORS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';

const MemberPickerSheet = ({ 
  visible, 
  members, 
  onClose, 
  onSelect, 
  title, 
  subtitle, 
  onAddMember 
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

  const displayTitle = title || t('picker.chooseMember', 'Choose Member');
  const displaySubtitle = subtitle !== null ? (subtitle || t('picker.whoFor', 'Who is this document for?')) : null;

  return (
    <BottomSheetContainer
      visible={visible}
      onClose={onClose}
    >
      <View style={styles.header}>
        <View style={styles.headerTextWrap}>
          <Text style={[styles.title, { fontFamily }]}>{displayTitle}</Text>
          {displaySubtitle && (
            <Text style={[styles.subtitle, { fontFamily }]}>{displaySubtitle}</Text>
          )}
        </View>
        <TouchableOpacity onPress={onClose} style={styles.closeBtn} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
          <Icon name="close" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        {members.length === 0 ? (
          <EmptyState
            icon="account-group-outline"
            title={t('picker.noMembers', 'No family members yet')}
            subtitle={t('picker.addFirst', 'Add a family member before uploading documents.')}
            actionText={t('picker.addBtn', 'Add Member')}
            onAction={onAddMember}
          />
        ) : (
          <FlatList
            data={sortedMembers}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <MemberListItem 
                member={item} 
                onPress={() => handleSelect(item)} 
              />
            )}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
          />
        )}
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerTextWrap: {
    flex: 1,
    paddingRight: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '400',
  },
  closeBtn: {
    padding: 4,
    backgroundColor: COLORS.bg,
    borderRadius: 16,
  },
  content: {
    minHeight: 180,
  },
  listContainer: {
    paddingBottom: 24,
  }
});

export default React.memo(MemberPickerSheet);
