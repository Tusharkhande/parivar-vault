import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';
import BottomSheetContainer from './ui/BottomSheetContainer';

const UploadSourceSheet = ({ visible, onClose, onPickImage, onPickPdf, onScan }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const handleAction = (action) => {
    if (action) {
      action();
    }
    onClose();
  };

  return (
    <BottomSheetContainer 
      visible={visible} 
      onClose={onClose}
      title={t('documents.uploadSource', 'Choose File Source')}
    >
      <View style={styles.actions}>
        <TouchableOpacity 
          style={styles.actionBtn} 
          onPress={() => handleAction(onPickImage)}
          activeOpacity={0.7}
        >
          <View style={[styles.iconWrap, { backgroundColor: COLORS.primary + '12' }]}>
            <Icon name="image-plus" size={24} color={COLORS.primary} />
          </View>
          <Text style={[styles.actionText, { fontFamily }]}>{t('documents.sourceGallery', 'Gallery')}</Text>
          <Icon name="chevron-right" size={20} color={COLORS.border} />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionBtn} 
          onPress={() => handleAction(onPickPdf)}
          activeOpacity={0.7}
        >
          <View style={[styles.iconWrap, { backgroundColor: COLORS.saffron + '15' }]}>
            <Icon name="file-pdf-box" size={24} color={COLORS.saffron} />
          </View>
          <Text style={[styles.actionText, { fontFamily }]}>{t('documents.sourceFiles', 'PDF File')}</Text>
          <Icon name="chevron-right" size={20} color={COLORS.border} />
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.actionBtn} 
          onPress={() => handleAction(onScan)}
          activeOpacity={0.7}
        >
          <View style={[styles.iconWrap, { backgroundColor: '#16A34A15' }]}>
            <Icon name="scanner" size={24} color={COLORS.success} />
          </View>
          <Text style={[styles.actionText, { fontFamily }]}>{t('documents.sourceScan', 'Scan Document')}</Text>
          <Icon name="chevron-right" size={20} color={COLORS.border} />
        </TouchableOpacity>
        <View style={{ height: 12 }} />
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  actions: {
    paddingTop: 8,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: RADIUS.lg,
    marginBottom: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: 'rgba(0, 0, 0, 0.05)',
    ...SHADOWS.sm,
    shadowOpacity: 0.04,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  }
});

export default React.memo(UploadSourceSheet);
