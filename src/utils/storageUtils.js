import RNFS from 'react-native-fs';
import { DOCUMENTS_DIR } from './fs';
import { RELATION_COLORS, CATEGORY_COLORS } from '../constants/theme';
import { storage } from '../store';

// Helper to format bytes
export const formatBytes = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
};

export const calculateTotalStorage = async () => {
  try {
    const exists = await RNFS.exists(DOCUMENTS_DIR);
    if (!exists) return { bytes: 0, formatted: '0 B' };

    const files = await RNFS.readDir(DOCUMENTS_DIR);
    let totalBytes = 0;
    for (const file of files) {
      if (file.isFile()) {
        totalBytes += file.size;
      }
    }
    return { bytes: totalBytes, formatted: formatBytes(totalBytes) };
  } catch (err) {
    if (__DEV__) console.error('Error calculating total storage:', err);
    return { bytes: 0, formatted: '0 B' };
  }
};

export const getStorageBreakdown = async (members, documents) => {
  try {
    // Check cache
    const cacheTime = storage.getNumber('storageBreakdownTime');
    if (cacheTime && Date.now() - cacheTime < 5 * 60 * 1000) {
      const cachedData = storage.getString('storageBreakdown');
      if (cachedData) return JSON.parse(cachedData);
    }

    let totalBytes = 0;
    const memberUsage = {};
    const categoryUsage = {};

    for (const doc of documents) {
      if (!doc.filePath) continue;
      
      const cleanPath = doc.filePath.replace('file://', '');
      try {
        const stat = await RNFS.stat(cleanPath);
        const size = parseInt(stat.size, 10);
        totalBytes += size;

        // Member
        if (!memberUsage[doc.memberId]) memberUsage[doc.memberId] = 0;
        memberUsage[doc.memberId] += size;

        // Category
        if (!categoryUsage[doc.category]) categoryUsage[doc.category] = 0;
        categoryUsage[doc.category] += size;
      } catch (e) {
        // Missing file, ignore size
      }
    }

    const membersList = members.map(m => {
      const bytes = memberUsage[m.id] || 0;
      return {
        memberId: m.id,
        name: m.name,
        relation: m.relation,
        avatarPath: m.avatarPath,
        sizeBytes: bytes,
        formatted: formatBytes(bytes),
        percentage: totalBytes > 0 ? (bytes / totalBytes) * 100 : 0,
        color: RELATION_COLORS[m.relation] || '#64748B'
      };
    }).sort((a, b) => b.sizeBytes - a.sizeBytes);

    const categoriesList = Object.keys(categoryUsage).map(cat => ({
      category: cat,
      sizeBytes: categoryUsage[cat],
      formatted: formatBytes(categoryUsage[cat]),
      percentage: totalBytes > 0 ? (categoryUsage[cat] / totalBytes) * 100 : 0,
      color: CATEGORY_COLORS[cat] || '#64748B'
    })).sort((a, b) => b.sizeBytes - a.sizeBytes);

    const result = { membersList, categoriesList, totalBytes, formattedTotal: formatBytes(totalBytes) };

    // Update Cache
    storage.set('storageBreakdown', JSON.stringify(result));
    storage.set('storageBreakdownTime', Date.now());

    return result;
  } catch (err) {
    if (__DEV__) console.error('Error getting breakdown:', err);
    return { membersList: [], categoriesList: [], totalBytes: 0, formattedTotal: '0 B' };
  }
};

export const findLargeAndDuplicateFiles = async (documents) => {
  const largeFiles = [];
  const missingFiles = [];
  const duplicates = [];

  const nameMap = {};

  for (const doc of documents) {
    if (!doc.filePath) continue;

    // Check duplicates
    if (nameMap[doc.name]) {
      nameMap[doc.name].push(doc);
    } else {
      nameMap[doc.name] = [doc];
    }

    // Check size & missing
    const cleanPath = doc.filePath.replace('file://', '');
    try {
      const stat = await RNFS.stat(cleanPath);
      const size = parseInt(stat.size, 10);
      if (size > 5 * 1024 * 1024) { // > 5MB
        largeFiles.push({ ...doc, sizeBytes: size, formatted: formatBytes(size) });
      }
    } catch (e) {
      missingFiles.push(doc);
    }
  }

  // Filter out real duplicates
  Object.values(nameMap).forEach(group => {
    if (group.length > 1) {
      // It's a duplicate name, add to duplicates array
      group.forEach(d => duplicates.push(d));
    }
  });

  return { largeFiles, missingFiles, duplicates };
};
