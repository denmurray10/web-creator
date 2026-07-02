# Guided Web Design Research and QA

## Objective

Extend the bundled AI Web Designer scenario with a Typeform-style questionnaire, automatic reference research, three rendered creative concepts, user selection, deterministic browser QA, and screenshot-based design critique.

The workflow must improve design quality without imposing a permanent palette, font stack, named archetype, or house style. Every aesthetic decision must be traceable to the user's brief, questionnaire answers, selected design system, supplied references, discovered evidence, or an explicitly documented creative hypothesis.

## User Experience

### One-question questionnaire

The existing Questions panel remains the host surface. A question form may opt into `stepper` presentation, which renders one question at a time rather than the full form.

The stepper provides:

- One prominent question and its control at a time.
- Back, Continue, optional Skip, and final Submit actions.
- Keyboard submission with Enter when the active control permits it.
- A visible `current / total` progress indicator.
- Preserved answers when moving backward and forward.
- Draft restoration after closing the panel, refreshing, or navigating away and back.
- Validation before advancing from required questions.
- Existing control types, including text, textarea, radio, checkbox, select, switch, range, color, URL, file, and direction cards.

The website questionnaire covers:

1. Site goal and site type.
2. Primary audience.
3. Primary conversion or user action.
4. Page scope and required content.
5. Content readiness.
6. Brand assets, reference URLs, and reference uploads.
7. Desired feeling in the user's own words.
8. Functional and technical constraints.
9. Quality mode.

The complete answer set is submitted once at the end. Moving between questions must not create a model round trip.

Visual choices are permitted only when they resolve genuine ambiguity. They must be generated from the active brief and research evidence rather than selected from a permanent style catalogue. User-supplied references always receive higher priority than discovered references.

## Parallel Reference Research

Reference research starts automatically when the website discovery form opens. It runs in parallel with the questionnaire and updates its query as material answers arrive.

### Provider boundary

Research uses a provider interface rather than depending on one service. Initial adapters may use the source classes already proven in AI Web Designer:

- Curated interface and website references through Refero-compatible MCP access.
- Broader design-reference discovery through Exa or Z.ai Search MCP.
- Page extraction through Z.ai Reader MCP or an equivalent reader.
- Local browser capture for candidate screenshots.
- A configured vision model for screenshot analysis.

Unavailable providers degrade cleanly. The job continues with user references and whichever configured sources remain available.

### Research precedence

Evidence is ranked in this order:

1. User-uploaded screenshots and files.
2. User-provided URLs.
3. Explicitly selected design system or brand kit.
4. Curated discovered references.
5. Broader web references.

Discovered material must not override a higher-priority source.

### Research artifact

Research is persisted under the project directory:

```text
research/
  reference-board.json
  screenshots/
    <reference-id>.png
```

`reference-board.json` records:

- Job status: `running`, `partial`, `complete`, or `failed`.
- Original query and refinements derived from questionnaire answers.
- Source URL and provider.
- Screenshot path when captured.
- Relevance and usefulness score.
- Hierarchy, composition, typography, color, imagery, and motion observations.
- Transferable design moves expressed abstractly.
- Elements that must not be copied.
- Provenance and priority level.

The board remains reviewable but does not create an approval stop.

At questionnaire completion, direction generation waits for research for at most 20 seconds. It then uses complete or partial evidence and records any unavailable sources.

## Creative Concept Generation

The system generates three independent, evidence-backed creative hypotheses after questionnaire and research evidence are merged.

Each hypothesis must:

- Explain which brief and reference signals support it.
- Define its own composition, typography strategy, color logic, imagery treatment, density, and interaction character.
- Avoid named brand archetypes and bundled direction palettes unless explicitly selected by the user.
- Be materially different from the other hypotheses.
- Preserve the same content, information hierarchy, functionality, and conversion goal.

Minor recolors, font swaps, and cosmetic alternates do not qualify as separate concepts.

## Three-page Build

The build stage creates:

```text
concept-a.html
concept-b.html
concept-c.html
```

All concepts use identical page content and requirements. Each must be fully functional and responsive rather than a static mood board.

A lightweight render pass captures desktop and mobile previews for every concept. These previews are presented in the Questions panel as large visual selection cards with:

- Rendered desktop and mobile imagery.
- Concept name.
- Concise rationale.
- Reference provenance summary.
- A Select action.

The user must select a winner. Selection is persisted and idempotent. The selected concept is copied to the canonical `index.html`; the two alternatives remain available in the project.

If one concept fails, it is retried once. Two successful concepts may still be presented with a warning. Fewer than two successful concepts stops the selection stage and reports the build failure.

## Playwright Visual QA

Only the selected concept enters full QA.

Playwright renders at minimum:

- Desktop: 1440px wide.
- Tablet: 768px wide.
- Mobile: 390px wide.

It records screenshots and deterministic findings for:

