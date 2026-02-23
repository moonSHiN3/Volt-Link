export const colorTokens = {
  dark: {
    bg: {
      primary: '#1a1a1a',
      secondary: '#242424',
      tertiary: '#2e2e2e',
      overlay: 'rgba(0, 0, 0, 0.8)',
    },
    text: {
      primary: 'rgba(255, 255, 255, 0.95)',
      secondary: 'rgba(255, 255, 255, 0.65)',
      muted: 'rgba(255, 255, 255, 0.40)',
      disabled: 'rgba(255, 255, 255, 0.20)',
    },
    border: {
      default: 'rgba(255, 255, 255, 0.15)',
      hover: 'rgba(255, 255, 255, 0.25)',
      focus: 'rgba(0, 212, 255, 0.5)',
    },
    glass: {
      light: 'rgba(255, 255, 255, 0.06)',
      medium: 'rgba(255, 255, 255, 0.08)',
      strong: 'rgba(255, 255, 255, 0.12)',
    },
  },
  light: {
    bg: {
      primary: '#f5f5f5',
      secondary: '#ffffff',
      tertiary: '#fafafa',
      overlay: 'rgba(255, 255, 255, 0.95)',
    },
    text: {
      primary: '#1a1a1a',
      secondary: 'rgba(26, 26, 26, 0.7)',
      muted: 'rgba(26, 26, 26, 0.5)',
      disabled: 'rgba(26, 26, 26, 0.3)',
    },
    border: {
      default: 'rgba(0, 0, 0, 0.08)',
      hover: 'rgba(0, 0, 0, 0.12)',
      focus: 'rgba(0, 212, 255, 0.5)',
    },
    glass: {
      light: 'rgba(255, 255, 255, 0.6)',
      medium: 'rgba(255, 255, 255, 0.8)',
      strong: 'rgba(255, 255, 255, 0.95)',
    },
  },
  brand: {
    primary: { 50: '#e0f7ff', 100: '#b3ecff', 200: '#80e3ff', 300: '#4dd9ff', 400: '#1ad0ff', 500: '#00d4ff', 600: '#00a8cc', 700: '#007d99', 800: '#005366', 900: '#003d52', 950: '#002433' },
    accent: { 50: '#e0f2fe', 100: '#b3e4fc', 200: '#80d6fa', 300: '#4dc8f7', 400: '#1ab9f5', 500: '#0ea5e9', 600: '#0b84ba', 700: '#08638c', 800: '#06425d', 900: '#04314a', 950: '#022137' },
  },
  semantic: {
    success: { DEFAULT: '#00ff88', light: '#33ffaa', dark: '#00cc6a', glow: 'rgba(0, 255, 136, 0.3)' },
    warning: { orange: '#f97316', red: '#ff4444', orangeGlow: 'rgba(249, 115, 22, 0.3)', redGlow: 'rgba(255, 68, 68, 0.4)' },
    info: '#3b82f6',
    error: '#ef4444',
  },
};

export const typography = {
  fonts: { sans: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif", mono: "'JetBrains Mono', 'SF Mono', Consolas, monospace" },
  sizes: { xs: '0.6875rem', sm: '0.8125rem', base: '1rem', lg: '1.125rem', xl: '1.5rem', '2xl': '2rem', '3xl': '2.25rem', '4xl': '3rem' },
  weights: { normal: '400', medium: '500', semibold: '600', bold: '700', black: '800' },
  spacing: { tight: '-0.025em', normal: '0', wide: '0.05em', wider: '0.1em', widest: '0.15em' },
  leading: { tight: '1.1', snug: '1.2', normal: '1.5', relaxed: '1.75' },
};

export const spacing = { 0: '0', px: '1px', 0.5: '0.125rem', 1: '0.25rem', 2: '0.5rem', 3: '0.75rem', 4: '1rem', 5: '1.25rem', 6: '1.5rem', 8: '2rem', 10: '2.5rem', 12: '3rem', 16: '4rem', 20: '5rem', 24: '6rem' };
export const borderRadius = { none: '0', sm: '0.5rem', DEFAULT: '0.75rem', md: '0.75rem', lg: '1rem', xl: '1.25rem', '2xl': '1.5rem', full: '9999px' };
export const shadows = {
  soft: {
    sm: '0 2px 8px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)',
    md: '0 4px 16px rgba(0, 0, 0, 0.08), 0 1px 4px rgba(0, 0, 0, 0.04)',
    lg: '0 8px 32px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.06)',
  },
  glow: {
    primary: '0 0 20px rgba(0, 212, 255, 0.25)',
    success: '0 0 16px rgba(0, 255, 136, 0.2)',
    warning: '0 0 16px rgba(255, 68, 68, 0.25)',
  },
};
export const transitions = { fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)', base: '300ms cubic-bezier(0.4, 0, 0.2, 1)', slow: '500ms cubic-bezier(0.4, 0, 0.2, 1)', spring: '600ms cubic-bezier(0.34, 1.56, 0.64, 1)' };
