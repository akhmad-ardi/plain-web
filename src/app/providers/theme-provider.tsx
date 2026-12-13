import { useEffect, useState, type ReactNode } from "react";
import { ThemeContext } from "@/app/providers/theme-context";
import type { ThemePreference } from "@/lib/schemas/theme";
import {
  applyThemeToDocument,
  readThemePreference,
  resolveTheme,
  saveThemePreference,
} from "@/lib/theme";

function getSystemPrefersDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function getBrowserStorage(): Storage | null {
  return typeof localStorage !== "undefined" ? localStorage : null;
}

export interface ThemeProviderProps {
  children: ReactNode;
  initialPreference?: ThemePreference;
}

export function ThemeProvider({ children, initialPreference }: ThemeProviderProps) {
  const [preference, setPreferenceState] = useState<ThemePreference>(() =>
    initialPreference ?? readThemePreference(getBrowserStorage()),
  );
  const [prefersDark, setPrefersDark] = useState<boolean>(getSystemPrefersDark);

  useEffect(() => {
    applyThemeToDocument(preference);
  }, [preference]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event: MediaQueryListEvent) => {
      setPrefersDark(event.matches);
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => {
      mediaQuery.removeEventListener("change", handleChange);
    };
  }, []);

  const resolvedTheme = resolveTheme(preference, prefersDark);

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    saveThemePreference(next, getBrowserStorage());
  };

  const toggleTheme = () => {
    const next: ThemePreference = resolvedTheme === "dark" ? "light" : "dark";
    setPreference(next);
  };

  return (
    <ThemeContext.Provider
      value={{
        preference,
        resolvedTheme,
        setPreference,
        toggleTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}
