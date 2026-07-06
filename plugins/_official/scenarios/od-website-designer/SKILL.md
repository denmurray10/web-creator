---
name: od-website-designer
description: Gated website creation workflow that combines Open Design architecture with the AI Web Designer process.
od:
  scenario: website-designer
  mode: scenario
---

# AI Web Designer

Use this scenario when the user wants to create, redesign, or refine a website and wants stronger control over design direction before files are generated.

The scenario's job is to turn a vague website request into a controlled design process: brief, contract, direction, structure, build, quality review, screenshot QA, and handoff.

## Quality Modes

- `fast`: Use one chosen direction, ask only for blockers, and proceed after stating the design contract. Still run the quality checklist.
- `standard`: Default. Ask for missing critical information, then proceed with an explicit design contract and structure before generation.
- `studio`: Strict. Pause for user approval after the design contract, after direction lock, and after quality critique before final revisions.

If the user does not choose a mode, use `standard`.

## Gate 1: Brief

Collect enough context to avoid generic output. Required brief fields are:

- Site goal and site type
- Primary audience
- Primary conversion or user action
- Brand context, existing assets, or reference direction
- Page scope and must-have sections
- Content source: supplied copy, inferred copy, or placeholder copy
- Quality mode: `fast`, `standard`, or `studio`

Ask a concise question form if two or more required fields are missing. If only one field is missing, ask a direct question. In `fast` mode, infer non-critical fields and label them as assumptions.

## Gate 2: Design Contract

Before writing or editing website files, produce a `Design contract` section with:

- Site goal
- Audience and conversion action
- Brand source and brand assumptions
- Evidence or source for typography and color decisions
- Contrast posture and any unresolved visual assumptions
- Layout posture, density, and grid behavior
- Component rules, including button, card, form, navigation, and media treatment
- Responsive targets for desktop, tablet, and mobile
- Accessibility baseline
- Explicit anti-patterns to avoid

The design contract is the run's source of truth. It must not select a palette, font family, radius system, shadow language, or named visual archetype unless that decision comes from the user, an active design system, supplied reference evidence, or an explicitly labelled brief-derived hypothesis. Keep hypotheses revisable rather than treating them as inherited house rules. Do not introduce visual styles later that contradict the contract unless the user approves a change.

## Gate 3: Direction Lock

State the evidence-based visual hypothesis before generating code. Include:

- Design rationale and the brief signals behind it
- Mood and energy
- Hero composition — name the sampled hero pattern
- Navigation model — name the sampled nav pattern
- Section rhythm — the page-level sequence (density, width, and surface alternation)
- Motion level
- Asset strategy

Compose from proven patterns, do not invent each section from scratch. The `section-patterns` craft library (injected above) is a corpus of section-level compositions — heroes, navs, feature layouts, pricing, testimonials, CTAs, footers — that genuinely read as designed. Sample from it here: name the hero pattern, the nav pattern, and the page rhythm you are locking. This is the difference between "assembled" and "designed" output.

Sampling structural patterns is not the same as binding a preset visual style. The section-pattern library carries brand-agnostic *structure* only — layout shape, hierarchy, and rhythm. Palette, type stack, radius, and posture still come solely from the user's brief, supplied references, active design system, or explicit approval. Do not use preset archetypes, named brand references, bundled palettes, or house font stacks unless the user explicitly selected them. Direction locking controls the reasoning and approval process; it does not lock the product into a pre-authored style.

In `studio` mode, stop and wait for approval. In `standard` mode, proceed if the brief is clear. In `fast` mode, proceed after stating the direction.

## Gate 4: Structure

Define the sitemap or page list before generating files. For each page or long-form landing page, list:

- Sections in order
- Named section pattern for each section, sampled from the `section-patterns` craft library (e.g. "Features: F-Alternating rows", "Pricing: PR-Three-tier anchored") — pick by intent, not habit
- Primary content intent
- Expected interactive states
- Required empty, loading, error, and success states when relevant
- Desktop, tablet, and mobile layout expectations

