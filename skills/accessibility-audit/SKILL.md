---
name: accessibility-audit
description: |
  Turn the accessibility baseline from a rule the model is told to follow into an audit that catches and fixes real violations. Run axe-core (or the manual WCAG-AA checklist when tooling is absent) against a generated page, then repair contrast, focus, labelling, landmark, keyboard-order, and reduced-motion failures. Catches the most common visible defects — unreadable low-contrast text, invisible focus, unlabelled controls — that make output feel broken.
triggers:
  - "accessibility audit"
  - "a11y check"
  - "wcag audit"
  - "contrast check"
  - "keyboard navigation check"
  - "screen reader check"
  - "run axe"
od:
  mode: utility
  category: creative-direction
  preview:
    type: html
  craft:
    requires:
      - accessibility-baseline
      - color
      - form-validation
      - rtl-and-bidi
      - state-coverage
  example_prompt: |
    Run accessibility-audit on the current artifact: check contrast, focus visibility, form labels, landmarks, heading order, and reduced-motion, then fix every serious violation.
---

# Accessibility Audit

The `accessibility-baseline` craft rule tells you what good looks like. This skill
*checks* whether the page actually meets it and repairs what does not. Accessibility
failures are also the most common **visible** quality defects — text nobody can read,
a focus ring nobody can see, a button a screen reader calls "button" — so fixing them
raises perceived quality, not just compliance.

Use it on any runnable HTML artifact, ideally right after generation and again after
`visual-qa-loop` settles the layout.

## Run the audit

Prefer the automated pass; fall back to manual only when tooling is truly absent.

1. **Automated (preferred).** If the environment has Node, run axe-core against the
   rendered page — it catches ~40% of issues deterministically and never gets tired.
   See `references/axe-runner.md` for a zero-config snippet that loads the artifact
   in headless Chromium and prints violations grouped by impact.
2. **Manual (fallback).** When you cannot run axe, work `references/wcag-checklist.md`
   by hand against the source and, if you can render, the screenshots. State in the
   handoff that the audit was manual.

## What to check and fix

Fix every violation at **serious** or **critical** impact. Triage **moderate** and
**minor** after.

- **Contrast (WCAG AA).** Body text and icons ≥ 4.5:1; large text (≥ 24px, or 19px
  bold) and UI component boundaries ≥ 3:1. Compute from the *actual* color values,
  including text over gradients and images — check the worst-case pixel, not the
  average. Fix by adjusting the token, not by nudging one element.
- **Focus visibility.** Every interactive element has a clearly visible focus state
  that is not removed by `outline: none` without a replacement. Focus order follows
  reading order. Nothing is reachable by mouse but not by keyboard.
- **Names and labels.** Inputs have associated `<label>`s (or `aria-label`);
  buttons and links have discernible text; icon-only controls have an accessible
  name; images have `alt` (empty `alt=""` for decorative).
- **Structure.** One `<h1>`; headings do not skip levels; landmarks (`header`,
  `nav`, `main`, `footer`) are present; lists are marked up as lists.
- **Semantics over `div`s.** Clickable `div`s become `button`/`a`; custom controls
  carry the right role and state (`aria-expanded`, `aria-pressed`, `aria-current`).
- **Motion.** A `prefers-reduced-motion: reduce` path exists and meaningfully
  reduces or removes non-essential animation.
- **Target size and zoom.** Touch targets are comfortably tappable; the page does
  not break or require horizontal scrolling at 200% zoom.
- **Bidi/RTL.** If the content may be Arabic/Hebrew/Farsi, honour `rtl-and-bidi`:
  logical properties, correct `dir`, mirrored layout.

## Repair rules

- Fix at the token/system level when a violation repeats (one contrast fix on the
  `--text-muted` token beats twenty per-element overrides).
- Never "fix" contrast by disabling the check or hiding the element.
- Re-run axe (or re-walk the checklist) after fixes; confirm the count dropped and
  nothing regressed.

## Handoff

- Whether the audit was automated (axe) or manual, and the before/after violation
  counts by impact.
- Each serious/critical issue fixed, and any left open with the reason.
- The highest-risk remaining accessibility gap.

## Best pairings

- Run inside or right after **visual-qa-loop**; pair with **responsive-audit** since
  contrast and target-size issues often appear only at mobile widths.
