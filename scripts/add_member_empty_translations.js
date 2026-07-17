const fs = require('fs');
const path = require('path');

const localesDir = path.join(__dirname, '../src/i18n/locales');
const files = fs.readdirSync(localesDir).filter(f => f.endsWith('.json'));

const translations = {
  en: {
    emptyTitle: "No Members Found",
    emptyDesc: "Add your first family member to get started.",
    addMember: "Add Member"
  },
  hi: {
    emptyTitle: "कोई सदस्य नहीं मिला",
    emptyDesc: "शुरू करने के लिए अपना पहला परिवार का सदस्य जोड़ें।",
    addMember: "सदस्य जोड़ें"
  },
  mr: {
    emptyTitle: "कोणतेही सदस्य सापडले नाहीत",
    emptyDesc: "प्रारंभ करण्यासाठी तुमचा पहिला कुटुंबाचा सदस्य जोडा.",
    addMember: "सदस्य जोडा"
  },
  ta: {
    emptyTitle: "உறுப்பினர்கள் யாரும் இல்லை",
    emptyDesc: "தொடங்க உங்கள் முதல் குடும்ப உறுப்பினரை சேர்க்கவும்.",
    addMember: "உறுப்பினர் சேர்க்க"
  },
  te: {
    emptyTitle: "సభ్యులు దొరకలేదు",
    emptyDesc: "ప్రారంభించడానికి మీ మొదటి కుటుంబ సభ్యుడిని జోడించండి.",
    addMember: "సభ్యుడిని జోడించు"
  }
};

files.forEach(file => {
  const lang = file.replace('.json', '');
  const filePath = path.join(localesDir, file);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));

  if (!data.member) {
    data.member = {};
  }

  const langTrans = translations[lang] || translations.en;
  data.member.emptyTitle = langTrans.emptyTitle;
  data.member.emptyDesc = langTrans.emptyDesc;
  data.member.addMember = langTrans.addMember;

  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
  console.log(`Updated ${file} with member empty state translations`);
});
