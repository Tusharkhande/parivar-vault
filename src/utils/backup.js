import RNFS from 'react-native-fs';
import { zip, unzip } from 'react-native-zip-archive';
import CryptoJS from 'crypto-js';
import { storage } from '../store';

const BACKUP_DIR = `${RNFS.CachesDirectoryPath}/BackupTemp`;
const RESTORE_DIR = `${RNFS.CachesDirectoryPath}/RestoreTemp`;

export const createBackup = async (password) => {
  try {
    if (await RNFS.exists(BACKUP_DIR)) {
      await RNFS.unlink(BACKUP_DIR);
    }
    await RNFS.mkdir(BACKUP_DIR);

    const members = storage.getString('members') || '[]';
    const documents = storage.getString('documents') || '[]';
    const dataObj = {
      members: JSON.parse(members),
      documents: JSON.parse(documents)
    };
    await RNFS.writeFile(`${BACKUP_DIR}/data.json`, JSON.stringify(dataObj), 'utf8');

    for (const doc of dataObj.documents) {
      if (doc.filePath && await RNFS.exists(doc.filePath)) {
        const fileName = doc.filePath.split('/').pop();
        await RNFS.copyFile(doc.filePath, `${BACKUP_DIR}/${fileName}`);
      }
    }

    const zipPath = `${RNFS.CachesDirectoryPath}/backup_temp.zip`;
    if (await RNFS.exists(zipPath)) await RNFS.unlink(zipPath);
    await zip(BACKUP_DIR, zipPath);

    const zipBase64 = await RNFS.readFile(zipPath, 'base64');
    const encryptedStr = CryptoJS.AES.encrypt(zipBase64, password).toString();

    const timestamp = new Date().getTime();
    const finalBackupPath = `${RNFS.DownloadDirectoryPath}/ParivarVault_${timestamp}.kdb`;
    await RNFS.writeFile(finalBackupPath, encryptedStr, 'utf8');

    await RNFS.unlink(BACKUP_DIR);
    await RNFS.unlink(zipPath);

    return finalBackupPath;
  } catch (error) {
    console.error('Backup error:', error);
    throw error;
  }
};

export const restoreBackup = async (filePath, password) => {
  try {
    const encryptedStr = await RNFS.readFile(filePath, 'utf8');
    const decryptedBytes = CryptoJS.AES.decrypt(encryptedStr, password);
    const zipBase64 = decryptedBytes.toString(CryptoJS.enc.Utf8);

    if (!zipBase64) {
      throw new Error('Incorrect password or corrupted backup file');
    }

    const zipPath = `${RNFS.CachesDirectoryPath}/restore_temp.zip`;
    await RNFS.writeFile(zipPath, zipBase64, 'base64');

    if (await RNFS.exists(RESTORE_DIR)) {
      await RNFS.unlink(RESTORE_DIR);
    }
    await RNFS.mkdir(RESTORE_DIR);
    await unzip(zipPath, RESTORE_DIR);

    const dataJson = await RNFS.readFile(`${RESTORE_DIR}/data.json`, 'utf8');
    const dataObj = JSON.parse(dataJson);

    const appDocDir = RNFS.DocumentDirectoryPath;
    for (const doc of dataObj.documents) {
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
    }

    storage.set('members', JSON.stringify(dataObj.members));
    storage.set('documents', JSON.stringify(dataObj.documents));

    await RNFS.unlink(RESTORE_DIR);
    await RNFS.unlink(zipPath);

    return true;
  } catch (error) {
    console.error('Restore error:', error);
    throw error;
  }
};
