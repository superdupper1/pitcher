import { createTheme, type Theme } from "@mui/material/styles";
import {
  Hct,
  argbFromHex,
  hexFromArgb,
  SchemeContent,
  SchemeExpressive,
  SchemeFidelity,
  SchemeFruitSalad,
  SchemeMonochrome,
  SchemeNeutral,
  SchemeRainbow,
  SchemeTonalSpot,
  SchemeVibrant,
  type DynamicScheme,
} from "@material/material-color-utilities";

export type ColorStyle =
  | "monochrome"
  | "neutral"
  | "tonalSpot"
  | "vibrant"
  | "expressive"
  | "content"
  | "fidelity"
  | "rainbow"
  | "fruitSalad";

export const COLOR_STYLES: { id: ColorStyle; label: string }[] = [
  { id: "tonalSpot", label: "Gully Tonal" },
  { id: "vibrant", label: "Vibrant" },
  { id: "content", label: "Content" },
  { id: "expressive", label: "Expressive" },
  { id: "neutral", label: "Neutral" },
  { id: "monochrome", label: "Monochrome" },
  { id: "fidelity", label: "Fidelity" },
  { id: "rainbow", label: "Rainbow" },
  { id: "fruitSalad", label: "Fruit Salad" },
];

export const SEEDS = ["#097A0A", "#1E88E5", "#E53935", "#F59E0B", "#A855F7", "#14B8A6", "#EC4899", "#84CC16"];

export type CardStyle = "gully" | "filled" | "glass" | "outlined" | "gradient" | "elevated";
export type CardAnim = "rise" | "pop" | "slide" | "float" | "none";
export type NavStyle = "docked" | "floating" | "glass" | "minimal";
export type ThemeMode = "dark" | "system" | "light";
export type ThemePreset = "gully" | "oled" | "emerald" | "crimson" | "light";

export interface ThemeSettings {
  themePreset: ThemePreset;
  themeMode: ThemeMode;
  justBlack: boolean;
  colorStyle: ColorStyle;
  seed: string;
  corners: number;
  roundFab: boolean;
  blur: boolean;
  blurStrength: number;
  cardStyle: CardStyle;
  cardAnim: CardAnim;
  navStyle: NavStyle;
  navLabels: "always" | "selected";
}

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  themePreset: "gully",
  themeMode: "dark",
  justBlack: false,
  colorStyle: "tonalSpot",
  seed: "#097A0A",
  corners: 3,
  roundFab: true,
  blur: false,
  blurStrength: 6,
  cardStyle: "gully",
  cardAnim: "rise",
  navStyle: "docked",
  navLabels: "always",
};

const SCHEMES: Record<ColorStyle, new (h: Hct, dark: boolean, contrast: number) => DynamicScheme> = {
  monochrome: SchemeMonochrome,
  neutral: SchemeNeutral,
  tonalSpot: SchemeTonalSpot,
  vibrant: SchemeVibrant,
  expressive: SchemeExpressive,
  content: SchemeContent,
  fidelity: SchemeFidelity,
  rainbow: SchemeRainbow,
  fruitSalad: SchemeFruitSalad,
};

const RADII = [6, 12, 18, 22, 28];
export const CORNER_LABELS = ["Sharp", "Compact", "Balanced", "Gully Round", "Extra Round"];

export function makeScheme(style: ColorStyle, seed: string, dark: boolean) {
  const Ctor = SCHEMES[style];
  return new Ctor(Hct.fromInt(argbFromHex(seed)), dark, 0);
}

export function previewColors(style: ColorStyle, seed: string): [string, string, string] {
  const s = makeScheme(style, seed, true);
  return [hexFromArgb(s.primary), hexFromArgb(s.secondaryContainer), hexFromArgb(s.tertiaryContainer)];
}

export function isLightMode(st: ThemeSettings, sysDark: boolean): boolean {
  if (st.themePreset === "light") return true;
  if (st.themePreset !== "gully") return false;
  if (st.themeMode === "system") return !sysDark;
  return st.themeMode === "light";
}

