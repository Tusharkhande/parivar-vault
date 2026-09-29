import { storage } from '../store';

export const calculateHealthScore = (members, documents) => {
  if (!documents || documents.length === 0) {
    return { score: 0, valid: 0, expiring: 0, expired: 0 };
  }

  let score = 100;
  let valid = 0;
  let expiring = 0;
  let expired = 0;

  const now = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;

  documents.forEach(doc => {
    if (!doc.expiryDate) {
      valid++;
      return;
    }

    const expiryTime = new Date(doc.expiryDate).getTime();
    const daysUntilExpiry = (expiryTime - now) / DAY_MS;

    if (daysUntilExpiry < 0) {
      expired++;
      score -= 10;
    } else if (daysUntilExpiry <= 30) {
      expiring++;
      score -= 5;
    } else if (daysUntilExpiry <= 90) {
      expiring++;
      score -= 2;
    } else {
      valid++;
    }
  });

  const membersWithDocs = new Set(documents.map(d => d.memberId));
  members.forEach(member => {
    if (!membersWithDocs.has(member.id)) {
      score -= 5;
    }
  });

  return {
    score: Math.max(0, Math.min(100, score)),
    valid,
    expiring,
    expired
  };
};

export const getQuickStats = async (members, documents) => {
  const { valid, expiring, expired } = calculateHealthScore(members, documents);
  
  return {
    totalDocs: documents.length,
    totalMembers: members.length,
    valid,
    expiring,
    expired
  };
};

export const getUrgentAlerts = (documents, members, backupHistory) => {
  const alerts = [];
  const now = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;

  const memberMap = new Map(members.map(m => [m.id, m]));
  const membersWithDocs = new Set(documents.map(d => d.memberId));

  // Expired / Expiring Docs
  documents.forEach(doc => {
    if (!doc.expiryDate) return;
    
    const expiryTime = new Date(doc.expiryDate).getTime();
    const daysUntilExpiry = Math.ceil((expiryTime - now) / DAY_MS);
    const member = memberMap.get(doc.memberId);
    const memberName = member ? member.name : 'Unknown';

    if (daysUntilExpiry < 0) {
      alerts.push({
        id: `alert_expired_${doc.id}`,
        type: 'expired',
        title: `${doc.name} has expired`,
        subtitle: memberName,
        docId: doc.id
      });
    } else if (daysUntilExpiry <= 30) {
      alerts.push({
        id: `alert_expiring_${doc.id}`,
        type: 'expiring',
        title: `${doc.name} expires in ${daysUntilExpiry} days`,
        subtitle: memberName,
        docId: doc.id
      });
    }
  });

  // Members with no docs
  members.forEach(member => {
    if (!membersWithDocs.has(member.id)) {
      alerts.push({
        id: `alert_nodocs_${member.id}`,
        type: 'nodocs',
        title: `${member.name} has no documents`,
        memberId: member.id,
        member
      });
    }
  });

  // Backup check
  if (members.length > 0 || documents.length > 0) {
    let needsBackup = false;
    if (!backupHistory || backupHistory.length === 0) {
      needsBackup = true;
    } else {
      const lastBackup = backupHistory[0];
      const daysSince = (Date.now() - lastBackup.date) / (1000 * 60 * 60 * 24);
      if (daysSince > 30) needsBackup = true;
    }
    
    if (needsBackup) {
      alerts.push({
        id: 'alert_backup_needed',
        type: 'backup',
        title: 'Backup Recommended'
      });
    }
  }

  return alerts;
};

export const getCategoryBreakdown = (documents) => {
  const counts = {};
  documents.forEach(doc => {
    counts[doc.category] = (counts[doc.category] || 0) + 1;
  });

  const sorted = Object.keys(counts)
    .map(cat => ({ category: cat, count: counts[cat] }))
    .sort((a, b) => b.count - a.count);

  return sorted;
};

export const getRecentActivity = () => {
  try {
    const raw = storage.getString('activityLog');
    if (raw) return JSON.parse(raw);
  } catch (e) {}
  return [];
};

export const getRecentDocuments = (documents) => {
  if (!documents || !Array.isArray(documents)) return [];
  return [...documents]
    .sort((a, b) => (b.updatedAt || b.createdAt || 0) - (a.updatedAt || a.createdAt || 0))
    .slice(0, 3);
};

export const logActivity = (type, params = {}) => {
  try {
    const current = getRecentActivity();
    const newEntry = {
      id: Math.random().toString(36).substr(2, 9),
      type,
      params,
      timestamp: Date.now()
    };
    const updated = [newEntry, ...current].slice(0, 50);
    storage.set('activityLog', JSON.stringify(updated));
  } catch (e) {
    if (__DEV__) console.warn('Failed to log activity', e);
  }
};
