import RNFS from 'react-native-fs';
import { zip, unzip } from 'react-native-zip-archive';
import CryptoJS from 'crypto-js';
import { storage } from '../store';

const BACKUP_DIR = `${RNFS.CachesDirectoryPath}/BackupTemp`;
const RESTORE_DIR = `${RNFS.CachesDirectoryPath}/RestoreTemp`;

export const createBackup = async (password, onProgress) => {
  try {
    if (onProgress) onProgress(5, 'Initializing...');
    if (await RNFS.exists(BACKUP_DIR)) {
      await RNFS.unlink(BACKUP_DIR);
    }
    await RNFS.mkdir(BACKUP_DIR);

    const members = storage.getString('members') || '[]';
    const documents = storage.getString('documents') || '[]';
    const dataObj = {
      members: JSON.parse(members).map(({ avatarPath, ...rest }) => rest),
      documents: JSON.parse(documents)
    };
    await RNFS.writeFile(`${BACKUP_DIR}/data.json`, JSON.stringify(dataObj), 'utf8');

    if (onProgress) onProgress(15, 'Preparing documents...');
    for (let i = 0; i < dataObj.documents.length; i++) {
      const doc = dataObj.documents[i];
      if (doc.filePath && await RNFS.exists(doc.filePath)) {
        const fileName = doc.filePath.split('/').pop();
        await RNFS.copyFile(doc.filePath, `${BACKUP_DIR}/${fileName}`);
      }
      if (onProgress) onProgress(15 + Math.floor((i / dataObj.documents.length) * 20), 'Copying files...');
    }

    if (onProgress) onProgress(35, 'Compressing backup...');

    const zipPath = `${RNFS.CachesDirectoryPath}/backup_temp.zip`;
    if (await RNFS.exists(zipPath)) await RNFS.unlink(zipPath);
    await zip(BACKUP_DIR, zipPath);

    const zipBase64 = await RNFS.readFile(zipPath, 'base64');
    
    if (onProgress) onProgress(50, 'Encrypting data (this may take a moment)...');
    // Adding a tiny delay to allow React Native UI to update before blocking synchronous encryption
    await new Promise(resolve => setTimeout(resolve, 50));
    
    const key = CryptoJS.SHA256(password);
    const iv = CryptoJS.enc.Hex.parse('00000000000000000000000000000000');
    const encryptedStr = CryptoJS.AES.encrypt(zipBase64, key, { iv: iv }).toString();

    if (onProgress) onProgress(85, 'Saving file...');

    const timestamp = new Date().getTime();
    const finalBackupPath = `${RNFS.CachesDirectoryPath}/ParivarVault_${timestamp}.kdb`;
    await RNFS.writeFile(finalBackupPath, encryptedStr, 'utf8');

    await RNFS.unlink(BACKUP_DIR);
    await RNFS.unlink(zipPath);

    if (onProgress) onProgress(100, 'Done!');
    return finalBackupPath;
  } catch (error) {
    console.error('Backup error:', error);
    throw error;
  }
};

export const restoreBackup = async (filePath, password, onProgress) => {
  try {
    if (onProgress) onProgress(5, 'Reading backup file...');
    const encryptedStr = await RNFS.readFile(filePath, 'utf8');
    
    if (onProgress) onProgress(15, 'Decrypting data (this may take a moment)...');
    await new Promise(resolve => setTimeout(resolve, 50));
    
    const key = CryptoJS.SHA256(password);
    const iv = CryptoJS.enc.Hex.parse('00000000000000000000000000000000');
    const decryptedBytes = CryptoJS.AES.decrypt(encryptedStr, key, { iv: iv });
    const zipBase64 = decryptedBytes.toString(CryptoJS.enc.Utf8);

    if (!zipBase64) {
      throw new Error('Incorrect password or corrupted backup file');
    }

    if (onProgress) onProgress(45, 'Extracting backup...');
    const zipPath = `${RNFS.CachesDirectoryPath}/restore_temp.zip`;
    await RNFS.writeFile(zipPath, zipBase64, 'base64');

    if (await RNFS.exists(RESTORE_DIR)) {
      await RNFS.unlink(RESTORE_DIR);
    }
    await RNFS.mkdir(RESTORE_DIR);
    await unzip(zipPath, RESTORE_DIR);

    const dataJson = await RNFS.readFile(`${RESTORE_DIR}/data.json`, 'utf8');
    const dataObj = JSON.parse(dataJson);

    if (!dataObj || !Array.isArray(dataObj.members) || !Array.isArray(dataObj.documents)) {
      throw new Error('corrupt format: backup file structure is invalid');
    }

    // Get current data for merging
    const currentMembersStr = storage.getString('members') || '[]';
    const currentDocumentsStr = storage.getString('documents') || '[]';
    const currentMembers = JSON.parse(currentMembersStr);
    const currentDocuments = JSON.parse(currentDocumentsStr);

    const mergedMembers = [...currentMembers];
    const mergedDocuments = [...currentDocuments];

    const appDocDir = RNFS.DocumentDirectoryPath;
    
    if (onProgress) onProgress(60, 'Merging members...');
    for (const backupMember of dataObj.members) {
      if (!currentMembers.some(m => m.id === backupMember.id)) {
        const { avatarPath, ...cleanMember } = backupMember;
        mergedMembers.push(cleanMember);
      }
    }
    
    if (onProgress) onProgress(65, 'Restoring documents...');
    const docsToProcess = dataObj.documents.filter(doc => !currentDocuments.some(d => d.id === doc.id));
    
    for (let i = 0; i < docsToProcess.length; i++) {
      const doc = docsToProcess[i];
      if (doc.filePath) {
        const fileName = doc.filePath.split('/').pop();
        const restoredFilePath = `${RESTORE_DIR}/${fileName}`;
        if (await RNFS.exists(restoredFilePath)) {
          const destPath = `${appDocDir}/${fileName}`;
          if (await RNFS.exists(destPath)) await RNFS.unlink(destPath);
          await RNFS.copyFile(restoredFilePath, destPath);
          doc.filePath = destPath;
        }
      }
      mergedDocuments.push(doc);
      if (onProgress) onProgress(65 + Math.floor((i / Math.max(1, docsToProcess.length)) * 30), 'Restoring files...');
    }

    if (onProgress) onProgress(95, 'Updating database...');
    storage.set('members', JSON.stringify(mergedMembers));
    storage.set('documents', JSON.stringify(mergedDocuments));

    await RNFS.unlink(RESTORE_DIR);
    await RNFS.unlink(zipPath);

    if (onProgress) onProgress(100, 'Done!');
    return { members: mergedMembers, documents: mergedDocuments };
  } catch (error) {
    if (__DEV__) console.error('Restore error:', error);
    throw error;
  }
};
