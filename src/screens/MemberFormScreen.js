import React, { useState, useEffect } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, TextInput, StatusBar, ScrollView } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import { launchImageLibrary } from 'react-native-image-picker';
import { useAppContext } from '../store';
import { copyAvatarToAppStorage, deleteFile } from '../utils/fs';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS } from '../constants/theme';
import ConfirmModal from '../components/ConfirmModal';
import { showSuccess, showError, showInfo } from '../utils/toast';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import DateInputField from '../components/DateInputField';
import { logActivity } from '../utils/dashboardUtils';
import PrimaryButton from '../components/ui/PrimaryButton';
import MemberAvatar from '../components/ui/MemberAvatar';
import { MemberFormSkeleton } from '../components/ui/Skeleton';

const RELATIONS = ['Self', 'Spouse', 'Child', 'Papa', 'Maa', 'Bhai', 'Behen', 'Dada', 'Dadi', 'Nana', 'Nani', 'Other'];

const MemberFormScreen = ({ route, navigation }) => {
  const { editMode, member: existingMember } = route.params || {};
  const { members, saveMembers, suspendLock, resumeLock } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState(editMode ? existingMember.name : '');
  const [relation, setRelation] = useState(editMode ? existingMember.relation : '');
  const [dob, setDob] = useState(editMode ? (existingMember.dob || '') : '');
  const [avatarUri, setAvatarUri] = useState(editMode ? existingMember.avatarPath : null);
  const [loading, setLoading] = useState(false);
  const [avatarReplaced, setAvatarReplaced] = useState(false);
  const [avatarRemoved, setAvatarRemoved] = useState(false);
  const [updateModalVisible, setUpdateModalVisible] = useState(false);
  const [actionSheetVisible, setActionSheetVisible] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setInitialLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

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
    } catch (err) {
      if (!err.didCancel && !err.message?.toLowerCase().includes('cancel')) {
        if (__DEV__) console.error(err);
        showError(t('toast.error', 'Error'), t('member.galleryError', 'Cannot access gallery. Please check storage permissions.'));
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
    const isDuplicate = members.some(
      m => m.name.trim().toLowerCase() === name.trim().toLowerCase() && m.id !== existingMember?.id
    );
    if (isDuplicate) {
      showError(t('toast.error', 'Error'), t('member.duplicateError', 'A family member with this name already exists.'));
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
      if (__DEV__) console.error('Failed to save member:', err);
      showError(t('toast.error'));
    } finally {
      setLoading(false);
    }
  };

  // Create a mock member object for the MemberAvatar component
  const mockMember = { name, avatarPath: avatarUri };

  if (initialLoading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <View style={[styles.appBar, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
        <MemberFormSkeleton />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      
      {/* Standard App Bar */}
      <View style={[styles.appBar, { paddingTop: insets.top + 8 }]}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.appBarTitle, { fontFamily }]} numberOfLines={1}>
          {editMode ? t('member.editTitle', 'Edit Member') : t('member.addTitle', 'Add Member')}
        </Text>
        <View style={styles.iconBtn} />
      </View>

      <KeyboardAwareScrollView 
        style={{ flex: 1 }} 
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        enableOnAndroid={true}
        extraScrollHeight={24}
        keyboardOpeningTime={0}
      >
        {/* Avatar Section */}
        <View style={styles.avatarSection}>
          <TouchableOpacity onPress={handlePickImage} activeOpacity={0.8} style={styles.avatarWrapper}>
            <MemberAvatar member={mockMember} size={96} />
            <View style={styles.editBadge}>
              <Icon name="camera-outline" size={14} color={COLORS.white} />
            </View>
          </TouchableOpacity>
        </View>

        <View style={styles.formContainer}>
          {/* Full Name */}
          <View style={styles.fieldContainer}>
            <Text style={[styles.fieldLabel, { fontFamily }]}>
              {t('member.name', 'Full Name')} *
            </Text>
            <TextInput
              style={[
                styles.outlinedValueContainer, 
                { fontFamily }, 
                (!name && showValidation) && styles.inputError
              ]}
              placeholder="e.g. Rajesh Kumar"
              placeholderTextColor={COLORS.textMuted}
              value={name}
              onChangeText={setName}
            />
            {(!name && showValidation) && (
              <Text style={[styles.errorText, { fontFamily }]}>{t('member.fillRequired', 'Please fill this field')}</Text>
            )}
          </View>

          {/* Relation Chips */}
          <View style={styles.fieldContainer}>
            <Text style={[styles.fieldLabel, { fontFamily }]}>
              {t('member.relation', 'Relation')} *
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll}>
              {RELATIONS.map(r => {
                const isSelected = relation === r;
                return (
                  <TouchableOpacity
                    key={r}
                    style={[
                      styles.chip,
                      isSelected ? styles.chipSelected : styles.chipUnselected,
                    ]}
                    onPress={() => setRelation(r)}
                  >
                    <Text style={[
                      styles.chipText,
                      { fontFamily },
                      isSelected ? styles.chipTextSelected : styles.chipTextUnselected
                    ]}>
                      {t(`relations.${r.toLowerCase()}`, r)}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            {(!relation && showValidation) && (
              <Text style={[styles.errorText, { fontFamily }]}>{t('member.fillRequired', 'Please select a relation')}</Text>
            )}
          </View>

          {/* DOB */}
          <View style={styles.fieldContainer}>
            <Text style={[styles.fieldLabel, { fontFamily }]}>
              {t('member.dob', 'Date of Birth')} *
            </Text>
            <DateInputField 
              mode="dob" 
              value={dob} 
              onChange={setDob} 
              hideLabel={true}
              required={false} 
              error={!dob && showValidation ? t('common.pleaseSelectDate', 'Please select a date') : null}
            />
          </View>
        </View>

        {/* Save Button */}
        <View style={styles.buttonContainer}>
          <PrimaryButton
            style={{ paddingVertical: 14, borderRadius: RADIUS.md }}
            title={editMode ? t('common.update', 'Update') : t('member.addTitle', 'Add Member')}
            onPress={handleSave}
            disabled={!name || !relation || !dob}
            loading={loading}
          />
        </View>
      </KeyboardAwareScrollView>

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
      {actionSheetVisible && avatarUri && (
        <TouchableOpacity style={styles.actionSheetRemoveBtn} onPress={removePhoto}>
          <Text style={[styles.actionSheetRemoveText, { fontFamily }]}>{t('common.delete', 'Delete')}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingBottom: 16,
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  appBarTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  iconBtn: {
    padding: 12,
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: { paddingBottom: 40 },
  avatarSection: { 
    alignItems: 'center', 
    marginTop: 16,
    marginBottom: 24,
  },
  avatarWrapper: {
    position: 'relative',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 48,
  },
  editBadge: {
    position: 'absolute', 
    bottom: 0, 
    right: -4,
    backgroundColor: COLORS.primary, 
    width: 28, 
    height: 28, 
    borderRadius: 14,
    justifyContent: 'center', 
    alignItems: 'center',
    borderWidth: 2, 
    borderColor: COLORS.bg,
    ...SHADOWS.sm,
  },
  formContainer: {
    paddingHorizontal: 24,
  },
  fieldContainer: { 
    marginBottom: 16 
  },
  fieldLabel: { 
    fontSize: 14, 
    fontWeight: '600', 
    color: COLORS.textPrimary, 
    marginBottom: 8, 
  },
  outlinedValueContainer: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  inputError: { 
    borderColor: COLORS.error,
    borderWidth: 2,
  },
  errorText: { 
    color: COLORS.error, 
    fontSize: 12, 
    marginTop: 6 
  },
  chipsScroll: { 
    flexDirection: 'row',
    marginHorizontal: -4,
  },
  chip: { 
    paddingHorizontal: 12, 
    paddingVertical: 8, 
    borderRadius: 999, 
    marginHorizontal: 4,
    borderWidth: 1,
  },
  chipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipUnselected: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.border,
  },
  chipText: { 
    fontSize: 14, 
    fontWeight: '500' 
  },
  chipTextSelected: {
    color: COLORS.white,
    fontWeight: '600'
  },
  chipTextUnselected: {
    color: COLORS.textSecondary,
  },
  buttonContainer: {
    paddingHorizontal: 24,
    marginTop: 16,
  },
  actionSheetRemoveBtn: { 
    position: 'absolute', 
    bottom: 180, 
    alignSelf: 'center', 
    backgroundColor: COLORS.white, 
    paddingHorizontal: 20, 
    paddingVertical: 12, 
    borderRadius: RADIUS.md, 
    zIndex: 1000 
  },
  actionSheetRemoveText: { 
    color: COLORS.error, 
    fontWeight: '600', 
    fontSize: 15 
  },
});

export default MemberFormScreen;
