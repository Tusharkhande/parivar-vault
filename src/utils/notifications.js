import notifee, { TriggerType, AndroidImportance } from '@notifee/react-native';

export const setupNotificationChannel = async () => {
  await notifee.requestPermission();
  await notifee.createChannel({
    id: 'document-expiry',
    name: 'Document Expiry Reminders',
    importance: AndroidImportance.HIGH,
  });
};

export const scheduleDocumentReminders = async (doc) => {
  if (!doc.expiryDate) return;

  const expiryTime = new Date(doc.expiryDate).getTime();
  
  const triggers = [
    { days: 90, id: `${doc.id}_90` },
    { days: 30, id: `${doc.id}_30` },
    { days: 7, id: `${doc.id}_7` },
    { days: 0, id: `${doc.id}_0` },
  ];

  for (const trigger of triggers) {
    const triggerTime = expiryTime - (trigger.days * 24 * 60 * 60 * 1000);
    
    // Only schedule if it's in the future
    if (triggerTime > Date.now()) {
      const title = trigger.days === 0 
        ? `Document Expired: ${doc.name}`
        : `Document Expiring Soon: ${doc.name}`;
      const body = trigger.days === 0
        ? `Your document ${doc.name} has expired today.`
        : `Your document ${doc.name} will expire in ${trigger.days} days. Please arrange for renewal.`;

      await notifee.createTriggerNotification(
        {
          id: trigger.id,
          title,
          body,
          android: {
            channelId: 'document-expiry',
          },
        },
        {
          type: TriggerType.TIMESTAMP,
          timestamp: triggerTime,
        }
      );
    }
  }
};

export const cancelDocumentReminders = async (docId) => {
  await notifee.cancelNotification(`${docId}_90`);
  await notifee.cancelNotification(`${docId}_30`);
  await notifee.cancelNotification(`${docId}_7`);
  await notifee.cancelNotification(`${docId}_0`);
};
