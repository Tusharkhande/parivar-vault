const patterns = {
  date: /\b(\d{2})[\/\-\.](\d{2})[\/\-\.](\d{4})\b/g,
  dateReverse: /\b(\d{4})[\/\-\.](\d{2})[\/\-\.](\d{2})\b/g,
  aadhaarNum: /\b\d{4}\s?\d{4}\s?\d{4}\b/,
  panNum: /\b[A-Z]{5}[0-9]{4}[A-Z]\b/,
  passportNum: /\b[A-Z][0-9]{7}\b/,
  voterNum: /\b[A-Z]{3}[0-9]{7}\b/,
  dlNum: /\b[A-Z]{2}[0-9]{2}\s?[0-9]{4}\s?[0-9]{7}\b/,
  vehicleNum: /\b[A-Z]{2}[0-9]{2}[A-Z]{1,2}[0-9]{4}\b/,
  policyNum: /\b[A-Z0-9]{8,20}\b/,
};

function findNearLabel(text, labels, lineRange = 2, excludeLabels = []) {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].toLowerCase();
    if (labels.some(label => line.includes(label))) {
      // Check exclusions first
      if (excludeLabels.length > 0 && excludeLabels.some(ex => line.includes(ex))) {
        continue;
      }
      // Check same line first
      let val = lines[i];
      labels.forEach(l => {
         val = val.replace(new RegExp(l, 'i'), '');
      });
      val = val.replace(/^[\s:-]+/, '').trim();
      // Only accept same line if it has meaningful text (avoids OCR artifacts)
      if (val.length > 3) return val;

      // Check next lines
      for (let j = 1; j <= lineRange; j++) {
        if (lines[i+j] && lines[i+j].length > 2) {
          return lines[i+j];
        }
      }
    }
  }
  return null;
}

// Ensure the date conforms to ISO YYYY-MM-DD for our app forms
function formatDateToISO(dateString) {
  if (!dateString) return null;
  const parts = dateString.split(/[\/\-\.]/);
  if (parts.length !== 3) return dateString;
  
  if (parts[0].length === 4) {
    // YYYY-MM-DD
    return `${parts[0]}-${parts[1]}-${parts[2]}`;
  } else {
    // DD-MM-YYYY -> YYYY-MM-DD
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  }
}

function extractDate(text) {
  const match = text.match(patterns.date);
  if (match) return formatDateToISO(match[0]);
  const matchR = text.match(patterns.dateReverse);
  if (matchR) return formatDateToISO(matchR[0]);
  return null;
}

export function extractAadhaar(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l);
  
  let name = findNearLabel(text, ['name', 'नाम']);
  let dob = null;
  
  // Custom logic for Aadhaar Name & DOB
  for (let i = 0; i < lines.length; i++) {
    const lineLower = lines[i].toLowerCase();
    if (lineLower.includes('dob') || lineLower.includes('birth') || lineLower.includes('जन्म') || lineLower.includes('year of')) {
      if (!dob) dob = extractDate(lines[i]);
      if (!name && i > 0) {
        // The line directly above DOB is usually the name
        const possibleName = lines[i - 1];
        if (!possibleName.toLowerCase().includes('government') && !possibleName.toLowerCase().includes('india') && !possibleName.toLowerCase().includes('आधार')) {
          name = possibleName;
        }
      }
    }
  }
  
  if (!dob) dob = extractDate(text);
  
  return {
    aadhaarNumber: text.match(patterns.aadhaarNum)?.[0]?.replace(/\s/g, ' ') || null,
    name: name,
    dob: dob,
    gender: text.match(/\b(male|female|पुरुष|महिला)\b/i)?.[0] || null,
    address: findNearLabel(text, ['address', 'पता', 'addr', 's/o', 'd/o', 'w/o', 'c/o'], 4),
  };
}

