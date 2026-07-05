---
name: responsive-audit
description: |
  Verify a page actually survives real screen widths and repair what breaks. Render across mobile, tablet, and desktop, detect overflow, overlap, broken layout, and cramped-or-endless mobile sections, then fix the root cause. Responsive breakage is the single most common "this looks broken" failure in generated pages, and the generator never sees it because it works at one width.
triggers:
  - "responsive audit"
  - "responsive check"
  - "breakpoint check"
  - "mobile layout check"
  - "does this work on mobile"
  - "check small screens"
od:
  mode: utility
  category: creative-direction
  preview:
    type: html
  craft:
    requires:
      - typography
      - state-coverage
      - accessibility-baseline
  example_prompt: |
    Run responsive-audit on the current artifact: render at 375, 768, and 1280, find any overflow or broken layout, and fix it at the root.
---

# Responsive Audit

A generated page is usually authored at one width and looks fine there. It breaks
at the widths you didn't look at — and that break is what a user notices first.
This skill renders the real range and repairs the failures at their source.

Use it on any runnable HTML artifact, ideally after `visual-qa-loop` has settled
the desktop composition.

## Render matrix

Capture full-height screenshots at each width. Include a wide desktop so
max-width behaviour is checked at both ends.

- Mobile — 375 × 812 (and sanity-check 320 for the narrowest common case)
- Tablet — 768 × 1024
- Desktop — 1280 × 800
- Wide — 1440+ (does content stretch ugly, or is it capped and centred?)

Rotate mentally: if the page has meaningful landscape use (galleries, video),
also check a short viewport height.

## Failure classes to hunt

At every width, look for:

- **Horizontal overflow.** Any element wider than the viewport; a page that
  scrolls sideways. Usual causes: fixed `px` widths, `100vw` with scrollbars,
  non-wrapping flex rows, oversized images without `max-width: 100%`, long
  unbroken strings.
- **Overlap / collision.** Absolutely-positioned elements that stack at narrow
  widths; text under a fixed header; hero text over an image with no space.
- **Broken grid.** Multi-column grids that don't collapse; columns squeezed to
  unreadable widths instead of stacking.
- **Type that doesn't scale.** Giant desktop headings that don't shrink on mobile
  (clamp them); body line length that becomes too long on wide screens or too
  short on mobile.
- **Cramped or endless mobile.** Sections jammed to the screen edges (missing
  inline padding) or a section that becomes an exhausting vertical wall.
- **Touch ergonomics.** Targets too small or too close to tap on mobile; hover-only
  affordances with no tap equivalent.
- **Responsive state.** The mobile nav (hamburger/drawer) opens, closes, traps
  focus correctly, and doesn't leak the desktop menu — see `state-coverage`.

## Repair rules

- Fix the **root cause**, not the symptom: prefer fluid units (`%`, `fr`,
  `min()/max()/clamp()`), `max-width: 100%` on media, logical inline padding,
  and grid/flex that wraps, over one-off width overrides.
- Add breakpoints where the layout genuinely needs to change, not at arbitrary
  device sizes. Let content decide the break.
- After each fix, re-render the affected width and confirm no regression at the
  others (fixing mobile must not break desktop).

## Handoff

- The four (or five) screenshots, or a static-mode note if you could not render.
- Each failure fixed, grouped by width, and any that remain with the reason.
- The width most at risk if further changes are made.

## Best pairings

- Run alongside **accessibility-audit** (target size and contrast often fail only
  at mobile) and inside **visual-qa-loop** as the breakpoint specialist.
