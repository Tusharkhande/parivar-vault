import React, { useState, useMemo, useEffect, useRef } from 'react';
import { View, StyleSheet, TouchableOpacity, Text, TextInput, Switch, StatusBar, Image, Platform, Keyboard, ActivityIndicator, Dimensions, ScrollView } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-aware-scroll-view';
import Pdf from 'react-native-pdf';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { pick, types, isErrorWithCode, errorCodes } from '@react-native-documents/picker';
import { launchImageLibrary } from 'react-native-image-picker';
import DocumentScanner from 'react-native-document-scanner-plugin';
import { createPdf } from 'react-native-images-to-pdf';
import RNFS from 'react-native-fs';
import { useAppContext } from '../store';
import { copyDocumentToAppStorage, deleteFile } from '../utils/fs';
import { DOCUMENT_TEMPLATES, getCategoryTransKey } from '../constants/templates';
import { scheduleDocumentReminders } from '../utils/notifications';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { COLORS, SHADOWS, RADIUS, CATEGORY_COLORS } from '../constants/theme';
import ConfirmModal from '../components/ConfirmModal';
import { showSuccess, showError, showInfo } from '../utils/toast';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import DateInputField from '../components/DateInputField';
import { logActivity } from '../utils/dashboardUtils';
import { runOCR, extractByCategory } from '../utils/ocrUtils';
import { formatDate } from '../utils/dateUtils';
import UploadSourceSheet from '../components/UploadSourceSheet';
import DocumentPickerSheet from '../components/DocumentPickerSheet';
import { syncRelationships } from '../utils/documentUtils';
import CategoryPickerSheet from '../components/CategoryPickerSheet';
import CategoryChips from '../components/CategoryChips';
import { DocumentFormSkeleton, SkeletonCircle } from '../components/ui/Skeleton';

const { width, height } = Dimensions.get('window');

const CATEGORY_ICONS = {
  aadhaar: 'card-account-details-outline',
  pan: 'card-text-outline',
  passport: 'passport',
  voterId: 'badge-account-outline',
  drivingLicence: 'card-account-details-star-outline',
  rationCard: 'book-open-page-variant-outline',
  propertyPapers: 'home-city-outline',
  electricityBill: 'lightning-bolt-outline',
  vehicleRc: 'car-info',
  pollutionCert: 'leaf-circle-outline',
  insurance: 'shield-car-outline',
  schoolCert: 'school-outline',
  medicalRecord: 'medical-bag',
  other: 'file-document-outline'
};

