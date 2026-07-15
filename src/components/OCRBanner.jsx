import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Modal, Dimensions } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import { launchImageLibrary } from 'react-native-image-picker';
import DocumentScanner from 'react-native-document-scanner-plugin';
import { COLORS, RADIUS, SHADOWS } from '../constants/theme';
import { useTranslation } from 'react-i18next';
import { useLanguageFont } from '../hooks/useLanguageFont';
import { runOCR, extractByCategory } from '../utils/ocrUtils';
import { DOCUMENT_TEMPLATES } from '../constants/templates';

const { width } = Dimensions.get('window');

const OCRBanner = ({ category, fileUri, fileType, onFillFields, onDismiss }) => {
  const { t } = useTranslation();
  const fontFamily = useLanguageFont();
  
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [showOptions, setShowOptions] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [currentImagePaths, setCurrentImagePaths] = useState([]);

  const template = DOCUMENT_TEMPLATES[category];

  const handleImagePick = async (method) => {
    setShowOptions(false);
    setErrorMsg('');
    try {
      let imagePaths = [];
      if (method === 'existing') {
        imagePaths = [fileUri];
      } else if (method === 'camera') {
        const { scannedImages } = await DocumentScanner.scanDocument({
          croppedImageQuality: 100,
        });
        if (scannedImages && scannedImages.length > 0) {
          imagePaths = scannedImages;
        } else {
          return; // Cancelled
        }
      } else {
        const options = { mediaType: 'photo', quality: 0.8 };
        const result = await launchImageLibrary(options);
          
        if (result.didCancel || !result.assets?.length) return;
        imagePaths = [result.assets[0].uri];
        
        // Optional width check
        if (result.assets[0].width < 400) {
          console.warn('Image resolution is low, OCR might fail');
        }
      }

      if (!imagePaths || imagePaths.length === 0) return;

      setLoading(true);
      let combinedText = '';
      let combinedBlocks = [];

      for (const uri of imagePaths) {
        const ocrRes = await runOCR(uri);
        if (ocrRes.success && ocrRes.text) {
          combinedText += ocrRes.text + '\n\n';
          if (ocrRes.blocks) combinedBlocks = combinedBlocks.concat(ocrRes.blocks);
        }
      }
      
      setCurrentImagePaths(imagePaths);
      
      if (!combinedText.trim()) {
        setResults(null);
        setErrorMsg(t('ocr.noResults', "Couldn't read this document. Please ensure good lighting and try again."));
      } else {
        const extracted = extractByCategory(combinedText, combinedBlocks, category);
        
        // Map extracted keys to the template fields
        const matchedFields = [];
        const missingFields = [];
        let autoFillData = {};
        
        // Extracted is an object. e.g. { aadhaarNumber: '123', dob: '...', address: null }
        // For standard fields in template
        if (template && template.fields) {
          template.fields.forEach(field => {
            const val = extracted[field.id];
            if (val) {
              matchedFields.push({ id: field.id, label: field.label, value: val });
              autoFillData[field.id] = val;
            } else {
              missingFields.push({ id: field.id, label: field.label });
            }
          });
        }
        
        // Check expiry specifically if template supports it
        let expiryVal = extracted.expiryDate;
        if (template?.hasExpiry) {
           if (expiryVal) {
             matchedFields.push({ id: 'expiryDate', label: 'Expiry Date', value: expiryVal });
             autoFillData.expiryDate = expiryVal;
           } else {
             missingFields.push({ id: 'expiryDate', label: 'Expiry Date' });
           }
        }
        
        // Global name field
        if (extracted.name || extracted.studentName || extracted.ownerName || extracted.patientName || extracted.insuredName) {
           const n = extracted.name || extracted.studentName || extracted.ownerName || extracted.patientName || extracted.insuredName;
           matchedFields.push({ id: 'docName', label: 'Name', value: n });
           autoFillData.docName = n;
        }

        if (matchedFields.length === 0) {
          setResults(null);
          setErrorMsg(t('ocr.noResults', "Couldn't read this document. Please ensure good lighting and try again."));
        } else {
          setResults({ matchedFields, missingFields, autoFillData });
        }
      }
    } catch (err) {
      console.error(err);
      setErrorMsg(t('ocr.noResults', "Couldn't read this document. Please ensure good lighting and try again."));
    } finally {
      setLoading(false);
    }
  };

  const handleFill = () => {
    if (results && results.autoFillData) {
      onFillFields(results.autoFillData, currentImagePaths);
    }
  };

  const resetState = () => {
    setResults(null);
    setErrorMsg('');
  };

  return (
    <View style={[styles.container, SHADOWS.sm]}>
      {/* Loading State */}
      {loading && (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={[styles.loadingText, { fontFamily }]}>{t('ocr.reading', 'Reading document... 🔍')}</Text>
        </View>
      )}

      {/* Initial Banner */}
      {!loading && !results && !errorMsg && (
        <View style={styles.bannerContent}>
          <View style={styles.textWrap}>
            <Text style={[styles.title, { fontFamily }]}>📷 {t('ocr.bannerTitle', 'Auto-fill from image')}</Text>
            <Text style={[styles.subtitle, { fontFamily }]}>
              {t('ocr.bannerSubtitle', "Upload your document and we'll fill the fields for you")}
            </Text>
          </View>
          <TouchableOpacity style={styles.tryBtn} onPress={() => setShowOptions(true)}>
            <Text style={[styles.tryBtnText, { fontFamily }]}>{t('ocr.bannerCta', 'Try it →')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Error / No Results */}
      {!loading && errorMsg !== '' && (
        <View style={styles.bannerContent}>
          <View style={styles.textWrap}>
            <Text style={[styles.errorText, { fontFamily }]}>{errorMsg}</Text>
            <View style={styles.tipsContainer}>
              <Text style={[styles.tipsTitle, { fontFamily }]}>{t('ocr.tipsTitle', '💡 Tips for better results')}</Text>
              <Text style={[styles.tip, { fontFamily }]}>• {t('ocr.tip1', 'Lay document flat on a surface')}</Text>
              <Text style={[styles.tip, { fontFamily }]}>• {t('ocr.tip2', 'Ensure good lighting, avoid shadows')}</Text>
              <Text style={[styles.tip, { fontFamily }]}>• {t('ocr.tip3', 'Capture the full document within frame')}</Text>
              <Text style={[styles.tip, { fontFamily }]}>• {t('ocr.tip4', 'Hold camera steady to avoid blur')}</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.tryBtn} onPress={resetState}>
            <Text style={[styles.tryBtnText, { fontFamily }]}>{t('ocr.tryAgain', 'Try again')}</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Results Card */}
      {!loading && results && (
        <View style={styles.resultsContainer}>
          <Text style={[styles.title, { fontFamily, marginBottom: 12 }]}>
            {t('ocr.detected', '✨ Fields detected from document')}
          </Text>
          
          {results.matchedFields.length <= 2 && (
             <Text style={[styles.lowConfidence, { fontFamily }]}>
               {t('ocr.lowConfidence', 'Only {{count}} field(s) detected. Try a clearer image or fill manually.', { count: results.matchedFields.length })}
             </Text>
          )}

          {results.matchedFields.map(f => (
            <View key={f.id} style={styles.resultRow}>
              <Icon name="check-circle" size={16} color="#16A34A" />
              <Text style={[styles.resultText, { fontFamily }]} numberOfLines={1}>
                {f.label}: {f.value}
              </Text>
            </View>
          ))}
          {results.missingFields.map(f => (
            <View key={f.id} style={styles.resultRow}>
              <Icon name="close-circle" size={16} color="#9CA3AF" />
              <Text style={[styles.resultMissingText, { fontFamily }]} numberOfLines={1}>
                {f.label}: {t('ocr.notDetected', 'Not detected')}
              </Text>
            </View>
          ))}

          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.fillBtn} onPress={handleFill}>
              <Text style={[styles.fillBtnText, { fontFamily }]}>{t('ocr.fillBtn', 'Fill these fields')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.dismissBtn} onPress={resetState}>
              <Text style={[styles.dismissBtnText, { fontFamily, color: COLORS.primary }]}>{t('ocr.tryAgain', 'Try again')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.dismissBtn} onPress={onDismiss}>
              <Text style={[styles.dismissBtnText, { fontFamily }]}>{t('ocr.dismiss', 'Dismiss')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Bottom Sheet for Options */}
      <Modal visible={showOptions} transparent animationType="slide" onRequestClose={() => setShowOptions(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHeader}>
              <Text style={[styles.sheetTitle, { fontFamily }]}>{t('ocr.bannerTitle', 'Auto-fill from image')}</Text>
              <TouchableOpacity onPress={() => setShowOptions(false)}>
                <Icon name="close" size={24} color={COLORS.textPrimary} />
              </TouchableOpacity>
            </View>
            <TouchableOpacity style={styles.optionRow} onPress={() => handleImagePick('camera')}>
              <Icon name="camera" size={24} color={COLORS.primary} style={styles.optionIcon} />
              <Text style={[styles.optionText, { fontFamily }]}>{t('ocr.takePhoto', 'Take Photo')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.optionRow} onPress={() => handleImagePick('gallery')}>
              <Icon name="image" size={24} color={COLORS.primary} style={styles.optionIcon} />
              <Text style={[styles.optionText, { fontFamily }]}>{t('ocr.chooseGallery', 'Choose from Gallery')}</Text>
            </TouchableOpacity>
            {fileUri && fileType !== 'pdf' && (
              <TouchableOpacity style={styles.optionRow} onPress={() => handleImagePick('existing')}>
                <Icon name="file-document" size={24} color={COLORS.primary} style={styles.optionIcon} />
                <Text style={[styles.optionText, { fontFamily }]}>{t('ocr.useUploaded', 'Use Already Uploaded')}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFF7ED',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: '#FFEDD5',
    marginBottom: 20,
    overflow: 'hidden'
  },
  bannerContent: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  textWrap: {
    flex: 1,
    marginRight: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E3A8A', // Navy
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: '#475569',
    lineHeight: 18,
  },
  tryBtn: {
    backgroundColor: '#F97316',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.sm,
    alignSelf: 'center',
  },
  tryBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 13,
  },
  closeIcon: {
    position: 'absolute',
    top: 8,
    right: 8,
    padding: 4,
  },
  loadingContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
  },
  loadingText: {
    marginLeft: 12,
    fontSize: 14,
    color: COLORS.primary,
    fontWeight: '600',
  },
  resultsContainer: {
    padding: 16,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  resultText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#1E293B',
    fontWeight: '500',
  },
  resultMissingText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#9CA3AF',
  },
  lowConfidence: {
    fontSize: 13,
    color: '#F59E0B',
    marginBottom: 12,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },
  fillBtn: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    marginRight: 12,
  },
  fillBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  dismissBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  dismissBtnText: {
    color: '#64748B',
    fontWeight: '500',
    fontSize: 14,
  },
  errorText: {
    fontSize: 14,
    color: '#DC2626',
    marginBottom: 8,
    fontWeight: '500',
  },
  tipsContainer: {
    backgroundColor: '#FFFFFF80',
    padding: 10,
    borderRadius: RADIUS.sm,
    marginTop: 8,
  },
  tipsTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 4,
  },
  tip: {
    fontSize: 12,
    color: '#475569',
    marginBottom: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADIUS.lg,
    borderTopRightRadius: RADIUS.lg,
    padding: 20,
    paddingBottom: 40,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  optionIcon: {
    marginRight: 16,
  },
  optionText: {
    fontSize: 16,
    color: COLORS.textPrimary,
  }
});

export default OCRBanner;