Apply the library's page-rhythm rule: no two adjacent sections share the same shape, density, and background, and the one inverted/accent surface is spent on a single high-stakes section. If two sections want the same pattern, change one. Prefer 5–7 sections that each earn their scroll over a longer generic skeleton.

## Gate 5: Build

Generate or edit files only after the design contract and structure are settled.

Build rules:

- Follow the existing project framework and design system first.
- Use explicit design tokens for the visual roles this interface needs. Derive their values for this brief; do not reuse palette, font, radius, shadow, or motion values from examples or previous runs.
- Assemble from the `ui-atoms` craft inventory (injected above): drop in one consistent button, field, card, nav, and table system bound to the tokens above, and reuse it across every section rather than hand-writing a new variant per section. Give every interactive atom its full state set. This is what keeps the page looking built by one hand.
- Prefer real product, brand, or subject matter signals over abstract filler.
- Reject generic or repeated treatments when they are not supported by the brief, product domain, content, or reference evidence.
- Do not place cards inside cards.
- Keep text fitting within containers at mobile and desktop sizes.
- Implement meaningful hover, focus, active, loading, empty, and error states when the UI needs them.

## Gate 6: Quality

Before scoring, close the two quality gaps the scorecard assumes are already
handled. Run these skills — do not just describe them:

- **design-token-consistency** — extract the artifact's implicit type, spacing,
  color, radius, and shadow system and converge any section-to-section drift onto
  one system (or the active design system). Incoherent tokens are the clearest
  "AI-generated" tell.
- **real-content** — replace any placeholder, lorem, or generic filler ("Feature
  One", "$X/mo", adjective piles) with realistic, brief-grounded copy and plausible
  data. Keep the honesty guardrails: no fabricated stats, no impersonation.

Then run a self-critique using this scorecard:

- Hierarchy: the page has a clear scan path and strong first-viewport signal.
- Typography: type scale, line length, and spacing match the design contract.
- Color: palette is accessible and its choices are justified by the brief, active system, or supplied evidence.
- Layout: sections have intentional rhythm, density, and responsive behavior.
- Brand fit: the output feels tied to the brief rather than a template.
- Interaction: controls have expected states and behavior.
- Accessibility: keyboard focus, labels, contrast, landmarks, and reduced-motion are handled.
- Content: copy supports the target audience and conversion action.

Revise until the score is at least 4 out of 5 or until three critique iterations have run. In `studio` mode, pause after critique with the scorecard before making final revisions.

## Gate 7: Screenshot QA

This gate is the render–critique–fix loop applied to the finished build. Run the
skills below; do not treat the gate as passed on reasoning about the code alone.

When browser tooling is available:

1. **visual-qa-loop** — render and capture the page at desktop (1440), tablet
   (768), and mobile (390); read the pixels against its severity rubric; fix every
   Blocker and Critical; re-render and repeat until the page passes or three rounds
   are spent. If a vision model is configured, the screenshots are analysed by it
   automatically.
2. **responsive-audit** — on the same renders, hunt overflow, overlap, broken
   grids, unscaled type, and cramped-or-endless mobile, and fix the root cause with
   fluid units rather than one-off overrides.
3. **accessibility-audit** — run axe-core when Node is available, else the manual
   WCAG-AA checklist, and fix every serious/critical violation: contrast, focus
   visibility, labels, landmarks, keyboard order, reduced-motion.

Between them these cover the classic failures — blank screens, failed assets, text
overflow, incoherent overlap, broken navigation, poor first-viewport framing,
missing focus states, and mobile sections that become too tall or too cramped.

If browser tooling is unavailable, run each skill in its static-mode fallback
against the source, and state plainly in the handoff that screenshot QA was not run
and exactly what was verified statically instead.

## Gate 8: Handoff

Finish with:

- Files created or changed
- Preview URL or artifact path when available
- Quality score and any remaining risk
- Tests or verification run
- Next highest-value improvement

Keep the handoff short and actionable. Do not repeat the whole design contract unless the user asks for it.
