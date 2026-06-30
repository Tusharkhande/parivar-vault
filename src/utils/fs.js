import RNFS from 'react-native-fs';

const BASE_DIR = RNFS.DocumentDirectoryPath;
export const DOCUMENTS_DIR = `${BASE_DIR}/kutumb_docs`;
const AVATARS_DIR = `${BASE_DIR}/kutumb_avatars`;

export const initFS = async () => {
  try {
    const docsExist = await RNFS.exists(DOCUMENTS_DIR);
    if (!docsExist) {
      await RNFS.mkdir(DOCUMENTS_DIR);
    }

    const avatarsExist = await RNFS.exists(AVATARS_DIR);
    if (!avatarsExist) {
      await RNFS.mkdir(AVATARS_DIR);
    }
  } catch (err) {
    if (__DEV__) console.error('Error initializing FS:', err);
  }
};

export const copyDocumentToAppStorage = async (sourceUri, fileName) => {
  try {
    const destPath = `${DOCUMENTS_DIR}/${Date.now()}_${fileName}`;
    // Some content uris from pickers need special handling, but RNFS usually handles content:// uris in copyFile
    await RNFS.copyFile(sourceUri, destPath);
    return `file://${destPath}`;
  } catch (err) {
    if (__DEV__) console.error('Error copying document:', err);
    throw err;
  }
};

export const copyAvatarToAppStorage = async (sourceUri, fileName) => {
  try {
    const destPath = `${AVATARS_DIR}/${Date.now()}_${fileName}`;
    await RNFS.copyFile(sourceUri, destPath);
    return `file://${destPath}`;
  } catch (err) {
    if (__DEV__) console.error('Error copying avatar:', err);
    throw err;
  }
};

export const deleteFile = async (filePath) => {
  try {
    const cleanPath = filePath.replace('file://', '');
    const exists = await RNFS.exists(cleanPath);
    if (exists) {
      await RNFS.unlink(cleanPath);
    }
  } catch (err) {
    if (__DEV__) console.error('Error deleting file:', err);
  }
};
