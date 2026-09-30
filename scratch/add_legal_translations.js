const fs = require('fs');
const path = require('path');

const localesPath = path.join(__dirname, '../src/i18n/locales');
const translations = {
  'en.json': { privacyPolicy: { title: 'Privacy Policy' }, termsOfUse: { title: 'Terms of Use' } },
  'hi.json': { privacyPolicy: { title: 'गोपनीयता नीति' }, termsOfUse: { title: 'उपयोग की शर्तें' } },
  'mr.json': { privacyPolicy: { title: 'गोपनीयता धोरण' }, termsOfUse: { title: 'वापराच्या अटी' } },
  'ta.json': { privacyPolicy: { title: 'தனியுரிமைக் கொள்கை' }, termsOfUse: { title: 'பயன்பாட்டு விதிமுறைகள்' } },
  'te.json': { privacyPolicy: { title: 'గోప్యతా విధానం' }, termsOfUse: { title: 'వాడుక నియమాలు' } }
};

for (const file of fs.readdirSync(localesPath)) {
  if (file.endsWith('.json') && translations[file]) {
    const filePath = path.join(localesPath, file);
    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    
    data.privacyPolicy = translations[file].privacyPolicy;
    data.termsOfUse = translations[file].termsOfUse;
    
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    console.log(`Updated ${file}`);
  }
}