export function extractPAN(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  
  let name = findNearLabel(text, ['name', 'नाम'], 2, ['father', 'पिता']);
  let fatherName = findNearLabel(text, ["father's name", 'father name', 'पिता का नाम', 'fathers name']);
  
  // Clean up 'name' if it accidentally grabbed Father's name
  if (name && name.toLowerCase().includes('father')) {
    name = null;
  }

  // Structural fallback for Name
  if (!name || name.toLowerCase() === 'name' || name.toLowerCase() === 'नाम') {
    let fIndex = lines.findIndex(l => l.toLowerCase().includes('father') || l.toLowerCase().includes('पिता'));
    
    if (fIndex > 0) {
      let prevLine = lines[fIndex - 1];
      let prevLower = prevLine.toLowerCase();
      
      if (prevLower.includes('name') || prevLower.includes('नाम')) {
        let nVal = prevLine.replace(/name/i, '').replace(/नाम/i, '').replace(/^[\s:-]+/, '').trim();
        if (nVal.length >= 3) {
          name = nVal;
        } else if (fIndex + 1 < lines.length) {
          // It was just the label, the actual name is probably below Father's Name or we can just grab next line if layout is tabular
          name = lines[fIndex + 1];
        }
      } else if (!prevLower.includes('govt') && !prevLower.includes('india') && !prevLower.includes('department') && !prevLower.includes('tax')) {
        name = prevLine;
      }
    } else if (fIndex === 0 && lines.length > 1) {
      // e.g. "Name Father's Name" on the same line
      name = lines[1];
    }
    
    // Final generic fallback
    if (!name || name.toLowerCase().includes('father')) {
      const searchLimit = fIndex > -1 ? fIndex : lines.length;
      for (let i = 0; i < searchLimit; i++) {
        const l = lines[i];
        const lower = l.toLowerCase();
        if (!lower.includes('govt') && !lower.includes('india') && !lower.includes('tax') && 
            !lower.includes('department') && !lower.includes('name') && !lower.includes('नाम') && 
            !lower.includes('father') && !lower.includes('income') && !lower.includes('pan')) {
          name = l;
          break;
        }
      }
    }
  }

  return {
    panNumber: text.match(patterns.panNum)?.[0] || null,
    name: name,
    fatherName: fatherName,
    dob: findNearLabel(text, ['date of birth', 'dob', 'जन्म तिथि']) ? extractDate(findNearLabel(text, ['date of birth', 'dob', 'जन्म तिथि'])) : extractDate(text),
  };
}

function formatMRZDate(yymmdd) {
  if (!yymmdd || yymmdd.length !== 6) return null;
  const yy = parseInt(yymmdd.slice(0,2));
  const mm = yymmdd.slice(2,4);
  const dd = yymmdd.slice(4,6);
  const year = yy > 30 ? 1900 + yy : 2000 + yy;
  return `${year}-${mm}-${dd}`;
}

export function extractPassport(text) {
  const lines = text.split('\n');
  const mrzLines = lines.filter(l => /^[A-Z0-9<]{30,}$/.test(l.trim()));
  
  let passportNum = null, dob = null, expiry = null, surname = null, givenName = null;

  if (mrzLines.length >= 2) {
    const mrz1 = mrzLines[0];
    const namePart = mrz1.slice(5).replace(/</g, ' ').trim();
    const nameParts = namePart.split('  ');
    surname = nameParts[0]?.trim() || null;
    givenName = nameParts[1]?.trim() || null;

    const mrz2 = mrzLines[1];
    passportNum = mrz2.slice(0, 9).replace(/</g, '').trim();
    const dobRaw = mrz2.slice(13, 19);
    const expRaw = mrz2.slice(21, 27);
    dob = formatMRZDate(dobRaw);
    expiry = formatMRZDate(expRaw);
  }

  return {
    passportNumber: passportNum || text.match(patterns.passportNum)?.[0] || null,
    surname: surname || findNearLabel(text, ['surname']),
    givenName: givenName || findNearLabel(text, ['given name']),
    dob: dob || extractDate(findNearLabel(text, ['date of birth', 'dob']) || '') || extractDate(text),
    expiryDate: expiry || extractDate(findNearLabel(text, ['date of expiry', 'expiry', 'valid till']) || ''),
    placeOfBirth: findNearLabel(text, ['place of birth']),
    nationality: findNearLabel(text, ['nationality']),
  };
}

export function extractVoterId(text) {
  return {
    epicNumber: text.match(patterns.voterNum)?.[0] || null,
    name: findNearLabel(text, ['name', 'नाम', 'elector'], 2, ['father', 'husband', 'पिता', 'पति']),
    fatherName: findNearLabel(text, ["father's name", "husband's name", 'पिता', 'पति']),
    dob: extractDate(findNearLabel(text, ['dob', 'date of birth', 'age', 'जन्म']) || '') || extractDate(text),
    address: findNearLabel(text, ['address', 'पता'], 4),
  };
}

