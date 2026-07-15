import React, { useMemo, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ScrollView, Text, TextInput, StatusBar, Image, BackHandler } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import RNFS from 'react-native-fs';
import { useAppContext } from '../store';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS, SELECTION } from '../constants/theme';
import { useTranslation } from 'react-i18next';
import { getCategoryTransKey } from '../constants/templates';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { useSelectionModeContext, useSelectionStateContext } from '../context/SelectionContext';
import SelectionHeader from '../components/SelectionHeader';
import BulkActionBar from '../components/BulkActionBar';
import BulkShareSheet from '../components/BulkShareSheet';
import BulkProgressSheet from '../components/BulkProgressSheet';
import BulkMoveModal from '../components/BulkMoveModal';
import ConfirmModal from '../components/ConfirmModal';
import { useBulkActions } from '../hooks/useBulkActions';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';

const DocCard = React.memo(({ item, isSelectionMode, isSelected, onToggle, onLongPress, members, t, fontFamily, navigation }) => {
  const member = members.find(m => m.id === item.memberId);
  const isExpired = item.expiryDate && new Date(item.expiryDate).getTime() < Date.now();
  const catColor = CATEGORY_COLORS[item.category] || COLORS.textSecondary;

  const [isLarge, setIsLarge] = React.useState(false);
  
  React.useEffect(() => {
    let isMounted = true;
    if (item.filePath) {
      RNFS.stat(item.filePath.replace('file://', ''))
        .then(stat => {
          if (isMounted && parseInt(stat.size, 10) > 10 * 1024 * 1024) {
            setIsLarge(true);
          }
        }).catch(() => {});
    }
    return () => { isMounted = false };
  }, [item.filePath]);

  const catTransKey = getCategoryTransKey(item.category);
  const catTranslated = t(`documents.categories.${catTransKey}`, item.category);

  return (
    <TouchableOpacity
      style={[styles.card, SHADOWS.sm]}
      activeOpacity={0.7}
      delayLongPress={400}
      onPress={isSelectionMode ? () => onToggle(item.id) : () => navigation.navigate('DocumentViewer', { documentId: item.id })}
      onLongPress={isSelectionMode ? null : () => onLongPress(item.id)}
    >
      {isSelectionMode && isSelected && (
        <View style={[StyleSheet.absoluteFill, styles.selectedOverlay]} />
      )}
      <View style={styles.cardContent}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={[styles.catDot, { backgroundColor: catColor }]} />
          <Text style={[styles.cardTitle, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
        </View>
        <View style={styles.cardMeta}>
          <View style={[styles.badge, { backgroundColor: catColor + '15' }]}>
            <Text style={[styles.badgeText, { color: catColor, fontFamily }]}>{catTranslated}</Text>
          </View>
          {isExpired && (
            <View style={[styles.badge, { backgroundColor: COLORS.errorSoft }]}>
              <Text style={[styles.badgeText, { color: COLORS.error, fontFamily }]}>Expired</Text>
            </View>
          )}
          {isLarge && (
            <View style={[styles.badge, { backgroundColor: COLORS.warningSoft }]}>
              <Text style={[styles.badgeText, { color: COLORS.warning, fontFamily }]}>Large File</Text>
            </View>
          )}
        </View>
        {member && <Text style={[styles.cardSub, { fontFamily }]}>{member.name}</Text>}
      </View>
    </TouchableOpacity>
  );
}, (prev, next) => {
  return prev.isSelected === next.isSelected &&
         prev.isSelectionMode === next.isSelectionMode &&
         prev.item === next.item;
});

const VaultScreen = ({ navigation }) => {
  const isFocused = useIsFocused();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const { documents, members } = useAppContext();
  const { isSelectionMode, exitSelectionMode, enterSelectionMode } = useSelectionModeContext();
  const { isSelected, toggleSelection, selectedCount } = useSelectionStateContext();
  const { progress, hideProgress, handleDelete, handleShareIndividually, handleShareZip, handleDownload, handleMove } = useBulkActions();

  const [shareSheetVisible, setShareSheetVisible] = React.useState(false);
  const [moveModalVisible, setMoveModalVisible] = React.useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = React.useState(false);

  const filteredDocs = useMemo(() => {
    const result = [...documents];
    result.sort((a, b) => b.dateAdded - a.dateAdded);
    return result;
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



  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      {isFocused && <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />}
      
      <SelectionHeader allSelectableIds={filteredDocs.map(d => d.id)} />
      
      {/* Search */}
      <TouchableOpacity 
        style={[styles.searchContainer, isSelectionMode && { opacity: 0 }]}
        activeOpacity={0.8}
        onPress={() => !isSelectionMode && navigation.navigate('Search', { autoFocus: true })}
        disabled={isSelectionMode}
      >
        <Icon name="magnify" size={20} color={COLORS.textMuted} />
        <Text style={[styles.searchInput, { fontFamily, color: COLORS.textMuted }]}>
          {t('common.search')}
        </Text>
      </TouchableOpacity>

      <FlatList
        data={filteredDocs}
        keyExtractor={item => item.id}
        removeClippedSubviews={true}
        maxToRenderPerBatch={10}
        windowSize={10}
        initialNumToRender={8}
        getItemLayout={(data, index) => ({ length: 96, offset: 96 * index, index })}
        renderItem={({ item }) => (
          <DocCard 
            item={item} 
            isSelectionMode={isSelectionMode}
            isSelected={isSelected(item.id)}
            onToggle={toggleSelection}
            onLongPress={enterSelectionMode}
            members={members}
            t={t}
            fontFamily={fontFamily}
            navigation={navigation}
          />
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Image source={require('../assets/images/logo_icon.png')} style={styles.watermark} resizeMode="contain" />
            <Icon name="file-search-outline" size={48} color={COLORS.textMuted} />
            <Text style={[styles.emptyText, { fontFamily }]}>{t('documents.noDocuments')}</Text>
          </View>
        }
      />
      <BulkActionBar 
        showMove={true}
        onDelete={() => setDeleteModalVisible(true)}
        onShare={() => setShareSheetVisible(true)}
        onMove={() => setMoveModalVisible(true)}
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

      <BulkMoveModal
        visible={moveModalVisible}
        onClose={() => setMoveModalVisible(false)}
        selectedCount={selectedCount}
        onMove={(memberId) => {
          setMoveModalVisible(false);
          handleMove(memberId);
        }}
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
  searchContainer: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.white, margin: 16, marginBottom: 8,
    paddingHorizontal: 14, borderRadius: RADIUS.lg,
    borderWidth: 1, borderColor: COLORS.border,
  },
  searchInput: { flex: 1, paddingVertical: 12, paddingLeft: 8, fontSize: 15, color: COLORS.textPrimary },
  list: { padding: 16, paddingBottom: 100 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, flexDirection: 'row', marginBottom: 12, overflow: 'hidden', borderWidth: 1, borderColor: 'transparent' },
  selectedOverlay: {
    backgroundColor: SELECTION.overlayColor,
    opacity: SELECTION.overlayOpacity,
    borderRadius: RADIUS.lg,
    borderWidth: SELECTION.borderWidth,
    borderColor: SELECTION.borderColor,
    zIndex: 5,
  },
  cardContent: { flex: 1, padding: 16 },
  catDot: { width: 8, height: 8, borderRadius: 4, marginRight: 8 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary, flex: 1 },
  cardMeta: { flexDirection: 'row', marginTop: 6, gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  cardSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 15, color: COLORS.textMuted, marginTop: 12 },
  watermark: { position: 'absolute', top: 20, width: 80, height: 80, opacity: 0.05 },
});

export default VaultScreen;
