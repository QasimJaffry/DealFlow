/** Dealflow AI design tokens — single source for web (`globals.css`) and mobile. Flat neutrals + teal accent. */
export const colors = {
  background: "#F4F4F5",
  surface: "#FFFFFF",
  ink: "#18181B",
  muted: "#71717A",
  accent: "#0F766E",
  accentSoft: "#E0F2F1",
  supportBlue: "#2563EB",
  border: "#E4E4E7",
  success: "#16A34A",
  warning: "#D97706",
  danger: "#DC2626",
} as const;

export type ColorName = keyof typeof colors;
