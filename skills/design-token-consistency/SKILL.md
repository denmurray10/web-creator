---
name: design-token-consistency
description: |
  Enforce one coherent visual system across a whole page. Extract the artifact's implicit tokens — type scale, spacing scale, color roles, radii, shadows, motion — detect where sections drift from them, and converge everything onto a single system. Section-to-section drift is what most reads as "AI-generated": each block is individually fine but subtly different from its neighbours.
triggers:
  - "token consistency"
  - "design system consistency"
  - "make it coherent"
  - "sections look different"
  - "unify the styles"
  - "consistent spacing and type"
od:
  mode: utility
  category: design-systems
  preview:
    type: html
  craft:
    requires:
      - typography
      - typography-hierarchy
      - color
      - anti-ai-slop
  example_prompt: |
    Run design-token-consistency on the current artifact: extract the type/spacing/color system it is implicitly using, find the sections that drift, and unify them onto one scale.
---

# Design Token Consistency

Generated pages are often built section by section, so each section quietly invents
its own spacing, its own heading size, its own shade of the accent. Individually
each looks acceptable; together they read as incoherent — the tell that something
was assembled, not designed. This skill makes the whole page speak one language.

Use it on any runnable HTML/CSS artifact after the content and layout exist. If an
Open Design system (`DESIGN.md`) is active, that system is the source of truth and
this skill conforms the page to it rather than inventing a new one.

## Step 1 — Extract the implicit system

Read the CSS/inline styles and inventory what is *actually* in use:

- **Type scale.** Every distinct `font-size` and its role (display, h1–h6, body,
  caption). List them; a coherent page uses ~5–7 steps, not seventeen.
- **Spacing scale.** Every distinct margin/padding/gap value. Coherent pages step
  on a consistent base (e.g. 4/8px multiples), not arbitrary numbers.
- **Color roles.** Every color and the role it plays (bg, surface, text, muted
  text, border, accent, accent-hover, semantic states). Cluster near-duplicates —
  `#2563eb` and `#2564ec` are the same intended token.
- **Radii, shadows, borders, motion.** The distinct values for each.

## Step 2 — Find the drift

Flag, with the section it appears in:

- Near-duplicate values that should be one token (three "gray-ish" text colors;
  `15px`, `16px`, `17px` body sizes; `11px`/`12px`/`13px` radii).
- One-off sizes/spacings that don't belong to any step.
- The same role rendered differently across sections (card padding of 20px here,
  28px there; heading sizes that don't match between two H2s).
- Accent or semantic colors that shift hue/shade between sections.

## Step 3 — Converge

- Pick the smallest coherent set that covers the real needs: a stepped type scale,
  a base-unit spacing scale, a named color-role set, one radius system, one shadow
  ramp, one motion curve/duration pair.
- Define them once as CSS custom properties (or conform to the active `DESIGN.md`
  tokens) and replace the scattered literals with the tokens.
- Snap off-scale values to the nearest step. Collapse duplicate colors to their
  role token. Do not invent new brand decisions — you are unifying what exists,
  not restyling; respect `anti-ai-slop` and keep the user's intent.
- Verify heading hierarchy follows `typography-hierarchy`: sizes, weights, and
  spacing express level, and no two levels collide.

## Guardrails

- If a design system is active, conform to it; never fork a competing set of tokens.
- Consistency is not monotony — intentional emphasis (a hero larger than the scale,
  a deliberately loud CTA) is allowed when it is clearly a decision, not drift.
- Re-render after converging to confirm nothing visually regressed.

## Handoff

- The token set you converged on (the scales and roles), briefly.
- The drift you removed, grouped by kind (color / type / spacing / radius).
- Any intentional exception you kept and why.

## Best pairings

- Run before **visual-qa-loop**'s final pass so critique judges a coherent page;
  pair with **extract-design-system** work when the goal is to promote the unified
  tokens into a reusable `DESIGN.md`.
