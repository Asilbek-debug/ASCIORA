"use client";
import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";

type Theme = "dark" | "light";
const Prefs = createContext({
  theme: "dark" as Theme,
  setTheme: (_value: Theme) => { void _value; },
});
function subscribe(callback: () => void) {
  window.addEventListener("asciora-preferences", callback);
  window.addEventListener("storage", callback);
  return () => { window.removeEventListener("asciora-preferences", callback); window.removeEventListener("storage", callback); };
}
function setTheme(value: Theme) {
  try { localStorage.setItem("asciora-theme", value); } catch { /* Session-only preference. */ }
  document.documentElement.dataset.theme = value;
  window.dispatchEvent(new Event("asciora-preferences"));
}
export function Preferences({ children }: { children: ReactNode }) {
  const theme = useSyncExternalStore<Theme>(subscribe, () => document.documentElement.dataset.theme === "light" ? "light" : "dark", () => "dark");
  return <Prefs.Provider value={{ theme, setTheme }}>{children}</Prefs.Provider>;
}
export function usePreferences() {
  return useContext(Prefs);
}
