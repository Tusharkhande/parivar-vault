import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal } from 'react-native';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';
import { useLanguageFont } from '../hooks/useLanguageFont';

const ConfirmModal = ({ visible, title, message, onConfirm, onCancel, confirmText = 'Confirm', cancelText = 'Cancel', danger = false }) => {
  const fontFamily = useLanguageFont();
  
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, SHADOWS.lg]}>
          <Text style={[styles.modalTitle, { fontFamily }]}>{title}</Text>
          <Text style={[styles.modalSub, { fontFamily }]}>{message}</Text>
          <View style={styles.modalBtns}>
            <TouchableOpacity style={styles.modalBtnSecondary} onPress={onCancel}>
              <Text style={[styles.modalBtnSecondaryText, { fontFamily }]}>{cancelText}</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={[styles.modalBtnPrimary, danger && { backgroundColor: COLORS.error }]} 
              onPress={onConfirm}
            >
              <Text style={[styles.modalBtnPrimaryText, { fontFamily }]}>{confirmText}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalContent: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: 24, width: '100%' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 8 },
  modalSub: { fontSize: 14, color: COLORS.textSecondary, marginBottom: 20, lineHeight: 20 },
  modalBtns: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  modalBtnSecondary: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: RADIUS.md },
  modalBtnSecondaryText: { fontSize: 14, fontWeight: '600', color: COLORS.textSecondary },
  modalBtnPrimary: { backgroundColor: COLORS.indigo, paddingHorizontal: 20, paddingVertical: 10, borderRadius: RADIUS.md },
  modalBtnPrimaryText: { fontSize: 14, fontWeight: '600', color: COLORS.white },
});

export default ConfirmModal;
