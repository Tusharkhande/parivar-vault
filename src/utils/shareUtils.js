import Share from 'react-native-share';
import RNFS from 'react-native-fs';
import { Clipboard } from 'react-native';
import { storage } from '../store';
import { showError, showSuccess } from './toast';
import { logActivity } from './dashboardUtils';

const getMimeType = (path) => {
  if (path.toLowerCase().endsWith('.pdf')) return 'application/pdf';
  if (path.toLowerCase().endsWith('.png')) return 'image/png';
  if (path.toLowerCase().endsWith('.jpg') || path.toLowerCase().endsWith('.jpeg')) return 'image/jpeg';
  return '*/*';
};

const getShareableUri = async (fileUri, fileName) => {
  const cleanPath = fileUri.replace('file://', '');
  const ext = fileUri.split('.').pop() || 'jpg';
  const destPath = `${RNFS.CachesDirectoryPath}/share_${Date.now()}_${fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}.${ext}`;
  
  await RNFS.copyFile(cleanPath, destPath);
  return `file://${destPath}`;
};

export const shareViaWhatsApp = async (fileUri, documentName) => {
  try {
    const mimeType = getMimeType(fileUri);
    const shareUri = await getShareableUri(fileUri, documentName);
    await Share.shareSingle({
      social: Share.Social.WHATSAPP,
      url: shareUri,
      type: mimeType,
    });
    return true;
  } catch (err) {
    if (err.message && err.message.includes('not installed')) {
      showError('WhatsApp not installed');
    }
    return false;
  }
};

export const shareViaEmail = async (fileUri, documentName) => {
  try {
    const mimeType = getMimeType(fileUri);
    const shareUri = await getShareableUri(fileUri, documentName);
    await Share.shareSingle({
      social: Share.Social.EMAIL,
      subject: `ParivarVault — ${documentName}`,
      message: `Please find the attached document: ${documentName}\nShared via ParivarVault App`,
      url: shareUri,
      type: mimeType,
    });
    return true;
  } catch (err) {
    return false;
  }
};

export const shareViaSMS = async (fileUri, documentName) => {
  try {
    const mimeType = getMimeType(fileUri);
    const shareUri = await getShareableUri(fileUri, documentName);
    await Share.shareSingle({
      social: Share.Social.SMS,
      url: shareUri,
      type: mimeType,
    });
    return true;
  } catch (err) {
    return false;
  }
};

export const shareNative = async (fileUri, documentName) => {
  try {
    const mimeType = getMimeType(fileUri);
    const shareUri = await getShareableUri(fileUri, documentName);
    await Share.open({
      title: `Share ${documentName}`,
      url: shareUri,
      type: mimeType,
    });
    return true;
  } catch (err) {
    // User cancelled or error
    return false;
  }
};

export const handleDirectShare = async (document, memberName) => {
  try {
    const success = await shareNative(document.filePath, document.name);
    if (success) {
      logShareEvent(document, 'Native', memberName);
    }
  } catch (e) {
    showError('Sharing failed');
  }
};

export const copyToClipboard = async (fileUri) => {
  try {
    const mimeType = getMimeType(fileUri);
    if (mimeType.includes('image')) {
      const cleanPath = fileUri.replace('file://', '');
      const base64 = await RNFS.readFile(cleanPath, 'base64');
      Clipboard.setString(`data:${mimeType};base64,${base64}`);
    } else {
      Clipboard.setString(fileUri);
    }
    showSuccess('Copied to clipboard');
    return true;
  } catch (err) {
    showError('Copy Failed');
    return false;
  }
};

export const saveToDownloads = async (fileUri, fileName, memberName) => {
  try {
    const downloadDir = `${RNFS.DownloadDirectoryPath}/ParivarVault`;
    const dirExists = await RNFS.exists(downloadDir);
    if (!dirExists) {
      await RNFS.mkdir(downloadDir);
    }
    
    // File format: {MemberName}_{DocumentName}_{date}.{ext}
    const ext = fileUri.split('.').pop() || 'jpg';
    const dateStr = new Date().toISOString().split('T')[0];
    const safeMemberName = memberName.replace(/[^a-zA-Z0-9]/g, '_');
    const safeDocName = fileName.replace(/[^a-zA-Z0-9]/g, '_');
    
    const finalName = `${safeMemberName}_${safeDocName}_${dateStr}.${ext}`;
    const destPath = `${downloadDir}/${finalName}`;
    
    const exists = await RNFS.exists(destPath);
    if (exists) {
      await RNFS.unlink(destPath); // Remove existing file with exact same generated name
    }

    const cleanPath = fileUri.replace('file://', '');
    await RNFS.copyFile(cleanPath, destPath);
    showSuccess('Saved to Downloads', 'Folder: Downloads/ParivarVault/');
    return true;
  } catch (err) {
    showError('Failed to save to Downloads');
    return false;
  }
};

export const logShareEvent = (document, sharedVia, memberName) => {
  try {
    const newLog = {
      id: Date.now().toString() + '_' + Math.random().toString(36).substring(2, 9),
      documentId: document.id,
      documentName: document.name,
      memberId: document.memberId,
      memberName: memberName,
      sharedAt: Date.now(),
      sharedVia: sharedVia
    };

    const existingLogsStr = storage.getString('shareHistory');
    let logs = [];
    if (existingLogsStr) {
      logs = JSON.parse(existingLogsStr);
    }

    logs.unshift(newLog); // Add to beginning
    if (logs.length > 50) {
      logs = logs.slice(0, 50); // Keep last 50
    }

    storage.set('shareHistory', JSON.stringify(logs));

    // Log for dashboard recent activity
    logActivity('docShared', { doc: document.name, app: sharedVia });
  } catch (e) {
    if (__DEV__) console.error('Failed to log share event', e);
  }
};
