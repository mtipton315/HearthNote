import { Platform } from "react-native";

// Hearth Color Palette - Light, neutral, calm, paper-like
const HearthColors = {
  // Backgrounds
  background: "#F6F4EF",      // Light neutral background
  cardBackground: "#EEEAE3",  // Card color (slightly darker)
  inputBackground: "#FFFFFF", // White for input fields
  photoPlaceholder: "#E5E2DC", // Photo container background
  
  // Text colors
  primaryText: "#2C2A27",     // Deep warm charcoal
  secondaryText: "#8E8A83",   // Muted warm gray
  
  // Accent
  sageGreen: "#AEBDAF",       // Muted sage green
  
  // Legacy colors for compatibility
  warmCream: "#F6F4EF",
  softCharcoal: "#2C2A27",
  mutedClay: "#8E8A83",
  quietMoss: "#4F6B5A",
  fadedSage: "#A9B8AE",
  white: "#FFFFFF",
};

export const Colors = {
  light: {
    text: HearthColors.primaryText,
    textSecondary: HearthColors.secondaryText,
    buttonText: HearthColors.primaryText,
    tabIconDefault: HearthColors.secondaryText,
    tabIconSelected: HearthColors.sageGreen,
    link: HearthColors.sageGreen,
    accent: HearthColors.sageGreen,
    accentSecondary: HearthColors.sageGreen,
    backgroundRoot: HearthColors.background,
    backgroundDefault: HearthColors.background,
    backgroundSecondary: HearthColors.cardBackground,
    backgroundTertiary: "#E4DED7",
    divider: "#D8D3CC",
    card: HearthColors.cardBackground,
    cardBorder: "#E4DED7",
    inputBackground: HearthColors.inputBackground,
    photoPlaceholder: HearthColors.photoPlaceholder,
  },
  dark: {
    text: HearthColors.warmCream,
    textSecondary: HearthColors.fadedSage,
    buttonText: HearthColors.warmCream,
    tabIconDefault: HearthColors.fadedSage,
    tabIconSelected: HearthColors.fadedSage,
    link: HearthColors.fadedSage,
    accent: HearthColors.fadedSage,
    accentSecondary: HearthColors.quietMoss,
    backgroundRoot: "#1A1917",
    backgroundDefault: "#242220",
    backgroundSecondary: "#2E2B28",
    backgroundTertiary: "#3A3633",
    divider: "#3A3633",
    card: "#242220",
    cardBorder: "#3A3633",
    inputBackground: "#2E2B28",
    photoPlaceholder: "#2E2B28",
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 40,
  "5xl": 48,
  inputHeight: 48,
  buttonHeight: 52,
};

export const BorderRadius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 22,
  xl: 30,
  "2xl": 40,
  "3xl": 50,
  full: 9999,
};

export const Typography = {
  h1: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: "500" as const,
  },
  h2: {
    fontSize: 28,
    lineHeight: 36,
    fontWeight: "500" as const,
  },
  h3: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: "500" as const,
  },
  h4: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: "500" as const,
  },
  body: {
    fontSize: 16,
    lineHeight: 26,
    fontWeight: "400" as const,
  },
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: "400" as const,
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: "400" as const,
  },
  link: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: "500" as const,
  },
};

export const Fonts = {
  serif: {
    regular: "Fraunces_400Regular",
    medium: "Fraunces_500Medium",
  },
  sans: {
    regular: "Inter_400Regular",
    medium: "Inter_500Medium",
  },
};

export const Shadows = {
  subtle: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  card: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
};
