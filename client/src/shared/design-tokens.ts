export const colorTokens = {
  brand: {
    ecoGreen: {
      50: '#e6fff8',
      100: '#b3ffec',
      200: '#80ffe0',
      300: '#4dffd4',
      400: '#1affc8',
      500: '#04eaaa',
      600: '#03bb88',
      700: '#028c66',
      800: '#025d44',
      900: '#014433',
      950: '#002e22',
    },
    ecoBlue: {
      50: '#e6f7fd',
      100: '#b3e8fa',
      200: '#80d9f7',
      300: '#4dcaf4',
      400: '#1abaf1',
      500: '#10a6de',
      600: '#0d85b2',
      700: '#0a6486',
      800: '#074359',
      900: '#053244',
      950: '#03212d',
    },
    ecoTeal: {
      50: '#e8f4f4',
      100: '#bfe0e0',
      200: '#96cccd',
      300: '#6db8b9',
      400: '#44a4a6',
      500: '#207071',
      600: '#1a5a5b',
      700: '#144345',
      800: '#0d2d2e',
      900: '#0a2223',
      950: '#071617',
    },
    ecoGray: {
      50: '#fafafa',
      100: '#f5f5f5',
      200: '#e5e5e5',
      300: '#d4d4d4',
      400: '#a3a3a3',
      500: '#737373',
      600: '#525252',
      700: '#3a3a3a',
      800: '#262626',
      900: '#171717',
      950: '#0a0a0a',
    },
  },

  gradients: {
    primary: 'linear-gradient(-136.286deg, #04eaaa 0%, #10a6de 100%)',
    primaryReverse: 'linear-gradient(-136.286deg, #10a6de 0%, #04eaaa 100%)',
    primaryHorizontal: 'linear-gradient(90deg, #04eaaa 0%, #10a6de 100%)',
    primaryVertical: 'linear-gradient(180deg, #04eaaa 0%, #10a6de 100%)',
    primaryDiagonal: 'linear-gradient(45deg, #04eaaa 0%, #10a6de 100%)',
    subtleGreen: 'linear-gradient(180deg, rgba(4, 234, 170, 0.1) 0%, rgba(4, 234, 170, 0) 100%)',
    subtleBlue: 'linear-gradient(180deg, rgba(16, 166, 222, 0.1) 0%, rgba(16, 166, 222, 0) 100%)',
    subtlePrimary: 'linear-gradient(-136.286deg, rgba(4, 234, 170, 0.1) 0%, rgba(16, 166, 222, 0.1) 100%)',
  },

  semantic: {
    primary: {
      DEFAULT: '#04eaaa',
      hover: '#03bb88',
      active: '#028c66',
      light: '#b3ffec',
      dark: '#025d44',
    },
    secondary: {
      DEFAULT: '#10a6de',
      hover: '#0d85b2',
      active: '#0a6486',
      light: '#b3e8fa',
      dark: '#074359',
    },
    success: {
      DEFAULT: '#04eaaa',
      light: '#b3ffec',
      dark: '#028c66',
      glow: 'rgba(4, 234, 170, 0.3)',
    },
    warning: {
      DEFAULT: '#f97316',
      light: '#fdba74',
      dark: '#c2410c',
      glow: 'rgba(249, 115, 22, 0.3)',
    },
    error: {
      DEFAULT: '#ef4444',
      light: '#fca5a5',
      dark: '#b91c1c',
      glow: 'rgba(239, 68, 68, 0.4)',
    },
    info: {
      DEFAULT: '#10a6de',
      light: '#b3e8fa',
      dark: '#0a6486',
    },
  },

  dark: {
    bg: {
      primary: '#0a0a0a',
      secondary: '#171717',
      tertiary: '#262626',
      overlay: 'rgba(0, 0, 0, 0.8)',
    },
    text: {
      primary: 'rgba(255, 255, 255, 0.95)',
      secondary: 'rgba(255, 255, 255, 0.65)',
      muted: 'rgba(255, 255, 255, 0.40)',
      disabled: 'rgba(255, 255, 255, 0.20)',
      accent: '#04eaaa',
      accentAlt: '#10a6de',
    },
    border: {
      default: 'rgba(255, 255, 255, 0.15)',
      hover: 'rgba(255, 255, 255, 0.25)',
      focus: 'rgba(4, 234, 170, 0.5)',
    },
    glass: {
      light: 'rgba(255, 255, 255, 0.06)',
      medium: 'rgba(255, 255, 255, 0.08)',
      strong: 'rgba(255, 255, 255, 0.12)',
    },
  },

  light: {
    bg: {
      primary: '#ffffff',
      secondary: '#fafafa',
      tertiary: '#f5f5f5',
      overlay: 'rgba(255, 255, 255, 0.95)',
    },
    text: {
      primary: '#0a0a0a',
      secondary: 'rgba(10, 10, 10, 0.7)',
      muted: 'rgba(10, 10, 10, 0.5)',
      disabled: 'rgba(10, 10, 10, 0.3)',
      accent: '#028c66',
      accentAlt: '#0a6486',
    },
    border: {
      default: 'rgba(0, 0, 0, 0.08)',
      hover: 'rgba(0, 0, 0, 0.12)',
      focus: 'rgba(4, 234, 170, 0.5)',
    },
    glass: {
      light: 'rgba(255, 255, 255, 0.6)',
      medium: 'rgba(255, 255, 255, 0.8)',
      strong: 'rgba(255, 255, 255, 0.95)',
    },
  },
};

