/**
 * Raw colour values for the places NativeWind classes can't reach —
 * navigator options, ActivityIndicator, status bar, shadows.
 * Keep in sync with tailwind.config.js.
 */
export const colors = {
  brand: "#1B4332",
  brandDeep: "#0B2E22",
  brandMid: "#2D6A4F",
  brandSoft: "#3A8462",
  brandTint: "#74A98F",

  canvas: "#F5F7F6",
  card: "#FFFFFF",
  header: "#DEF1E4",
  mint: "#DCF0E2",
  bar: "#2F5D4A",

  ink: "#12211B",
  // WCAG AA 4.5:1 body-text contrast on both canvas and card
  inkMuted: "#5D776B",
  // icons/placeholder only — WCAG 3:1 non-text contrast, not body text
  inkFaint: "#7F938A",
  inkOnDark: "#EAF5EE",

  line: "#E2EAE6",
  lineStrong: "#C9D9D2",

  flagBg: "#FCEAD6",
  flagFg: "#BF400C",

  severityHigh: "#B42318",
  severityMedium: "#BF400C",
  severityLow: "#087443",
  danger: "#C0392B",
} as const;

/** Soft elevation used on every card so the UI reads as layered, not flat. */
export const cardShadow = {
  shadowColor: "#0B2E22",
  shadowOpacity: 0.06,
  shadowRadius: 12,
  shadowOffset: { width: 0, height: 4 },
  elevation: 2,
} as const;

export const barShadow = {
  shadowColor: "#0B2E22",
  shadowOpacity: 0.12,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: -4 },
  elevation: 12,
} as const;
