import RNFS from 'react-native-fs';
import { zip } from 'react-native-zip-archive';
import CryptoJS from 'crypto-js';
import { NativeModules, Platform } from 'react-native';
import { pick } from '@react-native-documents/picker';
import { storage } from '../store';
import { ensureVaultReady } from './vaultGuard';

const { CryptoModule } = NativeModules;

// Error codes for robust error handling
export const BackupErrorCode = {
  AUTH_FAILED: 'AUTH_FAILED',
  CORRUPTED_BACKUP: 'CORRUPTED_BACKUP',
  UNSUPPORTED_VERSION: 'UNSUPPORTED_VERSION',
  UNSUPPORTED_KDF: 'UNSUPPORTED_KDF',
  UNSUPPORTED_CIPHER: 'UNSUPPORTED_CIPHER',
  INVALID_HEADER: 'INVALID_HEADER',
  INVALID_ZIP: 'INVALID_ZIP',
  INVALID_METADATA: 'INVALID_METADATA',
  MISSING_DOCUMENT: 'MISSING_DOCUMENT',
  INSUFFICIENT_STORAGE: 'INSUFFICIENT_STORAGE',
  IO_ERROR: 'IO_ERROR',
  COMMIT_FAILED: 'COMMIT_FAILED',
};

export class BackupError extends Error {
  constructor(code, message, translationKey, cause) {
    super(message);
    this.name = 'BackupError';
    this.code = code;
    this.translationKey = translationKey;
    if (cause) this.cause = cause;
  }
}

// Pure JS Base64 to Uint8Array decoder (safe on Hermes, JSC, Node)
function base64ToBytes(b64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) lookup[chars.charCodeAt(i)] = i;

  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const len = clean.length;
  const byteLen = Math.floor((len * 3) / 4);
  const bytes = new Uint8Array(byteLen);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const c0 = lookup[clean.charCodeAt(i)];
    const c1 = lookup[clean.charCodeAt(i + 1)];
    const c2 = lookup[clean.charCodeAt(i + 2)];
    const c3 = lookup[clean.charCodeAt(i + 3)];
    bytes[p++] = (c0 << 2) | (c1 >> 4);
    if (i + 2 < len && clean[i + 2] !== '=') bytes[p++] = ((c1 & 15) << 4) | (c2 >> 2);
    if (i + 3 < len && clean[i + 3] !== '=') bytes[p++] = ((c2 & 3) << 6) | c3;
  }
  return bytes.subarray(0, p);
}

// Safe directory cleanup: strictly enforces descendant containment inside CachesDirectory
export async function safeDeleteDir(dirPath) {
  try {
    if (!dirPath || typeof dirPath !== 'string') return;
    const normalizedDir = dirPath.replace(/\\/g, '/');
    const normalizedCache = RNFS.CachesDirectoryPath.replace(/\\/g, '/');

    // Strict guard: reject root cache directory itself, parent navigation, or paths outside cache
    if (
      normalizedDir === normalizedCache ||
      normalizedDir === `${normalizedCache}/` ||
      !normalizedDir.startsWith(`${normalizedCache}/`) ||
      normalizedDir.length <= normalizedCache.length + 1 ||
      normalizedDir.includes('..')
    ) {
      return;
    }

    if (await RNFS.exists(dirPath)) {
      await RNFS.unlink(dirPath);
    }
  } catch (err) {
    // Ignore cleanup errors
  }
}

// Format detection without loading entire file into memory
export async function detectBackupFormat(filePath) {
  const stat = await RNFS.stat(filePath);
  const fileSize = stat.size;

  if (fileSize < 4) {
    return { format: 'v1', fileSize };
  }

  // Read first 4 bytes to check for PVV2 magic header
  const magic = await RNFS.read(filePath, 4, 0, 'ascii').catch(() => '');
  if (magic === 'PVV2') {
    if (fileSize < 42) {
      throw new BackupError(
        BackupErrorCode.INVALID_HEADER,
        'Invalid V2 backup: file is shorter than 42-byte header',
        'invalidHeader'
      );
    }

    const headerB64 = await RNFS.read(filePath, 42, 0, 'base64');
    const headerBytes = base64ToBytes(headerB64);
    if (headerBytes.length < 42) {
      throw new BackupError(
        BackupErrorCode.INVALID_HEADER,
        'Invalid V2 backup: unable to read complete header',
        'invalidHeader'
      );
    }

    const version = (headerBytes[4] << 8) | headerBytes[5];
    if (version !== 2) {
      throw new BackupError(
        BackupErrorCode.UNSUPPORTED_VERSION,
        `Unsupported backup version: ${version}`,
        'unsupportedVersion'
      );
    }

    const headerLength = (headerBytes[6] << 8) | headerBytes[7];
    if (headerLength !== 34) {
      throw new BackupError(
        BackupErrorCode.INVALID_HEADER,
        `Invalid header length: ${headerLength}`,
        'invalidHeader'
      );
    }

    const kdfId = headerBytes[8];
    if (kdfId !== 1) {
      throw new BackupError(
        BackupErrorCode.UNSUPPORTED_KDF,
        `Unsupported KDF ID: ${kdfId}`,
        'unsupportedAlgorithm'
      );
    }

    const iterations =
      ((headerBytes[9] << 24) >>> 0) +
      (headerBytes[10] << 16) +
      (headerBytes[11] << 8) +
      headerBytes[12];
    if (iterations <= 0) {
      throw new BackupError(
        BackupErrorCode.INVALID_HEADER,
        `Invalid iteration count: ${iterations}`,
        'invalidHeader'
      );
    }

    const cipherId = headerBytes[13];
    if (cipherId !== 1) {
      throw new BackupError(
        BackupErrorCode.UNSUPPORTED_CIPHER,
        `Unsupported cipher ID: ${cipherId}`,
        'unsupportedAlgorithm'
      );
    }

    if (fileSize < 58) {
      throw new BackupError(
        BackupErrorCode.CORRUPTED_BACKUP,
        'Corrupted backup: file is truncated (missing ciphertext payload or tag)',
        'corruptFormat'
      );
    }

    return {
      format: 'v2',
      fileSize,
      header: {
        version,
        headerLength,
        kdfId,
        iterations,
        cipherId,
      },
    };
  }

  // Not a V2 signature: route to legacy V1 path
  return { format: 'v1', fileSize };
}