export function extractDrivingLicence(text) {
  return {
    dlNumber: text.match(patterns.dlNum)?.[0]?.replace(/\s/g, '-') || null,
    name: findNearLabel(text, ['name', 'नाम']),
    dob: extractDate(findNearLabel(text, ['dob', 'date of birth', 'जन्म']) || '') || extractDate(text),
    expiryDate: extractDate(findNearLabel(text, ['valid till', 'validity', 'expiry', 'valid upto']) || ''),
    issueDate: extractDate(findNearLabel(text, ['issue date', 'date of issue']) || ''),
    vehicleClass: findNearLabel(text, ['class of vehicle', 'vehicle class', 'cov']),
  };
}

export function extractRationCard(text) {
  return {
    rationNumber: findNearLabel(text, ['card no', 'ration card', 'no.', 'number']),
    headOfFamily: findNearLabel(text, ['head', 'name', 'नाम']),
    cardType: text.match(/\b(APL|BPL|AAY|PHH|NPHH)\b/)?.[0] || null,
  };
}

export function extractVehicleRC(text) {
  return {
    registrationNumber: text.match(patterns.vehicleNum)?.[0] || null,
    ownerName: findNearLabel(text, ['owner name', 'name of owner', 'owner']),
    expiryDate: extractDate(findNearLabel(text, ['valid upto', 'valid till', 'expiry', 'registration valid']) || ''),
    vehicleClass: findNearLabel(text, ['vehicle class', 'class of vehicle']),
    fuelType: findNearLabel(text, ['fuel', 'fuel type']),
    engineNumber: findNearLabel(text, ['engine no', 'engine number']),
    chassisNumber: findNearLabel(text, ['chassis no', 'chassis number']),
  };
}

export function extractPollution(text) {
  return {
    certificateNumber: findNearLabel(text, ['cert no', 'certificate no', 'pucc no']),
    vehicleNumber: text.match(patterns.vehicleNum)?.[0] || null,
    expiryDate: extractDate(findNearLabel(text, ['valid upto', 'valid till', 'expiry']) || '') || extractDate(text),
    testDate: extractDate(findNearLabel(text, ['test date', 'date of test', 'issued on']) || ''),
  };
}

export function extractInsurance(text) {
  return {
    policyNumber: findNearLabel(text, ['policy no', 'policy number', 'policy no.']),
    insuredName: findNearLabel(text, ['name of insured', 'insured name', 'insured', 'policyholder']),
    expiryDate: extractDate(findNearLabel(text, ['expiry date', 'valid till', 'policy expiry', 'date of expiry']) || ''),
    startDate: extractDate(findNearLabel(text, ['start date', 'commencement', 'from date', 'policy start']) || ''),
    sumInsured: findNearLabel(text, ['sum insured', 'insured amount', 'coverage']),
    companyName: findNearLabel(text, ['insurance', 'insurer'], 0),
  };
}

export function extractSchoolCert(text) {
  return {
    studentName: findNearLabel(text, ['name', 'student name', 'this is to certify']),
    rollNumber: findNearLabel(text, ['roll no', 'roll number', 'registration no', 'reg no']),
    institutionName: text.split('\n')[0]?.trim() || null,
    course: findNearLabel(text, ['course', 'class', 'programme', 'stream']),
    yearOfPassing: findNearLabel(text, ['year', 'passing year', 'examination']),
  };
}

export function extractMedical(text) {
  return {
    patientName: findNearLabel(text, ['patient name', 'name', 'patient']),
    doctorName: findNearLabel(text, ['dr.', 'doctor', 'physician', 'consultant']),
    hospitalName: text.split('\n')[0]?.trim() || null,
    date: extractDate(text),
    diagnosis: findNearLabel(text, ['diagnosis', 'condition', 'findings']),
  };
}

export function extractGeneric(text) {
  const dates = [...text.matchAll(patterns.date)].map(m => formatDateToISO(m[0]));
  const numbers = text.match(/\b[A-Z0-9]{8,20}\b/g) || [];
  return {
    detectedDates: dates,
    detectedNumbers: numbers,
    firstLine: text.split('\n')[0]?.trim() || null,
  };
}
