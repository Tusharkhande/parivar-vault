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

  return (
    <BottomSheetContainer visible={visible} onClose={onClose}>
      <View style={styles.headerContainer}>
                <Text style={[styles.title, { fontFamily }]}>
                  {selectedCount === 1 
                    ? t('bulk.shareOneTitle', 'Share 1 document') 
                    : t('bulk.shareMultipleTitle', { count: selectedCount, defaultValue: `Share ${selectedCount} documents` })}
                </Text>
                <Text style={[styles.subtitle, { fontFamily }]}>
                  {t('bulk.shareSubtitle', "Choose how you'd like to share your selected documents.")}
                </Text>
              </View>
              
              {selectedCount > 1 ? (
                <TouchableOpacity style={styles.optionBtn} onPress={() => { Vibration.vibrate(40); onIndividual(); }} activeOpacity={0.7}>
                  <View style={[styles.iconBox, { backgroundColor: COLORS.primary + '10' }]}>
                    <Icon name="share-variant-outline" size={24} color={COLORS.primary} />
                  </View>
                  <View style={styles.optionTextContainer}>
                    <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.shareIndividually', 'Share Individually')}</Text>
                    <Text style={[styles.optionDesc, { fontFamily }]}>{t('bulk.shareDesc', 'Share the selected documents using installed apps.')}</Text>
                  </View>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={styles.optionBtn} onPress={() => { Vibration.vibrate(40); onIndividual(); }} activeOpacity={0.7}>
                  <View style={[styles.iconBox, { backgroundColor: COLORS.primary + '10' }]}>
                    <Icon name="share-variant-outline" size={24} color={COLORS.primary} />
                  </View>
                  <View style={styles.optionTextContainer}>
                    <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.shareAction', 'Share')}</Text>
                    <Text style={[styles.optionDesc, { fontFamily }]}>{t('bulk.shareDesc', 'Share the selected documents using installed apps.')}</Text>
                  </View>
                </TouchableOpacity>
              )}
              
              <TouchableOpacity style={styles.optionBtn} onPress={() => { Vibration.vibrate(40); onZip(); }} activeOpacity={0.7}>
                <View style={[styles.iconBox, { backgroundColor: COLORS.primary + '10' }]}>
                  <Icon name="folder-zip-outline" size={24} color={COLORS.primary} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.zipTitle', 'Create ZIP')}</Text>
                  <Text style={[styles.optionDesc, { fontFamily }]}>{t('bulk.zipDesc', 'Compress the selected documents into a ZIP archive before sharing.')}</Text>
                </View>
              </TouchableOpacity>
              
              <TouchableOpacity style={styles.optionBtn} onPress={() => { Vibration.vibrate(40); onDownload(); }} activeOpacity={0.7}>
                <View style={[styles.iconBox, { backgroundColor: COLORS.primary + '10' }]}>
                  <Icon name="folder-download-outline" size={24} color={COLORS.primary} />
                </View>
                <View style={styles.optionTextContainer}>
                  <Text style={[styles.optionTitle, { fontFamily }]}>{t('bulk.downloadTitle', 'Download')}</Text>
                  <Text style={[styles.optionDesc, { fontFamily }]}>{t('bulk.downloadDesc', 'Save the selected documents to the Downloads folder.')}</Text>
                </View>
              </TouchableOpacity>

      <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.7}>
        <Text style={[styles.cancelBtnText, { fontFamily }]}>{t('common.cancel', 'Cancel')}</Text>
      </TouchableOpacity>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '400',
    lineHeight: 20,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  optionTextContainer: {
    flex: 1,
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
    fontWeight: '400',
    lineHeight: 18,
  },
  cancelBtn: {
    marginTop: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderRadius: RADIUS.md,
  },
  cancelBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  }
});

export default BulkShareSheet;