// Pre-extraction Safe Unzip: uses native CryptoModule.extractZipSafely on Android.
// Fails closed if the native safe extractor is unavailable or if the archive contains escaping paths.
// Never falls back to ordinary unauthenticated/unvalidated unzipping.
export async function extractArchiveSafely(zipPath, extractDir, txId) {
  if (!CryptoModule || typeof CryptoModule.extractZipSafely !== 'function') {
    throw new BackupError(
      BackupErrorCode.IO_ERROR,
      'Native safe archive extractor is unavailable on this device.',
      'extractorUnavailable'
    );
  }

  if (!txId || typeof txId !== 'string') {
    throw new BackupError(
      BackupErrorCode.INVALID_ZIP,
      'Missing or invalid transaction identifier for archive extraction.',
      'corruptFormat'
    );
  }

  try {
    await CryptoModule.extractZipSafely(zipPath, extractDir, txId);
  } catch (err) {
    throw new BackupError(
      BackupErrorCode.INVALID_ZIP,
      err.message || 'Safe extraction failed: archive contains invalid or escaping paths',
      'corruptFormat',
      err
    );
  }
}

// Validates the unzipped archive structure, JSON schema, and referenced document files.
// isTolerant = true allows recoverable data-quality issues (missing files, orphaned members) to be warned instead of fatal aborts.
export async function validateArchiveContents(extractDir, currentMembers = [], isTolerant = true) {
  // 1. Prevent ZIP path traversal: ensure all files in extractDir reside strictly within extractDir
  const normalizedExtractDir = extractDir.replace(/\\/g, '/').toLowerCase();
  const dirItems = await RNFS.readDir(extractDir).catch(() => []);
  for (const item of dirItems) {
    const itemPath = item.path.replace(/\\/g, '/').toLowerCase();
    if (!itemPath.startsWith(normalizedExtractDir)) {
      throw new BackupError(
        BackupErrorCode.INVALID_ZIP,
        'Security alert: archive contains escaping path traversal entries',
        'corruptFormat'
      );
    }
  }

  // 2. Validate data.json existence
  const dataJsonPath = `${extractDir}/data.json`;
  if (!(await RNFS.exists(dataJsonPath))) {
    throw new BackupError(
      BackupErrorCode.INVALID_METADATA,
      'Corrupted backup: data.json metadata file is missing from archive',
      'corruptFormat'
    );
  }

  // 3. Parse JSON
  let dataObj;
  try {
    const rawJson = await RNFS.readFile(dataJsonPath, 'utf8');
    dataObj = JSON.parse(rawJson);
  } catch (err) {
    throw new BackupError(
      BackupErrorCode.INVALID_METADATA,
      'Corrupted backup: data.json contains invalid JSON syntax',
      'corruptFormat',
      err
    );
  }

  if (!dataObj || typeof dataObj !== 'object') {
    throw new BackupError(
      BackupErrorCode.INVALID_METADATA,
      'Corrupted backup: root JSON structure is invalid',
      'corruptFormat'
    );
  }

  if (!Array.isArray(dataObj.members) || !Array.isArray(dataObj.documents)) {
    throw new BackupError(
      BackupErrorCode.INVALID_METADATA,
      'Corrupted backup: missing members or documents arrays',
      'corruptFormat'
    );
  }

  // 4. Validate metadata / schema versions if present
  if (dataObj.metadata && dataObj.metadata.backupVersion) {
    const backupVer = parseFloat(dataObj.metadata.backupVersion);
    if (!isNaN(backupVer) && backupVer > 2.0) {
      throw new BackupError(
        BackupErrorCode.UNSUPPORTED_VERSION,
        `Unsupported backup schema version: ${dataObj.metadata.backupVersion}`,
        'unsupportedVersion'
      );
    }
  }

  // 5. Validate members
  const backupMemberIds = new Set();
  for (let i = 0; i < dataObj.members.length; i++) {
    const member = dataObj.members[i];
    if (!member || !member.id || !member.name) {
      throw new BackupError(
        BackupErrorCode.CORRUPTED_BACKUP,
        `Corrupted member record at index ${i}: missing id or name`,
        'corruptFormat'
      );
    }
    backupMemberIds.add(member.id);
  }

  const allKnownMemberIds = new Set([
    ...backupMemberIds,
    ...currentMembers.map(m => m.id),
  ]);

  // 6. Validate documents and referenced files
  const existingArchiveFileNames = new Set(dirItems.map(item => item.name));
  const seenDocIds = new Set();
  const warnings = {
    missingFiles: [],
    orphanedMembers: [],
    duplicateIds: [],
  };

  const sanitizedDocuments = [];

  for (let i = 0; i < dataObj.documents.length; i++) {
    const doc = dataObj.documents[i];
    if (!doc || !doc.id || (!doc.title && !doc.name)) {
      throw new BackupError(
        BackupErrorCode.CORRUPTED_BACKUP,
        `Corrupted document record at index ${i}: missing id or title`,
        'corruptFormat'
      );
    }

    let docId = doc.id;
    if (seenDocIds.has(docId)) {
      if (!isTolerant) {
        throw new BackupError(
          BackupErrorCode.CORRUPTED_BACKUP,
          `Duplicate document ID in backup: ${doc.id}`,
          'corruptFormat'
        );
      }
      warnings.duplicateIds.push(doc.id);
      docId = `${doc.id}_dup_${Date.now()}_${i}`;
    }
    seenDocIds.add(docId);

    const docCopy = { ...doc, id: docId };

    // Member reference validation
    if (docCopy.memberId && !allKnownMemberIds.has(docCopy.memberId)) {
      warnings.orphanedMembers.push({ docId, memberId: docCopy.memberId });
      if (!isTolerant) {
        throw new BackupError(
          BackupErrorCode.CORRUPTED_BACKUP,
          `Inconsistent relationship: document ${docId} references non-existent member ${docCopy.memberId}`,
          'corruptFormat'
        );
      }
    }

    // Referenced file validation
    if (docCopy.filePath) {
      if (docCopy.filePath.includes('..')) {
        throw new BackupError(
          BackupErrorCode.CORRUPTED_BACKUP,
          `Invalid or escaping document path in record: ${docCopy.filePath}`,
          'corruptFormat'
        );
      }

      const fileName = docCopy.filePath.split('/').pop().split('\\').pop();
      if (!fileName || fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
        throw new BackupError(
          BackupErrorCode.CORRUPTED_BACKUP,
          `Invalid or escaping document path in record: ${docCopy.filePath}`,
          'corruptFormat'
        );
      }

      if (!existingArchiveFileNames.has(fileName)) {
        warnings.missingFiles.push({ docId, fileName });
        if (!isTolerant) {
          throw new BackupError(
            BackupErrorCode.MISSING_DOCUMENT,
            `Referenced document file missing from backup: ${fileName}`,
            'missingDocument'
          );
        }
        // In tolerant mode: record is kept, but file is marked missing
        docCopy._fileMissing = true;
      }
    }

    if (docCopy.relatedDocs && !Array.isArray(docCopy.relatedDocs)) {
      throw new BackupError(
        BackupErrorCode.CORRUPTED_BACKUP,
        `Invalid relatedDocs in document ${docId}: must be an array`,
        'corruptFormat'
      );
    }

    sanitizedDocuments.push(docCopy);
  }

  return {
    dataObj: { ...dataObj, documents: sanitizedDocuments },
    warnings,
  };
}

