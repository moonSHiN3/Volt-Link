# VoltLink Design System Specification
### Grid-Aware EV Charging Intelligence Platform
**Version 1.0 | March 2026**

---

## Table of Contents
1. [Brand Identity](#1-brand-identity)
2. [Color System](#2-color-system)
3. [Typography](#3-typography)
4. [Spacing & Layout](#4-spacing--layout)
5. [Border Radius](#5-border-radius)
6. [Shadows & Depth](#6-shadows--depth)
7. [Glassmorphism](#7-glassmorphism)
8. [Border Patterns & Card Styles](#8-border-patterns--card-styles)
9. [L-Shaped Corner Accent System](#9-l-shaped-corner-accent-system)
10. [Elevation System](#10-elevation-system)
11. [Button System](#11-button-system)
12. [Tab System](#12-tab-system)
13. [Badge System](#13-badge-system)
14. [Input & Search Fields](#14-input--search-fields)
15. [Status Card System](#15-status-card-system)
16. [Tooltip System](#16-tooltip-system)
17. [Chart & Data Visualization](#17-chart--data-visualization)
18. [Animation & Motion](#18-animation--motion)
19. [Icons](#19-icons)
20. [Accessibility](#20-accessibility)

---

## 1. Brand Identity

**Design Philosophy:** Swedish Minimalism — clean surfaces, generous whitespace, restrained palette, functional beauty.

**Brand Gradient:**
```css
linear-gradient(-136.286deg, #04eaaa 0%, #10a6de 100%)
```

**Gradient Variants:**
| Name | CSS |
|------|-----|
| Primary | `linear-gradient(-136.286deg, #04eaaa 0%, #10a6de 100%)` |
| Primary Reverse | `linear-gradient(-136.286deg, #10a6de 0%, #04eaaa 100%)` |
| Primary Horizontal | `linear-gradient(90deg, #04eaaa 0%, #10a6de 100%)` |
| Subtle Green | `linear-gradient(180deg, rgba(4,234,170,0.1) 0%, rgba(4,234,170,0) 100%)` |
| Subtle Blue | `linear-gradient(180deg, rgba(16,166,222,0.1) 0%, rgba(16,166,222,0) 100%)` |
| Subtle Primary | `linear-gradient(-136.286deg, rgba(4,234,170,0.1) 0%, rgba(16,166,222,0.1) 100%)` |

**Gradient Text:**
```css
.text-gradient-primary {
  background: linear-gradient(-136.286deg, #04eaaa 0%, #10a6de 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
```

---

## 2. Color System

### 2.1 Core Brand Colors

#### EcoGreen (Primary)
| Stop | Hex | Usage |
|------|-----|-------|
| 50 | `#e6fff8` | Lightest tint, subtle backgrounds |
| 100 | `#b3ffec` | Light tint |
| 200 | `#80ffe0` | Light accent |
| 300 | `#4dffd4` | Medium-light |
| 400 | `#1affc8` | Medium |
| **500** | **`#04eaaa`** | **Primary brand color** |
| 600 | `#03bb88` | Hover states (light mode) |
| 700 | `#028c66` | Active states (light mode) |
| 800 | `#025d44` | Deep accent |
| 900 | `#014433` | Very dark |
| 950 | `#002e22` | Deepest |

#### EcoBlue (Secondary)
| Stop | Hex | Usage |
|------|-----|-------|
| 50 | `#e6f7fd` | Lightest tint |
| 100 | `#b3e8fa` | Light tint |
| 200 | `#80d9f7` | Light accent |
| 300 | `#4dcaf4` | Medium-light |
| 400 | `#1abaf1` | Medium |
| **500** | **`#10a6de`** | **Secondary brand color** |
| 600 | `#0d85b2` | Hover states |
| 700 | `#0a6486` | Active states |
| 800 | `#074359` | Deep accent |
| 900 | `#053244` | Very dark |
| 950 | `#03212d` | Deepest |

#### EcoTeal (Tertiary)
| Stop | Hex | Usage |
|------|-----|-------|
| 50 | `#e8f4f4` | Lightest tint |
| 100 | `#bfe0e0` | Light tint |
| 200 | `#96cccd` | Light accent |
| 300 | `#6db8b9` | Medium-light |
| 400 | `#44a4a6` | Medium |
| **500** | **`#207071`** | **Tertiary brand color** |
| 600 | `#1a5a5b` | Hover states |
| 700 | `#144345` | Active states |
| 800 | `#0d2d2e` | Deep accent |
| 900 | `#0a2223` | Very dark |
| 950 | `#071617` | Deepest |

### 2.2 Neutral-Teal Scale (Dark Mode Grays)

Custom desaturated scale, hue-locked at 200 with progressive desaturation (60% -> 6%).

| Stop | Hex | Role |
|------|-----|------|
| **50** | **`#F2F5F7`** | Foreground text (dark mode) |
| 100 | `#E5EAED` | Emphasis text |
| 200 | `#CBD5DB` | Secondary text |
| **300** | **`#A8B8C2`** | Muted foreground, chart axis text |
| **400** | **`#7A8D9A`** | Placeholder text, muted content |
| **500** | **`#5A6D7A`** | Disabled text |
| 600 | `#455661` | Subtle borders |
| **700** | **`#344149`** | Hover backgrounds, scrollbar thumb |
| **800** | **`#243038`** | Borders, grid lines, dividers |
| **900** | **`#152128`** | Card surfaces, subtle backgrounds |
| **950** | **`#040C10`** | Page background |

### 2.3 Semantic/Status Colors

| Name | Hex | Usage |
|------|-----|-------|
| Warning Amber | `#f59e0b` | Warning indicators |
| Destructive Red | `#ef4444` | Critical alerts, errors |
| Status Online | `rgb(4, 234, 170)` | Online/active status |
| Status Away | `rgb(245, 158, 11)` | Away/idle status |
| Status Busy | `rgb(239, 68, 68)` | Busy/error status |
| Status Offline | `rgb(156, 163, 175)` | Offline/inactive status |

#### Amber Scale
| Stop | Hex |
|------|-----|
| 50 | `#fff8eb` |
| 100 | `#ffecc6` |
| 200 | `#ffd98a` |
| 300 | `#ffc54e` |
| 400 | `#ffb224` |
| 500 | `#f59e0b` |
| 600 | `#d97706` |
| 700 | `#b45309` |
| 800 | `#92400e` |
| 900 | `#78350f` |
| 950 | `#451a03` |

### 2.4 Semantic Surface Tokens (CSS Custom Properties)

#### Dark Mode (`.dark` class)
```css
--background:         200 60% 4%;      /* #040C10 */
--foreground:         204 24% 96%;     /* #F2F5F7 */
--border:             200 30% 12%;     /* ~#1A2830 */
--card:               200 43% 7%;      /* #0A1419 */
--card-foreground:    204 24% 96%;     /* #F2F5F7 */
--card-border:        200 40% 8%;      /* ~#0C1D24 */
--popover:            200 35% 10%;     /* #0F1C23 */
--popover-foreground: 204 24% 96%;     /* #F2F5F7 */
--popover-border:     200 30% 12%;
--primary:            165 97% 46%;     /* #04eaaa */
--primary-foreground: 200 60% 4%;      /* #040C10 */
--secondary:          197 88% 47%;     /* #10a6de */
--secondary-foreground: 200 60% 4%;
--muted:              200 25% 16%;     /* ~#1F2F38 */
--muted-foreground:   203 18% 71%;     /* ~#A0B4C0 */
--accent:             200 30% 12%;     /* #243038 */
--accent-foreground:  204 24% 96%;
--destructive:        0 84% 35%;
--destructive-foreground: 204 24% 96%;
--input:              200 30% 12%;
--ring:               165 97% 46%;     /* #04eaaa */
```

#### Light Mode (`:root`)
```css
--background:         0 0% 96%;
--foreground:         0 0% 10%;
--border:             0 0% 88%;
--card:               0 0% 100%;
--card-foreground:    0 0% 10%;
--card-border:        0 0% 92%;
--popover:            0 0% 100%;
--popover-foreground: 0 0% 10%;
--primary:            160 93% 29%;
--primary-foreground: 0 0% 98%;
--secondary:          199 85% 28%;
--secondary-foreground: 0 0% 98%;
--muted:              0 0% 92%;
--muted-foreground:   0 0% 40%;
--accent:             0 0% 96%;
--accent-foreground:  0 0% 10%;
--destructive:        0 84% 45%;
--destructive-foreground: 0 0% 98%;
--input:              0 0% 88%;
--ring:               160 93% 29%;
```

### 2.5 Elevation Overlays
```css
/* Light Mode */
--elevate-1: rgba(0, 0, 0, 0.03);
--elevate-2: rgba(0, 0, 0, 0.08);

/* Dark Mode */
--elevate-1: rgba(4, 234, 170, 0.04);
--elevate-2: rgba(4, 234, 170, 0.09);
```

### 2.6 Chart Color Mapping (Tremor)

| Tremor Name | Maps To | Hex (500) |
|-------------|---------|-----------|
| `emerald` | EcoGreen | `#04eaaa` |
| `cyan` | EcoBlue | `#10a6de` |
| `teal` | EcoTeal | `#207071` |
| `amber` | Warning | `#f59e0b` |
| `slate` | Neutral-Teal | `#5A6D7A` |

---

## 3. Typography

### 3.1 Typeface Families

| Family | Usage | Stack |
|--------|-------|-------|
| **Montserrat** | Headings, body text, UI labels | `'Montserrat', -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif` |
| **Address Sans Pro** | Numerics, status values, overlines, captions, buttons | `'Address Sans Pro', -apple-system, BlinkMacSystemFont, sans-serif` |
| **SF Mono** | Code, monospace | `'SF Mono', Consolas, monospace` |

#### Address Sans Pro Weights Available
| Weight Name | Value |
|-------------|-------|
| Light | 300 |
| Regular | 400 |
| SemiBold | 600 |
| Bold | 700 |
| ExtraBold | 800 |

### 3.2 Heading Scale (Montserrat)

| Token | Size | Line Height | Letter Spacing | Weight |
|-------|------|-------------|----------------|--------|
| `heading-5xl` | 5rem (80px) | 1.1 | -0.02em | — |
| `heading-4xl` | 3.813rem (61px) | 1.1 | -0.02em | — |
| `heading-3xl` | 2.938rem (47px) | 1.15 | -0.02em | — |
| `heading-2xl` | 2.25rem (36px) | 1.2 | -0.02em | 700 |
| `heading-xl` | 1.688rem (27px) | 1.25 | -0.02em | — |
| `heading-lg` | 1.313rem (21px) | 1.3 | -0.02em | — |
| `heading-base` | 1rem (16px) | 1.4 | -0.02em | — |
| `heading-sm` | 0.75rem (12px) | 1.4 | -0.02em | — |
| `heading-xs` | 0.563rem (9px) | 1.4 | -0.02em | — |

### 3.3 Body Scale (Montserrat)

| Token | Size | Line Height |
|-------|------|-------------|
| `body-3xl` | 3rem (48px) | 1.2 |
| `body-2xl` | 2.5rem (40px) | 1.2 |
| `body-xl` | 2.063rem (33px) | 1.25 |
| `body-lg` | 1.75rem (28px) | 1.3 |
| `body-md` | 1.438rem (23px) | 1.35 |
| `body-base` | 1.188rem (19px) | 1.4 |
| `body-sm` | 1rem (16px) | 1.5 |
| `body-xs` | 0.688rem (11px) | 1.4 |
| `xs` | 0.75rem (12px) | 1rem |
| `micro` | 10px | 1.4 |

### 3.4 Semantic Heading Styles

```css
h1, .heading-hero {
  font-size: 2.25rem;
  font-weight: 800;
  line-height: 1.1;
  letter-spacing: -0.025em;
}

h2, .heading-section {
  font-size: 1.5rem;
  font-weight: 700;
  line-height: 1.2;
}

h3, .heading-card {
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.3;
}
```

### 3.5 Utility Text Styles

```css
/* Uppercase label (Address Sans Pro) */
.label-upper {
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.15em;
}

/* Overline (Address Sans Pro) */
.text-overline {
  font-family: 'Address Sans Pro';
  font-size: 0.625rem;
  font-weight: 500;
  line-height: 1;
  text-transform: uppercase;
  letter-spacing: 0.1em;
  color: hsl(var(--muted-foreground));
}

/* Caption (Address Sans Pro) */
.text-caption {
  font-family: 'Address Sans Pro';
  font-size: 0.625rem;
  font-weight: 400;
  line-height: 1.4;
  letter-spacing: 0.02em;
  font-feature-settings: "tnum";
  color: hsl(var(--muted-foreground));
}

/* Status Display Value (Address Sans Pro) */
.status-value {
  font-size: 2.5rem;       /* text-3xl = 40px */
  font-weight: 700;        /* Max: font-bold (700) */
  line-height: 1.2;
  font-family: 'Address Sans Pro';
  font-feature-settings: "tnum";
}

/* Status Label (Montserrat) */
.status-label {
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  font-family: 'Montserrat';
}
```

### 3.6 Chart Card Header Style (LOCKED)
```
Title:    text-lg font-semibold leading-none tracking-tight font-heading
Subtitle: text-sm text-muted-foreground mt-2
```

### 3.7 Weight Rule
**Maximum font weight: `font-bold` (700).** Never use `font-black` (900) or `font-extrabold` (800) in UI elements.

---

## 4. Spacing & Layout

**Base Spacing Unit:** `0.25rem` (4px)

### 4.1 Page Container
```css
.page-container {
  max-width: 1600px;
  margin: 0 auto;
  padding: 2rem 3rem;           /* 32px 48px */
}

@media (max-width: 768px) {
  .page-container {
    padding: 1.5rem 1rem;       /* 24px 16px */
  }
}
```

### 4.2 Dashboard Grid
```css
.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(12, 1fr);
  gap: 1.5rem;                  /* 24px */
}
```

**Column Spans:**
| Class | Span | Responsive (< 1024px) | Responsive (1024–1280px) |
|-------|------|------------------------|--------------------------|
| `.card-span-12` | 12 | 12 | 12 |
| `.card-span-8` | 8 | 12 | 12 |
| `.card-span-6` | 6 | 12 | 6 |
| `.card-span-4` | 4 | 12 | 6 |
| `.card-span-3` | 3 | 12 | 6 |

### 4.3 Status Cards Grid
```css
.status-cards-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.5rem;
}

/* Breakpoints */
@media (max-width: 1280px) { grid-template-columns: repeat(2, 1fr); }
@media (max-width: 768px)  { grid-template-columns: 1fr; }
```

### 4.4 Vehicles Grid
```css
.vehicles-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1.5rem;
}

/* Same breakpoints as status cards */
```

---

## 5. Border Radius

| Token | Value |
|-------|-------|
| `--radius` | `0.75rem` (12px) |
| `sm` | `0.5rem` (8px) |
| `md` | `0.75rem` (12px) |
| `lg` | `1rem` (16px) |
| `xl` | `1.25rem` (20px) |
| `2xl` | `1.5rem` (24px) |
| Full / Pill | `9999px` |

---

## 6. Shadows & Depth

### 6.1 Card Shadows

#### Light Mode
```css
.shadow-card {
  box-shadow:
    0 1px 3px rgba(0, 0, 0, 0.06),
    0 4px 12px rgba(0, 0, 0, 0.04);
}

.shadow-card-hover {
  box-shadow:
    0 4px 8px rgba(0, 0, 0, 0.08),
    0 8px 20px rgba(0, 0, 0, 0.06);
}
```

#### Dark Mode
```css
.shadow-card {
  box-shadow:
    0 4px 16px rgba(0, 0, 0, 0.3),
    0 1px 4px rgba(0, 0, 0, 0.2);
}

.shadow-card-hover {
  box-shadow:
    0 8px 32px rgba(0, 0, 0, 0.4),
    0 0 20px rgba(4, 234, 170, 0.12);  /* Subtle green glow */
}
```

### 6.2 Glow Effects
```css
.glow-primary {
  box-shadow: 0 0 20px rgba(4, 234, 170, 0.25);
}

.glow-success {
  box-shadow: 0 0 20px rgba(4, 234, 170, 0.2);
}

.glow-warning {
  box-shadow: 0 0 20px rgba(255, 68, 68, 0.25);
}
```

### 6.3 Button Shadow (Primary)
```css
/* Default */
box-shadow:
  0 1px 2px rgba(0, 0, 0, 0.1),
  0 4px 12px rgba(4, 234, 170, 0.2);

/* Hover */
box-shadow:
  0 2px 4px rgba(0, 0, 0, 0.12),
  0 6px 16px rgba(4, 234, 170, 0.3);
```

---

## 7. Glassmorphism

### 7.1 Glass Panel (General-Purpose)

#### Light Mode
```css
.glass-panel {
  backdrop-filter: blur(20px);
  border-radius: 1rem;
  background: rgba(255, 255, 255, 0.95);
  border: 1px solid rgba(0, 0, 0, 0.06);
  box-shadow:
    0 1px 3px rgba(0, 0, 0, 0.06),
    0 4px 12px rgba(0, 0, 0, 0.04);
}

.glass-panel:hover {
  background: rgba(255, 255, 255, 1);
  border-color: rgba(0, 0, 0, 0.1);
  box-shadow:
    0 4px 8px rgba(0, 0, 0, 0.08),
    0 8px 20px rgba(0, 0, 0, 0.06);
}
```

#### Dark Mode
```css
.dark .glass-panel {
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.15);
  box-shadow:
    0 4px 16px rgba(0, 0, 0, 0.3),
    0 1px 4px rgba(0, 0, 0, 0.2);
}

.dark .glass-panel:hover {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.25);
  box-shadow:
    0 8px 32px rgba(0, 0, 0, 0.4),
    0 0 20px rgba(4, 234, 170, 0.12);
}
```

### 7.2 Page Header (Sticky Glassmorphism)
```css
.page-header {
  position: sticky;
  top: 0;
  z-index: 100;
  backdrop-filter: blur(24px) saturate(180%);
  background: hsl(var(--background) / 0.82);
  border-bottom: 1px solid hsl(var(--border) / 0.35);
}

.dark .page-header {
  background: hsl(var(--background) / 0.78);
  border-bottom: 1px solid hsl(var(--border) / 0.2);
}
```

### 7.3 Glass Tab Group
```css
.tab-group-glass {
  background: rgba(21, 33, 40, 0.75);
  backdrop-filter: blur(20px) saturate(180%);
  border: 1px solid rgba(36, 48, 56, 0.8);
  box-shadow:
    0 4px 16px rgba(0, 0, 0, 0.3),
    0 1px 4px rgba(0, 0, 0, 0.2);
}

.tab-group-glass .tab-button.active {
  background: rgba(10, 20, 25, 0.9);
  border-color: rgba(36, 48, 56, 0.8);
}
```

### 7.4 Tooltip Glassmorphism

#### Light Mode
```css
background: rgba(255, 255, 255, 0.88);
backdrop-filter: blur(20px);
border: 1px solid rgba(0, 0, 0, 0.08);
box-shadow:
  0 8px 24px rgba(0, 0, 0, 0.1),
  0 2px 6px rgba(0, 0, 0, 0.04);
```

#### Dark Mode
```css
background: rgba(10, 20, 25, 0.85);
backdrop-filter: blur(20px);
border: 1px solid rgba(48, 64, 76, 0.5);
box-shadow:
  0 8px 32px rgba(0, 0, 0, 0.5),
  0 2px 8px rgba(0, 0, 0, 0.3),
  inset 0 1px 0 rgba(255, 255, 255, 0.08);
```

### 7.5 Chart Tooltip Glassmorphism (Dark)
```css
background: rgba(21, 33, 40, 0.9);
backdrop-filter: blur(20px);
border: 1px solid #243038;
box-shadow:
  0 8px 24px rgba(0, 0, 0, 0.4),
  0 2px 6px rgba(0, 0, 0, 0.2);
```

---

## 8. Border Patterns & Card Styles

### 8.1 Gradient Border Card
A card with a full gradient border using CSS mask technique.

```css
.gradient-border-card {
  position: relative;
  overflow: hidden;
}

.gradient-border-card::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(135deg, #0a6486 0%, #028c66 100%);  /* Light */
  -webkit-mask:
    linear-gradient(#fff 0 0) content-box,
    linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  filter: drop-shadow(0 2px 6px rgba(10, 100, 134, 0.12));
  pointer-events: none;
}

/* Dark mode */
.dark .gradient-border-card::before {
  background: linear-gradient(135deg, #10a6de 0%, #04eaaa 100%);
  filter: drop-shadow(0 0 8px rgba(4, 234, 170, 0.2));
}

.dark .gradient-border-card {
  background: radial-gradient(
    circle at top left,
    rgba(4, 234, 170, 0.03),
    rgba(16, 166, 222, 0.02),
    transparent 70%
  );
  background-color: #0A1419;
  backdrop-filter: blur(12px);
}
```

### 8.2 Status Card Gradient Border
Status cards use gradient `::before` pseudo-element with mask-composite for a 1.5px gradient stroke. Variant-specific gradients:

| Variant | Light Gradient | Dark Gradient |
|---------|---------------|---------------|
| Default | `135deg, rgba(10,100,134,0.3) → rgba(2,140,102,0.3)` | `135deg, rgba(16,166,222,0.3) → rgba(4,234,170,0.3)` |
| Critical | `135deg, rgba(185,28,28,0.3) → rgba(194,65,12,0.3)` | `135deg, rgba(239,68,68,0.25) → rgba(245,158,11,0.15)` |
| Success | `135deg, rgba(2,140,102,0.3) → rgba(10,100,134,0.3)` | `135deg, rgba(4,234,170,0.15) → rgba(16,166,222,0.08)` |
| Warning | `135deg, rgba(194,65,12,0.3) → rgba(161,98,7,0.3)` | `135deg, rgba(245,158,11,0.15) → rgba(234,179,8,0.08)` |
| Neutral | `135deg, rgba(10,10,10,0.15) → rgba(10,10,10,0.1)` | `135deg, rgba(203,213,219,0.15) → rgba(203,213,219,0.08)` |

### 8.3 Simple Card (card-with-corners)
```css
.card-with-corners {
  position: relative;
  padding: 1.25rem;
  border-radius: var(--radius);
  background: hsl(var(--card));
  border: 1px solid hsl(var(--border));
}
```

---

## 9. L-Shaped Corner Accent System

The signature VoltLink card hover effect. On hover, four L-shaped accent marks appear at each corner of the card, creating a precise, technical aesthetic.

### 9.1 Method A: CSS Mask Approach (`.shadcn-card` / `.card-with-corners`)

Uses a single `::after` pseudo-element with CSS `mask-image` to reveal only the four corner regions of a full border.

```css
.shadcn-card {
  position: relative;
  overflow: visible;
  --_ca: rgba(0, 0, 0, 0.15);       /* Light mode accent color */
  --_cs: 20px;                        /* Corner size */
}

.dark .shadcn-card {
  --_ca: rgba(242, 245, 247, 0.25);  /* Dark mode accent color */
}

.shadcn-card::after {
  content: '';
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  border: 1px solid var(--_ca);
  pointer-events: none;
  z-index: 2;
  opacity: 0;
  transition: opacity 0.25s ease;

  /* Mask reveals only 4 corner squares */
  mask-image:
    linear-gradient(#000, #000),
    linear-gradient(#000, #000),
    linear-gradient(#000, #000),
    linear-gradient(#000, #000);
  mask-size: var(--_cs) var(--_cs);       /* 20px x 20px */
  mask-position: 0 0, 100% 0, 0 100%, 100% 100%;
  mask-repeat: no-repeat;
}

.shadcn-card:hover::after {
  opacity: 1;
}
```

**Also used by `.card-with-corners .corner-accents`** (identical technique, applied via a child `<div>` instead of `::after`):
```css
.card-with-corners .corner-accents {
  position: absolute;
  inset: -1px;
  border-radius: inherit;
  pointer-events: none;
  z-index: 2;
  border: 1px solid rgba(0, 0, 0, 0.15);
  opacity: 0;
  transition: opacity 0.25s ease;
  mask-size: 20px 20px;
  mask-position: 0 0, 100% 0, 0 100%, 100% 100%;
  mask-repeat: no-repeat;
}

.dark .card-with-corners > .corner-accents {
  border-color: rgba(242, 245, 247, 0.25);
}

.card-with-corners:hover > .corner-accents {
  opacity: 1;
}
```

### 9.2 Method B: Four Positioned Elements (`.hover-accent-card`)

Uses four individual `<span>` elements, one per corner. Each is a small L-shaped bracket using CSS borders.

```css
.hover-accent-card {
  position: relative;
  overflow: hidden;
}

.accent-corner {
  position: absolute;
  width: 12px;
  height: 12px;
  opacity: 0;
  transition: opacity 0.25s ease;
  pointer-events: none;
  z-index: 2;
}

/* Top-Left */
.accent-corner-tl {
  top: -1px;
  left: -1px;
  border-top: 2px solid;
  border-left: 2px solid;
  border-top-left-radius: inherit;
}

/* Top-Right */
.accent-corner-tr {
  top: -1px;
  right: -1px;
  border-top: 2px solid;
  border-right: 2px solid;
  border-top-right-radius: inherit;
}

/* Bottom-Left */
.accent-corner-bl {
  bottom: -1px;
  left: -1px;
  border-bottom: 2px solid;
  border-left: 2px solid;
  border-bottom-left-radius: inherit;
}

/* Bottom-Right */
.accent-corner-br {
  bottom: -1px;
  right: -1px;
  border-bottom: 2px solid;
  border-right: 2px solid;
  border-bottom-right-radius: inherit;
}

.hover-accent-card:hover > .accent-corner {
  opacity: 1;
}
```

**HTML structure for Method B:**
```html
<div class="hover-accent-card rounded-lg border ...">
  <span class="accent-corner accent-corner-tl" style="border-color: #04eaaa"></span>
  <span class="accent-corner accent-corner-tr" style="border-color: #04eaaa"></span>
  <span class="accent-corner accent-corner-bl" style="border-color: #04eaaa"></span>
  <span class="accent-corner accent-corner-br" style="border-color: #04eaaa"></span>
  <!-- Card content -->
</div>
```

### 9.3 GSAP Hover Lift (Companion Animation)

Cards with `.card-with-corners` or `.status-card-gradient` automatically receive GSAP-powered hover lift:

```javascript
// On mouseenter: lift 2px
gsap.to(element, { y: -2, duration: 0.3, ease: "power2.out" });

// On mouseleave: reset
gsap.to(element, { y: 0, duration: 0.3, ease: "power2.out" });
```

---

## 10. Elevation System

A layered brightness-adjustment system for interactive surfaces. Uses `::before` (toggle state) and `::after` (hover/active state) pseudo-elements that stack and compound.

### 10.1 Hover Elevation
```css
.hover-elevate:hover::after {
  background-color: var(--elevate-1);   /* rgba(0,0,0,0.03) light / rgba(4,234,170,0.04) dark */
}

.hover-elevate-2:hover::after {
  background-color: var(--elevate-2);   /* rgba(0,0,0,0.08) light / rgba(4,234,170,0.09) dark */
}
```

### 10.2 Active Elevation
```css
.active-elevate:active::after {
  background-color: var(--elevate-1);
}

.active-elevate-2:active::after {
  background-color: var(--elevate-2);
}
```

### 10.3 Toggle Elevation
```css
.toggle-elevate.toggle-elevated::before {
  background-color: var(--elevate-2);
}
```

### 10.4 Escape Hatches
```css
.no-default-hover-elevate  { /* Disables hover brightness adjustment */ }
.no-default-active-elevate { /* Disables active brightness adjustment */ }
```

---

## 11. Button System

### 11.1 Primary Button
```css
.btn-primary {
  padding: 0.75rem 1.5rem;
  border-radius: var(--radius);
  font-family: 'Address Sans Pro';
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  background-image: linear-gradient(135deg, #04eaaa 0%, #10a6de 100%);
  color: #0a0a0a;
  box-shadow:
    0 1px 2px rgba(0, 0, 0, 0.1),
    0 4px 12px rgba(4, 234, 170, 0.2);
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.3s ease;
}

.btn-primary:hover {
  transform: translateY(-1px);
  box-shadow:
    0 2px 4px rgba(0, 0, 0, 0.12),
    0 6px 16px rgba(4, 234, 170, 0.3);
}

.btn-primary:active {
  transform: translateY(0);
}

.btn-primary svg {
  width: 18px;
  height: 18px;
}
```

### 11.2 Secondary Button
```css
.btn-secondary {
  padding: 0.75rem 1.5rem;
  border-radius: var(--radius);
  font-family: 'Address Sans Pro';
  font-size: 0.875rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  background: transparent;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  transition: all 0.3s ease;
}

/* Light Mode */
border: 1.5px solid rgba(10, 10, 10, 0.15);
color: rgba(10, 10, 10, 0.9);

.btn-secondary:hover {
  background: rgba(10, 10, 10, 0.04);
  border-color: rgba(10, 10, 10, 0.25);
  transform: translateY(-1px);
}

/* Dark Mode */
.dark .btn-secondary {
  border: 1.5px solid rgba(255, 255, 255, 0.15);
  color: rgba(255, 255, 255, 0.9);
}

.dark .btn-secondary:hover {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(255, 255, 255, 0.25);
}
```

### 11.3 Subtle Icon Button Pattern
```
bg-muted text-muted-foreground hover:text-foreground
```

---

## 12. Tab System

### 12.1 Tab Group Container
```css
.tab-group {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem;
  border-radius: 1rem;
  background: hsl(var(--muted) / 0.4);
  border: 1px solid hsl(var(--border) / 0.4);
}
```

### 12.2 Tab Button
```css
.tab-button {
  padding: 0.375rem 0.75rem;
  border-radius: calc(var(--radius) - 2px);
  font-size: 0.875rem;
  font-weight: 600;
  border: 1px solid transparent;
  background: transparent;
  white-space: nowrap;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  color: hsl(var(--muted-foreground));
  transition: all 0.15s ease;
}

.tab-button:hover {
  color: hsl(var(--foreground));
  background: hsl(var(--background) / 0.5);
}

.tab-button.active {
  color: hsl(var(--foreground));
  background: hsl(var(--background));
  border-color: hsl(var(--border) / 0.6);
  box-shadow: 0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.06);
}

.tab-button svg {
  width: 18px;
  height: 18px;
}
```

### 12.3 Vertical Tab Group
```css
.tab-group-vertical {
  flex-direction: column;
  align-items: stretch;
  gap: 0.375rem;
}

.tab-group-vertical .tab-button {
  display: block;
  text-align: left;
  width: 200px;
  padding: 0.625rem 0.75rem;
  border-radius: var(--radius);
  white-space: normal;
}
```

---

## 13. Badge System

### 13.1 Badge Variants
```css
/* Critical (Red) */
.badge-critical {
  display: inline-flex;
  align-items: center;
  padding: 0.25rem 0.625rem;
  border-radius: 9999px;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  background: rgba(239, 68, 68, 0.10);
  color: #ef4444;
  border: 1px solid rgba(239, 68, 68, 0.25);
}

/* Warning (Amber) */
.badge-warning {
  background: rgba(245, 158, 11, 0.15);
  color: #f59e0b;
  border: 1px solid rgba(245, 158, 11, 0.2);
}

/* Success (Green) */
.badge-success {
  background: rgba(4, 234, 170, 0.15);
  color: #04eaaa;
  border: 1px solid rgba(4, 234, 170, 0.2);
}

/* Light mode success uses darker text */
.light .badge-success { color: #028c66; }
```

### 13.2 Red Standard (LOCKED)
```
bg-red-500/10 text-red-500 border-red-500/25
```

---

## 14. Input & Search Fields

### 14.1 Search Input
```css
.search-input {
  width: 100%;
  max-width: 450px;
  padding: 0.75rem 1rem 0.75rem 2.75rem;   /* Left padding for icon */
  border-radius: var(--radius);
  font-size: 0.875rem;
  outline: none;
  transition: all 0.2s ease;
}

/* Light Mode */
background: rgba(10, 10, 10, 0.04);
color: rgba(10, 10, 10, 0.9);
border: 1px solid rgba(10, 10, 10, 0.1);
placeholder-color: rgba(10, 10, 10, 0.4);

.search-input:focus {
  background: rgba(10, 10, 10, 0.06);
  border-color: rgba(2, 140, 102, 0.4);
  box-shadow: 0 0 0 3px rgba(2, 140, 102, 0.08);
}

/* Dark Mode */
.dark .search-input {
  background: rgba(242, 245, 247, 0.06);
  color: #E5EAED;
  border: 1px solid rgba(242, 245, 247, 0.08);
  placeholder-color: #7A8D9A;
}

.dark .search-input:focus {
  background: rgba(242, 245, 247, 0.1);
  border-color: rgba(4, 234, 170, 0.4);
  box-shadow: 0 0 0 3px rgba(4, 234, 170, 0.08);
}
```

### 14.2 General Input Focus Style
```css
/* Light: green-700 toned */
border-color: rgba(2, 140, 102, 0.4);
box-shadow: 0 0 0 3px rgba(2, 140, 102, 0.08);

/* Dark: eco-green-500 */
border-color: rgba(4, 234, 170, 0.4);
box-shadow: 0 0 0 3px rgba(4, 234, 170, 0.08);
```

### 14.3 Stepper Input (Number Input)
```css
.stepper-value-input {
  appearance: none;
  outline: none;
  border: none;
  box-shadow: none;
  background: transparent;
}

/* Parent wrap focus */
.stepper-input-wrap:has(.stepper-value-input:focus) {
  border-color: rgba(4, 234, 170, 0.4);
  box-shadow: 0 0 0 3px rgba(4, 234, 170, 0.08);
}
```

### 14.4 Range Slider
```css
.stepper-range-slider {
  height: 8px;
  border-radius: 9999px;
  background: linear-gradient(
    to right,
    #207071 0%,
    #207071 var(--slider-fill, 0%),
    hsl(var(--muted) / 0.4) var(--slider-fill, 0%),
    hsl(var(--muted) / 0.4) 100%
  );
}

/* Thumb */
width: 18px; height: 18px;
border-radius: 50%;
background: #04eaaa;
border: 2px solid hsl(var(--background));
box-shadow: 0 0 0 2px rgba(4, 234, 170, 0.2);

/* Thumb hover */
box-shadow: 0 0 0 4px rgba(4, 234, 170, 0.25);
```

---

## 15. Status Card System

### 15.1 Base Structure
```css
.status-card-gradient {
  position: relative;
  padding: 1.5rem;
  border-radius: 1rem;
  min-height: 180px;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  overflow: hidden;
  transition: background 0.3s ease, box-shadow 0.3s ease;
}
```

### 15.2 Icon Container
```css
.status-icon-minimal {
  width: 40px;
  height: 40px;
  border-radius: var(--radius);
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Scale on card hover */
.status-card-gradient:hover .status-icon-minimal {
  transform: scale(1.1);
}
```

### 15.3 Icon Background Colors

| Variant | Light BG | Light Color | Dark BG | Dark Color |
|---------|----------|-------------|---------|------------|
| Critical | `rgba(239,68,68,0.12)` | `#b91c1c` | `rgba(239,68,68,0.10)` | `#ef4444` |
| Success | `rgba(4,234,170,0.12)` | `#028c66` | `rgba(4,234,170,0.15)` | `#04eaaa` |
| Warning | `rgba(245,158,11,0.12)` | `#c2410c` | `rgba(245,158,11,0.15)` | `#f59e0b` |
| Neutral | `rgba(16,166,222,0.12)` | `#0a6486` | `rgba(16,166,222,0.15)` | `#10a6de` |

### 15.4 Card Fill (Dark Mode)
```css
/* Default */
background: radial-gradient(circle at top left,
    rgba(4, 234, 170, 0.03),
    rgba(16, 166, 222, 0.02),
    transparent 70%);
background-color: rgba(4, 12, 16, 0.5);
backdrop-filter: blur(12px);

/* Hover */
background-color: rgba(4, 12, 16, 0.6);
```

---

## 16. Tooltip System

### 16.1 Label Tooltip (`.voltlink-tooltip`)

| Property | Light | Dark |
|----------|-------|------|
| Background | `rgba(255,255,255,0.88)` | `rgba(10,20,25,0.85)` |
| Backdrop Filter | `blur(20px)` | `blur(20px)` |
| Border | `1px solid rgba(0,0,0,0.08)` | `1px solid rgba(48,64,76,0.5)` |
| Text Color | `#1a1a1a` | `#F2F5F7` |
| Font Family | Montserrat | Montserrat |

### 16.2 Data Tooltip (`.voltlink-data-tooltip`)
Same glassmorphism as label tooltip, with `max-width: 280px`.

**Internal text classes:**
| Class | Light Color | Dark Color |
|-------|-------------|------------|
| `.vdt-muted` | `rgba(0,0,0,0.5)` | `#7A8D9A` |
| `.vdt-emphasis` | `#1a1a1a` | `#F2F5F7` |
| `.vdt-value` | `#333` | `#E5EAED` |
| `.vdt-divider` | `1px solid rgba(0,0,0,0.08)` | `1px solid #243038` |

### 16.3 Map Tooltip (`.map-tooltip-glass`)
Includes SoC-status-aware gradient `::before` borders:
- `.soc-healthy` — Green-to-blue gradient border
- `.soc-warning` — Amber gradient border
- `.soc-critical` — Red-to-amber gradient border
- `.soc-charging` — Blue-to-green gradient border

Has directional arrow (`.map-tooltip-arrow`) with matching gradient border edges.

---

## 17. Chart & Data Visualization

### 17.1 Chart Axis Styles (LOCKED)
```css
/* Tick text */
fill: #A8B8C2;
font-family: 'Montserrat', -apple-system, sans-serif;
font-size: 0.875rem;

/* Grid lines */
stroke: #243038;
```

### 17.2 Donut Chart Segment Gaps
```css
.recharts-pie-sector path {
  stroke: hsl(var(--card));
  stroke-width: 3px;
}
```

### 17.3 Chart Tooltip Text (Dark)
```css
/* Muted label */
color: #7A8D9A;
font-family: 'Montserrat';
font-size: 0.875rem;

/* Emphasis value */
color: #F2F5F7;
font-weight: 700;
font-family: 'Address Sans Pro', 'Montserrat';
font-size: 0.875rem;

/* Borders */
border-color: #243038;
```

### 17.4 Color Assignment
All Tremor chart `colors` props use only: `emerald`, `cyan`, `teal`, `amber`, `slate`.

---

## 18. Animation & Motion

### 18.1 Keyframes

| Name | Description | Duration | Easing |
|------|-------------|----------|--------|
| `fade-in` | Translate Y 8px + fade | 0.5s | ease-out |
| `slide-up` | Translate Y 40px + fade | 0.6s | cubic-bezier(0.34, 1.56, 0.64, 1) |
| `pulse-glow` | Box-shadow pulse (green) | 2s | ease-in-out, infinite |
| `pulse-border` | Border-color pulse (red) | 2s | ease-in-out, infinite |
| `float` | Translate Y -4px bob | 6s | ease-in-out, infinite |
| `glow-ring` | Box-shadow ring pulse | 2s | ease-in-out, infinite |
| `shimmer` | Background position sweep | 2s | linear, infinite |
| `pulse-critical` | Expanding red ring | 2s | ease-in-out, infinite |
| `glow-critical` | Red box-shadow pulse | 2s | ease-in-out, infinite |
| `glow-charging` | Blue box-shadow pulse | 2s | ease-in-out, infinite |
| `glow-low` | Amber box-shadow pulse | 2s | ease-in-out, infinite |

### 18.2 Animation Classes
```css
.animate-fade-in:      fade-in 0.5s ease-out forwards
.animate-slide-up:     slide-up 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards
.animate-pulse-glow:   pulse-glow 2s ease-in-out infinite
.animate-pulse-border: pulse-border 2s ease-in-out infinite
.animate-float:        float 6s ease-in-out infinite
.animate-glow-ring:    glow-ring 2s ease-in-out infinite
.animate-shimmer:      shimmer 2s linear infinite
.animate-pulse-critical: pulse-critical 2s ease-in-out infinite
```

### 18.3 Shimmer Overlay
```css
.shimmer-overlay {
  position: absolute;
  top: 0; left: -100%;
  width: 100%; height: 100%;
  background: linear-gradient(90deg,
    transparent 0%,
    rgba(255, 255, 255, 0.4) 50%,
    transparent 100%);
  pointer-events: none;
  z-index: 1;
}
```

### 18.4 Shimmer Background
```css
.shimmer-bg {
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.04), transparent);
  background-size: 200% 100%;
  animation: shimmer 2s linear infinite;
}
```

### 18.5 Reduced Motion
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 19. Icons

**Primary Library:** Phosphor Icons (duotone weight, 24px default)
**Legacy/Utility:** Lucide React

**Standard Sizes:**
- Tab/button icons: 18px
- Status card icons: 24px (within 40px container)
- Map markers: 32px container

---

## 20. Accessibility

**Standard:** WCAG 2.1 AA

**Focus Indicators:**
```css
:focus-visible {
  outline: none;
  ring: 2px;
  ring-color: hsl(var(--ring));         /* #04eaaa */
  ring-offset: 2px;
  ring-offset-color: hsl(var(--background));
}
```

**Scrollbar Styling:**
```css
.scrollbar-thin {
  scrollbar-width: thin;
  scrollbar-color: hsl(var(--neutral-teal-700)) transparent;
}

.scrollbar-thin::-webkit-scrollbar { width: 4px; }
.scrollbar-thin::-webkit-scrollbar-track { background: transparent; }
.scrollbar-thin::-webkit-scrollbar-thumb {
  background-color: hsl(var(--neutral-teal-700));
  border-radius: 4px;
}
```

---

## Appendix: Alert Variants

```css
/* Light Mode */
.alert-critical { background: rgba(255,68,68,0.08);   border-color: rgba(255,68,68,0.2); }
.alert-warning  { background: rgba(245,158,11,0.08);  border-color: rgba(245,158,11,0.2); }
.alert-info     { background: rgba(16,166,222,0.08);  border-color: rgba(16,166,222,0.2); }

/* Dark Mode */
.dark .alert-critical { background: rgba(255,68,68,0.12);  border-color: rgba(255,68,68,0.3); }
.dark .alert-warning  { background: rgba(245,158,11,0.12); border-color: rgba(245,158,11,0.3); }
.dark .alert-info     { background: rgba(16,166,222,0.1);  border-color: rgba(16,166,222,0.25); }
```

## Appendix: Action Menu Item

```css
.action-menu-item {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  background: transparent;
  color: hsl(var(--foreground));
  transition: background 0.15s ease, color 0.15s ease;
}

.action-menu-item:hover {
  background: hsl(var(--muted) / 0.6);
}

.action-menu-item--danger {
  color: hsl(var(--destructive));
}

.action-menu-item--danger:hover {
  background: hsl(var(--destructive) / 0.1);
}
```

## Appendix: Card Meta Row

```css
.card-meta-row {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  font-size: 0.875rem;
  color: hsl(var(--neutral-teal-300));
}

.card-meta-row .card-meta-icon {
  width: 1.5rem;
  height: 1.5rem;
  border-radius: 9999px;
  background: hsl(var(--muted) / 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
}

.card-meta-row .card-meta-value {
  margin-left: auto;
  text-align: right;
  font-weight: 500;
  color: hsl(var(--foreground));
}
```

---

*End of VoltLink Design System Specification v1.0*
