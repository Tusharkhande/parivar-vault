const fs = require('fs');
const path = require('path');

const localesDir = path.join(__dirname, '../src/i18n/locales');
const files = fs.readdirSync(localesDir).filter(f => f.endsWith('.json'));

const translations = {
  en: {
    self: "Self",
    spouse: "Spouse",
    child: "Child",
    papa: "Father",
    maa: "Mother",
    bhai: "Brother",
    behen: "Sister",
    dada: "Grandfather",
    dadi: "Grandmother",
    nana: "Maternal Grandfather",
    nani: "Maternal Grandmother",
    other: "Other"
  },
  hi: {
    self: "स्वयं",
    spouse: "पति/पत्नी",
    child: "बच्चा",
    papa: "पिता",
    maa: "माता",
    bhai: "भाई",
    behen: "बहन",
    dada: "दादा",
    dadi: "दादी",
    nana: "नाना",
    nani: "नानी",
    other: "अन्य"
  },
  mr: {
    self: "स्वतः",
    spouse: "पती/पत्नी",
    child: "मुलगा/मुलगी",
    papa: "वडील",
    maa: "आई",
    bhai: "भाऊ",
    behen: "बहीण",
    dada: "आजोबा",
    dadi: "आजी",
    nana: "आजोबा (आईचे वडील)",
    nani: "आजी (आईची आई)",
    other: "इतर"
  },
  ta: {
    self: "சுய",
    spouse: "கணவன்/மனைவி",
    child: "குழந்தை",
    papa: "தந்தை",
    maa: "தாய்",
    bhai: "சகோதரன்",
    behen: "சகோதரி",
    dada: "தாத்தா",
    dadi: "பாட்டி",
    nana: "தாத்தா (தாய்வழி)",
    nani: "பாட்டி (தாய்வழி)",
    other: "மற்றவை"
  },
  te: {
    self: "స్వయం",
    spouse: "భర్త/భార్య",
    child: "బిడ్డ",
    papa: "తండ్రి",
    maa: "తల్లి",
    bhai: "సోదరుడు",
    behen: "సోదరి",
    dada: "తాత",
    dadi: "నానమ్మ",
    nana: "తాత (తల్లివైపు)",
    nani: "అమ్మమ్మ",
    other: "ఇతర"
  }
};

files.forEach(file => {
  const lang = file.replace('.json', '');
  const filePath = path.join(localesDir, file);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

  if (!data.relations) {
    data.relations = {};
  }

  const langTrans = translations[lang] || translations.en;
  for (const [key, val] of Object.entries(langTrans)) {
    data.relations[key] = val;
  }

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  console.log(`Updated ${file}`);
});
