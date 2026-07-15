import React, { useMemo, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Text, StatusBar, BackHandler } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppContext } from '../store';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, SELECTION } from '../constants/theme';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { formatDate } from '../utils/dateUtils';
import { getCategoryTransKey } from '../constants/templates';
import { useSelectionModeContext, useSelectionStateContext } from '../context/SelectionContext';
import SelectionHeader from '../components/SelectionHeader';
import BulkActionBar from '../components/BulkActionBar';
import BulkShareSheet from '../components/BulkShareSheet';
import BulkProgressSheet from '../components/BulkProgressSheet';
import ConfirmModal from '../components/ConfirmModal';
import { useBulkActions } from '../hooks/useBulkActions';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';

const ReminderCard = React.memo(({ item, member, t, fontFamily, isSelectionMode, isSelected, onToggle, onLongPress, navigation }) => {
  const expiryTime = new Date(item.expiryDate).getTime();
  const isExpired = expiryTime < Date.now();
  const daysLeft = Math.ceil((expiryTime - Date.now()) / (1000 * 60 * 60 * 24));
  
  const catTransKey = getCategoryTransKey(item.category);
  const catTranslated = t(`documents.categories.${catTransKey}`, item.category);

  return (
    <TouchableOpacity
      style={[styles.card, SHADOWS.sm, isExpired && styles.cardExpired]}
      activeOpacity={0.7}
      delayLongPress={400}
      onPress={isSelectionMode ? () => onToggle(item.id) : () => navigation.navigate('DocumentViewer', { documentId: item.id })}
      onLongPress={isSelectionMode ? null : () => onLongPress(item.id)}
    >
      {isSelectionMode && isSelected && (
        <View style={[StyleSheet.absoluteFill, styles.selectedOverlay]} />
      )}
      <View style={styles.cardLeft}>
        <Icon name={isExpired ? 'alert-circle' : 'clock-outline'} size={24} color={isExpired ? COLORS.error : COLORS.saffron} />
      </View>
      <View style={styles.cardContent}>
        <Text style={[styles.cardTitle, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
        {member && <Text style={[styles.cardSub, { fontFamily }]}>{member.name} • {catTranslated}</Text>}
        <Text style={[styles.expiryLabel, { fontFamily, color: isExpired ? COLORS.error : COLORS.saffron }]}>
          {isExpired ? t('reminders.expiredDaysAgo', { days: Math.abs(daysLeft) }) : daysLeft === 0 ? t('reminders.expiresToday') : t('reminders.expiresIn', { days: daysLeft })}
        </Text>
      </View>
      <Text style={[styles.dateText, { fontFamily }]}>{formatDate(item.expiryDate)}</Text>
    </TouchableOpacity>
  );
}, (prev, next) => {
  return prev.isSelected === next.isSelected &&
         prev.isSelectionMode === next.isSelectionMode &&
         prev.item === next.item;
});

const RemindersScreen = ({ navigation }) => {
  const isFocused = useIsFocused();
  const { documents, members } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  
  const { isSelectionMode, exitSelectionMode, enterSelectionMode } = useSelectionModeContext();
  const { isSelected, toggleSelection, selectedCount } = useSelectionStateContext();
  const { progress, hideProgress, handleDelete, handleShareIndividually, handleShareZip, handleDownload } = useBulkActions();

  const [shareSheetVisible, setShareSheetVisible] = React.useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = React.useState(false);

  const expiringDocs = useMemo(() => {
    return documents
      .filter(doc => doc.expiryDate)
      .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime());
  }, [documents]);

  useFocusEffect(
    useCallback(() => {
      const onBackPress = () => {
        if (isSelectionMode) {
          exitSelectionMode();
          return true;
        }
        return false;
      };
      const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
      return () => subscription.remove();
    }, [isSelectionMode, exitSelectionMode])
  );



  const nodocsMembers = useMemo(() => {
    return members.filter(member => {
      return !documents.some(d => d.memberId === member.id);
    });
  }, [members, documents]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      {isFocused && <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />}
      
      <SelectionHeader allSelectableIds={expiringDocs.map(d => d.id)} />
      
      <View style={styles.header}>
        <Icon name="bell-ring-outline" size={22} color={COLORS.saffron} />
        <Text style={[styles.headerTitle, { fontFamily }]}>{t('reminders.title')}</Text>
      </View>
      <FlatList
        data={expiringDocs}
        keyExtractor={item => item.id}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        windowSize={10}
        initialNumToRender={8}
        getItemLayout={(data, index) => ({ length: 80, offset: 80 * index, index })}
        renderItem={({ item }) => (
          <ReminderCard 
            item={item}
            member={members.find(m => m.id === item.memberId)}
            t={t}
            fontFamily={fontFamily}
            isSelectionMode={isSelectionMode}
            isSelected={isSelected(item.id)}
            onToggle={toggleSelection}
            onLongPress={enterSelectionMode}
            navigation={navigation}
          />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          expiringDocs.length === 0 && nodocsMembers.length === 0 ? (
            <View style={styles.empty}>
              <Icon name="check-circle-outline" size={48} color={COLORS.success} />
              <Text style={[styles.emptyText, { fontFamily }]}>{t('reminders.noReminders')}</Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          nodocsMembers.length > 0 ? (
            <View style={styles.nodocsSection}>
              {expiringDocs.length > 0 && <View style={styles.divider} />}
              <View style={styles.sectionHeader}>
                <Icon name="folder-alert" size={20} color={COLORS.primary} />
                <Text style={[styles.sectionTitle, { fontFamily }]}>{t('dashboard.urgentAlerts', 'Needs Attention')}</Text>
              </View>
              {nodocsMembers.map(member => (
                <TouchableOpacity
                  key={member.id}
                  style={[styles.card, SHADOWS.sm, { borderColor: COLORS.primary + '30' }]}
                  activeOpacity={0.7}
                  onPress={() => navigation.navigate('DocumentForm', { memberId: member.id, editMode: false })}
                >
                  <View style={styles.cardLeft}>
                    <Icon name="folder-alert-outline" size={24} color={COLORS.primary} />
                  </View>
                  <View style={styles.cardContent}>
                    <Text style={[styles.cardTitle, { fontFamily }]} numberOfLines={1}>{member.name}</Text>
                    <Text style={[styles.cardSub, { fontFamily }]}>{t('dashboard.noDocuments', 'No documents added')}</Text>
                  </View>
                  <View style={styles.addBtn}>
                     <Text style={[styles.addBtnText, { fontFamily }]}>{t('common.add', 'Add')} +</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ) : null
        }
      />
      <BulkActionBar 
        showMove={false}
        onDelete={() => setDeleteModalVisible(true)}
        onShare={() => setShareSheetVisible(true)}
        onDownload={handleDownload}
      />

      <BulkShareSheet
        visible={shareSheetVisible}
        onClose={() => setShareSheetVisible(false)}
        onZip={() => { setShareSheetVisible(false); handleShareZip(); }}
        onIndividual={() => { setShareSheetVisible(false); handleShareIndividually(); }}
        onDownload={() => { setShareSheetVisible(false); handleDownload(); }}
      />

      <BulkProgressSheet
        visible={progress.visible}
        title={progress.title}
        message={progress.message}
        current={progress.current}
        total={progress.total}
        isComplete={progress.isComplete}
        onClose={hideProgress}
      />

      <ConfirmModal
        visible={deleteModalVisible}
        title={t('bulk.deleteTitle', { count: selectedCount })}
        message={t('bulk.deleteBody', { count: selectedCount })}
        confirmText={t('common.delete')}
        danger
        onConfirm={() => {
          setDeleteModalVisible(false);
          handleDelete();
        }}
        onCancel={() => setDeleteModalVisible(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  header: { flexDirection: 'row', alignItems: 'center', padding: 20, paddingTop: 16, gap: 8 },
  headerTitle: { fontSize: 20, fontWeight: '600', color: COLORS.textPrimary },
  list: { paddingHorizontal: 16, paddingBottom: 100 },
  card: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.lg,
    flexDirection: 'row', alignItems: 'center', padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: 'transparent', overflow: 'hidden'
  },
  selectedOverlay: {
    backgroundColor: SELECTION.overlayColor,
    opacity: SELECTION.overlayOpacity,
    borderRadius: RADIUS.lg,
    borderWidth: SELECTION.borderWidth,
    borderColor: SELECTION.borderColor,
    zIndex: 5,
  },
  cardExpired: { borderColor: COLORS.error + '30' },
  cardLeft: { marginRight: 12 },
  cardContent: { flex: 1 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  cardSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  expiryLabel: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  dateText: { fontSize: 12, color: COLORS.textMuted },
  empty: { alignItems: 'center', marginTop: 80 },
  emptyText: { fontSize: 15, color: COLORS.textMuted, marginTop: 12 },
  nodocsSection: {
    marginTop: 10,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: 20,
    marginTop: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  addBtn: {
    backgroundColor: COLORS.primary + '10',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.md,
  },
  addBtnText: {
    color: COLORS.primary,
    fontSize: 12,
    fontWeight: '700',
  }
});

export default RemindersScreen;
