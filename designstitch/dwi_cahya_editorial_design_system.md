---
name: "Dwi Cahya — Swiss Monochrome Editorial"
description: "Ultra-minimal, monochrome Swiss-grid design system for M. Dwi Cahya Winantio's full-stack developer portfolio."
---

## Overview

A calm, precise, and confident editorial design system built on strict Swiss typographic hierarchy, generous negative space, and a pure monochrome palette. Designed for a full-stack developer portfolio that reads like an architectural monograph—letting oversized `Inter Tight` display type, `JetBrains Mono` index markers, and razor-thin `1px` dividers carry the entire visual rhythm without decorative color or elevation.

## Colors

Strict monochrome palette with zero accent hues. Light sections rest on `#FAFAFA` canvas with `#FFFFFF` card surfaces and `#E6E6E6` hairline dividers. Dark editorial sections invert cleanly to `#0A0A0A` canvas with `#141414` surfaces and `#FAFAFA` text. Interactive states use crisp black/white inversion.

```yaml
colors:
  divider: "#E6E6E6"
  text-body: "#4A4A4A"
  text-secondary: "#8A8A8A"
  light:
    background: "#FAFAFA"
    on-background: "#0A0A0A"
    surface: "#FFFFFF"
    on-surface: "#0A0A0A"
    primary: "#0A0A0A"
    on-primary: "#FAFAFA"
    outline: "#E6E6E6"
  dark:
    background: "#0A0A0A"
    on-background: "#FAFAFA"
    surface: "#141414"
    on-surface: "#FAFAFA"
    primary: "#FAFAFA"
    on-primary: "#0A0A0A"
    outline: "#262626"
```

## Typography

Three-role typographic system pairing tight, architectural display headlines (`Inter Tight`) with highly legible editorial body copy (`Inter`) and tabular technical metadata (`JetBrains Mono`). Display names and hero statements are set uppercase with `-0.03em` tracking; mono labels are `12px` uppercase for index numbers (`01 / 06`) and year tags (`(2026)`).

```yaml
typography:
  display-xl:
    fontFamily: "Inter Tight"
    fontSize: 144px
    fontWeight: 700
    lineHeight: 136px
    letterSpacing: -0.03em
  display-xl-mobile:
    fontFamily: "Inter Tight"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.03em
  display-ai:
    fontFamily: "Inter Tight"
    fontSize: 120px
    fontWeight: 600
    lineHeight: 116px
    letterSpacing: -0.03em
  display-ai-mobile:
    fontFamily: "Inter Tight"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.03em
  display-lg:
    fontFamily: "Inter Tight"
    fontSize: 64px
    fontWeight: 600
    lineHeight: 68px
    letterSpacing: -0.03em
  display-lg-mobile:
    fontFamily: "Inter Tight"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.03em
  statement-lg:
    fontFamily: "Inter Tight"
    fontSize: 96px
    fontWeight: 600
    lineHeight: 98px
    letterSpacing: -0.03em
  statement-lg-mobile:
    fontFamily: "Inter Tight"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.03em
  headline-lg:
    fontFamily: "Inter Tight"
    fontSize: 40px
    fontWeight: 600
    lineHeight: 46px
    letterSpacing: -0.02em
  headline-lg-mobile:
    fontFamily: "Inter Tight"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.02em
  card-title:
    fontFamily: "Inter Tight"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: "Inter Tight"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.02em
  body-xl:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 400
    lineHeight: 32px
    letterSpacing: 0em
  body-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 400
    lineHeight: 29px
    letterSpacing: 0em
  body-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
    letterSpacing: 0em
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0em
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.06em
```

## Layout & Spacing

A disciplined 12-column Swiss grid with `24px` gutters and `120px` outer page margins on desktop (`24px` on mobile). Major editorial sections are separated by a generous `160px` vertical rhythm (`80px` on mobile) and anchored by `1px` full-bleed or container-width hairline dividers.

```yaml
spacing:
  gutter-xs: 8px
  gutter-sm: 16px
  gutter-md: 24px
  gutter-lg: 48px
  gutter-xl: 80px
  section: 160px
  page-margin: 120px
  page-margin-mobile: 24px
```

## Elevation & Depth

Strictly flat, grain-free editorial surfaces. No drop shadows heavier than a faint `1px` `#E6E6E6` (light) or `#262626` (dark) outline. Visual hierarchy is established entirely through typographic scale, generous negative space, surface polarity shifts (`#FAFAFA` vs `#0A0A0A`), and razor-thin `1px` dividers.

## Shapes

Sharp, architectural geometry (`0px` to `4px` on image frames and cards). Full pill radii (`9999px`) are reserved exclusively for small action buttons, navigation pills, and compact metadata tags.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  full: 9999px
```

## Motion & Micro-interaction

Crisp, immediate state transitions. Interactive links, buttons, and rows invert cleanly between black and white (`#0A0A0A` ↔ `#FAFAFA`) with zero bounce or blur. Arrow glyphs (`↗`) nudge subtly on hover without shifting layout.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
```

## Voice & Content Strategy

Calm, direct, and technically grounded, with subtle wit in micro-copy. Use concrete engineering outcomes, real system names, and authentic project metrics rather than buzzwords. Index numbers (`01 / 06`) and parenthetical years (`(2026)`) stay uppercase in `JetBrains Mono`. Action labels are concise and verb-led (`Book a call`, `View case study ↗`, `Explore archive ↗`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do** use strict monochrome tokens (`#FAFAFA`, `#FFFFFF`, `#E6E6E6`, `#0A0A0A`, `#4A4A4A`, `#8A8A8A`, `#141414`).
- **Do** use black/white inversion for button and link hover/active states.
- **Do** keep cards image-first with a compact `JetBrains Mono` caption below.
- **Don't** use any accent color, gradients, neon glows, or glassmorphism (`backdrop-blur`).
- **Don't** apply drop shadows heavier than a faint `1px` outline.
- **Don't** round cards beyond `4px`; reserve `9999px` strictly for small pills and buttons.
