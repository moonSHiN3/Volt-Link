import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: [
    "./client/index.html",
    "./client/src/**/*.{js,jsx,ts,tsx}",
    "./node_modules/@tremor/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      borderRadius: {
        lg: "1rem",
        md: "0.75rem",
        sm: "0.5rem",
        xl: "1.25rem",
        "2xl": "1.5rem",
      },
      colors: {
        background: "hsl(var(--background) / <alpha-value>)",
        foreground: "hsl(var(--foreground) / <alpha-value>)",
        border: "hsl(var(--border) / <alpha-value>)",
        input: "hsl(var(--input) / <alpha-value>)",
        card: {
          DEFAULT: "hsl(var(--card) / <alpha-value>)",
          foreground: "hsl(var(--card-foreground) / <alpha-value>)",
          border: "hsl(var(--card-border) / <alpha-value>)",
        },
        popover: {
          DEFAULT: "hsl(var(--popover) / <alpha-value>)",
          foreground: "hsl(var(--popover-foreground) / <alpha-value>)",
          border: "hsl(var(--popover-border) / <alpha-value>)",
        },
        primary: {
          DEFAULT: "hsl(var(--primary) / <alpha-value>)",
          foreground: "hsl(var(--primary-foreground) / <alpha-value>)",
          border: "var(--primary-border)",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary) / <alpha-value>)",
          foreground: "hsl(var(--secondary-foreground) / <alpha-value>)",
          border: "var(--secondary-border)",
        },
        muted: {
          DEFAULT: "hsl(var(--muted) / <alpha-value>)",
          foreground: "hsl(var(--muted-foreground) / <alpha-value>)",
          border: "var(--muted-border)",
        },
        accent: {
          DEFAULT: "hsl(var(--accent) / <alpha-value>)",
          foreground: "hsl(var(--accent-foreground) / <alpha-value>)",
          border: "var(--accent-border)",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive) / <alpha-value>)",
          foreground: "hsl(var(--destructive-foreground) / <alpha-value>)",
          border: "var(--destructive-border)",
        },
        ring: "hsl(var(--ring) / <alpha-value>)",
        chart: {
          "1": "hsl(var(--chart-1) / <alpha-value>)",
          "2": "hsl(var(--chart-2) / <alpha-value>)",
          "3": "hsl(var(--chart-3) / <alpha-value>)",
          "4": "hsl(var(--chart-4) / <alpha-value>)",
          "5": "hsl(var(--chart-5) / <alpha-value>)",
        },
        sidebar: {
          ring: "hsl(var(--sidebar-ring) / <alpha-value>)",
          DEFAULT: "hsl(var(--sidebar) / <alpha-value>)",
          foreground: "hsl(var(--sidebar-foreground) / <alpha-value>)",
          border: "hsl(var(--sidebar-border) / <alpha-value>)",
        },
        "sidebar-primary": {
          DEFAULT: "hsl(var(--sidebar-primary) / <alpha-value>)",
          foreground: "hsl(var(--sidebar-primary-foreground) / <alpha-value>)",
          border: "var(--sidebar-primary-border)",
        },
        "sidebar-accent": {
          DEFAULT: "hsl(var(--sidebar-accent) / <alpha-value>)",
          foreground: "hsl(var(--sidebar-accent-foreground) / <alpha-value>)",
          border: "var(--sidebar-accent-border)",
        },
        "eco-green": {
          DEFAULT: "#04eaaa",
          50: "#e6fff8",
          100: "#b3ffec",
          200: "#80ffe0",
          300: "#4dffd4",
          400: "#1affc8",
          500: "#04eaaa",
          600: "#03bb88",
          700: "#028c66",
          800: "#025d44",
          900: "#014433",
          950: "#002e22",
        },
        "eco-blue": {
          DEFAULT: "#10a6de",
          50: "#e6f7fd",
          100: "#b3e8fa",
          200: "#80d9f7",
          300: "#4dcaf4",
          400: "#1abaf1",
          500: "#10a6de",
          600: "#0d85b2",
          700: "#0a6486",
          800: "#074359",
          900: "#053244",
          950: "#03212d",
        },
        "eco-teal": {
          DEFAULT: "#207071",
          50: "#e8f4f4",
          100: "#bfe0e0",
          200: "#96cccd",
          300: "#6db8b9",
          400: "#44a4a6",
          500: "#207071",
          600: "#1a5a5b",
          700: "#144345",
          800: "#0d2d2e",
          900: "#0a2223",
          950: "#071617",
        },
        "neutral-teal": {
          50: "#F2F5F7",
          100: "#E5EAED",
          200: "#CBD5DB",
          300: "#A8B8C2",
          400: "#7A8D9A",
          500: "#5A6D7A",
          600: "#455661",
          700: "#344149",
          800: "#243038",
          900: "#152128",
          950: "#040C10",
        },
        "volt-success": {
          DEFAULT: "#04eaaa",
          light: "#b3ffec",
          dark: "#028c66",
        },
        "volt-warning": {
          DEFAULT: "#f97316",
          red: "#ef4444",
        },
        status: {
          online: "rgb(4 234 170)",
          away: "rgb(245 158 11)",
          busy: "rgb(239 68 68)",
          offline: "rgb(156 163 175)",
        },
      },
      fontSize: {
        "heading-5xl": ["5rem", { lineHeight: "1.1", letterSpacing: "-0.02em" }],
        "heading-4xl": ["3.813rem", { lineHeight: "1.1", letterSpacing: "-0.02em" }],
        "heading-3xl": ["2.938rem", { lineHeight: "1.15", letterSpacing: "-0.02em" }],
        "heading-2xl": ["2.25rem", { lineHeight: "1.2", fontWeight: "700", letterSpacing: "-0.02em" }],
        "heading-xl": ["1.688rem", { lineHeight: "1.25", letterSpacing: "-0.02em" }],
        "heading-lg": ["1.313rem", { lineHeight: "1.3", letterSpacing: "-0.02em" }],
        "heading-base": ["1rem", { lineHeight: "1.4", letterSpacing: "-0.02em" }],
        "heading-sm": ["0.75rem", { lineHeight: "1.4", letterSpacing: "-0.02em" }],
        "heading-xs": ["0.563rem", { lineHeight: "1.4", letterSpacing: "-0.02em" }],

        "body-3xl": ["3rem", { lineHeight: "1.2" }],
        "body-2xl": ["2.5rem", { lineHeight: "1.2" }],
        "body-xl": ["2.063rem", { lineHeight: "1.25" }],
        "body-lg": ["1.75rem", { lineHeight: "1.3" }],
        "body-md": ["1.438rem", { lineHeight: "1.35" }],
        "body-base": ["1.188rem", { lineHeight: "1.4" }],
        "body-sm": ["1rem", { lineHeight: "1.5" }],
        xs: ["0.813rem", { lineHeight: "1.125rem" }],
        "body-xs": ["0.688rem", { lineHeight: "1.4" }],
        "3xl": ["2.5rem", { lineHeight: "1.2" }],
        micro: ["10px", { lineHeight: "1.4" }],
      },
      fontFamily: {
        heading: ["Montserrat", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "system-ui", "sans-serif"],
        sans: ["Montserrat", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "system-ui", "sans-serif"],
        display: ["Address Sans Pro", "-apple-system", "BlinkMacSystemFont", "sans-serif"],
        mono: ["Kode Mono", "SF Mono", "Consolas", "monospace"],
      },
      backgroundImage: {
        "gradient-primary": "linear-gradient(-136.286deg, #04eaaa 0%, #10a6de 100%)",
        "gradient-primary-reverse": "linear-gradient(-136.286deg, #10a6de 0%, #04eaaa 100%)",
        "gradient-primary-horizontal": "linear-gradient(90deg, #04eaaa 0%, #10a6de 100%)",
        "gradient-subtle-green": "linear-gradient(180deg, rgba(4, 234, 170, 0.1) 0%, rgba(4, 234, 170, 0) 100%)",
        "gradient-subtle-blue": "linear-gradient(180deg, rgba(16, 166, 222, 0.1) 0%, rgba(16, 166, 222, 0) 100%)",
        "gradient-subtle-primary": "linear-gradient(-136.286deg, rgba(4, 234, 170, 0.1) 0%, rgba(16, 166, 222, 0.1) 100%)",
      },
      backdropBlur: {
        glass: "20px",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-in": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "slide-up": {
          "0%": { transform: "translateY(40px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        "pulse-glow": {
          "0%, 100%": { boxShadow: "0 0 20px rgba(4, 234, 170, 0.4)" },
          "50%": { boxShadow: "0 0 40px rgba(4, 234, 170, 0.8)" },
        },
        "pulse-border": {
          "0%, 100%": { borderColor: "rgba(239, 68, 68, 0.2)" },
          "50%": { borderColor: "rgba(239, 68, 68, 0.5)" },
        },
        "float": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-4px)" },
        },
        "glow-ring": {
          "0%, 100%": { boxShadow: "0 0 8px rgba(4, 234, 170, 0.3)" },
          "50%": { boxShadow: "0 0 20px rgba(4, 234, 170, 0.6)" },
        },
        "shimmer": {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pulse-critical": {
          "0%, 100%": { boxShadow: "0 0 0 0 rgba(239, 68, 68, 0.7)" },
          "50%": { boxShadow: "0 0 0 10px rgba(239, 68, 68, 0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-in": "fade-in 0.5s ease-out forwards",
        "slide-up": "slide-up 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        "pulse-border": "pulse-border 2s ease-in-out infinite",
        "float": "float 6s ease-in-out infinite",
        "glow-ring": "glow-ring 2s ease-in-out infinite",
        "shimmer": "shimmer 2s linear infinite",
        "pulse-critical": "pulse-critical 2s ease-in-out infinite",
      },
    },
  },
  safelist: [
    {
      pattern:
        /^(bg-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950))$/,
      variants: ["hover", "ui-selected"],
    },
    {
      pattern:
        /^(text-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950))$/,
      variants: ["hover", "ui-selected"],
    },
    {
      pattern:
        /^(border-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950))$/,
      variants: ["hover", "ui-selected"],
    },
    {
      pattern:
        /^(ring-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950))$/,
    },
    {
      pattern:
        /^(stroke-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950))$/,
    },
    {
      pattern:
        /^(fill-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|100|200|300|400|500|600|700|800|900|950))$/,
    },
  ],
  plugins: [require("tailwindcss-animate"), require("@tailwindcss/typography")],
} satisfies Config;
