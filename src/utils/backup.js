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

    const timestamp = new Date().getTime();
    
    // Calculate stats
    let totalNotes = 0;
    let totalRelationships = 0;
    const documentsStr = storage.getString('documents') || '[]';
    const membersStr = storage.getString('members') || '[]';
    const parsedDocs = JSON.parse(documentsStr);
    const parsedMembers = JSON.parse(membersStr);
    
    parsedDocs.forEach(d => {
      if (d.note) totalNotes++;
      if (d.relatedDocs && d.relatedDocs.length > 0) totalRelationships += d.relatedDocs.length;
    });

    const dataObj = {
      metadata: {
        appVersion: '1.2.0',
        backupVersion: '1.1',
        timestamp: timestamp,
        stats: {
          documents: parsedDocs.length,
          members: parsedMembers.length,
          notes: totalNotes,
          relationships: totalRelationships
        }
      },
      members: parsedMembers.map(({ avatarPath, ...rest }) => rest),
      documents: parsedDocs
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

    const stat = await RNFS.stat(zipPath);
    const fileSize = stat.size;
    
    if (onProgress) onProgress(50, 'Encrypting data (this may take a moment)...');
    
    const key = CryptoJS.SHA256(password);
    const iv = CryptoJS.enc.Hex.parse('00000000000000000000000000000000');
    const encryptor = CryptoJS.algo.AES.createEncryptor(key, { iv: iv });
    let bufferWords = CryptoJS.lib.WordArray.create();
    const encChunkSize = 300000; // Must be multiple of 3 for valid Base64 reading
    
    const finalBackupPath = `${RNFS.DocumentDirectoryPath}/ParivarVault_${timestamp}.kdb`;
    await RNFS.writeFile(finalBackupPath, '', 'utf8');
    
    for (let position = 0; position < fileSize; position += encChunkSize) {
      const lengthToRead = Math.min(encChunkSize, fileSize - position);
      const chunkBase64 = await RNFS.read(zipPath, lengthToRead, position, 'base64');
      
      const chunkWords = CryptoJS.enc.Utf8.parse(chunkBase64);
      const encryptedChunk = encryptor.process(chunkWords);
      bufferWords.concat(encryptedChunk);
      
      if (bufferWords.sigBytes > 0 && bufferWords.sigBytes % 3 === 0) {
        await RNFS.appendFile(finalBackupPath, bufferWords.toString(CryptoJS.enc.Base64), 'utf8');
        bufferWords = CryptoJS.lib.WordArray.create();
      }
      
      if (onProgress) onProgress(50 + Math.floor((position / fileSize) * 35), 'Encrypting data...');
      await new Promise(resolve => setTimeout(resolve, 5));
    }
    
    const finalEncChunk = encryptor.finalize();
    bufferWords.concat(finalEncChunk);
    if (bufferWords.sigBytes > 0) {
      await RNFS.appendFile(finalBackupPath, bufferWords.toString(CryptoJS.enc.Base64), 'utf8');
    }

    if (onProgress) onProgress(85, 'Saving file...');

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
    const stat = await RNFS.stat(filePath);
    const fileSize = stat.size;
    
    if (onProgress) onProgress(15, 'Decrypting data (this may take a moment)...');
    
    const key = CryptoJS.SHA256(password);
    const iv = CryptoJS.enc.Hex.parse('00000000000000000000000000000000');
    const decryptor = CryptoJS.algo.AES.createDecryptor(key, { iv: iv });
    
    const zipPath = `${RNFS.CachesDirectoryPath}/restore_temp.zip`;
    await RNFS.writeFile(zipPath, '', 'base64'); // Initialize file
    
    const decChunkSize = 256000; // Must be multiple of 4
    let hasDecryptedData = false;
    
    for (let position = 0; position < fileSize; position += decChunkSize) {
      const lengthToRead = Math.min(decChunkSize, fileSize - position);
      const chunkStr = await RNFS.read(filePath, lengthToRead, position, 'utf8');
      
      const chunkWords = CryptoJS.enc.Base64.parse(chunkStr);
      const decryptedChunk = decryptor.process(chunkWords);
      const textChunk = decryptedChunk.toString(CryptoJS.enc.Utf8);
      
      if (textChunk.length > 0) {
        hasDecryptedData = true;
        await RNFS.appendFile(zipPath, textChunk, 'base64');
      }
      
      if (onProgress) onProgress(15 + Math.floor((position / fileSize) * 30), 'Decrypting data...');
      await new Promise(resolve => setTimeout(resolve, 5));
    }
    const finalDecChunk = decryptor.finalize();
    const finalDecText = finalDecChunk.toString(CryptoJS.enc.Utf8);
    if (finalDecText.length > 0) {
      hasDecryptedData = true;
      await RNFS.appendFile(zipPath, finalDecText, 'base64');
    }

    if (!hasDecryptedData) {
      throw new Error('Incorrect password or corrupted backup file');
    }

    if (onProgress) onProgress(45, 'Extracting backup...');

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
          doc.filePath = `file://${destPath}`;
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

    const metadata = dataObj.metadata || {
      appVersion: 'Legacy',
      backupVersion: '1.0',
      timestamp: Date.now(),
      stats: {
        documents: dataObj.documents.length,
        members: dataObj.members.length,
        notes: dataObj.documents.filter(d => d.note).length,
        relationships: dataObj.documents.reduce((acc, d) => acc + (d.relatedDocs ? d.relatedDocs.length : 0), 0)
      }
    };

    if (onProgress) onProgress(100, 'Done!');
    return { members: mergedMembers, documents: mergedDocuments, metadata };
  } catch (error) {
    if (__DEV__) console.error('Restore error:', error);
    throw error;
  }
};

