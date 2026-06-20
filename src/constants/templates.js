export const DOCUMENT_TEMPLATES = {
  'Aadhaar': {
    hasExpiry: false,
    fields: [
      { id: 'aadhaarNumber', label: 'Aadhaar Number', type: 'numeric' },
      { id: 'dob', label: 'Date of Birth', type: 'date' },
      { id: 'address', label: 'Address', type: 'default' }
    ]
  },
  'PAN': {
    hasExpiry: false,
    fields: [
      { id: 'panNumber', label: 'PAN Number', type: 'default' },
      { id: 'fatherName', label: 'Father\'s Name', type: 'default' }
    ]
  },
  'Voter ID': {
    hasExpiry: false,
    fields: [
      { id: 'epicNumber', label: 'EPIC Number', type: 'default' },
      { id: 'assembly', label: 'Assembly Constituency', type: 'default' }
    ]
  },
  'Passport': {
    hasExpiry: true,
    fields: [
      { id: 'passportNumber', label: 'Passport Number', type: 'default' },
      { id: 'nationality', label: 'Nationality', type: 'default' }
    ]
  },
  'Driving Licence': {
    hasExpiry: true,
    fields: [
      { id: 'dlNumber', label: 'DL Number', type: 'default' },
      { id: 'rto', label: 'RTO Office', type: 'default' }
    ]
  },
  'Ration Card': {
    hasExpiry: false,
    fields: [
      { id: 'rationNumber', label: 'Ration Card Number', type: 'default' },
      { id: 'headOfFamily', label: 'Head of Family', type: 'default' }
    ]
  },
  'Property': {
    hasExpiry: false,
    fields: [
      { id: 'propertyName', label: 'Property/Survey Name', type: 'default' },
      { id: 'registrationNo', label: 'Registration No', type: 'default' }
    ]
  },
  'Electricity Bill': {
    hasExpiry: false,
    fields: [
      { id: 'consumerNumber', label: 'Consumer Number', type: 'default' },
      { id: 'provider', label: 'Provider Board', type: 'default' }
    ]
  },
  'Vehicle RC': {
    hasExpiry: true,
    fields: [
      { id: 'vehicleNumber', label: 'Vehicle Number', type: 'default' },
      { id: 'chassisNumber', label: 'Chassis Number', type: 'default' }
    ]
  },
  'Pollution Certificate': {
    hasExpiry: true,
    fields: [
      { id: 'certificateNumber', label: 'PUC Number', type: 'default' },
      { id: 'vehicleNumber', label: 'Vehicle Number', type: 'default' }
    ]
  },
  'Insurance': {
    hasExpiry: true,
    fields: [
      { id: 'policyNumber', label: 'Policy Number', type: 'default' },
      { id: 'provider', label: 'Insurance Provider', type: 'default' }
    ]
  },
  'School/College Certificate': {
    hasExpiry: false,
    fields: [
      { id: 'rollNumber', label: 'Roll Number / ID', type: 'default' },
      { id: 'board', label: 'Board / University', type: 'default' }
    ]
  },
  'Medical Record': {
    hasExpiry: false,
    fields: [
      { id: 'patientId', label: 'Patient ID', type: 'default' },
      { id: 'hospital', label: 'Hospital/Clinic', type: 'default' }
    ]
  },
  'Other': {
    hasExpiry: true,
    fields: []
  }
};

export const CATEGORIES = Object.keys(DOCUMENT_TEMPLATES);

export const getCategoryTransKey = (cat) => {
  const map = {
    'Aadhaar': 'aadhaar',
    'PAN': 'pan',
    'Passport': 'passport',
    'Voter ID': 'voterId',
    'Driving Licence': 'drivingLicence',
    'Ration Card': 'rationCard',
    'Property': 'propertyPapers',
    'Electricity Bill': 'electricityBill',
    'Vehicle RC': 'vehicleRc',
    'Pollution Certificate': 'pollutionCert',
    'Insurance': 'insurance',
    'School/College Certificate': 'schoolCert',
    'Medical Record': 'medicalRecord',
    'Other': 'other'
  };
  return map[cat] || cat.replace(/[^a-zA-Z]/g, '').toLowerCase();
};
