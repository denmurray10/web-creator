---
name: visual-qa-loop
description: |
  Render–critique–fix loop for web and HTML artifacts. Screenshot the output at real breakpoints, critique what is actually on screen against a severity rubric, repair the highest-severity issues, then re-render and repeat until the page passes or the iteration budget is spent. Use after generating or editing any UI so the model sees and fixes its own output instead of shipping the first draft.
triggers:
  - "visual qa"
  - "render and critique"
  - "screenshot review"
  - "self review the design"
  - "look at what you built"
  - "does this actually look right"
  - "iterate until it looks good"
od:
  mode: utility
  category: creative-direction
  preview:
    type: html
  craft:
    requires:
      - anti-ai-slop
      - typography
      - color
      - accessibility-baseline
      - state-coverage
  example_prompt: |
    Run visual-qa-loop on the current artifact: render it at desktop, tablet, and mobile, critique against the rubric, fix the top issues, and iterate until it passes or three rounds are spent.
---

# Visual QA Loop

A model cannot see the page it just wrote. This skill closes that gap: it turns a
one-shot generation into an *iterated* result by making you render the artifact,
look at the pixels, and repair what is wrong — the single highest-leverage way to
raise output quality.

Use this as a post-generation or post-edit pass on any runnable web/HTML artifact.
It does not restart the project; it drives the current output to a state a designer
would actually sign off on.

## Preconditions

- There must be a runnable HTML artifact (a preview URL, a file the daemon serves,
  or self-contained HTML you can open in a headless browser).
- Rendering needs browser tooling (Playwright, Puppeteer, a Chrome-DevTools MCP,
  or the host's own screenshot capability). If none is available, do not skip QA —
  fall back to **Static mode** below and say so explicitly in the handoff.

## The loop

Run this loop, not a single pass. Each iteration:

1. **Render** the artifact at all three viewports before judging anything:
   - Desktop — 1440 × 900
   - Tablet — 768 × 1024
   - Mobile — 390 × 844
   Capture a full-height screenshot at each. Wait for fonts, images, and any entrance
   animation to settle before capturing.
2. **Read the pixels**, not the code. Score against the rubric below and write each
   finding as one line: `severity — viewport — what is wrong — where`.
3. **Triage by severity.** Fix every Blocker and Critical this round. Only touch
   Polish items once no Blocker or Critical remains.
4. **Repair the top issues** with the smallest change that resolves them. Do not
   rewrite working sections. Keep the user's content, brand, and intent.
5. **Re-render** the affected viewport(s) and confirm the fix landed without
   introducing a regression elsewhere.
6. **Stop** when a full render shows zero Blockers and zero Criticals, or after
   **3 iterations** — whichever comes first. Never loop forever on Polish nits.

## Severity rubric

Judge what is on screen. Assign the highest severity that applies.

**Blocker — the page is broken.**
- Blank screen, failed/missing assets, or a section that did not render.
- Text overflowing or clipped by its container.
- Elements overlapping illegibly, or content escaping the viewport horizontally.
- A primary action (nav, CTA, form) that is visually unreachable or unreadable.

**Critical — it renders but reads as wrong or unusable.**
- First viewport has no clear focal point or scan path.
- Contrast too low to read comfortably (body text, buttons, placeholder text).
- Type scale flat or chaotic; line length outside a readable range on desktop.
- Mobile section that is a wall of text, absurdly tall, or cramped to the edges.
- Inconsistent spacing/rhythm between sections that reads as accidental.
- Interactive elements with no visible hover/focus/active affordance.

**Polish — real but non-blocking refinement.**
- Slightly off alignment, uneven optical spacing, minor color-role drift.
- Motion that is present but slightly too fast/slow or overused.
- Copy that works but could be tighter.

Cross-reference the craft rules this skill requires: `anti-ai-slop` (kill the tells —
purposeless glow gradients, generic 3-card rows, cards-in-cards, empty adjectives),
`typography` and `color` (scale and contrast), `accessibility-baseline` (focus,
labels, landmarks, reduced-motion), and `state-coverage` (hover/focus/active/empty/
loading/error where the UI needs them).

## Static mode (no browser tooling)

When you cannot render, do not claim the page is fine. Instead:

- Read the HTML/CSS and reason explicitly about each rubric item you cannot see
  (overflow risk at 390px, contrast ratios from the actual color values, focus
  styles present in CSS, container widths vs. content).
- Fix what the source clearly shows is wrong.
- In the handoff, state plainly: "Screenshot QA was not run (no browser tooling);
  verified statically against the rubric," and list what a real render still needs
  to confirm.

## Handoff

Finish with a short, honest report:

- Iterations run and whether the page passed or hit the iteration cap.
- Findings fixed, grouped by severity, and any Blocker/Critical that remains and why.
- The three breakpoint screenshots (or a note that QA was static).
- The single highest-value improvement still open.

Do not pad the report. A remaining Critical stated plainly is worth more than a
paragraph of praise.

## Best pairings

- Run **accessibility-audit** and **responsive-audit** as focused deep-dives when
  this loop surfaces contrast/keyboard or breakpoint issues.
- Pair with **impeccable-design-polish** or a taste skill when findings are about
  feeling generic rather than being broken.
- Feed leftover Polish items into **tweaks** so the user can dial them live.
