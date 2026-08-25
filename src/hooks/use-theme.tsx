/* eslint-disable react-refresh/only-export-components -- provider and its typed hook form one public unit */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { settingsStore } from "@/services/storage";
import type { AppSettings } from "@/types/restore";

type Theme = AppSettings["theme"];
interface ThemeContextValue { theme: Theme; setTheme: (theme: Theme) => void; resolvedTheme: "light" | "dark"; }
const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => settingsStore.get().theme);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  const resolvedTheme = theme === "system" ? (systemDark ? "dark" : "light") : theme;

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => setSystemDark(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", resolvedTheme === "dark");
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  const value = useMemo(() => ({
    theme,
    resolvedTheme,
    setTheme: (next: Theme) => {
      setThemeState(next);
      settingsStore.set({ ...settingsStore.get(), theme: next });
    },
  }), [theme, resolvedTheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error("useTheme deve ser usado dentro de ThemeProvider");
  return value;
}
