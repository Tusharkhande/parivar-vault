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
import OverflowMenu from '../components/ui/OverflowMenu';
import OverflowMenuItem from '../components/ui/OverflowMenuItem';
import { showSuccess } from '../utils/toast';
import EmptyState from '../components/ui/EmptyState';
import MemberAvatar from '../components/ui/MemberAvatar';
import { MemberListSkeleton } from '../components/ui/Skeleton';

const MembersScreen = ({ navigation }) => {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const { members, documents, deleteMember } = useAppContext();
  
  const [memberToDelete, setMemberToDelete] = useState(null);
  const [loading, setLoading] = useState(true);

  React.useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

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
        style={styles.tile} 
        activeOpacity={0.7}
        onPress={() => navigation.navigate('MemberDetail', { memberId: item.id })}
      >
        <MemberAvatar member={item} size={48} color={relationColor} />
        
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
        
        <View style={styles.menuBtn}>
          <OverflowMenu triggerIcon={<Icon name="dots-vertical" size={24} color={COLORS.textSecondary} />}>
            <OverflowMenuItem icon="eye" title={t('common.view', 'View')} onPress={() => navigation.navigate('MemberDetail', { memberId: item.id })} />
            <OverflowMenuItem icon="pencil" title={t('common.edit', 'Edit')} onPress={() => navigation.navigate('MemberForm', { editMode: true, member: item })} />
            <View style={{ height: 1, backgroundColor: COLORS.borderLight, marginVertical: 4 }} />
            <OverflowMenuItem icon="delete" title={t('common.delete', 'Delete')} onPress={() => setMemberToDelete(item)} destructive />
          </OverflowMenu>
        </View>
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
      {loading ? (
        <MemberListSkeleton count={4} />
      ) : (
      <FlatList
        data={members}
        keyExtractor={item => item.id}
        renderItem={renderMember}
        contentContainerStyle={[styles.listContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="account-group-outline"
            title={t('emptyState.members.title', 'No Family Members')}
            subtitle={t('emptyState.members.desc', 'Add your family members before organizing documents.')}
            actionText={t('member.addTitle', 'Add Member')}
            onAction={() => navigation.navigate('MemberForm')}
          />
        }
      />
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmModal
        visible={!!memberToDelete}
        title={t('common.delete', 'Delete')}
        message={memberToDelete ? `${t('member.deleteConfirm', { name: memberToDelete.name })} ${t('member.deleteWarning', 'This will also delete all their documents.')}` : ''}
        confirmText={t('common.delete', 'Delete')}
        cancelText={t('common.cancel', 'Cancel')}
        danger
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
});

export default MembersScreen;
