// Color theme — light (paper) or dark (ink). The resolved theme lives on
// <html data-theme>; THEME_SCRIPT sets it before first paint, so CSS only
// ever reads [data-theme="dark"]. An explicit choice is remembered in
// localStorage; without one the page follows the OS.

export type Theme = "light" | "dark";

export const THEME_KEY = "theme";
/** Fired on window after every theme switch (canvases redraw on it). */
export const THEME_EVENT = "themechange";

/** Inline <head> script: resolve the theme before the first paint. */
export const THEME_SCRIPT = `(function(){var t;try{t=localStorage.getItem("${THEME_KEY}")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;

export const getTheme = (): Theme =>
  document.documentElement.dataset.theme === "dark" ? "dark" : "light";

export const storedTheme = (): Theme | null => {
  try {
    const t = localStorage.getItem(THEME_KEY);
    return t === "light" || t === "dark" ? t : null;
  } catch {
    return null;
  }
};

/** Browser chrome (mobile address bar) follows the page, not just the OS. */
export function syncThemeColor() {
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((m) => (m.content = bg));
}

export function setTheme(t: Theme, persist = true) {
  document.documentElement.dataset.theme = t;
  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch {
      /* private mode — the choice lasts for this page view */
    }
  }
  cache = null;
  syncThemeColor();
  window.dispatchEvent(new Event(THEME_EVENT));
}

/** Canvas can't read CSS variables — the tokens it needs, resolved for the
 *  current theme (cached until the next switch). The *Rgb values are
 *  "r,g,b" triples for rgba(). */
export type Palette = {
  ink: string;
  accent: string;
  ochre: string;
  inkRgb: string;
  accentRgb: string;
  panelRgb: string;
  panel2Rgb: string;
  mutedRgb: string;
};
let cache: Palette | null = null;

export function palette(): Palette {
  if (cache) return cache;
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string) => cs.getPropertyValue(name).trim();
  cache = {
    ink: v("--ink"),
    accent: v("--accent"),
    ochre: v("--ochre"),
    inkRgb: v("--ink-rgb"),
    accentRgb: v("--accent-rgb"),
    panelRgb: v("--panel-rgb"),
    panel2Rgb: v("--panel-2-rgb"),
    mutedRgb: v("--muted-rgb"),
  };
  return cache;
}
