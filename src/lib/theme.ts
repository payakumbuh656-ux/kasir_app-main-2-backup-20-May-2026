import { useSyncExternalStore } from "react";

/** Per-device look: "day" (default) or "night". Applied as html.theme-night; index.html applies it before first paint. */
export type Theme = "day" | "night";
const KEY = "indotech_theme";
const listeners = new Set<() => void>();

export function getTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === "night" ? "night" : "day";
  } catch {
    return "day";
  }
}

export function setTheme(theme: Theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* private mode: still switch for this visit */
  }
  document.documentElement.classList.toggle("theme-night", theme === "night");
  listeners.forEach((listener) => listener());
}

export function useTheme(): Theme {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getTheme,
    () => "day"
  );
}
