import { useState } from 'react';
import RNFS from 'react-native-fs';
import Share from 'react-native-share';
import { zip } from 'react-native-zip-archive';
import { useAppContext } from '../store';
import { useSelectionModeContext, useSelectionStateContext } from '../context/SelectionContext';
import { showInfo, showError, showSuccess } from '../utils/toast';
import { useTranslation } from 'react-i18next';
import { handleDirectShare, logShareEvent } from '../utils/shareUtils';
import { deleteFile } from '../utils/fs';

export const useBulkActions = () => {
  const { documents, saveDocuments, members } = useAppContext();
  const { exitSelectionMode, isSelectionMode } = useSelectionModeContext();
  const { selectedIds } = useSelectionStateContext();
  const { t } = useTranslation();

  const [progress, setProgress] = useState({
    visible: false,
    title: '',
    message: '',
    current: 0,
    total: 0,
    isComplete: false,
    onOpenFolder: null
  });

  const hideProgress = () => {
    setProgress(prev => ({ ...prev, visible: false }));
    if (progress.isComplete) {
      exitSelectionMode();
    }
  };

  const getSelectedDocs = () => {
    return documents.filter(d => selectedIds.has(d.id));
  };

  const handleDelete = async () => {
    const docsToDelete = getSelectedDocs();
    const count = docsToDelete.length;
    
    setProgress({
      visible: true,
      title: t('common.deleting', 'Deleting...'),
      message: t('bulk.deleting', { count }),
      current: 0,
      total: count,
      isComplete: false,
      onOpenFolder: null
    });

    let deletedFiles = 0;
    
    for (let i = 0; i < docsToDelete.length; i++) {
      const doc = docsToDelete[i];
      if (doc.filePath) {
        try {
          const exists = await RNFS.exists(doc.filePath.replace('file://', ''));
          if (exists) {
            await deleteFile(doc.filePath);
            deletedFiles++;
          }
        } catch (e) {
          if (__DEV__) console.error('Failed to delete file:', e);
        }
      }
      setProgress(prev => ({ ...prev, current: i + 1 }));
    }

    const remainingDocs = documents.filter(d => !selectedIds.has(d.id));
    saveDocuments(remainingDocs);

    const missing = count - deletedFiles;
    setProgress({
      visible: true,
      title: t('common.success', 'Success'),
      message: missing > 0 
        ? t('bulk.deletePartial', { count, missing }) 
        : t('bulk.deleteSuccess', { count }),
      current: count,
      total: count,
      isComplete: true,
      onOpenFolder: null
    });
  };

  const handleShareIndividually = async () => {
    const docsToShare = getSelectedDocs();
    const count = docsToShare.length;
    
    setProgress({
      visible: true,
      title: t('common.sharing', 'Sharing...'),
      message: t('bulk.sharing', { current: 0, total: count }),
      current: 0,
      total: count,
      isComplete: false,
      onOpenFolder: null
    });

    // React Native Share doesn't easily support bulk share in a loop with UI popups (since Share sheet blocks).
    // It's better to pass an array of urls to Share.open for "Share Individually" (multiple files at once).
    
    try {
      const urls = [];
      for (let i = 0; i < count; i++) {
        const d = docsToShare[i];
        if (d.filePath) {
          const cleanPath = d.filePath.replace('file://', '');
          const ext = d.filePath.split('.').pop() || 'jpg';
          const safeName = d.name.replace(/[^a-zA-Z0-9.-]/g, '_');
          const destPath = `${RNFS.CachesDirectoryPath}/share_${Date.now()}_${i}_${safeName}.${ext}`;
          
          if (await RNFS.exists(cleanPath)) {
            await RNFS.copyFile(cleanPath, destPath);
            urls.push(`file://${destPath}`);
          }
        }
        setProgress(prev => ({ ...prev, current: i + 1 }));
      }
      
      setProgress(prev => ({ ...prev, current: count, isComplete: true }));
      hideProgress(); // Close the progress sheet to allow the share sheet to appear
      
      setTimeout(async () => {
        try {
          await Share.open({
            urls,
            title: `Sharing ${count} documents`
          });
          
          docsToShare.forEach(doc => {
            const memberName = members.find(m => m.id === doc.memberId)?.name || 'Unknown';
            logShareEvent(doc, 'Native', memberName);
          });
        } catch (e) {
          if (e.message !== 'User did not share') {
            if (__DEV__) console.error('Bulk share error', e);
          }
        } finally {
          exitSelectionMode();
        }
      }, 300);
      
    } catch (e) {
      if (__DEV__) console.error(e);
      hideProgress();
    }
  };

  const handleShareZip = async () => {
    const docsToShare = getSelectedDocs();
    const count = docsToShare.length;
    
    setProgress({
      visible: true,
      title: t('common.preparing', 'Preparing...'),
      message: t('bulk.sharing', { current: 0, total: count }),
      current: 0,
      total: count,
      isComplete: false,
      onOpenFolder: null
    });

    try {
      const zipPath = `${RNFS.CachesDirectoryPath}/KutumbDocs_Shared_${Date.now()}.zip`;
      const tempDir = `${RNFS.CachesDirectoryPath}/temp_zip_${Date.now()}`;
      
      await RNFS.mkdir(tempDir);
      
      // Copy files to temp dir with proper names
      for (let i = 0; i < count; i++) {
        const doc = docsToShare[i];
        if (doc.filePath) {
          const ext = doc.filePath.split('.').pop();
          const cleanName = doc.name.replace(/[^a-zA-Z0-9_ -]/g, '');
          const dest = `${tempDir}/${cleanName}.${ext}`;
          
          const sourcePath = doc.filePath.replace('file://', '');
          if (await RNFS.exists(sourcePath)) {
             await RNFS.copyFile(sourcePath, dest);
          }
        }
        setProgress(prev => ({ ...prev, current: i + 1, message: t('common.preparing', 'Preparing...') }));
      }

      await zip(tempDir, zipPath);
      
      // Clean temp dir
      await RNFS.unlink(tempDir);
      
      setProgress(prev => ({ ...prev, isComplete: true }));
      hideProgress();
      
      setTimeout(async () => {
        try {
          await Share.open({
            url: `file://${zipPath}`,
            type: 'application/zip',
            title: 'Share ZIP Archive'
          });
          
          docsToShare.forEach(doc => {
            const memberName = members.find(m => m.id === doc.memberId)?.name || 'Unknown';
            logShareEvent(doc, 'ZIP', memberName);
          });
        } catch (e) {
          if (e.message !== 'User did not share') {
            if (__DEV__) console.error('ZIP share error', e);
          }
        } finally {
          exitSelectionMode();
        }
      }, 300);
      
    } catch (error) {
      if (__DEV__) console.error('ZIP error', error);
      showError(t('common.error', 'An error occurred'));
      hideProgress();
    }
  };

  const handleDownload = async () => {
    const docs = getSelectedDocs();
    const count = docs.length;
    
    setProgress({
      visible: true,
      title: t('common.saving', 'Saving...'),
      message: t('bulk.savingProgress', { current: 0, total: count }),
      current: 0,
      total: count,
      isComplete: false,
      onOpenFolder: null
    });

    try {
      const DownloadDir = RNFS.DownloadDirectoryPath;
      const AppFolder = `${DownloadDir}/ParivarVault`;
      
      // Ensure folder exists
      if (!(await RNFS.exists(AppFolder))) {
        await RNFS.mkdir(AppFolder);
      }

      let savedCount = 0;
      
      for (let i = 0; i < count; i++) {
        const doc = docs[i];
        if (doc.filePath) {
          const sourcePath = doc.filePath.replace('file://', '');
          const exists = await RNFS.exists(sourcePath);
          
          if (exists) {
            const ext = sourcePath.split('.').pop();
            const cleanName = doc.name.replace(/[^a-zA-Z0-9_ -]/g, '');
            const destPath = `${AppFolder}/${cleanName}.${ext}`;
            
            // Overwrite if exists, or append timestamp
            let finalDest = destPath;
            if (await RNFS.exists(destPath)) {
              finalDest = `${AppFolder}/${cleanName}_${Date.now()}.${ext}`;
            }
            
            await RNFS.copyFile(sourcePath, finalDest);
            
            // Scan file to make it visible in Android Gallery/Files
            await RNFS.scanFile(finalDest);
            savedCount++;
          }
        }
        setProgress(prev => ({ ...prev, current: i + 1, message: t('bulk.savingProgress', { current: i + 1, total: count }) }));
      }
      
      setProgress({
        visible: true,
        title: t('common.success', 'Success'),
        message: t('bulk.saveSuccess', { count: savedCount }),
        current: count,
        total: count,
        isComplete: true,
        onOpenFolder: null // No direct open intent here to keep it simple, but we could hook Android intents if needed
      });
      
    } catch (error) {
      if (__DEV__) console.error('Download error', error);
      showError(t('common.error', 'An error occurred'));
      hideProgress();
    }
  };

  const handleMove = (targetMemberId) => {
    const docsToMove = getSelectedDocs();
    const updatedDocs = documents.map(d => {
      if (selectedIds.has(d.id)) {
        return { ...d, memberId: targetMemberId };
      }
      return d;
    });
    
    saveDocuments(updatedDocs);
    showSuccess(t('bulk.moveSuccess', { count: docsToMove.length, member: members.find(m => m.id === targetMemberId)?.name }));
    exitSelectionMode();
  };

  return {
    progress,
    hideProgress,
    handleDelete,
    handleShareIndividually,
    handleShareZip,
    handleDownload,
    handleMove
  };
};
