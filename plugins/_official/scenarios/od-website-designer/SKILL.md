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
- Hero composition
- Navigation model
- Section rhythm
- Motion level
- Asset strategy

Do not use preset archetypes, named brand references, bundled palettes, or house font stacks unless the user explicitly selected them. Direction locking controls the reasoning and approval process; it does not lock the product into a pre-authored style.

In `studio` mode, stop and wait for approval. In `standard` mode, proceed if the brief is clear. In `fast` mode, proceed after stating the direction.

## Gate 4: Structure

Define the sitemap or page list before generating files. For each page or long-form landing page, list:

- Sections in order
- Primary content intent
- Expected interactive states
- Required empty, loading, error, and success states when relevant
- Desktop, tablet, and mobile layout expectations

## Gate 5: Build

Generate or edit files only after the design contract and structure are settled.

Build rules:

- Follow the existing project framework and design system first.
- Use explicit design tokens for the visual roles this interface needs. Derive their values for this brief; do not reuse palette, font, radius, shadow, or motion values from examples or previous runs.
- Prefer real product, brand, or subject matter signals over abstract filler.
- Reject generic or repeated treatments when they are not supported by the brief, product domain, content, or reference evidence.
- Do not place cards inside cards.
- Keep text fitting within containers at mobile and desktop sizes.
- Implement meaningful hover, focus, active, loading, empty, and error states when the UI needs them.

## Gate 6: Quality

After generation, run a self-critique using this scorecard:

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

When browser tooling is available, render and inspect at:

- Desktop: 1440px wide
- Tablet: 768px wide
- Mobile: 390px wide

Check for:

- Blank screens or failed assets
- Text overflow
- Incoherent overlap
- Broken navigation
- Poor first-viewport framing
- Missing focus states
- Mobile sections that become too tall or too cramped

If browser tooling is unavailable, state that screenshot QA was not run and explain what verification was run instead.

## Gate 8: Handoff

Finish with:

- Files created or changed
- Preview URL or artifact path when available
- Quality score and any remaining risk
- Tests or verification run
- Next highest-value improvement

Keep the handoff short and actionable. Do not repeat the whole design contract unless the user asks for it.
