import TextRecognition, { TextRecognitionScript } from '@react-native-ml-kit/text-recognition';
import {
  extractAadhaar, extractPAN, extractPassport, extractVoterId,
  extractDrivingLicence, extractRationCard, extractVehicleRC,
  extractPollution, extractInsurance, extractSchoolCert,
  extractMedical, extractGeneric
} from './ocrExtractors';

export async function runOCR(imagePath) {
  try {
    let result = await TextRecognition.recognize(imagePath);
    
    try {
      const devanagariResult = await TextRecognition.recognize(imagePath, TextRecognitionScript.DEVANAGARI);
      if (devanagariResult && devanagariResult.text && devanagariResult.text.length > (result?.text?.length || 0)) {
        result = devanagariResult;
      }
    } catch (err) {
      if (__DEV__) console.log('Devanagari OCR fallback to default', err);
    }

    return {
      success: true,
      text: result?.text || '',
      blocks: result?.blocks || []
    };
  } catch (error) {
    if (__DEV__) console.error('OCR Error:', error);
    return { success: false, text: '', blocks: [], error: error.message || 'OCR failed' };
  }
}

export function extractByCategory(text, blocks, category) {
  switch(category) {
    case 'Aadhaar': return extractAadhaar(text);
    case 'PAN': return extractPAN(text);
    case 'Passport': return extractPassport(text);
    case 'Voter ID': return extractVoterId(text);
    case 'Driving Licence': return extractDrivingLicence(text);
    case 'Ration Card': return extractRationCard(text);
    case 'Vehicle RC': return extractVehicleRC(text);
    case 'Pollution Certificate': return extractPollution(text);
    case 'Insurance Policy': return extractInsurance(text);
    case 'School/College Certificate': return extractSchoolCert(text);
    case 'Medical Record': return extractMedical(text);
    default: return extractGeneric(text);
  }
}