export function buildVars(st: ThemeSettings, dark: boolean): Record<string, string> {
  const r = RADII[st.corners] ?? 22;
  const radiusSm = `${Math.max(6, Math.round(r * 0.55))}px`;
  const blur = st.blur ? `${st.blurStrength * 2}px` : "0px";

  // Gully Crix Signature Dark Palette — exact match to the 20 reference screenshots
  if (dark && st.themePreset === "gully") {
    const surface = st.justBlack ? "#000000" : "#010501";
    const scLow = st.justBlack ? "#030803" : "#060D06";
    const sc = st.justBlack ? "#0B120B" : "#0E150E";
    const scHigh = st.justBlack ? "#101811" : "#131C14";
    const scHighest = st.justBlack ? "#162116" : "#1B271C";
    const seed = st.seed || "#097A0A";
    const primary = seed === "#097A0A" ? "#097A0A" : seed;
    return {
      "--primary": primary,
      "--on-primary": "#F2FBF2",
      "--primary-container": "#0B3010",
      "--on-primary-container": "#9BF39C",
      "--green-bright": "#097A0A",
      "--green-soft": "#086909",
      "--ivory": "#DAD5BD",
      "--on-ivory": "#0E140E",
      "--secondary": "#9AA092",
      "--secondary-container": "#1A2417",
      "--on-secondary-container": "#D8D3BC",
      "--tertiary": "#F59E0B",
      "--on-tertiary": "#1A1000",
      "--tertiary-container": "#3A280A",
      "--on-tertiary-container": "#FCD34D",
      "--surface": surface,
      "--on-surface": "#DAD5BD",
      "--on-surface-variant": "#9AA092",
      "--sc-low": scLow,
      "--sc": sc,
      "--sc-high": scHigh,
      "--sc-highest": scHighest,
      "--outline": "#283A26",
      "--outline-variant": "rgba(218, 213, 189, 0.10)",
      "--gully-border": "rgba(218, 213, 189, 0.09)",
      "--error": "#A60706",
      "--error-container": "#3D1313",
      "--on-error-container": "#F0C4C2",
      "--live": "#A60706",
      "--blue": "#022EA6",
      "--purple": "#A855F7",
      "--good": "#097A0A",
      "--good-container": "#0B3010",
      "--bad": "#A60706",
      "--bad-container": "#3D1313",
      "--amber": "#F59E0B",
      "--gold": "#F5C542",
      "--radius": `${r}px`,
      "--radius-sm": radiusSm,
      "--blur": blur,
    };
  }

  if (dark && st.themePreset === "oled") {
    return {
      "--primary": "#22C44B",
      "--on-primary": "#041006",
      "--primary-container": "#0D2B16",
      "--on-primary-container": "#66E883",
      "--green-bright": "#5CE075",
      "--ivory": "#F2F6F3",
      "--on-ivory": "#070C08",
      "--secondary": "#93A598",
      "--secondary-container": "#111813",
      "--on-secondary-container": "#D9E4DC",
      "--tertiary": "#F59E0B",
      "--on-tertiary": "#1A1000",
      "--tertiary-container": "#2C1F08",
      "--on-tertiary-container": "#FCD34D",
      "--surface": "#000000",
      "--on-surface": "#F2F6F3",
      "--on-surface-variant": "#8FA196",
      "--sc-low": "#050805",
      "--sc": "#0A100C",
      "--sc-high": "#101713",
      "--sc-highest": "#17211A",
      "--outline": "#26352A",
      "--outline-variant": "rgba(255, 255, 255, 0.09)",
      "--gully-border": "rgba(255, 255, 255, 0.08)",
      "--error": "#EF4444",
      "--error-container": "#3B1515",
      "--on-error-container": "#FCA5A5",
      "--live": "#EF4444",
      "--blue": "#3B82F6",
      "--purple": "#C084FC",
      "--good": "#4ADE80",
      "--good-container": "#0F2E19",
      "--bad": "#EF4444",
      "--bad-container": "#351414",
      "--amber": "#F59E0B",
      "--gold": "#FACC15",
      "--radius": `${r}px`,
      "--radius-sm": radiusSm,
      "--blur": blur,
    };
  }

  if (dark && st.themePreset === "crimson") {
    return {
      "--primary": "#EF4444",
      "--on-primary": "#1A0404",
      "--primary-container": "#3D1212",
      "--on-primary-container": "#FCA5A5",
      "--green-bright": "#5CE075",
      "--ivory": "#F5EFEF",
      "--on-ivory": "#160A0A",
      "--secondary": "#B59C9C",
      "--secondary-container": "#261414",
      "--on-secondary-container": "#F3D8D8",
      "--tertiary": "#F59E0B",
      "--on-tertiary": "#1A1000",
      "--tertiary-container": "#3A280A",
      "--on-tertiary-container": "#FCD34D",
      "--surface": "#0C0606",
      "--on-surface": "#F5EFEF",
      "--on-surface-variant": "#B59C9C",
      "--sc-low": "#120A0A",
      "--sc": "#1A0E0E",
      "--sc-high": "#231414",
      "--sc-highest": "#2F1B1B",
      "--outline": "#452626",
      "--outline-variant": "rgba(255, 255, 255, 0.08)",
      "--gully-border": "rgba(255, 255, 255, 0.08)",
      "--error": "#EF4444",
      "--error-container": "#3D1212",
      "--on-error-container": "#FCA5A5",
      "--live": "#EF4444",
      "--blue": "#3B82F6",
      "--purple": "#A855F7",
      "--good": "#32D15A",
      "--good-container": "#113A1E",
      "--bad": "#EF4444",
      "--bad-container": "#3A1515",
      "--amber": "#F59E0B",
      "--gold": "#F5C542",
      "--radius": `${r}px`,
      "--radius-sm": radiusSm,
      "--blur": blur,
    };
  }

  if (dark && st.themePreset === "emerald") {
    return {
      "--primary": "#10B981",
      "--on-primary": "#02140E",
      "--primary-container": "#0B3B2C",
      "--on-primary-container": "#6EE7B7",
      "--green-bright": "#6EE7B7",
      "--ivory": "#ECFAF4",
      "--on-ivory": "#04130D",
      "--secondary": "#8FB4A4",
      "--secondary-container": "#102820",
      "--on-secondary-container": "#CCF0E0",
      "--tertiary": "#FBBF24",
      "--on-tertiary": "#1A1000",
      "--tertiary-container": "#3A280A",
      "--on-tertiary-container": "#FDE68A",
      "--surface": "#040C09",
      "--on-surface": "#ECFAF4",
      "--on-surface-variant": "#8FB4A4",
      "--sc-low": "#07130E",
      "--sc": "#0B1D16",
      "--sc-high": "#10281F",
      "--sc-highest": "#17362A",
      "--outline": "#244C3D",
      "--outline-variant": "rgba(255, 255, 255, 0.08)",
      "--gully-border": "rgba(255, 255, 255, 0.08)",
      "--error": "#EF4444",
      "--error-container": "#3B1515",
      "--on-error-container": "#FCA5A5",
      "--live": "#EF4444",
      "--blue": "#38BDF8",
      "--purple": "#A855F7",
      "--good": "#34D399",
      "--good-container": "#0E3627",
      "--bad": "#EF4444",
      "--bad-container": "#3A1515",
      "--amber": "#F59E0B",
      "--gold": "#FACC15",
      "--radius": `${r}px`,
      "--radius-sm": radiusSm,
      "--blur": blur,
    };
  }

  // Light / Material You fallback
  const s = makeScheme(st.colorStyle, st.seed, dark);
  const h = (n: number) => hexFromArgb(n);
  const black = dark && st.justBlack;
  return {
    "--primary": h(s.primary),
    "--on-primary": h(s.onPrimary),
    "--primary-container": h(s.primaryContainer),
    "--on-primary-container": h(s.onPrimaryContainer),
    "--green-bright": dark ? "#5CE075" : "#15803D",
    "--ivory": dark ? "#E8EFE9" : "#112316",
    "--on-ivory": dark ? "#0A140C" : "#FFFFFF",
    "--secondary": h(s.secondary),
    "--secondary-container": h(s.secondaryContainer),
    "--on-secondary-container": h(s.onSecondaryContainer),
    "--tertiary": h(s.tertiary),
    "--on-tertiary": h(s.onTertiary),
    "--tertiary-container": h(s.tertiaryContainer),
    "--on-tertiary-container": h(s.onTertiaryContainer),
    "--surface": black ? "#000000" : h(s.surface),
    "--on-surface": h(s.onSurface),
    "--on-surface-variant": h(s.onSurfaceVariant),
    "--sc-low": black ? "#0a0a0a" : h(s.surfaceContainerLow),
    "--sc": black ? "#111111" : h(s.surfaceContainer),
    "--sc-high": black ? "#181818" : h(s.surfaceContainerHigh),
    "--sc-highest": black ? "#222222" : h(s.surfaceContainerHighest),
    "--outline": h(s.outline),
    "--outline-variant": dark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)",
    "--gully-border": dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.08)",
    "--error": h(s.error),
    "--error-container": h(s.errorContainer),
    "--on-error-container": h(s.onErrorContainer),
    "--live": "#E53935",
    "--blue": "#1E88E5",
    "--purple": "#9333EA",
    "--good": dark ? "#5CE075" : "#15803D",
    "--good-container": dark ? "#0E3B24" : "#D1FAE5",
    "--bad": dark ? "#EF5350" : "#B3261E",
    "--bad-container": dark ? "#3A1515" : "#FEE2E2",
    "--amber": "#F59E0B",
    "--gold": "#F5C542",
    "--radius": `${r}px`,
    "--radius-sm": radiusSm,
    "--blur": blur,
  };
}

