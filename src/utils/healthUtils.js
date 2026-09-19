import { getDefaultRecommendations } from '../config/recommendations';

export const EXPIRY_THRESHOLD_DAYS = 30;

/**
 * Computes the health metrics for a single member based on their relationship and overrides.
 */
export const computeMemberHealth = (member, documents, t) => {
  const memberDocs = documents.filter(d => d.memberId === member.id);
  
  // 1. Get base recommendations based on relationship
  const baseRecommendations = getDefaultRecommendations(member.relation);
  
  // 2. Apply manual overrides (graceful fallback if not present)
  const overrides = member.healthOverrides || { disabled: [], enabled: [] };
  const disabledOverrides = new Set(overrides.disabled || []);
  const enabledOverrides = new Set(overrides.enabled || []);
  
  // Target categories = (Base - Disabled) + Enabled
  // We use a Set to deduplicate.
  const targetCategoriesSet = new Set(
    baseRecommendations.filter(cat => !disabledOverrides.has(cat))
  );
  enabledOverrides.forEach(cat => targetCategoriesSet.add(cat));
  
  const targetCategories = Array.from(targetCategoriesSet);
  
  // 3. Find which target categories are missing
  const existingCategories = new Set(memberDocs.map(d => d.category));
  const missingCategories = targetCategories.filter(cat => !existingCategories.has(cat));
  
  // 4. Find expiring documents (from ALL member docs, not just targets)
  const now = Date.now();
  const thirtyDaysMs = EXPIRY_THRESHOLD_DAYS * 24 * 60 * 60 * 1000;
  
  const expiringDocs = memberDocs.filter(d => {
    if (!d.expiryDate) return false;
    let expDate;
    if (d.expiryDate.includes('/')) {
      const parts = d.expiryDate.split('/');
      if (parts.length === 3) {
        expDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
      }
    } else {
      expDate = new Date(d.expiryDate);
    }
    
    if (!expDate || isNaN(expDate.getTime())) return false;
    
    const timeDiff = expDate.getTime() - now;
    return timeDiff <= thirtyDaysMs;
  });

  // 5. Calculate completion
  let completionPercentage = 100;
  if (targetCategories.length > 0) {
    completionPercentage = Math.round(
      ((targetCategories.length - missingCategories.length) / targetCategories.length) * 100
    );
  }

  // 6. Generate recommendations text
  const recommendations = [];
  
  missingCategories.forEach(cat => {
    const catName = t ? t(`documents.categories.${cat.toLowerCase().replace(/[^a-zA-Z]/g, '')}`, cat) : cat;
    recommendations.push({
      type: 'missing',
      text: t ? t('health.recMissing', { name: member.name, category: catName }) : `${member.name} does not have a ${catName}.`,
      category: cat
    });
  });

  expiringDocs.forEach(d => {
    const catName = t ? t(`documents.categories.${d.category.toLowerCase().replace(/[^a-zA-Z]/g, '')}`, d.category) : d.category;
    let expDate;
    if (d.expiryDate.includes('/')) {
      const parts = d.expiryDate.split('/');
      expDate = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
    } else {
      expDate = new Date(d.expiryDate);
    }
    
    const timeDiff = expDate.getTime() - now;
    const daysLeft = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
    
    if (daysLeft < 0) {
      recommendations.push({
        type: 'expired',
        text: t ? t('health.recExpired', { category: catName }) : `${catName} has expired.`,
        document: d
      });
    } else {
      recommendations.push({
        type: 'expiring',
        text: t ? t('health.recExpiring', { category: catName, days: daysLeft }) : `${catName} expires in ${daysLeft} days.`,
        document: d
      });
    }
  });

  return {
    member,
    targetCategories,
    missingCategories,
    expiringDocs,
    completionPercentage,
    recommendations,
    status: completionPercentage === 100 && expiringDocs.length === 0 ? 'complete' : 'attention'
  };
};

/**
 * Computes the overall health score for the entire vault.
 */
export const computeVaultHealth = (members, documents, t) => {
  if (members.length === 0) return null;

  const memberHealths = members.map(m => computeMemberHealth(m, documents, t));
  
  let totalTarget = 0;
  let totalExisting = 0;
  let totalMissing = 0;
  let totalExpiring = 0;

  memberHealths.forEach(mh => {
    totalTarget += mh.targetCategories.length;
    totalExisting += (mh.targetCategories.length - mh.missingCategories.length);
    totalMissing += mh.missingCategories.length;
    totalExpiring += mh.expiringDocs.length;
  });

  const overallScore = totalTarget > 0 ? Math.round((totalExisting / totalTarget) * 100) : 100;

  return {
    overallScore,
    totalMissing,
    totalExpiring,
    memberHealths,
    totalMembers: members.length
  };
};