// Allocates a collision-free destination file path within targetDir
export async function allocateUniqueDestPath(targetDir, baseFileName, allocatedSet, usedDestPaths) {
  const ext = baseFileName.includes('.') ? '.' + baseFileName.split('.').pop() : '';
  const rawBase = baseFileName.includes('.') ? baseFileName.substring(0, baseFileName.lastIndexOf('.')) : baseFileName;
  const safeBase = rawBase.replace(/[^a-zA-Z0-9_\-]/g, '_') || 'doc';

  let candidateName = `${safeBase}${ext}`;
  let candidatePath = `${targetDir}/${candidateName}`;

  let counter = 1;
  while (
    allocatedSet.has(candidatePath) ||
    usedDestPaths.has(candidatePath) ||
    (await RNFS.exists(candidatePath))
  ) {
    const uniqueSuffix = `${Date.now()}_${Math.random().toString(36).substring(2, 6)}_${counter++}`;
    candidateName = `${safeBase}_${uniqueSuffix}${ext}`;
    candidatePath = `${targetDir}/${candidateName}`;
  }

  allocatedSet.add(candidatePath);
  return { fileName: candidateName, destPath: candidatePath };
}

// V1 Legacy Decryption implementation
async function decryptV1Backup(filePath, zipPath, password, fileSize, onProgress) {
  const key = CryptoJS.SHA256(password);
  const iv = CryptoJS.enc.Hex.parse('00000000000000000000000000000000');
  const decryptor = CryptoJS.algo.AES.createDecryptor(key, { iv: iv });

  await RNFS.writeFile(zipPath, '', 'base64');

  const decChunkSize = 256000;
  let hasDecryptedData = false;
  let isLegacy = false;

  for (let position = 0; position < fileSize; position += decChunkSize) {
    const lengthToRead = Math.min(decChunkSize, fileSize - position);
    const chunkStr = await RNFS.read(filePath, lengthToRead, position, 'utf8');

    const chunkWords = CryptoJS.enc.Base64.parse(chunkStr);
    const decryptedChunk = decryptor.process(chunkWords);

    let textChunk = '';
    if (decryptedChunk.sigBytes > 0) {
      if (position === 0) {
        isLegacy = (decryptedChunk.words[0] !== 0x504B0304);
      }

      if (isLegacy) {
        textChunk = decryptedChunk.toString(CryptoJS.enc.Utf8);
      } else {
        textChunk = decryptedChunk.toString(CryptoJS.enc.Base64);
      }
    }

    if (textChunk.length > 0) {
      hasDecryptedData = true;
      await RNFS.appendFile(zipPath, textChunk, 'base64');
    }

    if (onProgress) onProgress(15 + Math.floor((position / fileSize) * 30), 'Decrypting data...');
    await new Promise(resolve => setTimeout(resolve, 5));
  }

  const finalDecChunk = decryptor.finalize();
  if (finalDecChunk.sigBytes > 0) {
    const finalDecText = isLegacy
      ? finalDecChunk.toString(CryptoJS.enc.Utf8)
      : finalDecChunk.toString(CryptoJS.enc.Base64);

    if (finalDecText.length > 0) {
      hasDecryptedData = true;
      await RNFS.appendFile(zipPath, finalDecText, 'base64');
    }
  }

  if (!hasDecryptedData) {
    throw new BackupError(
      BackupErrorCode.AUTH_FAILED,
      'Incorrect password or corrupted backup file',
      'wrongPassword'
    );
  }
}

