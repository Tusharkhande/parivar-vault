import { DOCUMENT_TEMPLATES, getCategoryTransKey } from '../constants/templates';

// Normalizes string for case-insensitive partial matching
const normalize = (str) => {
  if (!str) return '';
  return str.toString().toLowerCase().trim();
};

// Calculates a fuzzy match score
// 0 = no match, 1 = partial match (contains), 2 = starts with, 3 = exact match
const getMatchScore = (text, query) => {
  const normText = normalize(text);
  const normQuery = normalize(query);
  
  if (!normText || !normQuery) return 0;
  if (normText === normQuery) return 3;
  if (normText.startsWith(normQuery)) return 2;
  if (normText.includes(normQuery)) return 1;
  
  const queryWords = normQuery.split(/\s+/).filter(Boolean);
  if (queryWords.length > 1 && queryWords.every(word => normText.includes(word))) {
    return 1;
  }
  
  return 0;
};

export const performSearch = async (query, members, documents, filters, t) => {
  const hasActiveFilters = filters.categories.length > 0 || filters.status !== 'all' || filters.members.length > 0;
  if ((!query || query.trim() === '') && !hasActiveFilters) return { members: [], documents: [] };
  
  const normQuery = normalize(query);
  const results = {
    members: [],
    documents: [],
  };

  // Check special commands
  const isExpiringCommand = normQuery === 'expiring' || normQuery === 'expiring soon';
  const isExpiredCommand = normQuery === 'expired';

  // --- SEARCH MEMBERS ---
  if (filters.types.includes('member')) {
    members.forEach(member => {
      // Apply Member ID filter if active
      if (filters.members.length > 0 && !filters.members.includes(member.id)) return;

      const nameScore = getMatchScore(member.name, normQuery);
      
      const relTrans = t ? t(`members.relations.${member.relation.toLowerCase()}`, member.relation) : member.relation;
      const relScore = getMatchScore(relTrans, normQuery);
      const relEnScore = getMatchScore(member.relation, normQuery);

      const maxScore = Math.max(nameScore, relScore, relEnScore);
      
      if (maxScore > 0 || (normQuery === '' && filters.members.length > 0)) {
        // Find doc count for this member
        const docCount = documents.filter(d => d.memberId === member.id).length;
        results.members.push({ ...member, score: maxScore, docCount });
      }
    });
  }

  // --- SEARCH DOCUMENTS ---
  if (filters.types.includes('document')) {
    documents.forEach(doc => {
      // Apply Member ID filter if active
      if (filters.members.length > 0 && !filters.members.includes(doc.memberId)) return;
      
      // Apply Category filter if active
      if (filters.categories.length > 0 && !filters.categories.includes(doc.category)) return;

      // Apply Status filter if active
      const isExpired = doc.expiryDate && new Date(doc.expiryDate).getTime() < Date.now();
      const isExpiringSoon = doc.expiryDate && !isExpired && 
        (new Date(doc.expiryDate).getTime() - Date.now() < 90 * 24 * 60 * 60 * 1000);
      
      if (filters.status === 'valid' && (isExpired || isExpiringSoon)) return;
      if (filters.status === 'expiring' && !isExpiringSoon) return;
      if (filters.status === 'expired' && !isExpired) return;

      // Special Commands Override
      if (isExpiringCommand && isExpiringSoon) {
        results.documents.push({ ...doc, score: 3 });
        return;
      }
      if (isExpiredCommand && isExpired) {
        results.documents.push({ ...doc, score: 3 });
        return;
      }

      let maxScore = 0;

      // 1. Check Document Name
      maxScore = Math.max(maxScore, getMatchScore(doc.name, normQuery));

      // 2. Check Category Name (English & Translated)
      const catTransKey = getCategoryTransKey(doc.category);
      const catTranslated = t ? t(`documents.categories.${catTransKey}`, doc.category) : doc.category;
      maxScore = Math.max(maxScore, getMatchScore(doc.category, normQuery));
      maxScore = Math.max(maxScore, getMatchScore(catTranslated, normQuery));

      // 3. Check Member Name
      const member = members.find(m => m.id === doc.memberId);
      if (member) {
        maxScore = Math.max(maxScore, getMatchScore(member.name, normQuery));
      }

      // 4. Check Template Fields (e.g. ID numbers)
      if (doc.fields && typeof doc.fields === 'object') {
        Object.values(doc.fields).forEach(val => {
          maxScore = Math.max(maxScore, getMatchScore(val, normQuery));
        });
      }

      // 5. Check Document Secure Notes
      if (doc.note && typeof doc.note === 'string') {
        maxScore = Math.max(maxScore, getMatchScore(doc.note, normQuery));
      }

      if (maxScore > 0 || (normQuery === '' && (filters.categories.length > 0 || filters.status !== 'all' || filters.members.length > 0))) {
        results.documents.push({ ...doc, score: maxScore, memberName: member?.name || '' });
      }
    });
  }

  // --- SORTING ---
  const sortFn = (a, b) => {
    if (filters.sort === 'relevance') {
      return b.score - a.score;
    } else if (filters.sort === 'az') {
      return a.name.localeCompare(b.name);
    } else if (filters.sort === 'za') {
      return b.name.localeCompare(a.name);
    } else if (filters.sort === 'newest') {
      return b.createdAt - a.createdAt;
    } else if (filters.sort === 'expiring') {
      const aTime = a.expiryDate ? new Date(a.expiryDate).getTime() : Infinity;
      const bTime = b.expiryDate ? new Date(b.expiryDate).getTime() : Infinity;
      return aTime - bTime;
    }
    return 0;
  };

  results.members.sort(sortFn);
  results.documents.sort(sortFn);

  return results;
};