- Blank or failed renders.
- Horizontal overflow and clipped content.
- Text overflow and incoherent overlap.
- Broken or missing assets.
- Console and page errors.
- Navigation and core interaction failures.
- Missing accessible names on interactive controls.
- Unusable mobile stacking or excessive first-viewport height.
- Focus visibility and keyboard reachability for primary actions.

Artifacts are written under:

```text
critique/
  playwright-qa.json
  screenshots/
    desktop.png
    tablet.png
    mobile.png
```

## Screenshot Vision Critique

A separate vision review consumes the rendered screenshots, questionnaire answers, design contract, reference board, and selected concept rationale.

It scores and comments on:

- Hierarchy.
- Composition.
- Typography.
- Color reasoning and contrast posture.
- Imagery relevance and art direction.
- Originality.
- Responsive framing.
- Conversion clarity.
- Brief and reference alignment.

Every finding must reference visible evidence. The critic must not introduce a preferred palette, font family, radius system, or named style. Recommendations must be framed as corrections against the approved brief and evidence.

Output is written to `critique/vision-critique.json`.

Deterministic Playwright failures and actionable vision findings enter the existing bounded refinement loop. Only the selected concept is revised. The scenario retains its iteration cap and user stop control.

## Pipeline

The AI Web Designer scenario becomes:

```text
brief questionnaire
  + parallel reference research
        |
        v
brief and evidence merge
        |
        v
three creative hypotheses
        |
        v
design contract
        |
        v
build concept A / B / C
        |
        v
lightweight preview render
        |
        v
user concept selection
        |
        v
canonicalize index.html
        |
        v
Playwright visual QA
        |
        v
screenshot vision critique
        |
        v
bounded refinement and handoff
```

## Component Boundaries

### Web application

- Extend the question-form schema with an optional presentation mode and visual-selection metadata.
- Add a focused stepper component that owns navigation and per-question validation.
- Keep answer serialization compatible with the existing `[form answers — <id>]` protocol.
- Add durable questionnaire draft storage keyed by project and form id.
- Add a concept-selection renderer using the existing direction-card foundations where practical.
- Display research status without blocking questionnaire navigation.

### Daemon

- Add a project-scoped research job API with start, refine, status, and result operations.
- Add provider adapters and precedence-aware evidence merging.
- Add reference screenshot capture and vision analysis.
- Add three-concept build and canonicalization contracts.
- Add Playwright QA and screenshot vision-critique workers.
- Emit structured pipeline signals for research readiness, concept count, user selection, deterministic QA, and critique score.

### Plugin scenario

- Add atoms for reference research, concept generation, concept selection, Playwright QA, and screenshot critique.
- Update the AI Web Designer pipeline so research begins with the questionnaire and only the selected concept enters full refinement.
- Keep aesthetic craft packs disabled by default.

## Failure Handling

- Questionnaire drafts survive panel closure and page refresh.
- Invalid streamed visual metadata falls back to ordinary text/options.
- Research provider failures are isolated and reported by source.
- Partial research remains usable and preserves provenance.
- A research failure never invents references.
- Concept build retries are bounded to one retry per failed concept.
- Selection cannot canonicalize a missing or failed concept.
- Repeated selection of the same concept is a no-op.
- Playwright and vision failures remain separate so subjective critique cannot hide deterministic defects.
- Missing vision credentials skip vision critique with an explicit reason; deterministic QA still runs.

## Testing

### Unit tests

- Stepper navigation, validation, skip behavior, and progress.
- Draft save and restore.
- Answer serialization compatibility.
- Research query refinement.
- Evidence precedence and deduplication.
- Provider timeout and partial-result behavior.
- Concept file validation and canonicalization.
- Playwright finding normalization.
- Vision critique schema validation.

### Integration tests

- Discovery form opens as a stepper and starts one research job.
- Questionnaire answers refine, rather than restart, the research job.
- User references outrank discovered references.
- Three materially distinct concepts are produced with identical content requirements.
- Concept selection persists and creates `index.html` from the chosen file.
- Only the selected concept enters full QA and refinement.

### End-to-end test

Run a representative website prompt through questionnaire, parallel research, three rendered concepts, user selection, canonicalization, Playwright QA, vision critique, and handoff. Verify desktop, tablet, and mobile screenshots are nonblank and that no unselected concept is modified during refinement.

## Acceptance Criteria

- The questionnaire shows one question at a time and restores progress.
- Research starts automatically and runs while the questionnaire is being answered.
- Users can add reference URLs and files during the questionnaire.
- Reference evidence is provenance-backed and never silently copied.
- Three responsive versions of the same page and content are built.
- The three concepts are materially different rather than cosmetic variants.
- The user selects the winning rendered concept.
- The winner becomes `index.html` without deleting alternatives.
- Playwright QA runs at desktop, tablet, and mobile sizes.
- Screenshot vision critique evaluates the rendered winner against the approved brief and evidence.
- No global palette, font stack, named archetype, or house style is introduced.
