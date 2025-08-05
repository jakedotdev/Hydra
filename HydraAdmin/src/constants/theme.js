import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

export const COLORS = {
  // Primary Colors
  primary: '#4CAF50',      // Main green color
  success: '#4CAF50',      // Success green
  warning: '#FFC107',      // Warning yellow
  error: '#F44336',        // Error red
  info: '#2196F3',         // Info blue

  // Background Colors
  background: '#F5F5F5',   // Main background
  white: '#FFFFFF',        // White
  black: '#000000',        // Black

  // Text Colors
  textPrimary: '#212121',  // Primary text
  textSecondary: '#757575', // Secondary text
  textTertiary: '#9E9E9E', // Tertiary text

  // Status Colors
  active: '#4CAF50',       // Active status
  inactive: '#9E9E9E',     // Inactive status
  pending: '#FFC107',      // Pending status
  blocked: '#F44336',      // Blocked status

  // UI Colors
  border: '#E0E0E0',       // Border color
  divider: '#EEEEEE',      // Divider color
  overlay: 'rgba(0, 0, 0, 0.5)', // Overlay color
  card: '#FFFFFF',         // Card background
  input: '#F5F5F5',        // Input background

  // Admin Specific Colors
  adminPrimary: '#2E7D32', // Green shade for admin theme
  adminSecondary: '#2196F3', // Admin secondary blue
  adminAccent: '#64B5F6',  // Admin accent blue
  adminSuccess: '#43A047', // Admin success green
  adminWarning: '#FFA000', // Admin warning orange
  adminError: '#D32F2F',   // Admin error red
  adminInfo: '#1E88E5',    // Admin info blue

  // additional colors
  transparent: 'transparent',
  lightGray: '#E0E0E0',
  lightBackground: '#FAFAFA',
};

export const SIZES = {
  // Global sizes
  base: 8,
  small: 12,
  font: 14,
  medium: 16,
  large: 18,
  extraLarge: 24,

  // Font sizes
  h1: 30,
  h2: 24,
  h3: 20,
  h4: 18,
  h5: 16,
  body1: 16,
  body2: 14,
  body3: 12,
  body4: 10,
  body5: 8,

  // App dimensions
  width,
  height,

  // Spacing
  padding: 15,
  paddingSmall: 10,
  paddingMedium: 16,
  paddingLarge: 20,
  margin: 15,
  marginSmall: 10,
  marginMedium: 16,
  marginLarge: 20,
  radius: 12,
  radiusSmall: 8,
  radiusLarge: 16,

  // new sizes
  largeTitle: 40,
  body1: 30,
  body2: 22,
  body3: 16,
  body4: 14,
};

export const FONTS = {
  h1: { fontFamily: 'System', fontSize: SIZES.h1, lineHeight: 36 },
  h2: { fontFamily: 'System', fontSize: SIZES.h2, lineHeight: 30 },
  h3: { fontFamily: 'System', fontSize: SIZES.h3, lineHeight: 24 },
  h4: { fontFamily: 'System', fontSize: SIZES.h4, lineHeight: 22 },
  h5: { fontFamily: 'System', fontSize: SIZES.h5, lineHeight: 20 },
  body1: { fontFamily: 'System', fontSize: SIZES.body1, lineHeight: 24 },
  body2: { fontFamily: 'System', fontSize: SIZES.body2, lineHeight: 22 },
  body3: { fontFamily: 'System', fontSize: SIZES.body3, lineHeight: 20 },
  body4: { fontFamily: 'System', fontSize: SIZES.body4, lineHeight: 18 },
  body5: { fontFamily: 'System', fontSize: SIZES.body5, lineHeight: 16 },
  caption: { fontFamily: 'System', fontSize: SIZES.body4, lineHeight: 18 },
};

// Existing shadows remain
export const SHADOWS = {
  small: {
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 2,
  },
  medium: {
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.30,
    shadowRadius: 4.65,
    elevation: 4,
  },
  large: {
    shadowColor: COLORS.black,
    shadowOffset: {
      width: 0,
      height: 6,
    },
    shadowOpacity: 0.37,
    shadowRadius: 7.49,
    elevation: 6,
  },
};

export const ADMIN_ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  MODERATOR: 'moderator',
};

export const USER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  BLOCKED: 'blocked',
  PENDING: 'pending',
};

export const ANIMATIONS = {
  fast: 150,
  normal: 250,
  slow: 350,
  easeInOut: 'ease-in-out',
  easeIn: 'ease-in',
  easeOut: 'ease-out',
  spring: {
    damping: 15,
    stiffness: 150,
  },
  springFast: {
    damping: 20,
    stiffness: 200,
  },
  springSlow: {
    damping: 10,
    stiffness: 100,
  },
};

export const LAYOUT = {
  screenPadding: 16,
  screenPaddingHorizontal: 20,
  screenPaddingVertical: 16,
  cardMinHeight: 120,
  cardMaxWidth: 400,
  headerHeight: 56,
  tabBarHeight: 60,
  buttonHeight: 48,
  buttonHeightSmall: 36,
  buttonHeightLarge: 56,
};

export const POT_STATUS = {
  AVAILABLE: 'available',
  ASSIGNED: 'assigned',
  MAINTENANCE: 'maintenance',
  OFFLINE: 'offline',
};

export default { COLORS, SIZES, FONTS, SHADOWS, ANIMATIONS, LAYOUT, ADMIN_ROLES, USER_STATUS, POT_STATUS }; 