"use client";

import { useEffect, useState } from "react";
import { getTheme, setTheme, storedTheme, syncThemeColor, type Theme } from "@/lib/theme";

/** Light/dark switch in the nav row. The theme itself is already on <html>
 *  (THEME_SCRIPT ran before paint); this only reflects and flips it. Until
 *  the visitor picks one, the page keeps following the OS setting. */
export default function ThemeToggle() {
  const [theme, setThemeState] = useState<Theme | null>(null);

  useEffect(() => {
    setThemeState(getTheme());
    syncThemeColor();
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onSystem = () => {
      if (storedTheme()) return;
      const t: Theme = mq.matches ? "dark" : "light";
      setTheme(t, false);
      setThemeState(t);
    };
    mq.addEventListener("change", onSystem);
    return () => mq.removeEventListener("change", onSystem);
  }, []);

  const flip = () => {
    const next: Theme = getTheme() === "dark" ? "light" : "dark";
    setTheme(next);
    setThemeState(next);
  };

  return (
    <button
      className="mainnav__theme"
      type="button"
      onClick={flip}
      aria-label="Dark theme"
      aria-pressed={theme === null ? undefined : theme === "dark"}
      title={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
    >
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <path d="M10 2.75a7.25 7.25 0 0 1 0 14.5z" fill="currentColor" />
      </svg>
    </button>
  );
}
