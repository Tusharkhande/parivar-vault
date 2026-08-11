import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Vibration } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';
import { useSelectionStateContext } from '../context/SelectionContext';
import BottomSheetContainer from './ui/BottomSheetContainer';

const BulkShareSheet = ({ visible, onClose, onZip, onIndividual, onDownload }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const selectionContext = useSelectionStateContext();
  const selectedCount = selectionContext ? selectionContext.selectedCount : 1;

  const displayTitle = selectedCount === 1 
    ? t('bulk.shareOneTitle', 'Share 1 document') 
    : t('bulk.shareMultipleTitle', { count: selectedCount, defaultValue: `Share ${selectedCount} documents` });

  const displaySubtitle = t('bulk.shareSubtitle', "Choose how you'd like to share your selected documents.");

  return (
    <BottomSheetContainer 
      visible={visible} 
      onClose={onClose}
      title={displayTitle}
      subtitle={displaySubtitle}
    >
      <View style={styles.optionsContainer}>
        <TouchableOpacity style={styles.optionBtn} onPress={() => { Vibration.vibrate(40); onIndividual(); }} activeOpacity={0.7}>
          <View style={[styles.iconBox, { backgroundColor: COLORS.primary + '12' }]}>
            <Icon name="share-variant-outline" size={24} color={COLORS.primary} />
          </View>
          <View style={styles.optionTextContainer}>
            <Text style={[styles.optionTitle, { fontFamily }]}>
              {selectedCount > 1 ? t('bulk.shareIndividually', 'Share Individually') : t('bulk.shareAction', 'Share')}
            </Text>
            <Text style={[styles.optionDesc, { fontFamily }]}>{t('bulk.shareDesc', 'Share the selected documents using installed apps.')}</Text>
          </View>
          <Icon name="chevron-right" size={20} color={COLORS.border} />
        </TouchableOpacity>
        
        {selectedCount > 1 && (
          <TouchableOpacity style={styles.optionBtn} onPress={() => { Vibration.vibrate(40); onZip(); }} activeOpacity={0.7}>
            <View style={[styles.iconBox, { backgroundColor: COLORS.saffron + '15' }]}>
              <Icon name="folder-zip-outline" size={24} color={COLORS.saffron} />
            </View>
            <View style={styles.optionTextContainer}>
              <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.shareAsZip', 'Share as ZIP Archive')}</Text>
              <Text style={[styles.optionDesc, { fontFamily }]}>{t('bulk.shareZipDesc', 'Combine into a single .zip file for easy sharing.')}</Text>
            </View>
            <Icon name="chevron-right" size={20} color={COLORS.border} />
          </TouchableOpacity>
        )}

        {onDownload && (
          <TouchableOpacity style={styles.optionBtn} onPress={() => { Vibration.vibrate(40); onDownload(); }} activeOpacity={0.7}>
            <View style={[styles.iconBox, { backgroundColor: '#16A34A15' }]}>
              <Icon name="download-outline" size={24} color={COLORS.success} />
            </View>
            <View style={styles.optionTextContainer}>
              <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.saveToDevice', 'Save to Device')}</Text>
              <Text style={[styles.optionDesc, { fontFamily }]}>{t('bulk.saveDesc', 'Download copies directly to your phone storage.')}</Text>
            </View>
            <Icon name="chevron-right" size={20} color={COLORS.border} />
          </TouchableOpacity>
        )}

        <View style={{ height: 12 }} />
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  optionsContainer: {
    paddingTop: 8,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: RADIUS.lg,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
    backgroundColor: COLORS.white,
    ...SHADOWS.sm,
    shadowOpacity: 0.04,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  optionTextContainer: {
    flex: 1,
    paddingRight: 8,
  },
  optionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 2,
  },
  optionDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 18,
  },
});

export default React.memo(BulkShareSheet);
