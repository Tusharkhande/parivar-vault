/**
 * Defines the default document recommendations for each family member relationship.
 * Mapped to the specific document template categories available in the app.
 * Note: 'Health Insurance' and 'Life Insurance' requested in the specification 
 * are mapped to the existing 'Insurance' category to preserve compatibility 
 * without modifying the core document templates.
 */
export const RELATION_RECOMMENDATIONS = {
  Self: ['Aadhaar', 'PAN', 'Passport', 'Driving Licence', 'Medical Record', 'Insurance', 'Property'],
  Spouse: ['Aadhaar', 'PAN', 'Passport', 'Driving Licence', 'Medical Record', 'Insurance'],
  Child: ['Aadhaar', 'School/College Certificate', 'Medical Record', 'Passport'],
  Papa: ['Aadhaar', 'PAN', 'Passport', 'Driving Licence', 'Medical Record', 'Insurance', 'Property'],
  Maa: ['Aadhaar', 'PAN', 'Passport', 'Driving Licence', 'Medical Record', 'Insurance'],
  Bhai: ['Aadhaar', 'PAN', 'Passport', 'Driving Licence', 'Medical Record'],
  Behen: ['Aadhaar', 'PAN', 'Passport', 'Driving Licence', 'Medical Record'],
  Dada: ['Aadhaar', 'Medical Record', 'Insurance'],
  Dadi: ['Aadhaar', 'Medical Record', 'Insurance'],
  Nana: ['Aadhaar', 'Medical Record', 'Insurance'],
  Nani: ['Aadhaar', 'Medical Record', 'Insurance'],
  Other: ['Aadhaar', 'Medical Record']
};

/**
 * Returns the default recommended document categories for a given relationship.
 * Falls back to 'Other' if the relationship is not found.
 */
export const getDefaultRecommendations = (relation) => {
  if (!relation) return RELATION_RECOMMENDATIONS.Other;
  return RELATION_RECOMMENDATIONS[relation] || RELATION_RECOMMENDATIONS.Other;
};
