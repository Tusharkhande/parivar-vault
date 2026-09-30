const fs = require('fs');
const path = require('path');

const localesDir = 'd:/My_Programs/React_Native/KutumbDocs/src/i18n/locales';
const files = fs.readdirSync(localesDir).filter(f => f.endsWith('.json'));

for (const file of files) {
  const filePath = path.join(localesDir, file);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  let changed = false;

  if (data.documents) {
    if (data.documents.emergencyDoc) {
      delete data.documents.emergencyDoc;
      changed = true;
    }
    if (data.documents.emergencyDocSubtitle) {
      delete data.documents.emergencyDocSubtitle;
      changed = true;
    }
    if (data.documents.emergency) {
      delete data.documents.emergency;
      changed = true;
    }
  }
  
  if (data.emergency) {
    delete data.emergency;
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    console.log(`Updated ${file}`);
  }
}
console.log('Localization cleanup complete.');