export const typography = {
  fonts: {
    heading: "'Address Sans Pro', 'Montserrat', -apple-system, BlinkMacSystemFont, sans-serif",
    body: "'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    mono: "'Share Tech Mono', 'SF Mono', Consolas, monospace",
  },
  sizes: {
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
    '5xl': '3rem',
    '6xl': '3.75rem',
    '7xl': '4.5rem',
  },
  weights: {
    light: '300',
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    extrabold: '800',
    black: '900',
  },
  spacing: {
    tighter: '-0.05em',
    tight: '-0.025em',
    normal: '0',
    wide: '0.025em',
    wider: '0.05em',
    widest: '0.1em',
  },
  leading: {
    none: '1',
    tight: '1.25',
    snug: '1.375',
    normal: '1.5',
    relaxed: '1.625',
    loose: '2',
  },
};

export const spacing = {
  0: '0',
  px: '1px',
  0.5: '0.125rem',
  1: '0.25rem',
  2: '0.5rem',
  3: '0.75rem',
  4: '1rem',
  5: '1.25rem',
  6: '1.5rem',
  8: '2rem',
  10: '2.5rem',
  12: '3rem',
  16: '4rem',
  20: '5rem',
  24: '6rem',
};

export const borderRadius = {
  none: '0',
  sm: '0.5rem',
  DEFAULT: '0.75rem',
  md: '0.75rem',
  lg: '1rem',
  xl: '1.25rem',
  '2xl': '1.5rem',
  full: '9999px',
};

export const shadows = {
  soft: {
    sm: '0 2px 8px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.02)',
    md: '0 4px 16px rgba(0, 0, 0, 0.08), 0 1px 4px rgba(0, 0, 0, 0.04)',
    lg: '0 8px 32px rgba(0, 0, 0, 0.12), 0 2px 8px rgba(0, 0, 0, 0.06)',
  },
  glow: {
    primary: '0 0 20px rgba(4, 234, 170, 0.25)',
    secondary: '0 0 20px rgba(16, 166, 222, 0.25)',
    success: '0 0 16px rgba(4, 234, 170, 0.2)',
    warning: '0 0 16px rgba(255, 68, 68, 0.25)',
  },
};

export const transitions = {
  fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
  base: '300ms cubic-bezier(0.4, 0, 0.2, 1)',
  slow: '500ms cubic-bezier(0.4, 0, 0.2, 1)',
  spring: '600ms cubic-bezier(0.34, 1.56, 0.64, 1)',
};
