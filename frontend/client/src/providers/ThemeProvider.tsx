import { createContext, useContext, useEffect } from 'react';

type ThemeProviderState = {
  theme: 'dark';
  setTheme: (theme: 'dark') => void;
  actualTheme: 'dark';
};

const ThemeProviderContext = createContext<ThemeProviderState>({
  theme: 'dark',
  setTheme: () => null,
  actualTheme: 'dark',
});

export function ThemeProvider({
  children,
}: {
  children: React.ReactNode;
  defaultTheme?: string;
  storageKey?: string;
}) {
  useEffect(() => {
    const root = window.document.documentElement;
    root.classList.remove('light');
    root.classList.add('dark');
  }, []);

  return (
    <ThemeProviderContext.Provider
      value={{
        theme: 'dark',
        setTheme: () => {},
        actualTheme: 'dark',
      }}
    >
      {children}
    </ThemeProviderContext.Provider>
  );
}

export const useTheme = () => {
  const ctx = useContext(ThemeProviderContext);
  if (!ctx) throw new Error('useTheme must be within ThemeProvider');
  return ctx;
};
