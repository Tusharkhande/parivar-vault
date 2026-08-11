import React, { useMemo, useCallback } from 'react';
import { View, StyleSheet, FlatList } from 'react-native';
import { useTranslation } from 'react-i18next';
import BottomSheetContainer from './ui/BottomSheetContainer';
import MemberListItem from './ui/MemberListItem';
import EmptyState from './ui/EmptyState';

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

  return (
    <BottomSheetContainer
      visible={visible}
      onClose={onClose}
      title={displayTitle}
      subtitle={displaySubtitle}
    >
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
            renderItem={renderItem}
            initialNumToRender={10}
            maxToRenderPerBatch={10}
            windowSize={5}
            removeClippedSubviews={true}
            updateCellsBatchingPeriod={50}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
          />
        )}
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
});

export default React.memo(MemberPickerSheet);