export const verifyBackup = async (filePath, password, onProgress) => {
  try {
    const stat = await RNFS.stat(filePath);
    const fileSize = stat.size;
    
    if (onProgress) onProgress(15, 'Decrypting data (this may take a moment)...');
    
    const key = CryptoJS.SHA256(password);
    const iv = CryptoJS.enc.Hex.parse('00000000000000000000000000000000');
    const decryptor = CryptoJS.algo.AES.createDecryptor(key, { iv: iv });
    
    const zipPath = `${RNFS.CachesDirectoryPath}/verify_temp.zip`;
    await RNFS.writeFile(zipPath, '', 'base64'); // Initialize file
    
    const decChunkSize = 256000;
    let hasDecryptedData = false;
    
    for (let position = 0; position < fileSize; position += decChunkSize) {
      const lengthToRead = Math.min(decChunkSize, fileSize - position);
      const chunkStr = await RNFS.read(filePath, lengthToRead, position, 'utf8');
      
      const chunkWords = CryptoJS.enc.Base64.parse(chunkStr);
      const decryptedChunk = decryptor.process(chunkWords);
      const textChunk = decryptedChunk.toString(CryptoJS.enc.Utf8);
      
      if (textChunk.length > 0) {
        hasDecryptedData = true;
        await RNFS.appendFile(zipPath, textChunk, 'base64');
      }
      
      if (onProgress) onProgress(15 + Math.floor((position / fileSize) * 30), 'Decrypting data...');
      await new Promise(resolve => setTimeout(resolve, 5));
    }
    const finalDecChunk = decryptor.finalize();
    const finalDecText = finalDecChunk.toString(CryptoJS.enc.Utf8);
    if (finalDecText.length > 0) {
      hasDecryptedData = true;
      await RNFS.appendFile(zipPath, finalDecText, 'base64');
    }

    if (!hasDecryptedData) {
      throw new Error('Incorrect password or corrupted backup file');
    }

    if (onProgress) onProgress(45, 'Extracting backup...');

    const VERIFY_DIR = `${RNFS.CachesDirectoryPath}/VerifyTemp`;
    if (await RNFS.exists(VERIFY_DIR)) {
      await RNFS.unlink(VERIFY_DIR);
    }
    await RNFS.mkdir(VERIFY_DIR);
    await unzip(zipPath, VERIFY_DIR);

    const dataJson = await RNFS.readFile(`${VERIFY_DIR}/data.json`, 'utf8');
    const dataObj = JSON.parse(dataJson);

    if (!dataObj || !Array.isArray(dataObj.members) || !Array.isArray(dataObj.documents)) {
      throw new Error('corrupt format: backup file structure is invalid');
    }

    if (onProgress) onProgress(75, 'Verifying integrity...');

    let missingFiles = 0;
    let corruptedRecords = 0;
    let invalidRelationships = 0;

    const docIds = new Set(dataObj.documents.map(d => d.id));
    const memberIds = new Set(dataObj.members.map(m => m.id));

    // Verify Members
    dataObj.members.forEach(m => {
      if (!m.id || !m.name) corruptedRecords++;
    });

    // Verify Documents
    const dirItems = await RNFS.readDir(VERIFY_DIR).catch(() => []);
    const existingFiles = new Set(dirItems.map(item => item.name));

    for (let i = 0; i < dataObj.documents.length; i++) {
      const doc = dataObj.documents[i];
      if (!doc.id || (!doc.title && !doc.name)) corruptedRecords++;
      
      // Verify member reference
      if (doc.memberId && !memberIds.has(doc.memberId)) corruptedRecords++;

      // Verify file exists in zip
      if (doc.filePath) {
        const fileName = doc.filePath.split('/').pop();
        if (!existingFiles.has(fileName)) missingFiles++;
      }

      // Verify relationships
      if (doc.relatedDocs) {
        const invalid = doc.relatedDocs.filter(id => !docIds.has(id));
        invalidRelationships += invalid.length;
      }
      
      // Yield every 50 documents to prevent bridge congestion
      if (i % 50 === 0) await new Promise(resolve => setTimeout(resolve, 10));
    }

    await RNFS.unlink(VERIFY_DIR);
    await RNFS.unlink(zipPath);

    const metadata = dataObj.metadata || {
      appVersion: 'Legacy',
      backupVersion: '1.0',
      timestamp: Date.now(),
      stats: {
        documents: dataObj.documents.length,
        members: dataObj.members.length,
        notes: dataObj.documents.filter(d => d.note).length,
        relationships: dataObj.documents.reduce((acc, d) => acc + (d.relatedDocs ? d.relatedDocs.length : 0), 0)
      }
    };

    if (onProgress) onProgress(100, 'Verification complete');

    return {
      status: (missingFiles === 0 && corruptedRecords === 0 && invalidRelationships === 0) ? 'Healthy' : 'Issues Found',
      issues: {
        missingFiles,
        corruptedRecords,
        invalidRelationships
      },
      metadata
    };
  } catch (error) {
    if (__DEV__) console.error('Verify error:', error);
    throw error;
  }
};
