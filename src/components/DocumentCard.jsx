import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import RNFS from 'react-native-fs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS } from '../constants/theme';
import { getCategoryTransKey } from '../constants/templates';
import { formatDate } from '../utils/dateUtils';
import SelectableCard from './SelectableCard';
import OverflowMenu from './ui/OverflowMenu';
import OverflowMenuItem from './ui/OverflowMenuItem';

const CATEGORY_ICONS = {
  aadhaar: 'card-account-details-outline',
  pan: 'card-text-outline',
  passport: 'passport',
  voterId: 'badge-account-outline',
  drivingLicence: 'card-account-details-star-outline',
  rationCard: 'book-open-page-variant-outline',
  propertyPapers: 'home-city-outline',
  electricityBill: 'lightning-bolt-outline',
  vehicleRc: 'car-info',
  pollutionCert: 'leaf-circle-outline',
  insurance: 'shield-car-outline',
  schoolCert: 'school-outline',
  medicalRecord: 'medical-bag',
  other: 'file-document-outline'
};

const DocumentCard = React.memo(({ item, isSelectionMode, isSelected, onToggle, onLongPress, members, t, fontFamily, navigation, hideShare, onShare, onMove, onEdit, onDelete }) => {
  const member = members.find(m => m.id === item.memberId);
  const isExpired = item.expiryDate && new Date(item.expiryDate).getTime() < Date.now();
  const catColor = CATEGORY_COLORS[item.category] || COLORS.textSecondary;
  const iconName = CATEGORY_ICONS[item.category] || 'file-document-outline';

  const [isLarge, setIsLarge] = useState(false);
  
  useEffect(() => {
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

  const handleToggle = React.useCallback(() => onToggle(item.id), [onToggle, item.id]);
  const handlePress = React.useCallback(() => navigation.navigate('DocumentViewer', { documentId: item.id }), [navigation, item.id]);
  const handleLongPressCard = React.useCallback(() => onLongPress(item), [onLongPress, item]);

  return (
    <SelectableCard
      isSelectionMode={isSelectionMode}
      isSelected={isSelected}
      onToggle={handleToggle}
      onPress={handlePress}
      onLongPress={handleLongPressCard}
    >
      <View style={[styles.tileIconWrap, { backgroundColor: catColor + '15' }]}>
        <Icon name={iconName} size={24} color={catColor} />
      </View>
      <View style={styles.tileContent}>
        <Text style={[styles.tileTitle, { fontFamily }]} numberOfLines={1}>{item.name}</Text>
        <Text style={[styles.tileOwner, { fontFamily }]} numberOfLines={1}>
          {member ? member.name : t('common.unknown', 'Unknown')} • {formatDate(item.dateAdded)}
        </Text>
        <View style={styles.tileBadges}>
          <View style={[styles.badge, { backgroundColor: catColor + '15' }]}>
            <Text style={[styles.badgeText, { color: catColor, fontFamily }]}>{catTranslated}</Text>
          </View>
          {isExpired && (
            <View style={[styles.badge, { backgroundColor: COLORS.errorSoft }]}>
              <Text style={[styles.badgeText, { color: COLORS.error, fontFamily }]}>{t('common.expired', 'Expired')}</Text>
            </View>
          )}
          {item.isEmergencyDoc && (
            <View style={[styles.badge, { backgroundColor: COLORS.warningSoft }]}>
              <Text style={[styles.badgeText, { color: COLORS.warning, fontFamily }]}>{t('documents.emergency', 'Emergency')}</Text>
            </View>
          )}
          {isLarge && (
            <View style={[styles.badge, { backgroundColor: COLORS.warningSoft }]}>
              <Text style={[styles.badgeText, { color: COLORS.warning, fontFamily }]}>{t('documents.largeFile', 'Large File')}</Text>
            </View>
          )}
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
      {!isSelectionMode && !hideShare && (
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
}, (prev, next) => {
  return prev.isSelected === next.isSelected &&
         prev.isSelectionMode === next.isSelectionMode &&
         prev.item === next.item &&
         prev.fontFamily === next.fontFamily &&
         prev.members === next.members;
});

const styles = StyleSheet.create({
  tileIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  tileContent: {
    flex: 1,
  },
  tileTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  tileOwner: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '400',
    marginBottom: 6,
  },
  tileBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  chevron: {
    marginLeft: 12,
  },
});

export default DocumentCard;
