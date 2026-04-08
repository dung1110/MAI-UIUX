import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';

export type InterfaceTheme = 'system' | 'light' | 'dark';

export interface AppearancePreferences {
  interfaceTheme: InterfaceTheme;
  backgroundCustomization: boolean;
  chatColorCustomization: boolean;
}

export interface AppTheme {
  interfaceTheme: InterfaceTheme;
  backgroundCustomization: boolean;
  chatColorCustomization: boolean;
}

interface ThemeContextValue {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  /** Light/dark for logic; `system` maps to dark (Stakent preset). */
  resolvedTheme: 'dark' | 'light';
}

const STORAGE_KEY = 'mecsu-app-theme';

const DEFAULT_THEME: AppTheme = {
  interfaceTheme: 'dark',
  backgroundCustomization: false,
  chatColorCustomization: false,
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) return JSON.parse(stored) as AppTheme;
    } catch {
      // ignore parse errors
    }
    return DEFAULT_THEME;
  });

  // Persist to localStorage
  const setTheme = useCallback((t: AppTheme) => {
    setThemeState(t);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(t));
    } catch {
      // ignore storage errors
    }
  }, []);

  // Apply data-theme: system = Stakent-style preset; light/dark = classic palettes
  useEffect(() => {
    if (theme.interfaceTheme === 'system') {
      document.documentElement.setAttribute('data-theme', 'system');
      return;
    }
    document.documentElement.setAttribute(
      'data-theme',
      theme.interfaceTheme as 'dark' | 'light',
    );
  }, [theme]);

  const resolvedTheme: 'dark' | 'light' =
    theme.interfaceTheme === 'system' ? 'dark' : (theme.interfaceTheme as 'dark' | 'light');

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside <ThemeProvider>');
  return ctx;
}
