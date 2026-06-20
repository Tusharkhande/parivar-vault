import React, { useState, useLayoutEffect } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, TextInput, Image, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { launchImageLibrary } from 'react-native-image-picker';
import { useAppContext } from '../store';
import { copyAvatarToAppStorage, deleteFile } from '../utils/fs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, RELATION_COLORS } from '../constants/theme';
import ConfirmModal from '../components/ConfirmModal';
import { showSuccess, showError, showInfo } from '../utils/toast';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import DatePicker from 'react-native-date-picker';
import { formatDate } from '../utils/dateUtils';
import { logActivity } from '../utils/dashboardUtils';

const RELATIONS = ['Self', 'Spouse', 'Child', 'Papa', 'Maa', 'Bhai', 'Behen', 'Dada', 'Dadi', 'Nana', 'Nani', 'Other'];

const MemberFormScreen = ({ route, navigation }) => {
  const { editMode, member: existingMember } = route.params || {};
  const { members, saveMembers, suspendLock, resumeLock } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const [name, setName] = useState(editMode ? existingMember.name : '');
  const [relation, setRelation] = useState(editMode ? existingMember.relation : '');
  const [dob, setDob] = useState(editMode ? (existingMember.dob || '') : '');
  const [avatarUri, setAvatarUri] = useState(editMode ? existingMember.avatarPath : null);
  const [loading, setLoading] = useState(false);
  const [avatarReplaced, setAvatarReplaced] = useState(false);
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [actionSheetVisible, setActionSheetVisible] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [showValidation, setShowValidation] = useState(false);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: editMode ? t('member.editTitle', 'Edit Member') : t('member.addTitle', 'Add Member')
    });
  }, [navigation, editMode, t]);

  const handlePickImage = async () => {
    if (avatarUri) {
      setActionSheetVisible(true);
    } else {
      launchGallery();
    }
  };

  const removePhoto = () => {
    setActionSheetVisible(false);
    setAvatarUri(null);
    setAvatarRemoved(true);
    setAvatarReplaced(false);
  };

  const launchGallery = async () => {
    setActionSheetVisible(false);
    try {
      suspendLock();
      const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });
      if (!result.didCancel && result.assets && result.assets.length > 0) {
        setAvatarUri(result.assets[0].uri);
        setAvatarReplaced(true);
        setAvatarRemoved(false);
      }
    } finally {
      resumeLock();
    }
  };

  const handleSave = () => {
    if (!name || !relation || !dob) {
      setShowValidation(true);
      showError(t('toast.error'), t('member.fillRequired', 'Please fill all required fields'));
      return;
    }
    if (editMode) {
      setUpdateModalVisible(true);
    } else {
      performSave();
    }
  };

  const performSave = async () => {
    setUpdateModalVisible(false);
    setLoading(true);
    try {
      let finalAvatarPath = editMode && !avatarReplaced && !avatarRemoved ? existingMember.avatarPath : null;

      if (avatarUri && avatarReplaced) {
        const fileName = `avatar_${Date.now()}.jpg`;
        finalAvatarPath = await copyAvatarToAppStorage(avatarUri, fileName);
      }

      if (editMode && (avatarReplaced || avatarRemoved) && existingMember.avatarPath) {
        await deleteFile(existingMember.avatarPath);
      }

      const updatedMember = {
        id: editMode ? existingMember.id : Date.now().toString(),
        name,
        relation,
        dob,
        avatarPath: finalAvatarPath,
        lastModified: Date.now(),
      };

      let newMembersList;
      if (editMode) {
        newMembersList = members.map(m => m.id === existingMember.id ? updatedMember : m);
        logActivity('memberUpdated', { member: name });
      } else {
        newMembersList = [...members, updatedMember];
        logActivity('memberAdded', { member: name });
      }

      saveMembers(newMembersList);
      showSuccess(editMode ? t('toast.settingSaved') : t('member.added', { name }));
      navigation.goBack();
    } catch (err) {
      console.error('Failed to save member:', err);
      showError(t('toast.error'));
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (n) => n ? n.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) : '?';

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <ScrollView contentContainerStyle={styles.content}>
      {/* Avatar */}
      <TouchableOpacity style={styles.avatarSection} onPress={handlePickImage}>
        <LinearGradient
          colors={relation ? [RELATION_COLORS[relation] || COLORS.indigo, (RELATION_COLORS[relation] || COLORS.indigo) + 'BB'] : ['#94A3B8', '#64748B']}
          style={styles.avatarCircle}
        >
          {avatarUri ? (
            <Image source={{ uri: avatarUri }} style={styles.avatarImage} />
          ) : name ? (
            <Text style={[styles.avatarText, { fontFamily }]}>{getInitials(name)}</Text>
          ) : (
            <Icon name="camera-plus" size={28} color="rgba(255,255,255,0.8)" />
          )}
          <View style={styles.editBadge}>
            <Icon name="camera" size={14} color={COLORS.white} />
          </View>
        </LinearGradient>
        <Text style={[styles.avatarLabel, { fontFamily }]}>{avatarUri ? t('member.changePhoto', 'Change Photo') : t('member.tapToAddPhoto', 'Tap to add photo')}</Text>
      </TouchableOpacity>

      {/* Name */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.fieldLabel, { fontFamily }]}>{t('member.name', 'Full Name')}</Text>
        <TextInput
          style={[styles.input, { fontFamily }]}
          placeholder="e.g. Rajesh Kumar"
          placeholderTextColor={COLORS.textMuted}
          value={name}
          onChangeText={setName}
        />
      </View>

      {/* Relation Chips */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.fieldLabel, { fontFamily }]}>{t('member.relation')}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
          {RELATIONS.map(r => {
            const isSelected = relation === r;
            const chipColor = RELATION_COLORS[r] || COLORS.indigo;
            return (
              <TouchableOpacity
                key={r}
                style={[
                  styles.chip,
                  isSelected ? { backgroundColor: chipColor } : { backgroundColor: chipColor + '12', borderColor: chipColor + '30', borderWidth: 1 },
                ]}
                onPress={() => setRelation(r)}
              >
                <Text style={[styles.chipText, { color: isSelected ? COLORS.white : chipColor, fontFamily }]}>{t(`member.relations.${r.toLowerCase()}`, r)}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* DOB */}
      <View style={styles.fieldGroup}>
        <Text style={[styles.fieldLabel, { fontFamily }]}>{t('member.dob')}</Text>
        <TouchableOpacity
          style={[styles.dateInput, !dob && showValidation && styles.inputError]}
          activeOpacity={0.7}
          onPress={() => setDatePickerOpen(true)}
        >
          <Icon name="calendar-blank" size={20} color={COLORS.textMuted} style={styles.dateIconLeft} />
          <Text style={[styles.dateText, !dob && styles.datePlaceholder, { fontFamily }]}>
            {dob ? formatDate(dob, 'dd MMM yyyy') : t('common.selectDate', 'Select Date')}
          </Text>
          <Icon name="chevron-down" size={20} color={COLORS.textMuted} style={styles.dateIconRight} />
        </TouchableOpacity>
        {!dob && showValidation && (
          <Text style={[styles.errorText, { fontFamily }]}>{t('common.pleaseSelectDate', 'Please select a date')}</Text>
        )}
        
        <DatePicker
          modal
          mode="date"
          open={datePickerOpen}
          date={dob ? new Date(dob) : new Date('1990-01-01')}
          minimumDate={new Date('1900-01-01')}
          maximumDate={new Date()}
          title={t('member.selectDob', 'Select Date of Birth')}
          onConfirm={(date) => {
            setDatePickerOpen(false);
            setDob(date.toISOString().split('T')[0]);
          }}
          onCancel={() => {
            setDatePickerOpen(false);
          }}
        />
      </View>

      {/* Save Button */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={handleSave}
        disabled={loading || !name || !relation}
      >
        <LinearGradient
          colors={(!name || !relation) ? ['#94A3B8', '#64748B'] : ['#4F46E5', '#3730A3']}
          style={styles.saveBtn}
        >
          <Text style={[styles.saveBtnText, { fontFamily }]}>{loading ? t('common.loading') : (editMode ? t('common.save') : t('member.addTitle', 'Add Member'))}</Text>
        </LinearGradient>
      </TouchableOpacity>

      {/* Update Modal */}
      <ConfirmModal
        visible={updateModalVisible}
        title={t('common.edit', 'Edit')}
        message={t('member.updateConfirm', 'Save changes to this member?')}
        confirmText={t('common.save', 'Save')}
        onConfirm={performSave}
        onCancel={() => setUpdateModalVisible(false)}
      />

      {/* Custom Action Sheet for Avatar */}
      <ConfirmModal
        visible={actionSheetVisible}
        title={t('member.changePhoto', 'Change Photo')}
        message="Choose an action for your profile photo"
        confirmText="Choose from Gallery"
        cancelText={t('common.cancel', 'Cancel')}
        onConfirm={launchGallery}
        onCancel={() => setActionSheetVisible(false)}
      />
      {actionSheetVisible && (
        <TouchableOpacity style={styles.actionSheetRemoveBtn} onPress={removePhoto}>
          <Text style={[styles.actionSheetRemoveText, { fontFamily }]}>{t('common.delete')}</Text>
        </TouchableOpacity>
      )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, paddingBottom: 40 },
  avatarSection: { alignItems: 'center', marginBottom: 28 },
  avatarCircle: { width: 88, height: 88, borderRadius: 44, justifyContent: 'center', alignItems: 'center' },
  avatarImage: { width: 88, height: 88, borderRadius: 44 },
  avatarText: { fontSize: 32, fontWeight: '700', color: COLORS.white },
  editBadge: {
    position: 'absolute', bottom: 0, right: 0,
    backgroundColor: COLORS.indigo, width: 26, height: 26, borderRadius: 13,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 2, borderColor: COLORS.white,
  },
  avatarLabel: { fontSize: 13, color: COLORS.textMuted, marginTop: 8 },
  fieldGroup: { marginBottom: 20 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.md,
    paddingHorizontal: 16, paddingVertical: 14,
    fontSize: 15, color: COLORS.textPrimary,
    borderWidth: 1, borderColor: COLORS.border,
  },
  dateInput: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.md,
    paddingHorizontal: 16, paddingVertical: 14,
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  dateIconLeft: { marginRight: 10 },
  dateIconRight: { marginLeft: 10 },
  dateText: { flex: 1, fontSize: 15, color: COLORS.textPrimary },
  datePlaceholder: { color: COLORS.textMuted },
  inputError: { borderColor: COLORS.error },
  errorText: { color: COLORS.error, fontSize: 12, marginTop: 6 },
  chipsScroll: { flexDirection: 'row' },
  chip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, marginRight: 8 },
  chipText: { fontSize: 14, fontWeight: '600' },
  saveBtn: { borderRadius: RADIUS.lg, paddingVertical: 16, alignItems: 'center', marginTop: 12 },
  saveBtnText: { fontSize: 16, fontWeight: '700', color: COLORS.white },
  actionSheetRemoveBtn: { position: 'absolute', bottom: 180, alignSelf: 'center', backgroundColor: COLORS.white, paddingHorizontal: 20, paddingVertical: 12, borderRadius: RADIUS.md, zIndex: 1000 },
  actionSheetRemoveText: { color: COLORS.error, fontWeight: '600', fontSize: 15 },
});

export default MemberFormScreen;
