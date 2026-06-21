import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS, RELATION_COLORS, SELECTION } from '../constants/theme';
import { getCategoryTransKey } from '../constants/templates';
import HighlightText from './HighlightText';

const SearchResultCard = ({ type, item, query, onPress, onLongPress, members, isSelectionMode, isSelected, onToggleSelect }) => {
  const { t } = require('react-i18next').useTranslation();
  
  if (type === 'member') {
    const relColor = RELATION_COLORS[item.relation] || COLORS.textSecondary;
    const relTranslated = t(`members.relations.${item.relation.toLowerCase()}`, item.relation);
    
    // Calculate doc count efficiently if not passed
    const docCount = item.docCount || 0; 
    
    return (
      <TouchableOpacity 
        style={[styles.card, isSelectionMode && { opacity: 0.5 }]} 
        onPress={isSelectionMode ? null : onPress} 
        onLongPress={isSelectionMode ? null : onLongPress}
        delayLongPress={400}
        activeOpacity={0.7}
      >
        <View style={[styles.avatar, { backgroundColor: relColor + '15' }]}>
          <Icon name="account" size={24} color={relColor} />
        </View>
        <View style={styles.cardBody}>
          <HighlightText 
            text={item.name} 
            query={query} 
            style={styles.title} 
          />
          <HighlightText 
            text={relTranslated} 
            query={query} 
            style={styles.subtitle} 
          />
        </View>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{docCount}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  if (type === 'document') {
    const catColor = CATEGORY_COLORS[item.category] || COLORS.indigo;
    const catTransKey = getCategoryTransKey(item.category);
    const catTranslated = t(`documents.categories.${catTransKey}`, item.category);
    
    const memberName = item.memberName || members?.find(m => m.id === item.memberId)?.name || '';
    
    // Determine expiry status
    const isExpired = item.expiryDate && new Date(item.expiryDate).getTime() < Date.now();
    const isExpiringSoon = item.expiryDate && !isExpired && 
        (new Date(item.expiryDate).getTime() - Date.now() < 90 * 24 * 60 * 60 * 1000);

    return (
      <TouchableOpacity 
        style={styles.card} 
        onPress={isSelectionMode ? () => onToggleSelect?.(item.id) : onPress} 
        onLongPress={isSelectionMode ? null : onLongPress}
        delayLongPress={400}
        activeOpacity={0.7}
      >
        {isSelectionMode && isSelected && (
          <View style={[StyleSheet.absoluteFill, styles.selectedOverlay]} />
        )}
        
        <View style={[styles.avatar, { backgroundColor: catColor + '15' }]}>
          <Icon name="file-document-outline" size={24} color={catColor} />
        </View>
        <View style={styles.cardBody}>
          <HighlightText 
            text={item.name} 
            query={query} 
            style={styles.title} 
          />
          <View style={styles.docSubRow}>
            <View style={[styles.catBadge, { backgroundColor: catColor + '15' }]}>
              <HighlightText 
                text={catTranslated} 
                query={query} 
                style={[styles.catBadgeText, { color: catColor }]} 
              />
            </View>
            <View style={styles.memberBadge}>
              <Icon name="account-circle" size={14} color={COLORS.textSecondary} style={{marginRight: 4}} />
              <HighlightText 
                text={memberName} 
                query={query} 
                style={styles.memberBadgeText} 
              />
            </View>
          </View>
        </View>
        
        {isExpired && (
          <View style={[styles.expiryBadge, { backgroundColor: COLORS.error + '15' }]}>
            <Icon name="alert-circle" size={12} color={COLORS.error} />
            <Text style={[styles.expiryText, { color: COLORS.error }]}>Expired</Text>
          </View>
        )}
        {isExpiringSoon && (
          <View style={[styles.expiryBadge, { backgroundColor: COLORS.warning + '15' }]}>
            <Icon name="clock-alert" size={12} color={COLORS.warning} />
            <Text style={[styles.expiryText, { color: COLORS.warning }]}>Soon</Text>
          </View>
        )}
      </TouchableOpacity>
    );
  }

  return null;
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.card,
    padding: 16,
    borderRadius: RADIUS.lg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    ...SHADOWS.sm,
  },
  selectedOverlay: {
    backgroundColor: SELECTION.overlayColor,
    opacity: SELECTION.overlayOpacity,
    borderRadius: RADIUS.lg,
    borderWidth: SELECTION.borderWidth,
    borderColor: SELECTION.borderColor,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardBody: {
    flex: 1,
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  badge: {
    backgroundColor: COLORS.bg,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  docSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    flexWrap: 'wrap',
    gap: 8,
  },
  catBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  catBadgeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  memberBadgeText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  expiryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  expiryText: {
    fontSize: 10,
    fontWeight: '600',
    marginLeft: 4,
  }
});

export default React.memo(SearchResultCard, (prev, next) => {
  return prev.isSelected === next.isSelected &&
         prev.isSelectionMode === next.isSelectionMode &&
         prev.item.id === next.item.id &&
         prev.query === next.query;
});