// V2 Native Decryption implementation
async function decryptV2Backup(filePath, zipPath, password, onProgress) {
  if (onProgress) onProgress(20, 'Decrypting data with hardware-backed cipher...');
  try {
    await NativeModules.CryptoModule.decryptFile(filePath, zipPath, password);
  } catch (err) {
    const code = err.code || '';
    if (code === 'AUTH_FAILED') {
      throw new BackupError(
        BackupErrorCode.AUTH_FAILED,
        'Authentication failed: incorrect password or tampered backup',
        'wrongPassword',
        err
      );
    } else if (code === 'UNSUPPORTED_VERSION') {
      throw new BackupError(
        BackupErrorCode.UNSUPPORTED_VERSION,
        err.message || 'Unsupported backup version',
        'unsupportedVersion',
        err
      );
    } else if (code === 'UNSUPPORTED_KDF' || code === 'UNSUPPORTED_CIPHER') {
      throw new BackupError(
        BackupErrorCode.UNSUPPORTED_KDF,
        err.message || 'Unsupported encryption algorithm',
        'unsupportedAlgorithm',
        err
      );
    } else if (code === 'INVALID_HEADER') {
      throw new BackupError(
        BackupErrorCode.INVALID_HEADER,
        err.message || 'Invalid backup header',
        'invalidHeader',
        err
      );
    } else if (code === 'IO_ERROR') {
      throw new BackupError(
        BackupErrorCode.IO_ERROR,
        err.message || 'File I/O error during decryption',
        'ioError',
        err
      );
    } else {
      throw new BackupError(
        BackupErrorCode.CORRUPTED_BACKUP,
        err.message || 'Decryption failed: corrupted backup file',
        'corruptFormat',
        err
      );
    }
  }
}

// Create V2 Backup
export const createBackup = async (password, onProgress) => {
  await ensureVaultReady();
  const txId = Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7);
  const BACKUP_DIR = `${RNFS.CachesDirectoryPath}/pv_backup_${txId}`;
  const zipPath = `${RNFS.CachesDirectoryPath}/backup_${txId}.zip`;

  try {
    if (onProgress) onProgress(5, 'Initializing...');
    if (await RNFS.exists(BACKUP_DIR)) {
      await RNFS.unlink(BACKUP_DIR);
    }
    await RNFS.mkdir(BACKUP_DIR);

    const timestamp = Date.now();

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
        backupVersion: '2.0',
        timestamp: timestamp,
        stats: {
          documents: parsedDocs.length,
          members: parsedMembers.length,
          notes: totalNotes,
          relationships: totalRelationships,
        },
      },
      members: parsedMembers.map(({ avatarPath, ...rest }) => rest),
      documents: parsedDocs,
    };
    await RNFS.writeFile(`${BACKUP_DIR}/data.json`, JSON.stringify(dataObj), 'utf8');

    if (onProgress) onProgress(15, 'Preparing documents...');
    for (let i = 0; i < dataObj.documents.length; i++) {
      const doc = dataObj.documents[i];
      if (doc.filePath && (await RNFS.exists(doc.filePath))) {
        const fileName = doc.filePath.split('/').pop().split('\\').pop();
        await RNFS.copyFile(doc.filePath, `${BACKUP_DIR}/${fileName}`);
      }
      if (onProgress) {
        onProgress(15 + Math.floor((i / Math.max(1, dataObj.documents.length)) * 20), 'Copying files...');
      }
    }

    if (onProgress) onProgress(35, 'Compressing backup...');
    if (await RNFS.exists(zipPath)) await RNFS.unlink(zipPath);
    await zip(BACKUP_DIR, zipPath);

    if (onProgress) onProgress(50, 'Encrypting data (this may take a moment)...');

    const finalBackupPath = `${RNFS.DocumentDirectoryPath}/ParivarVault_${timestamp}.kdb`;

    // V2 Encryption: Use Native CryptoModule
    await CryptoModule.encryptFile(zipPath, finalBackupPath, password);

    if (onProgress) onProgress(85, 'Finalizing backup...');

    await safeDeleteDir(BACKUP_DIR);
    if (await RNFS.exists(zipPath)) await RNFS.unlink(zipPath);

    if (onProgress) onProgress(100, 'Done!');
    return finalBackupPath;
  } catch (error) {
    if (__DEV__) console.error('Backup creation error:', error);
    await safeDeleteDir(BACKUP_DIR);
    if (await RNFS.exists(zipPath)) await RNFS.unlink(zipPath).catch(() => {});
    throw error;
  }
};

