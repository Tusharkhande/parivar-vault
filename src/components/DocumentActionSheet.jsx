import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTranslation } from 'react-i18next';
import { COLORS } from '../constants/theme';
import { CATEGORY_COLORS } from '../constants/theme';
import { getCategoryTransKey } from '../constants/templates';
import BottomSheetContainer from './ui/BottomSheetContainer';
import ActionSheetHeader from './ui/ActionSheetHeader';
import ActionRow from './ui/ActionRow';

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

const DocumentActionSheet = ({ visible, document, onClose, onSelectMultiple, onShare, onEdit, onMove, onDelete }) => {
  const { t } = useTranslation();

  const handleAction = (action) => {
    if (action) action();
    onClose();
  };

  let subtitle = t('documents.documentDetails', 'Document Details');
  let icon = 'file-document-outline';
  let iconColor = COLORS.primary;

  if (document && document.category) {
    const catTransKey = getCategoryTransKey(document.category);
    subtitle = t(`documents.categories.${catTransKey}`, document.category);
    icon = CATEGORY_ICONS[document.category] || 'file-document-outline';
    iconColor = CATEGORY_COLORS[document.category] || COLORS.primary;
  }

  return (
    <BottomSheetContainer visible={visible} onClose={onClose}>
      {document && (
        <View style={styles.headerContainer}>
          <ActionSheetHeader 
            title={document.name} 
            subtitle={subtitle} 
            icon={icon} 
            iconColor={iconColor} 
          />
        </View>
      )}

      <View style={styles.actions}>
        {onSelectMultiple && (
          <ActionRow 
            icon="checkbox-multiple-marked-outline" 
            title={t('documents.selectMultiple', 'Select Multiple')} 
            onPress={() => handleAction(onSelectMultiple)} 
            color={COLORS.primary} 
          />
        )}

        <ActionRow 
          icon="share-outline" 
          title={t('common.share', 'Share')} 
          onPress={() => handleAction(onShare)} 
          color={COLORS.info} 
        />

        <ActionRow 
          icon="folder-move" 
          title={t('common.move', 'Move')} 
          onPress={() => handleAction(onMove)} 
          color={COLORS.warning} 
        />

        <ActionRow 
          icon="pencil" 
          title={t('common.edit', 'Edit')} 
          onPress={() => handleAction(onEdit)} 
          color={COLORS.success} 
        />

        <View style={styles.divider} />

        <ActionRow 
          icon="delete" 
          title={t('common.delete', 'Delete')} 
          onPress={() => handleAction(onDelete)} 
          destructive 
        />
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
    marginBottom: 8,
  },
  actions: {
    paddingBottom: 8,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: 8,
    marginHorizontal: 24,
  }
});

export default DocumentActionSheet;
