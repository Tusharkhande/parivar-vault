import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Keyboard, ActivityIndicator, Alert, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import Animated, { FadeIn, FadeOut, SlideInUp } from 'react-native-reanimated';
import { useAppContext, storage } from '../store';
import { COLORS, RADIUS, SHADOWS, CATEGORY_COLORS } from '../constants/theme';
import { performSearch } from '../utils/searchUtils';
import SearchResultCard from '../components/SearchResultCard';
import SearchFilterSheet from '../components/SearchFilterSheet';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { CATEGORIES } from '../constants/templates';
import { useSelectionModeContext, useSelectionStateContext } from '../context/SelectionContext';
import SelectionHeader from '../components/SelectionHeader';
import BulkActionBar from '../components/BulkActionBar';
import BulkShareSheet from '../components/BulkShareSheet';
import EmptyState from '../components/ui/EmptyState';
import BulkProgressSheet from '../components/BulkProgressSheet';
import MemberPickerSheet from '../components/MemberPickerSheet';
import ConfirmModal from '../components/ConfirmModal';
import { useBulkActions } from '../hooks/useBulkActions';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { BackHandler } from 'react-native';
import { handleDirectShare } from '../utils/shareUtils';
import { deleteFile } from '../utils/fs';
import { showInfo } from '../utils/toast';
import { DocumentListSkeleton } from '../components/ui/Skeleton';

