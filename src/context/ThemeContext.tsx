import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ThemeContext, type Theme, type ThemeContextValue } from './useTheme';

/* ---------------------------------------------------------------
   Provider du thème Jour (#FFFFFF) / Nuit (#09090B) persisté.
   --------------------------------------------------------------- */

const CLE_THEME = '3d-weapons:theme:v1';

function lireThemeInitial(): Theme {
  try {
    const sauvegarde = localStorage.getItem(CLE_THEME);
    if (sauvegarde === 'dark' || sauvegarde === 'light') return sauvegarde;
  } catch {
    // Stockage indisponible : mode Jour par défaut.
  }
  return 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(lireThemeInitial);

  useEffect(() => {
    const racine = document.documentElement;
    racine.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(CLE_THEME, theme);
    } catch {
      // Ignorer si localStorage est bloqué.
    }
  }, [theme]);

  const setTheme = useCallback((nouveau: Theme) => {
    setThemeState(nouveau);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((actuel) => (actuel === 'dark' ? 'light' : 'dark'));
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, toggleTheme, setTheme }),
    [theme, toggleTheme, setTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
