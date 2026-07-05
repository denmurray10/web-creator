# WCAG-AA manual checklist

Use when axe cannot run, and for the ~60% of issues automation misses (keyboard
flow, focus order, meaningful names, motion). Work top to bottom; each item is a
pass/fail you can judge from the source and a render.

## Perceivable
- [ ] Body text and icons contrast ≥ 4.5:1 against their actual background
      (including over gradients/images — check the worst pixel).
- [ ] Large text (≥ 24px, or ≥ 19px bold) and UI boundaries ≥ 3:1.
- [ ] Every meaningful image has `alt`; decorative images use `alt=""`.
- [ ] Information is not conveyed by color alone (add icon/text/pattern).
- [ ] Content reflows without horizontal scroll at 320px width and at 200% zoom.

## Operable
- [ ] Every interactive element is reachable and operable by keyboard alone.
- [ ] Focus is always visible and never removed without a stronger replacement.
- [ ] Focus/tab order follows visual reading order.
- [ ] No keyboard trap; skip-to-content link present on long pages.
- [ ] Touch targets are comfortably large (~44px) with adequate spacing.
- [ ] `prefers-reduced-motion: reduce` removes or tames non-essential animation.

## Understandable
- [ ] One `<h1>`; heading levels descend without skipping.
- [ ] Form fields have visible, associated `<label>`s; errors are announced and
      described in text, not color alone.
- [ ] Link and button text is self-describing out of context (no bare "click here").
- [ ] `lang` is set on `<html>`; `dir` is correct for RTL content.

## Robust
- [ ] Landmarks present: `header`, `nav`, `main`, `footer`.
- [ ] Clickable non-buttons are converted to `<button>`/`<a>`.
- [ ] Custom widgets expose correct role + state (`aria-expanded`,
      `aria-pressed`, `aria-current`, `aria-selected`).
- [ ] No duplicate `id`s; ARIA references (`aria-labelledby`, `for`) resolve.

Fix at the token/component level where a failure repeats. Re-walk the affected
items after fixing.
