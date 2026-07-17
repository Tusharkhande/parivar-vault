import React, { useState, useMemo } from 'react';
import { 
  View, Text, StyleSheet, FlatList, TouchableOpacity, 
  Image, StatusBar, Keyboard 
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../store';
import { COLORS, RELATION_COLORS, SHADOWS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import ConfirmModal from '../components/ConfirmModal';
import MemberActionSheet from '../components/MemberActionSheet';
import { showSuccess } from '../utils/toast';

const MembersScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const { members, documents, deleteMember } = useAppContext();
  
  const [activeMenuMember, setActiveMenuMember] = useState(null);
  const [memberToDelete, setMemberToDelete] = useState(null);

  const getInitials = (name) => name ? name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?';

  const confirmDelete = async () => {
    if (memberToDelete) {
      await deleteMember(memberToDelete.id);
      showSuccess(t('common.success', 'Success'), `${memberToDelete.name} deleted`);
      setMemberToDelete(null);
    }
  };

  const renderMember = ({ item }) => {
    const relationColor = RELATION_COLORS[item.relation] || COLORS.primary;
    const memberDocs = documents.filter(d => d.memberId === item.id);
    
    return (
      <TouchableOpacity 
        style={[styles.tile, SHADOWS.sm]} 
        activeOpacity={0.7}
        onPress={() => navigation.navigate('MemberDetail', { memberId: item.id })}
      >
        {item.avatarPath ? (
          <Image source={{ uri: item.avatarPath }} style={styles.tileAvatar} />
        ) : (
          <View style={[styles.tileAvatarFallback, { backgroundColor: relationColor + '15' }]}>
            <Text style={[styles.tileAvatarText, { color: relationColor, fontFamily }]}>{getInitials(item.name)}</Text>
          </View>
        )}
        
        <View style={styles.tileContent}>
          <Text style={[styles.tileName, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
          <View style={styles.tileMeta}>
            <Text style={[styles.tileRelation, { fontFamily, color: relationColor }]}>
              {t(`relations.${item.relation.toLowerCase()}`, item.relation)}
            </Text>
            <Text style={styles.metaDot}>•</Text>
            <Text style={[styles.tileDocsCount, { fontFamily }]}>{memberDocs.length} docs</Text>
          </View>
        </View>
        
        <TouchableOpacity style={styles.menuBtn} onPress={() => setActiveMenuMember(item)}>
          <Icon name="dots-vertical" size={24} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <SafeAreaView edges={['top']} style={{ backgroundColor: COLORS.white }} /> 
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.white} />
      
      {/* APP BAR */}
      <View style={styles.appBar}>
        <Text style={[styles.appBarTitle, { fontFamily }]}>{t('dashboard.familyMembersSection', 'Family Members')}</Text>
        <View style={styles.appBarActions}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('HomeTab', { screen: 'Search' })}>
            <Icon name="magnify" size={26} color={COLORS.textPrimary} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.navigate('MemberForm')}>
            <Icon name="account-plus-outline" size={26} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Member List */}
      <FlatList
        data={members}
        keyExtractor={item => item.id}
        renderItem={renderMember}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <View style={styles.emptyIconWrap}>
              <Icon name="account-group-outline" size={64} color={COLORS.primaryLighter} />
            </View>
            <Text style={[styles.emptyTitle, { fontFamily }]}>{t('member.emptyTitle', 'No Members Found')}</Text>
            <Text style={[styles.emptyDesc, { fontFamily }]}>
              {t('member.emptyDesc', 'Add your first family member to get started.')}
            </Text>
            <TouchableOpacity 
              style={styles.emptyActionBtn}
              onPress={() => navigation.navigate('MemberForm')}
            >
              <Text style={[styles.emptyActionText, { fontFamily }]}>{t('member.addMember', 'Add Member')}</Text>
            </TouchableOpacity>
          </View>
        }
      />

      {/* Member Action Sheet */}
      <MemberActionSheet
        visible={!!activeMenuMember}
        member={activeMenuMember}
        onClose={() => setActiveMenuMember(null)}
        onView={() => navigation.navigate('MemberDetail', { memberId: activeMenuMember.id })}
        onEdit={() => navigation.navigate('MemberForm', { editMode: true, member: activeMenuMember })}
        onDelete={() => setMemberToDelete(activeMenuMember)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        visible={!!memberToDelete}
        title={t('member.deleteTitle', 'Delete Member?')}
        message={t('member.deleteConfirm', 'Are you sure you want to delete this member? All their documents will also be permanently deleted. This action cannot be undone.')}
        confirmText={t('common.delete', 'Delete')}
        cancelText={t('common.cancel', 'Cancel')}
        isDestructive={true}
        onConfirm={confirmDelete}
        onCancel={() => setMemberToDelete(null)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  appBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  appBarTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  appBarActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    padding: 8,
    marginLeft: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceVariant,
  },
  listContent: {
    padding: 16,
  },
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
  },
  tileAvatar: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
  },
  tileAvatarFallback: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tileAvatarText: {
    fontSize: 18,
    fontWeight: '700',
  },
  tileContent: {
    flex: 1,
    marginLeft: 16,
  },
  tileName: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  tileMeta: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  tileRelation: {
    fontSize: 13,
    fontWeight: '500',
  },
  metaDot: {
    color: COLORS.textMuted,
    marginHorizontal: 6,
    fontSize: 12,
  },
  tileDocsCount: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  menuBtn: {
    padding: 8,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
  },
  emptyIconWrap: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    ...SHADOWS.md,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyDesc: {
    fontSize: 16,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  emptyActionBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: RADIUS.lg,
    ...SHADOWS.md,
  },
  emptyActionText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});

export default MembersScreen;