export function buildTheme(st: ThemeSettings, dark: boolean): Theme {
  const v = buildVars(st, dark);
  const r = RADII[st.corners] ?? 22;
  return createTheme({
    cssVariables: false,
    palette: {
      mode: dark ? "dark" : "light",
      primary: { main: v["--primary"], contrastText: v["--on-primary"] },
      secondary: { main: v["--secondary"] },
      error: { main: v["--error"] },
      background: { default: v["--surface"], paper: v["--sc"] },
      text: { primary: v["--on-surface"], secondary: v["--on-surface-variant"] },
      divider: v["--outline-variant"],
    },
    shape: { borderRadius: r },
    typography: {
      fontFamily: '"Outfit Variable", "Google Sans", "Roboto", system-ui, -apple-system, sans-serif',
      h1: { fontWeight: 800, letterSpacing: "-0.03em" },
      h2: { fontWeight: 800, letterSpacing: "-0.025em" },
      h3: { fontWeight: 800, letterSpacing: "-0.02em" },
      h4: { fontWeight: 800, letterSpacing: "-0.015em" },
      h5: { fontWeight: 700, letterSpacing: "-0.01em" },
      h6: { fontWeight: 700 },
      subtitle1: { fontWeight: 600 },
      subtitle2: { fontWeight: 600 },
      button: { textTransform: "none", fontWeight: 700, letterSpacing: "-0.01em" },
    },
    components: {
      MuiPaper: {
        styleOverrides: {
          root: { backgroundImage: "none" },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: 999, paddingInline: 20, minHeight: 42, fontWeight: 700 },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 26,
            backgroundColor: v["--sc-high"],
            backgroundImage: "none",
            border: `1px solid ${v["--gully-border"]}`,
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { fontWeight: 600, borderRadius: 999 },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: { borderRadius: 14 },
        },
      },
      MuiSwitch: {
        styleOverrides: {
          root: { width: 54, height: 32, padding: 0 },
          switchBase: {
            padding: 4,
            "&.Mui-checked": {
              transform: "translateX(22px)",
              color: v["--on-primary"],
              "& + .MuiSwitch-track": { backgroundColor: v["--primary"], opacity: 1, borderColor: v["--primary"] },
            },
          },
          thumb: { width: 24, height: 24, boxShadow: "none" },
          track: {
            borderRadius: 16,
            backgroundColor: v["--sc-highest"],
            border: `2px solid ${v["--outline"]}`,
            opacity: 1,
            boxSizing: "border-box",
          },
        },
      },
    },
  });
}