// Check for and recover from any previously interrupted restore transaction
export async function recoverStaleTransaction() {
  try {
    const journalStr = storage.getString('restore_tx_journal');
    if (!journalStr) return;

    let journal;
    try {
      journal = JSON.parse(journalStr);
    } catch (parseErr) {
      if (__DEV__) console.warn('Corrupt restore journal, unable to parse:', parseErr);
      return;
    }

    if (!journal || typeof journal !== 'object') {
      storage.remove('restore_tx_journal');
      return;
    }

    const appDocDir = RNFS.DocumentDirectoryPath;
    const normalizedAppDocDir = appDocDir.replace(/\\/g, '/').toLowerCase();

    // 1. If committed: simply clean up temporary work directory and remove journal
    if (journal.stage === 'COMMITTED' || journal.status === 'committed') {
      if (journal.workDir) {
        await safeDeleteDir(journal.workDir);
      }
      storage.remove('restore_tx_journal');
      return;
    }

    // 2. If crash occurred during metadata commit (all files already installed):
    // Deterministic ROLL FORWARD
    if (journal.stage === 'METADATA_COMMITTING' && journal.intendedMembers && journal.intendedDocuments) {
      storage.set('members', journal.intendedMembers);
      storage.set('documents', journal.intendedDocuments);
      journal.stage = 'COMMITTED';
      if (journal.workDir) {
        await safeDeleteDir(journal.workDir);
      }
      storage.remove('restore_tx_journal');
      return;
    }

    // 3. Interrupted before metadata commit: deterministic ROLL BACK
    // Revert MMKV metadata snapshots first
    if (journal.previousMembers && typeof journal.previousMembers === 'string') {
      storage.set('members', journal.previousMembers);
    }
    if (journal.previousDocuments && typeof journal.previousDocuments === 'string') {
      storage.set('documents', journal.previousDocuments);
    }

    // Revert filesystem changes safely based on operations array
    if (Array.isArray(journal.operations)) {
      for (const op of journal.operations) {
        if (!op || !op.destPath) continue;

        // Security check: ensure destPath is strictly within appDocDir and no traversal
        const normDest = op.destPath.replace(/\\/g, '/').toLowerCase();
        if (!normDest.startsWith(normalizedAppDocDir + '/') || normDest.includes('..')) continue;

        if (op.type === 'REPLACE') {
          // Check if rollback copy exists
          if (op.backupPath && (await RNFS.exists(op.backupPath))) {
            if (await RNFS.exists(op.destPath)) {
              await RNFS.unlink(op.destPath).catch(() => {});
            }
            await RNFS.copyFile(op.backupPath, op.destPath).catch(() => {});
          }
          // If op.backupPath does NOT exist, the crash occurred before backup was made.
          // In that case, the original destPath was never modified; leave it untouched.
        } else if (op.type === 'CREATE') {
          // Newly created file: unlink it if it was created
          if (await RNFS.exists(op.destPath)) {
            await RNFS.unlink(op.destPath).catch(() => {});
          }
        }
      }
    } else if (Array.isArray(journal.stagedFiles)) {
      // Backward compatibility with legacy format
      for (const item of journal.stagedFiles) {
        if (!item || !item.destPath) continue;
        const normDest = item.destPath.replace(/\\/g, '/').toLowerCase();
        if (!normDest.startsWith(normalizedAppDocDir + '/') || normDest.includes('..')) continue;

        if (item.wasOverwritten && item.backupPath) {
          if (await RNFS.exists(item.backupPath)) {
            if (await RNFS.exists(item.destPath)) {
              await RNFS.unlink(item.destPath).catch(() => {});
            }
            await RNFS.copyFile(item.backupPath, item.destPath).catch(() => {});
          }
        } else {
          if (await RNFS.exists(item.destPath)) {
            await RNFS.unlink(item.destPath).catch(() => {});
          }
        }
      }
    }

    // Clean up temporary work directory
    if (journal.workDir) {
      await safeDeleteDir(journal.workDir);
    }

    // Remove journal
    storage.remove('restore_tx_journal');
  } catch (err) {
    if (__DEV__) console.warn('Crash recovery cleanup error:', err);
    throw err;
  }
}

