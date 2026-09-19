import React from 'react';
import { View, Text, StyleSheet, Modal } from 'react-native';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';

const ProgressModal = ({ visible, progress = 0, label }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={[styles.title, { fontFamily }]}>{t('common.processing', 'Processing...')}</Text>
          <Text style={[styles.label, { fontFamily }]}>{label}</Text>
          
          <View style={styles.progressContainer}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
          
          <Text style={[styles.percent, { fontFamily }]}>{Math.round(progress)}%</Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 24, width: '100%', alignItems: 'center', ...SHADOWS.md },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 8 },
  label: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 20, textAlign: 'center' },
  progressContainer: { width: '100%', height: 8, backgroundColor: COLORS.borderLight, borderRadius: 4, overflow: 'hidden', marginBottom: 12 },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: 4 },
  percent: { fontSize: 16, fontWeight: '600', color: COLORS.primary },
});

export default ProgressModal;
