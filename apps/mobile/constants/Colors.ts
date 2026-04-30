import { colors } from "@dealflow/ui";

/** Navigation / theme — same palette as web (`packages/ui`). */
export default {
  light: {
    text: colors.ink,
    background: colors.background,
    tint: colors.accent,
    tabIconDefault: colors.muted,
    tabIconSelected: colors.accent,
  },
  dark: {
    text: colors.background,
    background: colors.ink,
    tint: colors.accent,
    tabIconDefault: colors.muted,
    tabIconSelected: colors.accent,
  },
};
