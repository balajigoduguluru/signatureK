"use client";

import { useLayoutEffect } from "react";

const THEME_KEY = "sk-theme";

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Apply the persisted theme before paint (no flash), defaulting to dark.
  // No state needed: this runs as a layout effect and mutates <html> classes directly.
  useLayoutEffect(() => {
    const stored = localStorage.getItem(THEME_KEY);
    const theme = stored === "light" ? "light" : "dark";
    document.documentElement.classList.remove("light", "dark");
    document.documentElement.classList.add(theme);
  }, []);

  return <>{children}</>;
}