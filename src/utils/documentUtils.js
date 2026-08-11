/**
 * Synchronizes bidirectional document relationships.
 * When targetDocId is updated to link to newRelatedIds, this helper ensures:
 * 1. targetDocId gets its relatedDocs array updated to newRelatedIds.
 * 2. All documents in newRelatedIds get targetDocId added to their relatedDocs.
 * 3. Any document that previously had targetDocId but is NO LONGER in newRelatedIds gets targetDocId removed.
 * 
 * @param {string} targetDocId The ID of the document being edited.
 * @param {string[]} newRelatedIds The new array of related document IDs for targetDocId.
 * @param {Object[]} allDocs The array of all documents in the vault.
 * @returns {Object[]} The new, synchronized array of all documents.
 */
export const syncRelationships = (targetDocId, newRelatedIds, allDocs) => {
  return allDocs.map(doc => {
    // 1. Update the target document itself
    if (doc.id === targetDocId) {
      return { ...doc, relatedDocs: newRelatedIds };
    }
    
    const hasLink = doc.relatedDocs?.includes(targetDocId) || false;
    const shouldHaveLink = newRelatedIds.includes(doc.id);
    
    // 2. Add link to docs that should have it but don't
    if (shouldHaveLink && !hasLink) {
      return { ...doc, relatedDocs: [...(doc.relatedDocs || []), targetDocId] };
    } 
    // 3. Remove link from docs that have it but shouldn't anymore
    else if (!shouldHaveLink && hasLink) {
      return { ...doc, relatedDocs: doc.relatedDocs.filter(id => id !== targetDocId) };
    }
    
    // No change needed for this document
    return doc;
  });
};
