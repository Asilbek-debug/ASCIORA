"use client";
import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

type Language = "en" | "uz";
type Theme = "dark" | "light";
const Prefs = createContext({
  language: "en" as Language, theme: "dark" as Theme,
  setLanguage: (_value: Language) => { void _value; }, setTheme: (_value: Theme) => { void _value; },
});
function subscribe(callback: () => void) {
  window.addEventListener("asciora-preferences", callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener("asciora-preferences", callback); window.removeEventListener("storage", callback); };
}
function change(key: "lang" | "theme", value: string) {
  try { localStorage.setItem("asciora-" + key, value); } catch { /* Session-only preference. */ }
  if (key === "theme") document.documentElement.dataset.theme = value;
  else document.documentElement.lang = value;
  window.dispatchEvent(new Event("asciora-preferences"));
}
export function Preferences({ children }: { children: ReactNode }) {
  const language = useSyncExternalStore<Language>(subscribe, () => document.documentElement.lang === "uz" ? "uz" : "en", () => "en");
  const theme = useSyncExternalStore<Theme>(subscribe, () => document.documentElement.dataset.theme === "light" ? "light" : "dark", () => "dark");
  return <Prefs.Provider value={{ language, theme, setLanguage: value => change("lang", value), setTheme: value => change("theme", value) }}>{children}</Prefs.Provider>;
}
export function usePreferences() {
  const prefs = useContext(Prefs);
  return { ...prefs, t: (en: string, uz: string) => prefs.language === "uz" ? uz : en };
}
