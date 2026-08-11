import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { View, StyleSheet, FlatList, Text, TouchableOpacity, TextInput } from 'react-native';
import { useTranslation } from 'react-i18next';
import BottomSheetContainer from './ui/BottomSheetContainer';
import EmptyState from './ui/EmptyState';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { getCategoryTransKey } from '../constants/templates';

const DocumentPickerSheet = ({ 
  visible, 
  allDocuments,
  members,
  currentDocId,
  initialSelectedIds = [],
  onClose, 
  onSave 
}) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIds, setSelectedIds] = useState(new Set(initialSelectedIds));

  useEffect(() => {
    if (visible) {
      setSelectedIds(new Set(initialSelectedIds));
      setSearchQuery('');
    }
  }, [visible, initialSelectedIds]);

  const toggleSelection = useCallback((id) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleSave = () => {
    onSave(Array.from(selectedIds));
    onClose();
  };

  const filteredDocs = useMemo(() => {
    let docs = allDocuments.filter(d => d.id !== currentDocId);
    
    if (searchQuery.trim().length > 0) {
      const query = searchQuery.toLowerCase().trim();
      docs = docs.filter(d => {
        const catTransKey = getCategoryTransKey(d.category);
        const catTranslated = t(`documents.categories.${catTransKey}`, d.category).toLowerCase();
        const member = members.find(m => m.id === d.memberId);
        const memberName = member ? member.name.toLowerCase() : '';
        
        return d.name.toLowerCase().includes(query) || 
               catTranslated.includes(query) || 
               d.category.toLowerCase().includes(query) ||
               memberName.includes(query);
      });
    }
    
    // Sort by selected first, then name
    return docs.sort((a, b) => {
      const aSel = selectedIds.has(a.id);
      const bSel = selectedIds.has(b.id);
      if (aSel && !bSel) return -1;
      if (!aSel && bSel) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [allDocuments, currentDocId, searchQuery, members, t, selectedIds]);

  const renderItem = useCallback(({ item }) => {
    const isSelected = selectedIds.has(item.id);
    const member = members.find(m => m.id === item.memberId);
    const catTransKey = getCategoryTransKey(item.category);
    const catTranslated = t(`documents.categories.${catTransKey}`, item.category);

    return (
      <TouchableOpacity 
        style={[styles.itemContainer, isSelected && styles.itemSelected]}
        onPress={() => toggleSelection(item.id)}
        activeOpacity={0.7}
      >
        <View style={[styles.iconContainer, isSelected && styles.iconContainerSelected]}>
          <Icon name="file-document-outline" size={24} color={isSelected ? COLORS.primary : COLORS.textMuted} />
        </View>
        <View style={styles.infoContainer}>
          <Text style={[styles.docName, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
          <Text style={[styles.docMeta, { fontFamily }]} numberOfLines={1}>
            {member ? member.name : t('common.unknown', 'Unknown')} • {catTranslated}
          </Text>
        </View>
        <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
          {isSelected && <Icon name="check" size={16} color={COLORS.white} />}
        </View>
      </TouchableOpacity>
    );
  }, [selectedIds, members, t, fontFamily, toggleSelection]);

  return (
    <BottomSheetContainer
      visible={visible}
      onClose={onClose}
      title={t('relatedDocs.linkDocuments', 'Link Documents')}
      subtitle={t('relatedDocs.subtitle', 'Select related documents to link')}
    >
      <View style={styles.content}>
        <View style={styles.searchContainer}>
          <Icon name="magnify" size={20} color={COLORS.textMuted} style={styles.searchIcon} />
          <TextInput
            style={[styles.searchInput, { fontFamily }]}
            placeholder={t('relatedDocs.searchPlaceholder', 'Search documents...')}
            placeholderTextColor={COLORS.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearBtn}>
              <Icon name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {filteredDocs.length === 0 ? (
          <EmptyState
            icon="file-search-outline"
            title={t('relatedDocs.noRelatedDocs', 'No related documents')}
          />
        ) : (
          <FlatList
            data={filteredDocs}
            keyExtractor={item => item.id}
            renderItem={renderItem}
            initialNumToRender={15}
            maxToRenderPerBatch={15}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContainer}
          />
        )}
      </View>
      
      <View style={styles.footer}>
        <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
          <Text style={[styles.saveBtnText, { fontFamily }]}>
            {t('common.save', 'Save')} {selectedIds.size > 0 ? `(${selectedIds.size})` : ''}
          </Text>
        </TouchableOpacity>
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  content: {
    height: 400,
    maxHeight: 500,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceVariant + '50',
    borderRadius: RADIUS.md,
    paddingHorizontal: 12,
    marginHorizontal: 16,
    marginBottom: 12,
    height: 44,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  clearBtn: {
    padding: 4,
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingBottom: 24,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    marginBottom: 4,
  },
  itemSelected: {
    backgroundColor: COLORS.primary + '10',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.surfaceVariant,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  iconContainerSelected: {
    backgroundColor: COLORS.white,
  },
  infoContainer: {
    flex: 1,
    marginRight: 12,
  },
  docName: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  docMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkboxSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: RADIUS.md,
    alignItems: 'center',
  },
  saveBtnText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '600',
  }
});

export default React.memo(DocumentPickerSheet);