// Restore backup with format detection, full validation, collision-safe allocation, and transactional commit/rollback
export const restoreBackup = async (filePath, password, onProgress) => {
  // Ensure storage and files are ready and not currently recovering
  await ensureVaultReady();

  // Step 0: Check and recover any interrupted transaction
  await recoverStaleTransaction();

  // Create isolated transaction workspace
  const txId = Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7);
  const workDir = `${RNFS.CachesDirectoryPath}/pv_restore_${txId}`;
  const zipPath = `${workDir}/restore.zip`;
  const extractDir = `${workDir}/extracted`;
  const rollbackDir = `${workDir}/rollback`;

  try {
    await RNFS.mkdir(workDir);

    // Step 1: Detect backup format (V1 vs V2)
    if (onProgress) onProgress(10, 'Detecting backup format...');
    const { format, fileSize } = await detectBackupFormat(filePath);

    // Step 2: Decrypt into isolated temporary ZIP
    if (format === 'v2') {
      await decryptV2Backup(filePath, zipPath, password, onProgress);
    } else {
      if (onProgress) onProgress(15, 'Decrypting legacy backup...');
      await decryptV1Backup(filePath, zipPath, password, fileSize, onProgress);
    }

    // Step 3: Extract ZIP into isolated restore directory with pre-extraction safety
    if (onProgress) onProgress(45, 'Extracting backup contents...');
    await RNFS.mkdir(extractDir);
    await extractArchiveSafely(zipPath, extractDir, txId);

    // Decrypted ZIP is no longer needed; remove it immediately
    if (await RNFS.exists(zipPath)) await RNFS.unlink(zipPath).catch(() => {});

    // Step 4: Validate archive contents (tolerant mode preserves valid data in legacy backups)
    if (onProgress) onProgress(55, 'Validating backup integrity...');
    const currentMembersStr = storage.getString('members') || '[]';
    const currentDocumentsStr = storage.getString('documents') || '[]';
    const currentMembers = JSON.parse(currentMembersStr);
    const currentDocuments = JSON.parse(currentDocumentsStr);

    const { dataObj, warnings } = await validateArchiveContents(extractDir, currentMembers, true);

    // Step 5: Prepare restored state & collision-free files
    if (onProgress) onProgress(65, 'Preparing data for merge...');
    const mergedMembers = [...currentMembers];
    for (const backupMember of dataObj.members) {
      const existingIdx = mergedMembers.findIndex(m => m.id === backupMember.id);
      if (existingIdx >= 0) {
        // Update existing member preserving clean structure
        const { avatarPath, ...cleanMember } = backupMember;
        mergedMembers[existingIdx] = { ...mergedMembers[existingIdx], ...cleanMember };
      } else {
        const { avatarPath, ...cleanMember } = backupMember;
        mergedMembers.push(cleanMember);
      }
    }

    const appDocDir = RNFS.DocumentDirectoryPath;
    const allocatedPathsInTx = new Set();
    const usedDestPaths = new Set(
      currentDocuments
        .filter(d => !!d.filePath)
        .map(d => d.filePath.replace('file://', ''))
    );

    const mergedDocuments = [...currentDocuments];
    const operations = [];

    await RNFS.mkdir(rollbackDir);

    for (let i = 0; i < dataObj.documents.length; i++) {
      const backupDoc = dataObj.documents[i];
      const existingDocIdx = mergedDocuments.findIndex(d => d.id === backupDoc.id);
      const isExistingDoc = existingDocIdx >= 0;
      const existingDoc = isExistingDoc ? mergedDocuments[existingDocIdx] : null;

      const hasIncomingFile = backupDoc.filePath && !backupDoc._fileMissing;
      let finalDocRecord = { ...backupDoc };

      if (hasIncomingFile) {
        const rawFileName = backupDoc.filePath.split('/').pop().split('\\').pop();
        const sourcePath = `${extractDir}/${rawFileName}`;

        if (isExistingDoc && existingDoc.filePath) {
          // Legitimate replacement of existing document:
          const existingPhysicalPath = existingDoc.filePath.replace('file://', '');
          const existingFileExists = await RNFS.exists(existingPhysicalPath);

          if (existingFileExists) {
            // Reusing existing physical path with rollback copy
            const backupPath = `${rollbackDir}/rb_${Date.now()}_${i}_${rawFileName}`;
            const destPath = existingPhysicalPath;
            allocatedPathsInTx.add(destPath);

            operations.push({
              type: 'REPLACE',
              docId: backupDoc.id,
              sourcePath,
              destPath,
              backupPath,
            });

            finalDocRecord.filePath = `file://${destPath}`;
          } else {
            // Existing record had missing file; allocate a clean destination
            const { fileName, destPath } = await allocateUniqueDestPath(
              appDocDir,
              rawFileName,
              allocatedPathsInTx,
              usedDestPaths
            );

            operations.push({
              type: 'CREATE',
              docId: backupDoc.id,
              sourcePath,
              destPath,
              backupPath: null,
            });

            finalDocRecord.filePath = `file://${destPath}`;
          }
        } else {
          // New document or existing document without previous file path:
          const { fileName, destPath } = await allocateUniqueDestPath(
            appDocDir,
            rawFileName,
            allocatedPathsInTx,
            usedDestPaths
          );

          operations.push({
            type: 'CREATE',
            docId: backupDoc.id,
            sourcePath,
            destPath,
            backupPath: null,
          });

          finalDocRecord.filePath = `file://${destPath}`;
        }
      } else {
        // Document without incoming file payload:
        if (isExistingDoc && existingDoc.filePath) {
          // Preserve existing file path if incoming record didn't include file
          finalDocRecord.filePath = existingDoc.filePath;
        }
      }

      if (isExistingDoc) {
        mergedDocuments[existingDocIdx] = finalDocRecord;
      } else {
        mergedDocuments.push(finalDocRecord);
      }
    }

    // Step 6: Transactional Commit with Intent-First Journal & Rollback Verification
    if (onProgress) onProgress(75, 'Applying restored files...');

    // PERSIST COMPLETE INTENT TO JOURNAL BEFORE ANY DEST DELETION/MODIFICATION
    const journal = {
      txId,
      stage: 'INTENT_RECORDED',
      createdAt: Date.now(),
      workDir,
      rollbackDir,
      appDocDir,
      previousMembers: currentMembersStr,
      previousDocuments: currentDocumentsStr,
      intendedMembers: JSON.stringify(mergedMembers),
      intendedDocuments: JSON.stringify(mergedDocuments),
      operations,
    };
    storage.set('restore_tx_journal', JSON.stringify(journal));

    try {
      // 1. Create and verify rollback copies for all REPLACE operations
      for (const op of operations) {
        if (op.type === 'REPLACE' && op.backupPath) {
          if (await RNFS.exists(op.destPath)) {
            await RNFS.copyFile(op.destPath, op.backupPath);
            const origStat = await RNFS.stat(op.destPath);
            const backupStat = await RNFS.stat(op.backupPath);
            if (!backupStat || backupStat.size !== origStat.size) {
              throw new Error(`Rollback verification failed for ${op.destPath}`);
            }
          }
        }
      }

      journal.stage = 'ROLLBACK_COPIES_VERIFIED';
      storage.set('restore_tx_journal', JSON.stringify(journal));

      // 2. Install incoming files
      for (let i = 0; i < operations.length; i++) {
        const op = operations[i];
        if (op.sourcePath && op.destPath) {
          if (await RNFS.exists(op.destPath)) {
            await RNFS.unlink(op.destPath);
          }
          await RNFS.copyFile(op.sourcePath, op.destPath);
        }
        if (onProgress) {
          onProgress(75 + Math.floor((i / Math.max(1, operations.length)) * 18), 'Restoring files...');
        }
      }

      journal.stage = 'FILES_INSTALLED';
      storage.set('restore_tx_journal', JSON.stringify(journal));

      // 3. Metadata Commit with Roll-Forward Safety
      if (onProgress) onProgress(95, 'Updating database...');
      journal.stage = 'METADATA_COMMITTING';
      storage.set('restore_tx_journal', JSON.stringify(journal));

      storage.set('members', journal.intendedMembers);
      storage.set('documents', journal.intendedDocuments);

      journal.stage = 'COMMITTED';
      storage.set('restore_tx_journal', JSON.stringify(journal));

      // 4. Commit completed successfully! Clean up work directory and remove journal
      await safeDeleteDir(workDir);
      storage.remove('restore_tx_journal');
    } catch (commitErr) {
      if (__DEV__) console.error('Restore commit error, initiating rollback:', commitErr);
      await recoverStaleTransaction();
      throw new BackupError(
        BackupErrorCode.COMMIT_FAILED,
        'Failed to apply restored files. The vault has been safely rolled back.',
        'commitFailed',
        commitErr
      );
    }

    const metadata = dataObj.metadata || {
      appVersion: 'Legacy',
      backupVersion: format === 'v2' ? '2.0' : '1.0',
      timestamp: Date.now(),
      stats: {
        documents: dataObj.documents.length,
        members: dataObj.members.length,
        notes: dataObj.documents.filter(d => d.note).length,
        relationships: dataObj.documents.reduce((acc, d) => acc + (d.relatedDocs ? d.relatedDocs.length : 0), 0),
      },
    };

    if (onProgress) onProgress(100, 'Done!');
    return { members: mergedMembers, documents: mergedDocuments, metadata, warnings };
  } catch (error) {
    if (__DEV__) console.error('Restore error:', error);
    await safeDeleteDir(workDir);
    throw error;
  }
};

