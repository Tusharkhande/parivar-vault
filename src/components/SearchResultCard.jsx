import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS, RELATION_COLORS } from '../constants/theme';
import { getCategoryTransKey } from '../constants/templates';
import HighlightText from './HighlightText';
import { formatDate } from '../utils/dateUtils';
import { useLanguageFont } from '../hooks/useLanguageFont';
import SelectableCard from './SelectableCard';
import OverflowMenu from './ui/OverflowMenu';
import OverflowMenuItem from './ui/OverflowMenuItem';

const SearchResultCard = ({ type, item, query, onPress, onLongPress, members, isSelectionMode, isSelected, onToggleSelect, onShare, onMove, onEdit, onDelete }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  
  if (type === 'member') {
    const relColor = RELATION_COLORS[item.relation] || COLORS.primary;
    const relTranslated = t(`relations.${item.relation.toLowerCase()}`, item.relation);
    
    // Calculate doc count efficiently if not passed
    const docCount = item.docCount || 0; 
    
    return (
      <TouchableOpacity 
        style={[styles.tile, SHADOWS.sm, isSelectionMode && { opacity: 0.5 }]} 
        onPress={isSelectionMode ? null : onPress} 
        onLongPress={isSelectionMode ? null : onLongPress}
        delayLongPress={400}
        activeOpacity={0.7}
      >
        <View style={[styles.tileAvatarFallback, { backgroundColor: relColor + '15' }]}>
          <Icon name="account" size={24} color={relColor} />
        </View>
        <View style={styles.tileContent}>
          <HighlightText 
            text={item.name} 
            query={query} 
            style={[styles.tileName, { fontFamily }]} 
          />
          <View style={styles.tileMeta}>
            <HighlightText 
              text={relTranslated} 
              query={query} 
              style={[styles.tileRelation, { fontFamily, color: relColor }]} 
            />
            <Text style={styles.metaDot}>•</Text>
            <Text style={[styles.tileDocsCount, { fontFamily }]}>{docCount} docs</Text>
          </View>
        </View>
        <Icon name="chevron-right" size={20} color={COLORS.border} style={styles.chevron} />
      </TouchableOpacity>
    );
  }

  if (type === 'document') {
    const catColor = CATEGORY_COLORS[item.category] || COLORS.indigo;
    const catTransKey = getCategoryTransKey(item.category);
    const catTranslated = t(`documents.categories.${catTransKey}`, item.category);
    
    const memberName = item.memberName || members?.find(m => m.id === item.memberId)?.name || t('common.unknown', 'Unknown');
    
    return (
      <SelectableCard
        isSelectionMode={isSelectionMode}
        isSelected={isSelected}
        onToggle={() => onToggleSelect?.(item.id)}
        onPress={onPress}
        onLongPress={onLongPress}
      >
        <View style={[styles.tileAvatarFallback, { backgroundColor: catColor + '15' }]}>
          <Icon name="file-document-outline" size={24} color={catColor} />
        </View>
        
        <View style={styles.tileContent}>
          <HighlightText 
            text={item.name} 
            query={query} 
            style={[styles.tileName, { fontFamily }]} 
            numberOfLines={1}
          />
          <View style={styles.tileMeta}>
            <HighlightText 
              text={memberName} 
              query={query} 
              style={[styles.tileDocsCount, { fontFamily }]} 
              numberOfLines={1}
            />
            <Text style={styles.metaDot}>•</Text>
            <Text style={[styles.tileDocsCount, { fontFamily }]}>{formatDate(item.dateAdded)}</Text>
          </View>
          <View style={styles.tileBadges}>
            <View style={[styles.badge, { backgroundColor: catColor + '15' }]}>
              <HighlightText 
                text={catTranslated} 
                query={query} 
                style={[styles.badgeText, { color: catColor, fontFamily }]} 
              />
            </View>
            {item.note && item.note.trim().length > 0 && (
              <View style={[styles.badge, { backgroundColor: COLORS.primary + '15', flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
                <Icon name="shield-lock-outline" size={12} color={COLORS.primary} />
                <Text style={[styles.badgeText, { color: COLORS.primary, fontFamily }]}>{t('notes.hasNotes', 'Has Notes')}</Text>
              </View>
            )}
            {item.relatedDocs && item.relatedDocs.length > 0 && (
              <View style={[styles.badge, { backgroundColor: COLORS.indigo + '15', flexDirection: 'row', alignItems: 'center', gap: 4 }]}>
                <Icon name="link-variant" size={12} color={COLORS.indigo} />
                <Text style={[styles.badgeText, { color: COLORS.indigo, fontFamily }]}>
                  {t('relatedDocs.linkedCount', { count: item.relatedDocs.length }, `${item.relatedDocs.length} Linked`)}
                </Text>
              </View>
            )}
          </View>
        </View>
        
        {!isSelectionMode && (
          <View style={styles.chevron}>
            <OverflowMenu triggerIcon={<Icon name="dots-vertical" size={24} color={COLORS.textSecondary} />}>
              <OverflowMenuItem icon="share-outline" title={t('common.share', 'Share')} onPress={() => onShare && onShare(item)} />
              <OverflowMenuItem icon="folder-move" title={t('common.move', 'Move')} onPress={() => onMove && onMove(item)} />
              <OverflowMenuItem icon="pencil" title={t('common.edit', 'Edit')} onPress={() => onEdit && onEdit(item)} />
              <View style={{ height: 1, backgroundColor: COLORS.borderLight, marginVertical: 4 }} />
              <OverflowMenuItem icon="delete" title={t('common.delete', 'Delete')} onPress={() => onDelete && onDelete(item)} destructive />
            </OverflowMenu>
          </View>
        )}
      </SelectableCard>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  tile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    borderRadius: RADIUS.xl,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    overflow: 'hidden',
  },
  tileAvatarFallback: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tileContent: {
    flex: 1,
    marginLeft: 16,
    justifyContent: 'center',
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
  tileBadges: {
    flexDirection: 'row',
    marginTop: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.sm,
    marginRight: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  chevron: {
    marginLeft: 8,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  checkboxSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
});

export default React.memo(SearchResultCard);