const DocumentFormScreen = ({ route, navigation }) => {
  const { memberId, editMode, document: existingDoc } = route.params;
  const { documents, saveDocuments, members, suspendLock, resumeLock } = useAppContext();
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  const insets = useSafeAreaInsets();

  const [name, setName] = useState(editMode ? existingDoc.name : '');
  const [category, setCategory] = useState(editMode ? existingDoc.category : 'Aadhaar');
  const [fileUri, setFileUri] = useState(() => {
    if (!editMode || !existingDoc.filePath) return null;
    let uri = existingDoc.filePath;
    if (!uri.startsWith('file://') && !uri.startsWith('http')) uri = `file://${uri}`;
    return uri;
  });
  const [fileType, setFileType] = useState(editMode ? existingDoc.type : null);
  const [pageCount, setPageCount] = useState(editMode ? (existingDoc.pageCount || 1) : 1);
  const [loading, setLoading] = useState(false);
  const [fieldValues, setFieldValues] = useState(editMode ? (existingDoc.fields || {}) : {});
  const [expiryDate, setExpiryDate] = useState(editMode ? (existingDoc.expiryDate || '') : '');
  const [note, setNote] = useState(editMode ? (existingDoc.note || '') : '');
  const [relatedDocs, setRelatedDocs] = useState(editMode ? (existingDoc.relatedDocs || []) : []);
  const [docPickerVisible, setDocPickerVisible] = useState(false);
  const [fileReplaced, setFileReplaced] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => setInitialLoading(false), 300);
    return () => clearTimeout(timer);
  }, []);
  
  const [updateModal, setUpdateModal] = useState(false);
  const [showValidation, setShowValidation] = useState(false);
  
  const scrollRef = useRef(null);
  const [isOcrProcessing, setIsOcrProcessing] = useState(false);
  const [ocrSuccessMsg, setOcrSuccessMsg] = useState('');
  const [ocrFilledFields, setOcrFilledFields] = useState([]);
  
  const [uploadSheetVisible, setUploadSheetVisible] = useState(false);
  const [categorySheetVisible, setCategorySheetVisible] = useState(false);

  const template = DOCUMENT_TEMPLATES[category];
  const catColor = CATEGORY_COLORS[category] || COLORS.indigo;

  const hasFilledAnything = useMemo(() => {
    if (name) return true;
    if (expiryDate) return true;
    if (Object.values(fieldValues).some(v => !!v)) return true;
    return false;
  }, [name, expiryDate, fieldValues]);

  // Handle Category Change (reset fields)
  useEffect(() => {
    if (!editMode || category !== existingDoc.category) {
      setFieldValues({});
      setExpiryDate('');
    }
  }, [category]);

  // Hide default header since we use a custom App Bar
  useEffect(() => {
    navigation.setOptions({ headerShown: false });
  }, [navigation]);

  const [isKeyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    
    const showSubscription = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSubscription = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    
    return () => {
      showSubscription.remove();
      hideSubscription.remove();
    };
  }, []);

  const performAutomaticOCR = async (imagePaths, cat) => {
    if (!imagePaths || imagePaths.length === 0) return;
    setIsOcrProcessing(true);
    setOcrSuccessMsg('');
    try {
      let combinedText = '';
      let combinedBlocks = [];

      for (const uri of imagePaths) {
        const ocrRes = await runOCR(uri);
        if (ocrRes.success && ocrRes.text) {
          combinedText += ocrRes.text + '\n\n';
          if (ocrRes.blocks) combinedBlocks = combinedBlocks.concat(ocrRes.blocks);
        }
      }
      
      if (combinedText.trim()) {
        const extracted = extractByCategory(combinedText, combinedBlocks, cat);
        const filledFieldIds = [];
        const newFields = { ...fieldValues };
        const currentTemplate = DOCUMENT_TEMPLATES[cat];
        
        if (currentTemplate && currentTemplate.fields) {
          currentTemplate.fields.forEach(field => {
            const val = extracted[field.id];
            if (val) {
              newFields[field.id] = val;
              filledFieldIds.push(field.id);
            }
          });
        }
        
        if (currentTemplate?.hasExpiry && extracted.expiryDate) {
          setExpiryDate(extracted.expiryDate);
          filledFieldIds.push('expiryDate');
        }
        
        const n = extracted.name || extracted.studentName || extracted.ownerName || extracted.patientName || extracted.insuredName;
        if (n && !name) {
          setName(n);
          filledFieldIds.push('docName');
        }
        
        setFieldValues(newFields);
        setOcrFilledFields(filledFieldIds);
        
        if (filledFieldIds.length > 0) {
          setOcrSuccessMsg(t('ocr.autoFilledSuccess', '✨ Document details extracted successfully'));
          setTimeout(() => {
            scrollRef.current?.scrollToPosition(0, 350, true);
          }, 500);
        } else {
          showInfo(t('ocr.noFields', 'No standard fields detected. You can enter details manually below.'));
        }
      } else {
        showInfo(t('ocr.noTextDetected', 'No text could be detected. Try taking a clearer photo in good lighting.'));
      }
    } catch (err) {
      if (__DEV__) console.error('Auto OCR failed:', err);
      showInfo(t('ocr.failed', 'Could not scan document automatically. You can enter details manually below.'));
    } finally {
      setIsOcrProcessing(false);
    }
  };

  const handlePickDocument = async () => {
    try {
      suspendLock();
      const res = await pick({ type: [types.pdf] });
      if (res && res.length > 0) {
        let localUri = res[0].uri;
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
        showError(t('toast.error', 'Error'), t('documents.importError', 'Could not import file. Please check file format and try again.'));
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
        const uri = result.assets[0].uri;
        setFileUri(uri);
        setFileType('image');
        setFileReplaced(true);
        setPageCount(1);
        if (!name) setName(result.assets[0].fileName?.split('.')[0] || 'Document');
        performAutomaticOCR([uri], category);
      }
    } catch (err) {
      if (!err.didCancel && !err.message?.toLowerCase().includes('cancel')) {
        if (__DEV__) console.error(err);
        showError(t('toast.error', 'Error'), t('documents.galleryError', 'Cannot access gallery. Please check storage permissions and try again.'));
      }
    } finally {
      resumeLock();
    }
  };

  const handleScanDocument = async () => {
    try {
      suspendLock();
      const { scannedImages } = await DocumentScanner.scanDocument({
        croppedImageQuality: 80, // Optimized from 100 for storage efficiency (approx 80% reduction)
      });

      if (scannedImages && scannedImages.length > 0) {
        if (scannedImages.length === 1) {
          setFileUri(scannedImages[0]);
          setFileType('image');
          setPageCount(1);
        } else {
          setLoading(true);
          const outputPath = `${RNFS.CachesDirectoryPath}/scan_${Date.now()}.pdf`;
          
          // react-native-images-to-pdf decodes JPEGs into massive raw Bitmaps before creating the PDF.
          // We must manually provide scaled-down width/height so it resizes the Bitmap in Java before writing to the PDF.
          const pages = await Promise.all(scannedImages.map(img => {
            return new Promise(resolve => {
              Image.getSize(img, (w, h) => {
                const MAX_DIMENSION = 1600; // Target resolution for high quality OCR + small size
                let newW = w;
                let newH = h;
                if (w > MAX_DIMENSION || h > MAX_DIMENSION) {
                  if (w > h) {
                    newW = MAX_DIMENSION;
                    newH = Math.round((h / w) * MAX_DIMENSION);
                  } else {
                    newH = MAX_DIMENSION;
                    newW = Math.round((w / h) * MAX_DIMENSION);
                  }
                }
                resolve({ imagePath: img, width: newW, height: newH, imageFit: 'fill' });
              }, () => {
                resolve({ imagePath: img, width: 1200, height: 1600, imageFit: 'fill' }); // Fallback
              });
            });
          }));

          const pdfPath = await createPdf({ pages, outputPath });
          setFileUri(`file://${pdfPath}`);
          setFileType('pdf');
          setPageCount(scannedImages.length);
          setLoading(false);
        }
        setFileReplaced(true);
        if (!name) setName('Scanned Document');
        
        performAutomaticOCR(scannedImages, category).finally(() => {
          // Clean up the original uncompressed JPEGs from cache after OCR finishes
          if (scannedImages.length > 1) {
            scannedImages.forEach(img => {
              const cleanPath = img.replace('file://', '');
              RNFS.unlink(cleanPath).catch(() => {});
            });
          }
        });
      }
    } catch (err) {
      if (__DEV__) console.error(err);
      if (!err.message?.toLowerCase().includes('cancel') && err.code !== 'USER_CANCELED' && err.name !== 'UserCanceled') {
        if (err.message?.toLowerCase().includes('permission')) {
          showError(t('toast.error', 'Error'), t('documents.cameraPermission', 'Camera permission required. Please allow access in Settings.'));
        } else {
          showError(t('toast.error', 'Error'), t('documents.scannerFailed', 'Could not capture document. Please try again or choose another file.'));
        }
      }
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
    const isDuplicate = documents.some(
      d => d.memberId === memberId && d.name.trim().toLowerCase() === name.trim().toLowerCase() && d.id !== existingDoc?.id
    );
    if (isDuplicate) {
      showError(t('toast.error', 'Error'), t('documents.duplicateError', 'A document with this name already exists for this family member.'));
      return;
    }
    if (template.hasExpiry && expiryDate && fieldValues.issueDate) {
      const expTime = new Date(expiryDate).getTime();
      const issueTime = new Date(fieldValues.issueDate).getTime();
      if (!isNaN(expTime) && !isNaN(issueTime) && expTime < issueTime) {
        showError(t('toast.error', 'Error'), t('documents.expiryBeforeIssue', 'Expiry date cannot be before issue date.'));
        return;
      }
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
        
        // Clean up the temporary file from cache after it is safely copied to permanent storage
        if (fileUri && fileUri.includes(RNFS.CachesDirectoryPath)) {
          RNFS.unlink(fileUri.replace('file://', '')).catch(() => {});
        }
      }

      const updatedDoc = {
        id: editMode ? existingDoc.id : Date.now().toString(),
        memberId,
        name,
        category,
        fields: fieldValues,
        expiryDate: template.hasExpiry ? expiryDate : null,
        note: note ? note.trim() : '',
        relatedDocs,
        filePath: finalPath,
        type: fileType,
        pageCount,
        dateAdded: editMode ? existingDoc.dateAdded : Date.now(),
        lastModified: Date.now(),
      };

      let newDocsList = documents;
      if (!editMode) {
        newDocsList = [...documents, updatedDoc];
        const member = members.find(m => m.id === memberId);
        logActivity('docAdded', { doc: name, member: member ? member.name : 'Unknown' });
      } else {
        newDocsList = documents.map(d => d.id === existingDoc.id ? updatedDoc : d);
        logActivity('docUpdated', { doc: name });
      }

      // Ensure bidirectional relationships are synchronized globally
      newDocsList = syncRelationships(updatedDoc.id, relatedDocs, newDocsList);

      saveDocuments(newDocsList);
      if (updatedDoc.expiryDate) await scheduleDocumentReminders(updatedDoc);

      showSuccess(editMode ? t('documents.updated', 'Document updated successfully') : t('documents.saved', 'Document saved successfully'));
      navigation.goBack();
    } catch (err) {
      if (__DEV__) console.error(err);
      showError(t('toast.error', 'Error'), t('documents.saveError', 'Unable to save document. Device storage may be full.'));
    } finally {
      setLoading(false);
    }
  };

  const getFieldLabel = (field) => t(`documents.fields.${field.id.toLowerCase().replace(/[^a-zA-Z]/g, '')}`, field.label);
  const catTransKey = getCategoryTransKey(category);
  const catTranslated = t(`documents.categories.${catTransKey}`, category);

  const renderFieldLabel = (label, fieldId, isRequired = false) => (
    <View style={styles.labelRow}>
      <Text style={[styles.inputLabel, { fontFamily, marginBottom: 0 }]}>
        {label} {isRequired ? '*' : ''}
      </Text>
      {ocrFilledFields.includes(fieldId) ? (
        <View style={styles.autoFillBadge}>
          <Icon name="auto-fix" size={12} color={COLORS.primary} />
          <Text style={[styles.autoFillText, { fontFamily }]}>{t('ocr.autoFilled', 'Auto-filled')}</Text>
        </View>
      ) : null}
    </View>
  );

  if (initialLoading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="transparent" translucent />
        <View style={[styles.appBar, { paddingTop: insets.top + 8 }]}>
          <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
            <Icon name="arrow-left" size={24} color={COLORS.textPrimary} />
          </TouchableOpacity>
        </View>
        <DocumentFormSkeleton />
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
          {editMode ? t('documents.editDoc', 'Edit Document') : t('documents.addDoc', 'Add Document')}
        </Text>
        <View style={styles.iconBtn} />
      </View>

      <KeyboardAwareScrollView 
        ref={scrollRef}
        style={{ flex: 1 }} 
        contentContainerStyle={styles.scrollContent} 
        showsVerticalScrollIndicator={false}
        enableOnAndroid={true}
        extraScrollHeight={24}
        keyboardOpeningTime={0}
      >
        
        {/* Preview Card */}
        <TouchableOpacity 
          style={[styles.previewContainer, (!fileUri && showValidation) && styles.previewError]}
          activeOpacity={0.9}
          onPress={() => setUploadSheetVisible(true)}
          accessibilityRole="button"
          accessibilityLabel={t('documents.replaceFile', 'Replace File')}
        >
          {fileUri ? (
            <>
              {fileType === 'pdf' ? (
                <Pdf source={{ uri: fileUri, cache: true }} style={styles.previewMedia} fitPolicy={2} horizontal={true} />
              ) : (
                <Image source={{ uri: fileUri }} style={styles.previewMedia} resizeMode="contain" />
              )}
              {isOcrProcessing ? (
                <View style={styles.ocrLoadingOverlay}>
                  <SkeletonCircle size={48} style={{ marginBottom: 12 }} />
                  <Text style={[styles.ocrLoadingText, { fontFamily }]}>{t('ocr.extracting', 'Extracting document details...')}</Text>
                </View>
              ) : null}
              {/* Replace overlay button */}
              <View style={styles.editOverlayBtn}>
                <Icon name="camera-retake-outline" size={24} color={COLORS.white} />
              </View>
            </>
          ) : (
            <View style={styles.placeholderContainer}>
              <View style={styles.placeholderIconWrap}>
                <Icon name="file-upload-outline" size={48} color={COLORS.primary} />
              </View>
              <Text style={[styles.placeholderTitle, { fontFamily }]}>{t('documents.uploadDoc', 'Upload Document')}</Text>
              <Text style={[styles.placeholderSubtitle, { fontFamily }]}>{t('documents.uploadSubtitle', 'Choose from Gallery, Files, or Scan')}</Text>
              <Text style={[styles.placeholderHelper, { fontFamily }]}>{t('ocr.autoDetectHelper', 'Supported fields will be detected automatically.')}</Text>
            </View>
          )}
        </TouchableOpacity>

        {/* Document Form Fields */}
        <View style={styles.formContainer}>
          {ocrSuccessMsg ? (
            <View style={styles.ocrSuccessBanner}>
              <Icon name="check-circle" size={20} color={COLORS.success} />
              <Text style={[styles.ocrSuccessText, { fontFamily }]}>{ocrSuccessMsg}</Text>
              <TouchableOpacity onPress={() => setOcrSuccessMsg('')}>
                <Icon name="close" size={20} color={COLORS.textMuted} />
              </TouchableOpacity>
            </View>
          ) : null}
          
          <View style={styles.fieldContainer}>
            {renderFieldLabel(t('documents.name', 'Document Name'), 'name', true)}
            <TextInput
              style={[
                styles.outlinedValueContainer, 
                { fontFamily }, 
                (!name && showValidation) && { borderColor: COLORS.error }
              ]}
              value={name}
              onChangeText={setName}
              placeholderTextColor={COLORS.textMuted}
              placeholder={t('documents.name', 'Document Name')}
            />
          </View>
          
          <View style={styles.fieldContainer}>
            <Text style={[styles.fieldLabel, { fontFamily }]}>{t('documents.category', 'Category')}</Text>
            <TouchableOpacity style={styles.outlinedValueContainer} onPress={() => setCategorySheetVisible(true)} activeOpacity={0.7}>
              <Icon name={CATEGORY_ICONS[category] || 'file-document-outline'} size={20} color={COLORS.textSecondary} style={{ marginRight: 12 }} />
              <Text style={[styles.inputValueText, { fontFamily, flex: 1 }]}>{catTranslated}</Text>
              <Icon name="menu-down" size={24} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>

          <View style={styles.fieldContainer}>
            <Text style={[styles.fieldLabel, { fontFamily }]}>{t('documents.fields.owner', 'Family Member')}</Text>
            <View style={[styles.outlinedValueContainer, styles.readOnlyField]}>
              <Text style={[styles.inputValueText, { fontFamily, color: COLORS.textSecondary }]} numberOfLines={1}>{members.find(m => m.id === memberId)?.name}</Text>
            </View>
          </View>

          {/* Validity Field */}
          {template.hasExpiry ? (
            <View style={styles.fieldContainer}>
              <Text style={[styles.fieldLabel, { fontFamily }]}>{t('documents.expiryDate', 'Expiry Date')}</Text>
              <DateInputField 
                mode="expiry" 
                value={expiryDate} 
                onChange={setExpiryDate} 
                hideLabel
                hideIconLeft
                inputStyle={{ textAlign: 'left' }}
                error={!expiryDate && showValidation ? t('common.pleaseSelectDate', 'Please select a date') : null}
              />
            </View>
          ) : null}

          {/* Dynamic Fields */}
          {template.fields && template.fields.length > 0 && template.fields.map((field) => (
            <View key={field.id} style={styles.fieldContainer}>
              <Text style={[styles.fieldLabel, { fontFamily }]}>{getFieldLabel(field)}</Text>
              
              {field.type === 'date' ? (
                <DateInputField 
                  mode="field" 
                  value={fieldValues[field.id]} 
                  onChange={v => setFieldValues({ ...fieldValues, [field.id]: v })} 
                  hideLabel
                  hideIconLeft
                  inputStyle={{ textAlign: 'left' }}
                />
              ) : (
                <TextInput
                  style={[styles.outlinedValueContainer, { fontFamily }]}
                  value={fieldValues[field.id] || ''}
                  onChangeText={val => setFieldValues({ ...fieldValues, [field.id]: val })}
                  keyboardType={field.type === 'numeric' ? 'numeric' : 'default'}
                  placeholderTextColor={COLORS.textMuted}
                  placeholder="—"
                />
              )}
            </View>
          ))}

          {/* Notes Field */}
          <View style={styles.fieldContainer}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <Text style={[styles.fieldLabel, { fontFamily, marginBottom: 0 }]}>
                {t('notes.title', 'Notes')}
              </Text>
              <Text style={[styles.charCounter, { fontFamily }]}>
                {t('notes.charCounter', { count: (note || '').length, max: 1000 }, `${(note || '').length}/1000`)}
              </Text>
            </View>
            <TextInput
              style={[styles.outlinedValueContainer, styles.notesInput, { fontFamily }]}
              value={note}
              onChangeText={setNote}
              maxLength={1000}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
              placeholder={t('notes.placeholder', 'Add private notes or instructions for this document...')}
              placeholderTextColor={COLORS.textMuted}
            />
          </View>

          {/* Related Documents Field */}
          <View style={styles.fieldContainer}>
            <Text style={[styles.fieldLabel, { fontFamily }]}>{t('relatedDocs.title', 'Related Documents')}</Text>
            <TouchableOpacity 
              style={[styles.outlinedValueContainer, styles.rowBetween]}
              onPress={() => {
                Keyboard.dismiss();
                setDocPickerVisible(true);
              }}
              activeOpacity={0.7}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Icon name="link-variant" size={20} color={COLORS.primary} style={{ marginRight: 8 }} />
                {relatedDocs.length > 0 ? (
                  <Text style={[styles.inputValue, { fontFamily, color: COLORS.textPrimary }]}>
                    {t('relatedDocs.linkedCount', { count: relatedDocs.length }, `${relatedDocs.length} Linked`)}
                  </Text>
                ) : (
                  <Text style={[styles.inputPlaceholder, { fontFamily, color: COLORS.textMuted }]}>
                    {t('relatedDocs.linkDocuments', 'Link Documents')}
                  </Text>
                )}
              </View>
              <Icon name="chevron-down" size={22} color={COLORS.textMuted} />
            </TouchableOpacity>
          </View>
        </View>

      </KeyboardAwareScrollView>

      {/* Sticky Bottom Bar */}
      {!isKeyboardVisible ? (
        <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <TouchableOpacity style={styles.cancelBtn} onPress={() => navigation.goBack()} disabled={loading}>
            <Text style={[styles.cancelBtnText, { fontFamily }]}>{t('common.cancel', 'Cancel')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={loading}>
            <Text style={[styles.saveBtnText, { fontFamily }]}>{loading ? t('common.loading', 'Loading...') : (editMode ? t('common.update', 'Update') : t('common.save', 'Save'))}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <UploadSourceSheet
        visible={uploadSheetVisible}
        onClose={() => setUploadSheetVisible(false)}
        onPickImage={handlePickImage}
        onPickPdf={handlePickDocument}
        onScan={handleScanDocument}
      />

      <CategoryPickerSheet
        visible={categorySheetVisible}
        selectedCategory={category}
        onClose={() => setCategorySheetVisible(false)}
        onSelect={setCategory}
      />

      <DocumentPickerSheet
        visible={docPickerVisible}
        allDocuments={documents}
        members={members}
        currentDocId={editMode ? existingDoc.id : null}
        initialSelectedIds={relatedDocs}
        onClose={() => setDocPickerVisible(false)}
        onSave={setRelatedDocs}
      />

      <ConfirmModal
        visible={updateModal}
        title={t('common.update')}
        message={t('documents.updateConfirm', 'Save changes to this document?')}
        confirmText={t('common.save')}
        onConfirm={performSave}
        onCancel={() => setUpdateModal(false)}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bg },
  
  // Standard App Bar
  appBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
    paddingBottom: 12,
    backgroundColor: COLORS.bg,
  },
  appBarTitle: {
    flex: 1,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginHorizontal: 12,
  },
  iconBtn: {
    padding: 8,
    width: 40,
  },
  scrollContent: {
    paddingBottom: 120, // space for sticky footer
  },
  
  // Edge-to-Edge Preview
  previewContainer: {
    width: '100%',
    height: 420,
    paddingHorizontal: 8,
    paddingVertical: 8,
    marginBottom: 24,
  },
  previewMedia: {
    flex: 1,
    width: '100%',
    height: '100%',
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceVariant,
  },
  pdf: {
    flex: 1,
    width: Dimensions.get('window').width,
    backgroundColor: 'transparent',
  },
  image: {
    flex: 1,
    width: '100%',
    height: '100%',
  },
  previewError: {
    borderBottomColor: COLORS.error,
    borderBottomWidth: 2,
  },
  placeholderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceVariant,
  },
  placeholderIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.white,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    ...SHADOWS.sm,
  },
  placeholderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  placeholderSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  placeholderHelper: {
    marginTop: 12,
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    paddingHorizontal: 24,
  },
  inputErrorText: {
    color: COLORS.error,
  },

  editOverlayBtn: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.md,
  },
  
  // Form Fields Structure
  formContainer: {
    paddingHorizontal: 24,
  },
  fieldContainer: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginBottom: 8,
  },
  outlinedValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 56,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
  },
  readOnlyField: {
    backgroundColor: COLORS.surfaceVariant + '80',
    borderColor: 'transparent',
  },
  inputValueText: {
    fontSize: 15,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  notesInput: {
    minHeight: 110,
    paddingTop: 14,
    paddingBottom: 14,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  charCounter: {
    fontSize: 12,
    color: COLORS.textMuted,
  },
  
  // Material 3 Information Rows (Read-only / Switches)
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 16,
  },
  listLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    flex: 1,
  },
  listValue: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    textAlign: 'right',
  },
  
  // OCR specific
  ocrSuccessBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.successSoft,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  ocrSuccessText: {
    flex: 1,
    marginLeft: 10,
    fontSize: 14,
    color: COLORS.successDark,
    fontWeight: '500',
  },
  ocrLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  ocrLoadingText: {
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  
  // Bottom Sticky Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.surface,
    flexDirection: 'row',
    paddingTop: 16,
    paddingHorizontal: 16,
    borderTopWidth: 1,
    borderTopColor: COLORS.borderLight,
    elevation: 12,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  cancelBtn: {
    flex: 1,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.textSecondary,
    backgroundColor: 'transparent',
  },
  cancelBtnText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  saveBtn: {
    flex: 2,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
  },
  saveBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default DocumentFormScreen;
