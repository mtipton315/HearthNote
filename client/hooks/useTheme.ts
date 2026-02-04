import { Colors } from "@/constants/theme";

export function useTheme() {
  // Force light theme - the app should always be light, calm, paper-like
  // NOT dark or black backgrounds
  const theme = Colors.light;

  return {
    theme,
    isDark: false,
  };
}
