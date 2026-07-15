import React, { useState, useLayoutEffect, useMemo } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Text, TextInput, Switch, StatusBar, Image } from 'react-native';
import Pdf from 'react-native-pdf';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { pick, types, isErrorWithCode, errorCodes } from '@react-native-documents/picker';
import { launchImageLibrary } from 'react-native-image-picker';
import DocumentScanner from 'react-native-document-scanner-plugin';
import { createPdf } from 'react-native-images-to-pdf';
import RNFS from 'react-native-fs';
import { useAppContext } from '../store';
import { copyDocumentToAppStorage, deleteFile } from '../utils/fs';
import { DOCUMENT_TEMPLATES, CATEGORIES, getCategoryTransKey } from '../constants/templates';
import { scheduleDocumentReminders } from '../utils/notifications';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS } from '../constants/theme';
import ConfirmModal from '../components/ConfirmModal';
import { showSuccess, showError, showInfo } from '../utils/toast';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import DateInputField from '../components/DateInputField';
import { formatDate } from '../utils/dateUtils';
import { logActivity } from '../utils/dashboardUtils';
import OCRBanner from '../components/OCRBanner';

const TEMPLATE_ICONS = {
  'Aadhaar': 'card-account-details', 'PAN': 'card-account-details-outline',
  'Passport': 'passport', 'Voter ID': 'vote', 'Driving Licence': 'car',
  'Ration Card': 'food-variant', 'Property Papers': 'home-city',
  'Electricity Bill': 'lightning-bolt', 'Vehicle RC': 'car-key',
  'Pollution Certificate': 'leaf', 'Insurance Policy': 'shield-check',
  'School/College Certificate': 'school', 'Medical Record': 'medical-bag', 'Other': 'file-document',
};

