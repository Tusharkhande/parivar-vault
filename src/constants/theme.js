// ParivarVault Design System
// Inspired by Indian flag colors — Deep Indigo + Saffron

export const COLORS = {
  // PRIMARY PALETTE (from logo)
  primary: '#1A3A6B',          // Deep navy blue (Vault)
  primaryDark: '#0F2547',      // Darker navy for pressed states
  primaryLight: '#2554A0',     // Medium blue (lock/shield border)
  primaryLighter: '#EEF2FF',   // Very light blue tint (backgrounds)

  accent: '#F97316',           // Saffron orange (Parivar)
  accentDark: '#EA6C00',       // Darker orange for pressed states
  accentLight: '#FFF7ED',      // Light orange tint (backgrounds)

  // COMPATIBILITY (mapping old colors to new so things don't break immediately)
  indigo: '#1A3A6B',
  indigoLight: '#2554A0',
  indigoDark: '#0F2547',
  indigoSoft: '#EEF2FF',
  saffron: '#F97316',
  saffronLight: '#FB923C',
  saffronDark: '#EA6C00',
  saffronSoft: '#FFF7ED',

  // STATUS COLORS
  success: '#16A34A',
  successSoft: '#DCFCE7',
  successLight: '#F0FDF4',
  successBorder: '#BBF7D0',
  successDark: '#166534',
  successText: '#15803D',
  warning: '#F97316',          
  warningSoft: '#FEF3C7',
  warningLight: '#FFF7ED',
  warningBorder: '#FDE68A',
  warningDark: '#D97706',
  warningText: '#B45309',
  error: '#DC2626',
  errorSoft: '#FEE2E2',
  errorLight: '#FEF2F2',
  errorBorder: '#FCA5A5',
  errorDark: '#991B1B',
  errorText: '#B91C1C',
  info: '#2554A0',
  infoSoft: '#E0F2FE',
  infoLight: '#EEF2FF',
  infoBorder: '#BAE6FD',
  infoDark: '#0369A1',
  infoText: '#0284C7',

  // NEUTRALS
  white: '#FFFFFF',
  black: '#000000',
  gray50: '#F9FAFB',
  gray100: '#F3F4F6',
  gray200: '#E5E7EB',
  gray300: '#D1D5DB',
  gray400: '#9CA3AF',
  gray500: '#6B7280',
  gray600: '#4B5563',
  gray700: '#374151',
  gray800: '#1F2937',
  gray900: '#111827',

  // SEMANTIC
  bg: '#F8FAFC',               // Slate 50
  background: '#F8FAFC',       
  card: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceVariant: '#F1F5F9',   // Slate 100
  border: '#E2E8F0',           // Slate 200
  borderLight: '#F1F5F9',
  borderMedium: '#CBD5E1',     // Slate 300
  textPrimary: '#0F172A',      // Slate 900
  textSecondary: '#64748B',    // Slate 500
  textMuted: '#94A3B8',        // Slate 400
  textLight: '#94A3B8',
  textWhite: '#FFFFFF',
  disabled: '#9CA3AF',
  disabledDark: '#6B7280',
  overlay: '#000000',
};

export const GRADIENTS = {
  // New Gradients
  primary: ['#1A3A6B', '#2554A0'],   // Blue gradient (headers)
  disabled: ['#94A3B8', '#64748B'],  // Slate disabled button gradient
  accent: ['#F97316', '#EA6C00'],     // Orange gradient (FAB, CTA)
  hero: ['#0F2547', '#1A3A6B', '#2554A0'], // Deep hero gradient
  header: ['#1A3A6B', '#2554A0'],
  headerDeep: ['#0F2547', '#1A3A6B'],
  fab: ['#F97316', '#EA6C00'],
  emergency: ['#DC2626', '#B91C1C'],
  pin: ['#0F2547', '#1A3A6B', '#2554A0'],
  onboarding1: ['#EEF2FF', '#DBEAFE'],
  onboarding2: ['#FFF7ED', '#FFEDD5'],
  onboarding3: ['#F0FDF4', '#DCFCE7'],
  
  // Backwards compat
  indigo: ['#2563EB', '#1D4ED8'],
  indigoPurple: ['#2563EB', '#1D4ED8'],
  saffron: ['#F97316', '#EA6C00'],
  card: ['#FFFFFF', '#F8FAFC'],
};

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.02,
    shadowRadius: 2,
    elevation: 0,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
};

export const RADIUS = {
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  xxl: 20,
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

// New minimalist constants
export const RADIUS_CLEAN = {
  large: 16,
  medium: 12,
  small: 10,
  pill: 999,
};

export const SPACING_CLEAN = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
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

export const SELECTION = {
  checkboxSize: 22,
  checkboxOffset: 8,
  overlayOpacity: 0.08,
  overlayColor: '#F97316',
  borderColor: '#F97316',
  borderWidth: 1.5,
};

// Category colors for document types
export const CATEGORY_COLORS = {
  'Aadhaar': '#1A3A6B',
  'PAN': '#F97316',
  'Passport': '#0369A1',
  'Voter ID': '#7C3AED',
  'Driving Licence': '#059669',
  'Ration Card': '#B45309',
  'Property Papers': '#DC2626',
  'Electricity Bill': '#D97706',
  'Vehicle RC': '#0891B2',
  'Pollution Certificate': '#65A30D',
  'Insurance Policy': '#2554A0',
  'School/College Certificate': '#9333EA',
  'Medical Record': '#E11D48',
  'Other': '#6B7280',
};

// Relation pill colors
export const RELATION_COLORS = {
  'Self': '#0369A1',
  'Spouse': '#E11D48',
  'Child': '#059669',
  'Papa': '#1A3A6B',
  'Maa': '#E11D48',
  'Bhai': '#0891B2',
  'Behen': '#9333EA',
  'Dada': '#D97706',
  'Dadi': '#F97316',
  'Nana': '#059669',
  'Nani': '#16A34A',
  'Other': '#6B7280',
};
