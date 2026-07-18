import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS } from '../constants/theme';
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
    <BottomSheetContainer visible={visible} onClose={onClose}>
      <View style={styles.header}>
        <Text style={[styles.title, { fontFamily }]}>{t('documents.uploadSource', 'Choose File Source')}</Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity style={styles.actionBtn} onPress={() => handleAction(onPickImage)}>
          <View style={[styles.iconWrap, { backgroundColor: COLORS.indigo + '15' }]}>
            <Icon name="image-plus" size={24} color={COLORS.indigo} />
          </View>
          <Text style={[styles.actionText, { fontFamily }]}>{t('documents.sourceGallery', 'Gallery')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => handleAction(onPickPdf)}>
          <View style={[styles.iconWrap, { backgroundColor: COLORS.saffron + '15' }]}>
            <Icon name="file-pdf-box" size={24} color={COLORS.saffron} />
          </View>
          <Text style={[styles.actionText, { fontFamily }]}>{t('documents.sourceFiles', 'PDF File')}</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.actionBtn} onPress={() => handleAction(onScan)}>
          <View style={[styles.iconWrap, { backgroundColor: COLORS.success + '15' }]}>
            <Icon name="scanner" size={24} color={COLORS.success} />
          </View>
          <Text style={[styles.actionText, { fontFamily }]}>{t('documents.sourceScan', 'Scan Document')}</Text>
        </TouchableOpacity>
      </View>
    </BottomSheetContainer>
  );
};

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderLight,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  actions: {
    paddingTop: 16,
    paddingHorizontal: 16,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: RADIUS.lg,
    marginBottom: 8,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  actionText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  }
});

export default UploadSourceSheet;