const SearchScreen = ({ route, navigation }) => {
  const isFocused = useIsFocused();
  const { t } = useTranslation();
  const { documents, members, suspendLock, resumeLock } = useAppContext();
  const fontFamily = useLanguageFont();
  const { isSelectionMode, exitSelectionMode, enterSelectionMode } = useSelectionModeContext();
  const { isSelected, toggleSelection, selectedCount } = useSelectionStateContext();
  const { progress, hideProgress, handleDelete, handleShareIndividually, handleShareZip, handleDownload, handleMove } = useBulkActions();
  const { saveDocuments } = useAppContext();
  
  const [query, setQuery] = useState('');
  const [results, setResults] = useState({ members: [], documents: [] });
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [recentSearches, setRecentSearches] = useState([]);
  const [showFilters, setShowFilters] = useState(false);
  
  const [shareSheetVisible, setShareSheetVisible] = useState(false);
  const [moveModalVisible, setMoveModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  const [singleMoveModalVisible, setSingleMoveModalVisible] = useState(false);
  const [singleDeleteModalVisible, setSingleDeleteModalVisible] = useState(false);
  const [actionDoc, setActionDoc] = useState(null);

  const handleActionShare = async (doc) => {
    if (doc) {
      suspendLock();
      const member = members.find(m => m.id === doc.memberId);
      await handleDirectShare(doc, member ? member.name : '');
      setTimeout(() => resumeLock(), 500);
    }
  };

  const handleActionEdit = (doc) => {
    if (doc) {
      navigation.navigate('DocumentForm', { editMode: true, document: doc, memberId: doc.memberId });
    }
  };

  const handleActionMove = (doc) => {
    if (doc) {
      setActionDoc(doc);
      setSingleMoveModalVisible(true);
    }
  };

  const handleActionDelete = (doc) => {
    if (doc) {
      setActionDoc(doc);
      setSingleDeleteModalVisible(true);
    }
  };

  const [filters, setFilters] = useState({
    types: ['member', 'document'],
    categories: [],
    members: [],
    status: 'all',
    sort: 'relevance'
  });

  const inputRef = useRef(null);
  const debounceTimer = useRef(null);
  const isNavigatingToDetail = useRef(false);

  const handleNavigateToDetail = useCallback((screen, params) => {
    isNavigatingToDetail.current = true;
    if (screen === 'MemberDetail' || screen === 'MemberForm') {
      navigation.navigate('HomeTab', {
        screen: screen,
        params: params
      });
    } else {
      navigation.navigate(screen, params);
    }
  }, [navigation]);

  useEffect(() => {
    const unsubscribeBlur = navigation.addListener('blur', () => {
      if (!isNavigatingToDetail.current) {
        setQuery('');
        setResults({ members: [], documents: [] });
        setHasSearched(false);
        setFilters({ types: ['member', 'document'], categories: [], members: [], status: 'all', sort: 'relevance' });
      }
    });
    
    const unsubscribeFocus = navigation.addListener('focus', () => {
      // Auto focus if we are not returning from a detail screen, and no filters are present
      if (!isNavigatingToDetail.current && !route?.params?.category && !route?.params?.filter) {
        setTimeout(() => {
          inputRef.current?.focus();
        }, 350);
      }
      isNavigatingToDetail.current = false;
    });

    return () => {
      unsubscribeBlur();
      unsubscribeFocus();
    };
  }, [navigation, route]);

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



  useEffect(() => {
    // Load recent searches on mount
    const saved = storage.getString('recentSearches');
    if (saved) {
      setRecentSearches(JSON.parse(saved));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Check for incoming route params dynamically
    if (route?.params?.category) {
      const cat = route.params.category;
      setFilters({ types: ['member', 'document'], categories: [cat], members: [], status: 'all', sort: 'relevance' });
      setQuery('');
      
      // Clear route params so they don't persist on next manual focus
      navigation.setParams({ category: undefined, filter: undefined });
    } else if (route?.params?.filter) {
      const f = route.params.filter;
      if (f === 'Valid') {
        setFilters({ types: ['member', 'document'], categories: [], members: [], status: 'valid', sort: 'relevance' });
      } else if (f === 'Expired') {
        setFilters({ types: ['member', 'document'], categories: [], members: [], status: 'expired', sort: 'relevance' });
      }
      setQuery('');
      
      navigation.setParams({ category: undefined, filter: undefined });
    }
  }, [route?.params?.category, route?.params?.filter, navigation]);

  const saveRecentSearch = (searchQuery) => {
    if (!searchQuery || searchQuery.trim().length < 2) return;
    
    setRecentSearches(prev => {
      const q = searchQuery.trim().toLowerCase();
      // Deduplicate and move to top
      const filtered = prev.filter(item => item.toLowerCase() !== q);
      const newRecents = [searchQuery.trim(), ...filtered].slice(0, 5);
      storage.set('recentSearches', JSON.stringify(newRecents));
      return newRecents;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    storage.remove('recentSearches');
  };

  const removeRecentSearch = (searchQuery) => {
    setRecentSearches(prev => {
      const newRecents = prev.filter(item => item !== searchQuery);
      storage.set('recentSearches', JSON.stringify(newRecents));
      return newRecents;
    });
  };

  // Run search
  const executeSearch = useCallback(async (searchQuery, currentFilters = filters) => {
    const hasActiveFilters = currentFilters.categories.length > 0 || 
                             currentFilters.status !== 'all' || 
                             currentFilters.members.length > 0;
                             
    if ((!searchQuery || searchQuery.trim() === '') && !hasActiveFilters) {
      setResults({ members: [], documents: [] });
      setHasSearched(false);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    setHasSearched(true);

    try {
      const res = await performSearch(searchQuery, members, documents, currentFilters, t);
      
      setResults(res);
      setIsSearching(false);
      
      if (res.members.length > 0 || res.documents.length > 0) {
        saveRecentSearch(searchQuery);
      }
    } catch (e) {
      if (__DEV__) console.error(e);
      setIsSearching(false);
    }
  }, [members, documents, t]);

  // Handle typing with debounce
  useEffect(() => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    
    const hasActiveFilters = filters.categories.length > 0 || 
                             filters.status !== 'all' || 
                             filters.members.length > 0;
                             
    if (query.trim() === '' && !hasActiveFilters) {
      setResults({ members: [], documents: [] });
      setHasSearched(false);
      return;
    }

    setIsSearching(true);
    debounceTimer.current = setTimeout(() => {
      executeSearch(query, filters);
    }, 300);

    return () => clearTimeout(debounceTimer.current);
  }, [query, filters]);

  const handleQuickFilter = (cat) => {
    setQuery(cat);
    executeSearch(cat, filters);
  };

  const handleRecentTap = (recentQ) => {
    setQuery(recentQ);
    inputRef.current?.blur();
    executeSearch(recentQ, filters);
  };

  // Calculate quick suggestions
  const getSuggestions = () => {
    if (query.length < 2 || hasSearched) return [];
    
    const lowerQ = query.toLowerCase();
    const suggestions = [];
    
    if (lowerQ === 'expiring' || lowerQ === 'expiring soon') {
      suggestions.push({ type: 'hint', text: t('search.expiringHint', 'Showing all expiring documents'), action: () => handleRecentTap('expiring') });
    } else if (lowerQ === 'expired') {
      suggestions.push({ type: 'hint', text: t('search.expiredHint', 'Showing all expired documents'), action: () => handleRecentTap('expired') });
    } else if (/^\d{4}$/.test(lowerQ)) {
      suggestions.push({ type: 'hint', text: t('search.aadhaarHint', 'Search by Aadhaar last 4 digits'), action: () => handleRecentTap(lowerQ) });
    } else {
      suggestions.push({ type: 'docs', text: t('search.searchInDocuments', { query }), action: () => { setFilters({...filters, types: ['document']}); handleRecentTap(query); }});
      suggestions.push({ type: 'members', text: t('search.searchInMembers', { query }), action: () => { setFilters({...filters, types: ['member']}); handleRecentTap(query); }});
      
      const matchedCat = CATEGORIES.find(c => c.toLowerCase().includes(lowerQ));
      if (matchedCat) {
        const catTranslated = t(`documents.categories.${matchedCat.replace(/[^a-zA-Z]/g, '').toLowerCase()}`, matchedCat);
        suggestions.push({ type: 'category', text: t('search.filterByCategory', { category: catTranslated }), action: () => {
          setFilters({...filters, categories: [matchedCat]});
          setQuery('');
        }});
      }
    }
    return suggestions.slice(0, 3);
  };

  // Active filters count
  const activeFilterCount = useMemo(() => (
    (filters.types.length < 2 ? 1 : 0) + 
    filters.categories.length + 
    filters.members.length + 
    (filters.status !== 'all' ? 1 : 0) + 
    (filters.sort !== 'relevance' ? 1 : 0)
  ), [filters]);

  // Computed Sub-sections & IDs in one O(N) pass
  const { expiringDocs, regularDocs, allDocIds } = useMemo(() => {
    const exp = [];
    const reg = [];
    const ids = [];
    const now = Date.now();
    for (let i = 0; i < results.documents.length; i++) {
      const d = results.documents[i];
      ids.push(d.id);
      const expiryTime = d.expiryDate ? new Date(d.expiryDate).getTime() : 0;
      const isExpired = expiryTime > 0 && expiryTime < now;
      const isExpiringSoon = expiryTime > 0 && !isExpired && (expiryTime - now < 90 * 24 * 60 * 60 * 1000);
      if (isExpiringSoon) {
        exp.push(d);
      } else {
        reg.push(d);
      }
    }
    return { expiringDocs: exp, regularDocs: reg, allDocIds: ids };
  }, [results.documents]);

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      {isFocused && <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />}
      <SelectionHeader allSelectableIds={allDocIds} />

      {/* HEADER */}
      <View style={[styles.header, isSelectionMode && { opacity: 0 }]} pointerEvents={isSelectionMode ? 'none' : 'auto'}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        
        <View style={styles.searchBar}>
          <Icon name="magnify" size={20} color={COLORS.textSecondary} />
          <TextInput
            ref={inputRef}
            style={[styles.input, { fontFamily }]}
            placeholder={t('search.placeholder', 'Search members, documents...')}
            placeholderTextColor={COLORS.textMuted}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={() => executeSearch(query, filters)}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')} style={styles.clearBtn}>
              <Icon name="close-circle" size={20} color={COLORS.textSecondary} />
            </TouchableOpacity>
          )}
        </View>

        <TouchableOpacity style={styles.filterBtn} onPress={() => setShowFilters(true)}>
          <Icon name="filter-variant" size={24} color={activeFilterCount > 0 ? COLORS.primary : COLORS.textPrimary} />
          {activeFilterCount > 0 && (
            <View style={styles.filterBadge}>
              <Text style={styles.filterBadgeText}>{activeFilterCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* CONTENT */}
      <ScrollView 
        contentContainerStyle={styles.scrollContent} 
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        
        {/* EMPTY STATE */}
        {!hasSearched && query.trim() === '' && activeFilterCount === 0 && (
          <View>
            
            {/* RECENT SEARCHES */}
            {recentSearches.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={[styles.sectionTitle, { fontFamily }]}>{t('search.recentSearches', 'Recent Searches')}</Text>
                  <TouchableOpacity onPress={clearRecentSearches}>
                    <Text style={[styles.linkText, { fontFamily }]}>{t('search.clearAll', 'Clear All')}</Text>
                  </TouchableOpacity>
                </View>
                <View style={styles.chipRow}>
                  {recentSearches.map((sq, i) => (
                    <TouchableOpacity 
                      key={i} 
                      style={styles.pillChip}
                      onPress={() => handleRecentTap(sq)}
                      onLongPress={() => {
                        Alert.alert("Remove", `Remove '${sq}' from recent searches?`, [
                          { text: "Cancel", style: "cancel" },
                          { text: "Remove", style: "destructive", onPress: () => removeRecentSearch(sq) }
                        ]);
                      }}
                    >
                      <Icon name="history" size={16} color={COLORS.textSecondary} />
                      <Text style={[styles.pillText, { fontFamily }]}>{sq}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : (
              <EmptyState
                icon="magnify"
                title={t('emptyState.search.title', 'Search Your Vault')}
                subtitle={t('emptyState.search.desc', 'Search documents, members, or categories.')}
              />
            )}

            {/* QUICK FILTERS */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { fontFamily }]}>{t('search.quickFilters', 'Quick Filters')}</Text>
              <View style={styles.chipRow}>
                {['Aadhaar', 'PAN', 'Passport', 'Insurance', 'Medical'].map(cat => (
                  <TouchableOpacity key={cat} style={styles.chip} onPress={() => handleQuickFilter(cat)}>
                    <Text style={[styles.chipText, { fontFamily }]}>{t(`documents.categories.${cat.toLowerCase()}`, cat)}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity style={[styles.pillChip, { borderColor: COLORS.warning }]} onPress={() => handleQuickFilter('expiring')}>
                  <Icon name="clock-alert-outline" size={14} color={COLORS.warning} />
                  <Text style={[styles.pillText, { color: COLORS.warning, fontFamily }]}>{t('search.status_expiring', 'Expiring Soon')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* SUGGESTIONS */}
        {query.length >= 2 && !hasSearched && (
          <View style={styles.suggestionsContainer}>
            {getSuggestions().map((sug, i) => (
              <TouchableOpacity key={i} style={styles.suggestionRow} onPress={sug.action}>
                <Icon name={sug.type === 'docs' ? 'file-document-outline' : sug.type === 'members' ? 'account-group-outline' : sug.type === 'category' ? 'folder-outline' : 'lightbulb-on-outline'} size={20} color={COLORS.primary} />
                <Text style={[styles.suggestionText, { fontFamily }]}>{sug.text}</Text>
                <Icon name="arrow-top-left" size={16} color={COLORS.textMuted} />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* LOADING STATE */}
        {isSearching && (
          <View style={{ marginTop: 16 }}>
            <DocumentListSkeleton count={4} />
          </View>
        )}

        {/* RESULTS STATE */}
        {hasSearched && !isSearching && (
          <View>
            <View style={styles.resultsHeader}>
              <Text style={[styles.resultsCountText, { fontFamily }]}>
                {t('search.results', { count: results.members.length + results.documents.length, query })}
              </Text>
            </View>

            {/* NO RESULTS */}
            {results.members.length === 0 && results.documents.length === 0 && (
              <EmptyState
                icon="magnify"
                title={t('emptyState.noResults.title', 'No Results Found')}
                subtitle={t('emptyState.noResults.desc', 'Try another keyword or adjust your filters.')}
                actionText={(filters.categories.length > 0 || filters.members.length > 0 || filters.status !== 'all' || filters.sort !== 'relevance' || filters.types.length < 2) ? t('search.clearFilters', 'Clear Filters') : undefined}
                onAction={() => setFilters({ types: ['member', 'document'], categories: [], members: [], status: 'all', sort: 'relevance' })}
              />
            )}

            {/* MEMBERS SECTION */}
            {results.members.length > 0 && (
              <View>
                <Text style={[styles.sectionTitle, { fontFamily, marginTop: 16 }]}>
                  {t('search.members', { count: results.members.length })}
                </Text>
                {results.members.map((member, i) => (
                  <SearchResultCard 
                    key={`m_${member.id}`} 
                    type="member" 
                    item={member} 
                    query={query} 
                    onPress={() => handleNavigateToDetail('MemberDetail', { memberId: member.id })}
                  />
                ))}
              </View>
            )}

            {/* EXPIRING SOON SECTION */}
            {expiringDocs.length > 0 && (
              <View>
                <Text style={[styles.sectionTitle, { fontFamily, color: COLORS.warning, marginTop: 16 }]}>
                  {t('search.expiringSoon', { count: expiringDocs.length })}
                </Text>
                {expiringDocs.map((doc, i) => (
                  <SearchResultCard 
                    key={`d_${doc.id}`} 
                    type="document" 
                    item={doc} 
                    query={query} 
                    members={members}
                    isSelectionMode={isSelectionMode}
                    isSelected={isSelected(doc.id)}
                    onToggleSelect={toggleSelection}
                    onPress={() => handleNavigateToDetail('DocumentViewer', { documentId: doc.id })}
                    onLongPress={() => enterSelectionMode(doc.id)}
                    onShare={handleActionShare}
                    onMove={handleActionMove}
                    onEdit={handleActionEdit}
                    onDelete={handleActionDelete}
                  />
                ))}
              </View>
            )}

            {/* DOCUMENTS SECTION */}
            {regularDocs.length > 0 && (
              <View>
                <Text style={[styles.sectionTitle, { fontFamily, marginTop: 16 }]}>
                  {t('search.documents', { count: regularDocs.length })}
                </Text>
                {regularDocs.map((doc, i) => (
                  <SearchResultCard 
                    key={`d_${doc.id}`} 
                    type="document" 
                    item={doc} 
                    query={query} 
                    members={members}
                    isSelectionMode={isSelectionMode}
                    isSelected={isSelected(doc.id)}
                    onToggleSelect={toggleSelection}
                    onPress={() => handleNavigateToDetail('DocumentViewer', { documentId: doc.id })}
                    onLongPress={() => enterSelectionMode(doc.id)}
                    onShare={handleActionShare}
                    onMove={handleActionMove}
                    onEdit={handleActionEdit}
                    onDelete={handleActionDelete}
                  />
                ))}
              </View>
            )}

            <View style={{ height: 100 }} />
          </View>
        )}

      </ScrollView>

      {/* FILTER BOTTOM SHEET */}
      <SearchFilterSheet 
        visible={showFilters} 
        onClose={() => setShowFilters(false)} 
        filters={filters}
        setFilters={setFilters}
        members={members}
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

      <MemberPickerSheet
        visible={moveModalVisible}
        members={members}
        title={t('bulk.moveTitle', { count: selectedCount })}
        subtitle={null}
        onClose={() => setMoveModalVisible(false)}
        onSelect={(member) => {
          setMoveModalVisible(false);
          handleMove(member.id);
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

      <MemberPickerSheet
        visible={singleMoveModalVisible}
        members={members}
        title={t('bulk.moveTitle', { count: 1 })}
        subtitle={null}
        onClose={() => setSingleMoveModalVisible(false)}
        onSelect={(member) => {
          setSingleMoveModalVisible(false);
          if (actionDoc) {
            const updatedDocs = documents.map(d => 
              d.id === actionDoc.id ? { ...d, memberId: member.id } : d
            );
            saveDocuments(updatedDocs);
            showInfo(t('common.moved', 'Moved'));
            setActionDoc(null);
          }
        }}
      />

      <ConfirmModal
        visible={singleDeleteModalVisible}
        title={t('common.delete')}
        message={t('documents.deleteConfirm', 'Are you sure you want to delete this document?')}
        confirmText={t('common.delete')}
        danger
        onConfirm={async () => {
          if (actionDoc) {
            await deleteFile(actionDoc.filePath);
            const newDocs = documents.filter(d => d.id !== actionDoc.id);
            saveDocuments(newDocs);
            showInfo(t('common.deleted', 'Deleted'));
            setSingleDeleteModalVisible(false);
            setActionDoc(null);
          }
        }}
        onCancel={() => setSingleDeleteModalVisible(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  backBtn: {
    padding: 8,
    marginRight: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceVariant,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceVariant,
    borderRadius: RADIUS.full,
    paddingHorizontal: 16,
    height: 48,
  },
  input: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: COLORS.textPrimary,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 4,
  },
  filterBtn: {
    padding: 10,
    marginLeft: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceVariant,
  },
  filterBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    backgroundColor: COLORS.accent,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  filterBadgeText: {
    color: COLORS.white,
    fontSize: 10,
    fontWeight: 'bold',
  },
  scrollContent: {
    padding: 16,
    flexGrow: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 16,
  },
  linkText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  pillChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.sm,
  },
  pillText: {
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.textPrimary,
    marginLeft: 6,
  },
  centerContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  resultsHeader: {
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    marginBottom: 16,
  },
  resultsCountText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  suggestionsContainer: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.xl,
    padding: 8,
    ...SHADOWS.md,
  },
  suggestionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  suggestionText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
    marginLeft: 12,
  }
});

export default SearchScreen;
