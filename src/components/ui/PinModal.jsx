import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TextInput, TouchableOpacity } from 'react-native';
import { useTranslation } from 'react-i18next';
import { COLORS, RADIUS, SHADOWS } from '../../constants/theme';
import { useLanguageFont } from '../../hooks/useLanguageFont';
import PrimaryButton from './PrimaryButton';

const PinModal = ({ visible, onClose, onSuccess, title }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (visible) setPassword('');
  }, [visible]);

  const handleSubmit = () => {
    if (password.trim().length > 0) {
      onSuccess(password);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <Text style={[styles.title, { fontFamily }]}>{title || t('backup.enterPassword', 'Enter Password')}</Text>
          <Text style={[styles.subtitle, { fontFamily }]}>
            {t('backup.passwordDesc', 'Please enter a password to secure your backup.')}
          </Text>
          
          <TextInput
            style={[styles.input, { fontFamily }]}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder={t('backup.password', 'Password')}
            placeholderTextColor={COLORS.textMuted}
            autoFocus
            onSubmitEditing={handleSubmit}
          />
          
          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose}>
              <Text style={[styles.cancelText, { fontFamily }]}>{t('common.cancel', 'Cancel')}</Text>
            </TouchableOpacity>
            <View style={styles.submitBtn}>
              <PrimaryButton 
                title={t('common.submit', 'Submit')} 
                onPress={handleSubmit} 
                disabled={password.trim().length === 0} 
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  card: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 24, width: '100%', ...SHADOWS.md },
  title: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 8 },
  subtitle: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 20 },
  input: { borderWidth: 1, borderColor: COLORS.borderLight, borderRadius: RADIUS.md, padding: 12, fontSize: 16, color: COLORS.textPrimary, marginBottom: 24 },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 16 },
  cancelBtn: { padding: 12 },
  cancelText: { color: COLORS.textSecondary, fontSize: 15, fontWeight: '600' },
  submitBtn: { minWidth: 100 },
});

export default PinModal;
