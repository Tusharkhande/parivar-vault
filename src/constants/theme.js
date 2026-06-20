// ParivarVault Design System
// Inspired by Indian flag colors — Deep Indigo + Saffron

export const COLORS = {
  // Primary palette
  indigo: '#3730A3',
  indigoLight: '#4F46E5',
  indigoDark: '#312E81',
  indigoSoft: '#E0E7FF',
  
  // Accent
  saffron: '#F97316',
  saffronLight: '#FB923C',
  saffronDark: '#EA580C',
  saffronSoft: '#FFF7ED',

  // Neutrals
  white: '#FFFFFF',
  bg: '#F8FAFC',
  card: '#FFFFFF',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  
  // Text
  textPrimary: '#1E293B',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  textWhite: '#FFFFFF',

  // Status
  success: '#10B981',
  successSoft: '#D1FAE5',
  error: '#EF4444',
  errorSoft: '#FEE2E2',
  warning: '#F59E0B',
  warningSoft: '#FEF3C7',
};

export const GRADIENTS = {
  indigo: ['#4F46E5', '#3730A3'],
  indigoPurple: ['#4F46E5', '#7C3AED'],
  saffron: ['#FB923C', '#F97316'],
  emergency: ['#EF4444', '#DC2626'],
  card: ['#FFFFFF', '#F8FAFC'],
};

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 6,
  },
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  full: 999,
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const FONT = {
  regular: { fontWeight: '400' },
  medium: { fontWeight: '500' },
  semibold: { fontWeight: '600' },
  bold: { fontWeight: '700' },
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    xxxl: 32,
  },
};

// Category colors for document types
export const CATEGORY_COLORS = {
  'Aadhaar': '#4F46E5',
  'PAN': '#0891B2',
  'Passport': '#7C3AED',
  'Voter ID': '#2563EB',
  'Driving Licence': '#059669',
  'Ration Card': '#D97706',
  'Property Papers': '#DC2626',
  'Electricity Bill': '#F59E0B',
  'Vehicle RC': '#0D9488',
  'Pollution Certificate': '#84CC16',
  'Insurance Policy': '#6366F1',
  'School/College Certificate': '#8B5CF6',
  'Medical Record': '#EC4899',
  'Other': '#64748B',
};

// Relation pill colorsl
export const RELATION_COLORS = {
  'Self': '#0EA5E9',
  'Spouse': '#F43F5E',
  'Child': '#14B8A6',
  'Papa': '#4F46E5',
  'Maa': '#EC4899',
  'Bhai': '#0891B2',
  'Behen': '#8B5CF6',
  'Dada': '#D97706',
  'Dadi': '#F59E0B',
  'Nana': '#059669',
  'Nani': '#10B981',
  'Other': '#64748B',
};
