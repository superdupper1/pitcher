"use client";
import { useEffect, useMemo, type ReactNode } from "react";
import { ThemeProvider } from "@mui/material/styles";
import CssBaseline from "@mui/material/CssBaseline";
import GlobalStyles from "@mui/material/GlobalStyles";
import useMediaQuery from "@mui/material/useMediaQuery";
import { StoreProvider, useStore } from "@/lib/store";
import { buildTheme, buildVars, isLightMode } from "@/lib/theme";

function ThemeBridge({ children }: { children: ReactNode }) {
  const { state } = useStore();
  const s = state.settings;
  const sysDark = useMediaQuery("(prefers-color-scheme: dark)");
  const light = isLightMode(s, sysDark);
  const dark = !light;
  const theme = useMemo(() => buildTheme(s, dark), [s, dark]);
  const vars = useMemo(() => buildVars(s, dark), [s, dark]);

  useEffect(() => {
    const el = document.documentElement;
    el.dataset.blur = s.blur ? "on" : "off";
    el.dataset.card = s.cardStyle;
    el.dataset.anim = s.cardAnim;
    el.style.colorScheme = dark ? "dark" : "light";
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "theme-color");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", vars["--surface"]);
  }, [s.blur, s.cardStyle, s.cardAnim, dark, vars]);

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <GlobalStyles
        styles={{
          ":root": vars,
          body: { background: "var(--surface)", color: "var(--on-surface)" },
        }}
      />
      {children}
    </ThemeProvider>
  );
}

export default function Providers({ children }: { children: ReactNode }) {
  return (
    <StoreProvider>
      <ThemeBridge>{children}</ThemeBridge>
    </StoreProvider>
  );
}