const DocumentFormScreen = ({ route, navigation }) => {
  const { memberId, editMode, document: existingDoc } = route.params;
  const { documents, saveDocuments, members, suspendLock, resumeLock } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();

  const [step, setStep] = useState(1);
  const [name, setName] = useState(editMode ? existingDoc.name : '');
  const [category, setCategory] = useState(editMode ? existingDoc.category : 'Aadhaar');
  const [fileUri, setFileUri] = useState(editMode ? existingDoc.filePath : null);
  const [fileType, setFileType] = useState(editMode ? existingDoc.type : null);
  const [pageCount, setPageCount] = useState(editMode ? (existingDoc.pageCount || 1) : 1);
  const [loading, setLoading] = useState(false);
  const [fieldValues, setFieldValues] = useState(editMode ? (existingDoc.fields || {}) : {});
  const [expiryDate, setExpiryDate] = useState(editMode ? (existingDoc.expiryDate || '') : '');
  const [isEmergencyDoc, setIsEmergencyDoc] = useState(editMode ? (existingDoc.isEmergencyDoc || false) : false);
  const [fileReplaced, setFileReplaced] = useState(false);
  const [updateModal, setUpdateModal] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  const [ocrDismissed, setOcrDismissed] = useState(false);

  const template = DOCUMENT_TEMPLATES[category];

  const hasFilledAnything = useMemo(() => {
    if (name) return true;
    if (expiryDate) return true;
    if (Object.values(fieldValues).some(v => !!v)) return true;
    return false;
  }, [name, expiryDate, fieldValues]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: editMode ? t('documents.editTitle', 'Edit Document') : t('documents.addTitle', 'Add Document')
    });
  }, [navigation, editMode, t]);

  const handlePickDocument = async () => {
    try {
      suspendLock();
      const res = await pick({ type: [types.pdf] });
      if (res && res.length > 0) {
        let localUri = res[0].uri;
        // Copy content:// URIs to local cache so react-native-pdf can read them without permission denial
        if (localUri.startsWith('content://')) {
           const destPath = `${RNFS.CachesDirectoryPath}/temp_${Date.now()}.pdf`;
           await RNFS.copyFile(localUri, destPath);
           localUri = `file://${destPath}`;
        }
        setFileUri(localUri);
        setFileType('pdf');
        setFileReplaced(true);
        setPageCount(1);
        if (!name) setName(res[0].name.split('.')[0]);
      }
    } catch (err) {
      if (isErrorWithCode(err) && err.code === errorCodes.OPERATION_CANCELED) {
        // user cancelled
      } else {
        if (__DEV__) console.error(err);
      }
    } finally {
      resumeLock();
    }
  };

  const handlePickImage = async () => {
    try {
      suspendLock();
      const result = await launchImageLibrary({ mediaType: 'photo', quality: 0.8 });
      if (!result.didCancel && result.assets?.length > 0) {
        setFileUri(result.assets[0].uri);
        setFileType('image');
        setFileReplaced(true);
        setPageCount(1);
        if (!name) setName(result.assets[0].fileName?.split('.')[0] || 'Document');
      }
    } finally {
      resumeLock();
    }
  };

  const handleScanDocument = async () => {
    try {
      suspendLock();
      const { scannedImages } = await DocumentScanner.scanDocument({
        croppedImageQuality: 100,
      });

      if (scannedImages && scannedImages.length > 0) {
        if (scannedImages.length === 1) {
          setFileUri(scannedImages[0]);
          setFileType('image');
          setPageCount(1);
        } else {
          setLoading(true);
          const outputPath = `${RNFS.CachesDirectoryPath}/scan_${Date.now()}.pdf`;
          const pages = scannedImages.map(img => ({ imagePath: img }));
          const pdfPath = await createPdf({ pages, outputPath });
          setFileUri(`file://${pdfPath}`);
          setFileType('pdf');
          setPageCount(scannedImages.length);
          setLoading(false);
        }
        setFileReplaced(true);
        if (!name) setName('Scanned Document');
      }
    } catch (err) {
      if (__DEV__) console.error(err);
      showError('Scanner Failed', 'Could not capture document');
      setLoading(false);
    } finally {
      resumeLock();
    }
  };

  const handleSave = () => {
    if (!name || !fileUri || !category || (template.hasExpiry && !expiryDate)) {
      setShowValidation(true);
      showError(t('toast.error'), t('member.fillRequired', 'Please fill all required fields'));
      return;
    }
    if (editMode) {
      setUpdateModal(true);
    } else {
      performSave();
    }
  };

  const performSave = async () => {
    setUpdateModal(false);
    setLoading(true);
    try {
      let finalPath = fileUri;
      if (!editMode || fileReplaced) {
        const ext = fileType === 'pdf' ? 'pdf' : 'jpg';
        const fileName = `doc_${Date.now()}.${ext}`;
        finalPath = await copyDocumentToAppStorage(fileUri, fileName);
        if (editMode && fileReplaced) {
          await deleteFile(existingDoc.filePath);
        }
      }

      const updatedDoc = {
        id: editMode ? existingDoc.id : Date.now().toString(),
        memberId,
        name,
        category,
        fields: fieldValues,
        expiryDate: template.hasExpiry ? expiryDate : null,
        isEmergencyDoc,
        filePath: finalPath,
        type: fileType,
        pageCount,
        dateAdded: editMode ? existingDoc.dateAdded : Date.now(),
        lastModified: Date.now(),
      };

      let newDocsList;
      if (editMode) {
        newDocsList = documents.map(d => d.id === existingDoc.id ? updatedDoc : d);
        logActivity('docUpdated', { doc: name });
      } else {
        newDocsList = [...documents, updatedDoc];
        const member = members.find(m => m.id === memberId);
        logActivity('docAdded', { doc: name, member: member ? member.name : 'Unknown' });
      }

      saveDocuments(newDocsList);
      if (updatedDoc.expiryDate) await scheduleDocumentReminders(updatedDoc);

      showSuccess(editMode ? t('documents.updated', 'Document updated successfully') : t('documents.saved', 'Document saved successfully'));
      navigation.goBack();
    } catch (err) {
      if (__DEV__) console.error(err);
      showError(t('toast.error'));
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Template Selection
  const renderStep1 = () => (
    <View>
      <Text style={[styles.stepTitle, { fontFamily }]}>{t('documents.chooseType', 'Choose Document Type')}</Text>
      <View style={styles.templateGrid}>
        {CATEGORIES.map(cat => {
          const isSelected = category === cat;
          const color = CATEGORY_COLORS[cat] || COLORS.indigo;
          const catTransKey = getCategoryTransKey(cat);
          const catTranslated = t(`documents.categories.${catTransKey}`, cat);
          return (
            <TouchableOpacity
              key={cat}
              style={[styles.templateCard, SHADOWS.sm, isSelected && { borderColor: color, borderWidth: 2 }]}
              onPress={() => { setCategory(cat); setFieldValues({}); setExpiryDate(''); }}
            >
              <Icon name={TEMPLATE_ICONS[cat] || 'file-document'} size={24} color={color} />
              <Text style={[styles.templateLabel, { color: isSelected ? color : COLORS.textPrimary, fontFamily }]} numberOfLines={2}>{catTranslated}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <TouchableOpacity onPress={() => setStep(2)}>
        <LinearGradient colors={['#1A3A6B', '#2554A0']} style={styles.nextBtn}>
          <Text style={[styles.nextBtnText, { fontFamily }]}>{t('common.next')} →</Text>
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );

  // Step 2: Fill Details
  const renderStep2 = () => (
    <View>
      <Text style={[styles.stepTitle, { fontFamily }]}>{t('documents.documentDetails', 'Document Details')}</Text>
      
      {!hasFilledAnything && !ocrDismissed && (
        <OCRBanner 
          category={category} 
          fileUri={fileUri} 
          fileType={fileType}
          onDismiss={() => setOcrDismissed(true)}
          onFillFields={async (data, ocrImages) => {
            if (data.docName) setName(data.docName);
            if (data.expiryDate) setExpiryDate(data.expiryDate);
            const newFields = { ...fieldValues };
            Object.keys(data).forEach(k => {
              if (k !== 'docName' && k !== 'expiryDate') {
                newFields[k] = data[k];
              }
            });
            setFieldValues(newFields);
            
            // Cascade image to step 3 if available
            if (ocrImages && ocrImages.length > 0) {
              if (ocrImages.length === 1) {
                setFileUri(ocrImages[0]);
                setFileType('image');
                setPageCount(1);
                setFileReplaced(true);
              } else {
                try {
                  setLoading(true);
                  const outputPath = `${RNFS.CachesDirectoryPath}/scan_${Date.now()}.pdf`;
                  const pages = ocrImages.map(img => ({ imagePath: img }));
                  const pdfPath = await createPdf({ pages, outputPath });
                  setFileUri(`file://${pdfPath}`);
                  setFileType('pdf');
                  setPageCount(ocrImages.length);
                  setFileReplaced(true);
                } catch(e) {
                  console.error('Failed to cascade multi-page scan', e);
                } finally {
                  setLoading(false);
                }
              }
            }
            
            setOcrDismissed(true);
          }}
        />
      )}

      <View style={styles.fieldGroup}>
        <Text style={[styles.fieldLabel, { fontFamily }]}>{t('documents.name', 'Document Name')}</Text>
        <TextInput style={[styles.input, { fontFamily }]} placeholder="e.g. Papa's Aadhaar" placeholderTextColor={COLORS.textMuted} value={name} onChangeText={setName} />
      </View>
      {template.fields.map(field => {
        const fieldKeyStr = field.id.toLowerCase().replace(/[^a-zA-Z]/g, '');
        const fieldLabelTranslated = t(`documents.fields.${fieldKeyStr}`, field.label);

        if (field.type === 'date') {
          const val = fieldValues[field.id];
          return (
            <View key={field.id} style={styles.fieldGroup}>
              <DateInputField 
                mode="field" 
                value={val} 
                onChange={v => setFieldValues({ ...fieldValues, [field.id]: v })} 
                label={fieldLabelTranslated}
                required={false}
              />
            </View>
          );
        }

        return (
          <View key={field.id} style={styles.fieldGroup}>
            <Text style={[styles.fieldLabel, { fontFamily }]}>{fieldLabelTranslated}</Text>
            <TextInput
              style={[styles.input, { fontFamily }]}
              value={fieldValues[field.id] || ''}
              onChangeText={val => setFieldValues({ ...fieldValues, [field.id]: val })}
              keyboardType={field.type === 'numeric' ? 'numeric' : 'default'}
              placeholderTextColor={COLORS.textMuted}
            />
          </View>
        );
      })}
      {template.hasExpiry && (
        <DateInputField 
          mode="expiry" 
          value={expiryDate} 
          onChange={setExpiryDate} 
          label={t('documents.expiryDate', 'Expiry Date')} 
          required={template.hasExpiry}
          error={!expiryDate && showValidation ? t('common.pleaseSelectDate', 'Please select a date') : null}
        />
      )}
      <View style={styles.toggleRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.toggleLabel, { fontFamily }]}>{t('documents.emergencyDoc', 'Emergency Document')}</Text>
          <Text style={[styles.toggleSub, { fontFamily }]}>{t('documents.emergencyDocSubtitle', 'Make available without unlock')}</Text>
        </View>
        <Switch
          value={isEmergencyDoc}
          onValueChange={(val) => {
            setIsEmergencyDoc(val);
          }}
          trackColor={{ false: COLORS.border, true: COLORS.saffron + '60' }}
          thumbColor={isEmergencyDoc ? COLORS.saffron : '#f4f3f4'}
        />
      </View>
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.backBtn} onPress={() => setStep(1)}>
          <Text style={[styles.backBtnText, { fontFamily }]}>← {t('common.back')}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={{ flex: 1 }} onPress={() => setStep(3)}>
          <LinearGradient colors={['#1A3A6B', '#2554A0']} style={styles.nextBtn}>
            <Text style={[styles.nextBtnText, { fontFamily }]}>{t('common.next')} →</Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );

  // Step 3: Upload
  const renderStep3 = () => (
    <View>
      <Text style={[styles.stepTitle, { fontFamily }]}>{editMode && !fileReplaced ? t('documents.replaceFile', 'Replace File') : t('documents.addTitle', 'Add Document')}</Text>

      <View style={styles.uploadRow}>
        <TouchableOpacity style={styles.uploadBoxRow} onPress={handlePickImage}>
          <Icon name="image-plus" size={28} color={COLORS.indigo} />
          <Text style={[styles.uploadTextRow, { fontFamily }]}>Gallery</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.uploadBoxRow} onPress={handlePickDocument}>
          <Icon name="file-pdf-box" size={28} color={COLORS.saffron} />
          <Text style={[styles.uploadTextRow, { fontFamily }]}>PDF File</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.uploadBoxRow, { borderColor: COLORS.success }]} onPress={handleScanDocument}>
          <Icon name="scanner" size={28} color={COLORS.success} />
          <Text style={[styles.uploadTextRow, { color: COLORS.success, fontFamily }]}>Scan</Text>
        </TouchableOpacity>
      </View>

      {fileUri && (
        <View style={styles.fileSelected}>
          <Icon name="check-circle" size={18} color={COLORS.success} />
          <Text style={[styles.fileSelectedText, { fontFamily }]}>
            {editMode && !fileReplaced ? `Existing file kept (${fileType?.toUpperCase()})` : `File selected (${fileType?.toUpperCase()})`}
          </Text>
          {pageCount > 1 && (
            <Text style={[styles.pageCountBadge, { fontFamily }]}>{pageCount} Pages</Text>
          )}
        </View>
      )}
      
      {fileUri && (
        <View style={styles.previewContainer}>
           {fileType === 'pdf' ? (
             <Pdf
                source={{ uri: fileUri, cache: true }}
                style={styles.previewPdf}
                fitPolicy={2}
                horizontal={true}
             />
           ) : (
             <Image source={{ uri: fileUri }} style={styles.previewImage} resizeMode="contain" />
           )}
        </View>
      )}
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.backBtn} onPress={() => setStep(2)}>
          <Text style={[styles.backBtnText, { fontFamily }]}>← {t('common.back')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.saveBtn, (!name || !fileUri) && styles.saveBtnDisabled]}
          onPress={handleSave}
          disabled={loading || !name || !fileUri}
        >
          <Text style={[styles.saveBtnText, { fontFamily }]}>{loading ? t('common.loading') : t('common.save')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <SafeAreaView edges={['top', 'bottom', 'left', 'right']} style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
      <ScrollView contentContainerStyle={styles.content}>
      {/* Stepper */}
      <View style={styles.stepper}>
        {[1, 2, 3].map(s => (
          <React.Fragment key={s}>
            <TouchableOpacity
              activeOpacity={editMode ? 0.7 : 1}
              onPress={() => { if (editMode) setStep(s); }}
              style={[styles.stepDot, step >= s && styles.stepDotActive]}
            >
              <Text style={[styles.stepNum, step >= s && styles.stepNumActive, { fontFamily }]}>{s}</Text>
            </TouchableOpacity>
            {s < 3 && <View style={[styles.stepLine, step > s && styles.stepLineActive]} />}
          </React.Fragment>
        ))}
      </View>
      {step === 1 && renderStep1()}
      {step === 2 && renderStep2()}
      {step === 3 && renderStep3()}

      <ConfirmModal
        visible={updateModal}
        title={t('common.save')}
        message={t('documents.updateConfirm', 'Save changes to this document?')}
        confirmText={t('common.save')}
        onConfirm={performSave}
        onCancel={() => setUpdateModal(false)}
      />

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  content: { padding: 20, paddingBottom: 40 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24, paddingHorizontal: 10 },
  stepDot: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.border, justifyContent: 'center', alignItems: 'center' },
  stepDotActive: { backgroundColor: COLORS.indigo },
  stepNum: { fontSize: 14, fontWeight: '600', color: COLORS.textMuted },
  stepNumActive: { color: COLORS.white },
  stepLine: { width: 40, height: 2, backgroundColor: COLORS.border },
  stepLineActive: { backgroundColor: COLORS.indigo },
  stepTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 16 },
  templateGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  templateCard: {
    width: '30%', backgroundColor: COLORS.white, borderRadius: RADIUS.lg,
    padding: 12, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border,
  },
  templateLabel: { fontSize: 11, fontWeight: '500', textAlign: 'center', marginTop: 6 },
  previewContainer: {
    marginTop: 16,
    height: 350,
    backgroundColor: '#1E293B',
    borderRadius: RADIUS.xl,
    overflow: 'hidden',
  },
  previewPdf: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  previewImage: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  fieldGroup: { marginBottom: 16 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.5 },
  input: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.md,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
    color: COLORS.textPrimary, borderWidth: 1, borderColor: COLORS.border,
  },
  dateInput: {
    backgroundColor: COLORS.white, borderRadius: RADIUS.md,
    paddingHorizontal: 14, paddingVertical: 12,
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  dateIconLeft: { marginRight: 10 },
  dateIconRight: { marginLeft: 10 },
  dateText: { flex: 1, fontSize: 15, color: COLORS.textPrimary },
  datePlaceholder: { color: COLORS.textMuted },
  inputError: { borderColor: COLORS.error },
  errorText: { color: COLORS.error, fontSize: 12, marginTop: 6 },
  toggleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 20, marginTop: 4 },
  toggleLabel: { fontSize: 15, fontWeight: '600', color: COLORS.textPrimary },
  toggleSub: { fontSize: 12, color: COLORS.textMuted, marginTop: 2 },
  uploadRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  uploadBoxRow: {
    flex: 1, borderWidth: 2, borderColor: COLORS.border, borderStyle: 'dashed',
    borderRadius: RADIUS.lg, paddingVertical: 20, alignItems: 'center', justifyContent: 'center'
  },
  uploadTextRow: { fontSize: 11, fontWeight: '500', color: COLORS.textSecondary, marginTop: 8, textAlign: 'center' },
  fileSelected: { flexDirection: 'column', alignItems: 'center', justifyContent: 'center', marginBottom: 16, gap: 4 },
  fileSelectedText: { fontSize: 14, fontWeight: '600', color: COLORS.success },
  pageCountBadge: { fontSize: 12, color: COLORS.textSecondary, backgroundColor: '#E5E7EB', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  nextBtn: { borderRadius: RADIUS.lg, paddingVertical: 14, alignItems: 'center' },
  nextBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.white },
  btnRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  backBtn: { paddingVertical: 14, paddingHorizontal: 20, justifyContent: 'center' },
  backBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary },
  saveBtn: { flex: 1, backgroundColor: COLORS.indigo, borderRadius: RADIUS.lg, paddingVertical: 14, alignItems: 'center' },
  saveBtnDisabled: { backgroundColor: COLORS.textMuted },
  saveBtnText: { fontSize: 15, fontWeight: '700', color: COLORS.white },
});

export default DocumentFormScreen;