// Verify backup cryptographic integrity & application archive validity without mocking
export const verifyBackup = async (filePath, password, onProgress) => {
  const txId = Date.now().toString() + '_' + Math.random().toString(36).substring(2, 7);
  const workDir = `${RNFS.CachesDirectoryPath}/pv_verify_${txId}`;
  const zipPath = `${workDir}/verify.zip`;
  const extractDir = `${workDir}/extracted`;

  try {
    await RNFS.mkdir(workDir);

    if (onProgress) onProgress(10, 'Checking backup format...');
    const { format, fileSize } = await detectBackupFormat(filePath);

    // Step 1: Cryptographic authentication & decryption
    if (format === 'v2') {
      if (onProgress) onProgress(30, 'Verifying cryptographic authentication tag...');
      await decryptV2Backup(filePath, zipPath, password, onProgress);
    } else {
      if (onProgress) onProgress(20, 'Decrypting legacy backup...');
      await decryptV1Backup(filePath, zipPath, password, fileSize, onProgress);
    }

    // Step 2: Extract archive into temporary directory with safe path handling
    if (onProgress) onProgress(50, 'Extracting backup archive...');
    await RNFS.mkdir(extractDir);
    await extractArchiveSafely(zipPath, extractDir, txId);

    if (await RNFS.exists(zipPath)) await RNFS.unlink(zipPath).catch(() => {});

    // Step 3: Application-level restore validation
    if (onProgress) onProgress(70, 'Verifying archive contents...');
    const dataJsonPath = `${extractDir}/data.json`;
    if (!(await RNFS.exists(dataJsonPath))) {
      throw new BackupError(
        BackupErrorCode.INVALID_METADATA,
        'Corrupted backup: data.json metadata file missing',
        'corruptFormat'
      );
    }

    let dataObj;
    try {
      const rawJson = await RNFS.readFile(dataJsonPath, 'utf8');
      dataObj = JSON.parse(rawJson);
    } catch (parseErr) {
      throw new BackupError(
        BackupErrorCode.INVALID_METADATA,
        'Corrupted backup: invalid JSON in metadata',
        'corruptFormat',
        parseErr
      );
    }

    if (!dataObj || !Array.isArray(dataObj.members) || !Array.isArray(dataObj.documents)) {
      throw new BackupError(
        BackupErrorCode.INVALID_METADATA,
        'Corrupted backup: invalid members or documents array',
        'corruptFormat'
      );
    }

    let missingFiles = 0;
    let corruptedRecords = 0;
    let invalidRelationships = 0;

    const docIds = new Set(dataObj.documents.map(d => d.id));
    const memberIds = new Set(dataObj.members.map(m => m.id));

    // Verify members
    dataObj.members.forEach(m => {
      if (!m.id || !m.name) corruptedRecords++;
    });

    // Verify documents and referenced files
    const dirItems = await RNFS.readDir(extractDir).catch(() => []);
    const existingFiles = new Set(dirItems.map(item => item.name));

    for (let i = 0; i < dataObj.documents.length; i++) {
      const doc = dataObj.documents[i];
      if (!doc.id || (!doc.title && !doc.name)) corruptedRecords++;

      if (doc.memberId && !memberIds.has(doc.memberId)) corruptedRecords++;

      if (doc.filePath) {
        const fileName = doc.filePath.split('/').pop().split('\\').pop();
        if (!existingFiles.has(fileName)) missingFiles++;
      }

      if (doc.relatedDocs && Array.isArray(doc.relatedDocs)) {
        const invalid = doc.relatedDocs.filter(id => !docIds.has(id));
        invalidRelationships += invalid.length;
      }

      if (i % 50 === 0) await new Promise(resolve => setTimeout(resolve, 5));
    }

    await safeDeleteDir(workDir);

    const metadata = dataObj.metadata || {
      appVersion: 'Legacy',
      backupVersion: format === 'v2' ? '2.0' : '1.0',
      timestamp: Date.now(),
      stats: {
        documents: dataObj.documents.length,
        members: dataObj.members.length,
        notes: dataObj.documents.filter(d => d.note).length,
        relationships: dataObj.documents.reduce((acc, d) => acc + (d.relatedDocs ? d.relatedDocs.length : 0), 0),
      },
    };

    if (onProgress) onProgress(100, 'Verification complete');

    return {
      status: (missingFiles === 0 && corruptedRecords === 0 && invalidRelationships === 0) ? 'Healthy' : 'Issues Found',
      issues: {
        missingFiles,
        corruptedRecords,
        invalidRelationships,
      },
      metadata,
    };
  } catch (error) {
    if (__DEV__) console.error('Verification error:', error);
    await safeDeleteDir(workDir);
    throw error;
  }
};

