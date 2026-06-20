import React, { useState, useMemo } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, ScrollView, Text, TextInput, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import RNFS from 'react-native-fs';
import { useAppContext } from '../store';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS } from '../constants/theme';
import { useTranslation } from 'react-i18next';
import { getCategoryTransKey } from '../constants/templates';
import { useLanguageFont } from '../hooks/useLanguageFont';

const VaultScreen = ({ navigation }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const { documents, members } = useAppContext();
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('dateAdded');

  const filteredDocs = useMemo(() => {
    let result = documents;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(doc => doc.name.toLowerCase().includes(q) || doc.category.toLowerCase().includes(q));
    }
    result.sort((a, b) => {
      if (sortBy === 'dateAdded') return b.dateAdded - a.dateAdded;
      if (sortBy === 'expiryDate') {
        const dateA = a.expiryDate ? new Date(a.expiryDate).getTime() : Infinity;
        const dateB = b.expiryDate ? new Date(b.expiryDate).getTime() : Infinity;
        return dateA - dateB;
      }
      return 0;
    });
    return result;
  }, [documents, searchQuery, sortBy]);

  const DocCard = ({ item }) => {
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
        onPress={() => navigation.navigate('DocumentViewer', { documentId: item.id })}
      >
        <View style={[styles.cardBorder, { backgroundColor: catColor }]} />
        <View style={styles.cardContent}>
          <Text style={[styles.cardTitle, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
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
  };

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      {/* Search */}
      <TouchableOpacity 
        style={styles.searchContainer}
        activeOpacity={0.8}
        onPress={() => navigation.navigate('Search')}
      >
        <Icon name="magnify" size={20} color={COLORS.textMuted} />
        <Text style={[styles.searchInput, { fontFamily, color: COLORS.textMuted }]}>
          {t('common.search')}
        </Text>
      </TouchableOpacity>

      {/* Sort */}
      <View style={styles.sortRow}>
        {['dateAdded', 'expiryDate'].map(s => (
          <TouchableOpacity
            key={s}
            style={[styles.sortChip, sortBy === s && styles.sortChipActive]}
            onPress={() => setSortBy(s)}
          >
            <Text style={[styles.sortText, { fontFamily }, sortBy === s && styles.sortTextActive]}>
              {s === 'dateAdded' ? t('common.sort') : t('documents.expiryDate')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredDocs}
        keyExtractor={item => item.id}
        renderItem={({ item }) => <DocCard item={item} />}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Icon name="file-search-outline" size={48} color={COLORS.textMuted} />
            <Text style={[styles.emptyText, { fontFamily }]}>{t('documents.noDocuments')}</Text>
          </View>
        }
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
  sortRow: { flexDirection: 'row', paddingHorizontal: 16, gap: 8, marginBottom: 8 },
  sortChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: COLORS.white, borderWidth: 1, borderColor: COLORS.border },
  sortChipActive: { backgroundColor: COLORS.indigo, borderColor: COLORS.indigo },
  sortText: { fontSize: 13, fontWeight: '500', color: COLORS.textSecondary },
  sortTextActive: { color: COLORS.white },
  list: { padding: 16, paddingBottom: 100 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.lg, flexDirection: 'row', marginBottom: 10, overflow: 'hidden' },
  cardBorder: { width: 4 },
  cardContent: { flex: 1, padding: 14 },
  cardTitle: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  cardMeta: { flexDirection: 'row', marginTop: 6, gap: 6 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999 },
  badgeText: { fontSize: 11, fontWeight: '600' },
  cardSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 4 },
  empty: { alignItems: 'center', marginTop: 60 },
  emptyText: { fontSize: 15, color: COLORS.textMuted, marginTop: 12 },
});

export default VaultScreen;