/**
 * Standard relative export folder for ParivarVault backups.
 */
export const BACKUP_EXPORT_SUBDIR = 'ParivarVault/Backup';

/**
 * Resolves the absolute path to the backup export directory.
 */
export const getBackupExportDirectory = () => {
  if (Platform.OS === 'android' && RNFS.DownloadDirectoryPath) {
    return `${RNFS.DownloadDirectoryPath}/${BACKUP_EXPORT_SUBDIR}`;
  }
  return `${RNFS.DocumentDirectoryPath}/${BACKUP_EXPORT_SUBDIR}`;
};

/**
 * Opens the system document picker to select a backup file (.kdb, .pvb).
 *
 * Directory preference strategy:
 * 1. Checks if the designated backup export directory (Downloads/ParivarVault/Backup) exists.
 * 2. Checks if the directory contains potential backup files (.kdb, .pvb, or ParivarVault prefix).
 * 3. If valid backups exist, passes Android SAF URI via `initialDirectoryUrl` to hint the picker.
 * 4. Gracefully falls back to standard picker options if the folder is missing, empty,
 *    or if the platform picker rejects or ignores the initialDirectoryUrl hint.
 *
 * @param {Object} customOptions Optional overrides for document picker
 * @returns {Promise<Array>} Selected document picker results
 */
export const pickRestoreBackupFile = async (customOptions = {}) => {
  let initialDirectoryUrl = null;

  if (Platform.OS === 'android') {
    try {
      const backupDir = getBackupExportDirectory();
      const exists = await RNFS.exists(backupDir);
      if (exists) {
        const items = await RNFS.readDir(backupDir);
        const hasBackupFiles = items && items.length > 0 && items.some(item => {
          const name = (item.name || '').toLowerCase();
          return name.endsWith('.kdb') || name.endsWith('.pvb') || name.startsWith('parivarvault');
        });

        if (hasBackupFiles) {
          // Android SAF DocumentsProvider URI for Downloads/ParivarVault/Backup
          initialDirectoryUrl = 'content://com.android.externalstorage.documents/document/primary%3ADownload%2FParivarVault%2FBackup';
        }
      }
    } catch (err) {
      if (__DEV__) console.log('Backup directory check skipped:', err?.message);
      initialDirectoryUrl = null;
    }
  }

  const basePickerOptions = {
    mode: 'import',
    allowMultiSelection: false,
    copyTo: 'cachesDirectory',
    ...customOptions,
  };

  if (initialDirectoryUrl) {
    try {
      return await pick({
        ...basePickerOptions,
        initialDirectoryUrl,
      });
    } catch (err) {
      // Re-throw user cancellations immediately so screens handle user cancellation as normal
      if (
        err?.code === 'OPERATION_CANCELED' ||
        err?.message?.includes('cancel') ||
        err?.message === 'User canceled document picker'
      ) {
        throw err;
      }
      // Clean fallback if direct directory navigation is unsupported by the platform/library
      return await pick(basePickerOptions);
    }
  }

  return await pick(basePickerOptions);
};
