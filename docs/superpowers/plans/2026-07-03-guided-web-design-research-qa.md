# Guided Web Design Research and QA Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a one-question-at-a-time website brief that automatically gathers references, produces three genuinely different versions of the same page, lets the user select the winner, and runs deterministic and vision-based QA on that winner.

**Architecture:** Extend the existing question-form protocol instead of creating a second discovery system. The web app owns step navigation and starts a project-scoped daemon research job; the daemon owns evidence persistence, screenshot capture, concept previews, winner canonicalization, Playwright checks, and optional OpenAI-compatible vision critique. The bundled website-designer scenario coordinates the model-facing creative work while typed services enforce evidence provenance, identical content requirements, selection idempotency, and winner-only QA.

**Tech Stack:** TypeScript, React, Express, Vitest, Testing Library, Playwright 1.60, existing Open Design contracts/plugin atoms, JSON artifacts under the project directory.

---

## Scope And File Map

This is one vertical workflow, but it crosses four bounded areas. Keep each area independently testable and commit after every task.

### Contracts

- Create `packages/contracts/src/api/design-research.ts`: research request, job, reference-board, provider-result, and status types.
- Create `packages/contracts/src/api/web-design-qa.ts`: concept preview, selection, deterministic QA, and vision critique types.
- Modify `packages/contracts/src/index.ts`: export both contracts.
- Create `packages/contracts/tests/design-research.test.ts`: precedence/status fixture tests.
- Create `packages/contracts/tests/web-design-qa.test.ts`: viewport and critique fixture tests.

### Web application

- Modify `apps/web/src/artifacts/question-form.ts`: opt-in stepper presentation, research metadata, and concept preview metadata.
- Modify `apps/web/src/components/QuestionForm.tsx`: render one active question and expose selected files.
- Modify `apps/web/src/components/QuestionsPanel.tsx`: step navigation, progress persistence, research status, and bounded final wait.
- Create `apps/web/src/hooks/useDesignResearch.ts`: start/refine/upload/poll lifecycle.
- Modify `apps/web/src/providers/daemon.ts`: typed design-research API methods.
- Modify `apps/web/src/styles/viewer/composio.css`: stepper and visual concept-card layout.
- Modify `apps/web/src/i18n/types.ts` and `apps/web/src/i18n/locales/*.ts`: navigation, progress, and research labels.
- Modify/create the corresponding parser, component, hook, and panel tests.

### Daemon

- Create `apps/daemon/src/design-research/evidence.ts`: normalization, deduplication, and precedence sorting.
- Create `apps/daemon/src/design-research/providers.ts`: provider boundary and adapters around configured search endpoints.
- Create `apps/daemon/src/design-research/job-store.ts`: one active job per project/form and refinement semantics.
- Create `apps/daemon/src/design-research/runner.ts`: parallel providers, reference capture, vision observations, and artifact persistence.
- Create `apps/daemon/src/routes/design-research.ts`: start, refine, upload, and status routes.
- Create `apps/daemon/src/web-design-qa/static-server.ts`: temporary loopback server for local HTML rendering.
- Create `apps/daemon/src/web-design-qa/playwright.ts`: lightweight concept previews and full winner QA.
- Create `apps/daemon/src/web-design-qa/vision.ts`: configured OpenAI-compatible screenshot critique with explicit skipped output.
- Create `apps/daemon/src/web-design-qa/concepts.ts`: concept validation, selection, and canonicalization.
- Create `apps/daemon/src/routes/web-design-qa.ts`: preview, selection, and QA routes.
- Create `apps/daemon/src/web-design-cli.ts`: `od website preview`, `select`, and `qa` commands for scenario agents.
- Modify `apps/daemon/src/server-context.ts`, `apps/daemon/src/server.ts`, `apps/daemon/src/cli.ts`, and `apps/daemon/package.json`: register services, routes, CLI, and Playwright.
- Add focused daemon tests for every service and route.

### Bundled scenario

- Modify `plugins/_official/scenarios/od-website-designer/SKILL.md`: approved questionnaire, research merge, three-concept, selection, and winner-only QA gates.
- Modify `plugins/_official/scenarios/od-website-designer/open-design.json`: add the corresponding pipeline atoms.
- Create five focused atom folders under `plugins/_official/atoms/`: `reference-research`, `three-concept-build`, `concept-selection`, `playwright-web-qa`, and `screenshot-vision-critique`.
- Modify `apps/daemon/src/plugins/atoms.ts` and `apps/daemon/tests/plugins-bundled-scenarios-roster.test.ts`: register and verify those atoms.

## Task 1: Add Typed Research And QA Contracts

**Files:**
- Create: `packages/contracts/src/api/design-research.ts`
- Create: `packages/contracts/src/api/web-design-qa.ts`
- Modify: `packages/contracts/src/index.ts`
- Test: `packages/contracts/tests/design-research.test.ts`
- Test: `packages/contracts/tests/web-design-qa.test.ts`

- [ ] **Step 1: Write contract fixture tests**

```ts
import { describe, expect, it } from 'vitest';
import type { DesignReference, ReferenceBoard } from '../src/api/design-research.js';

describe('design research contracts', () => {
  it('represents user evidence above discovered evidence', () => {
    const refs: DesignReference[] = [
      { id: 'web', kind: 'url', priority: 4, provider: 'web', url: 'https://example.com', title: 'Web', relevance: 0.8, usefulness: 0.7, observations: {}, transferableMoves: [], avoidCopying: [] },
      { id: 'user', kind: 'upload', priority: 1, provider: 'user', filePath: 'research/uploads/user.png', title: 'User', relevance: 1, usefulness: 1, observations: {}, transferableMoves: [], avoidCopying: [] },
    ];
    const board: ReferenceBoard = { version: 1, projectId: 'p1', formId: 'website-discovery', jobId: 'j1', status: 'complete', query: 'portfolio', refinements: [], providerErrors: [], references: refs, updatedAt: '2026-07-03T10:00:00.000Z' };
    expect(board.references.map((ref) => ref.priority)).toEqual([4, 1]);
  });
});
```

```ts
import { describe, expect, it } from 'vitest';
import type { PlaywrightQaReport, VisionCritiqueReport } from '../src/api/web-design-qa.js';

describe('web design QA contracts', () => {
  it('keeps deterministic and subjective findings separate', () => {
    const qa: PlaywrightQaReport = { version: 1, conceptId: 'concept-a', status: 'passed', generatedAt: '2026-07-03T10:00:00.000Z', viewports: [], findings: [] };
    const vision: VisionCritiqueReport = { version: 1, conceptId: 'concept-a', status: 'skipped', generatedAt: '2026-07-03T10:00:00.000Z', reason: 'No configured vision credentials', scores: {}, findings: [] };
    expect(qa.status).toBe('passed');
    expect(vision.status).toBe('skipped');
  });
});
```

- [ ] **Step 2: Run the tests and verify the missing-module failure**

Run: `pnpm --dir packages/contracts exec vitest run tests/design-research.test.ts tests/web-design-qa.test.ts`

Expected: FAIL because `api/design-research.ts` and `api/web-design-qa.ts` do not exist.

- [ ] **Step 3: Add the contract modules and exports**

Use these discriminants and field names throughout later tasks:

```ts
// packages/contracts/src/api/design-research.ts
export type DesignResearchStatus = 'running' | 'partial' | 'complete' | 'failed';
export type ReferencePriority = 1 | 2 | 3 | 4 | 5;
export type ReferenceKind = 'upload' | 'url' | 'design-system' | 'curated' | 'web';

export interface DesignObservations {
  hierarchy?: string;
  composition?: string;
  typography?: string;
  color?: string;
  imagery?: string;
  motion?: string;
}

export interface DesignReference {
  id: string;
  kind: ReferenceKind;
  priority: ReferencePriority;
  provider: string;
  title: string;
  url?: string;
  filePath?: string;
  screenshotPath?: string;
  relevance: number;
  usefulness: number;
  observations: DesignObservations;
  transferableMoves: string[];
  avoidCopying: string[];
}

export interface ReferenceBoard {
  version: 1;
  projectId: string;
  formId: string;
  jobId: string;
  status: DesignResearchStatus;
  query: string;
  refinements: string[];
  providerErrors: Array<{ provider: string; message: string }>;
  references: DesignReference[];
  updatedAt: string;
}

export interface StartDesignResearchRequest { formId: string; query: string; maxSources?: number }
export interface RefineDesignResearchRequest { answers: Record<string, string | string[]>; referenceUrls?: string[] }
export interface DesignResearchJobResponse { jobId: string; status: DesignResearchStatus; boardPath: 'research/reference-board.json'; board: ReferenceBoard }
export type WebDesignPipelineSignal =
  | { kind: 'research-readiness'; status: DesignResearchStatus; referenceCount: number }
  | { kind: 'concept-count'; ready: number; failed: number }
  | { kind: 'concept-selected'; conceptId: 'concept-a' | 'concept-b' | 'concept-c'; changed: boolean }
  | { kind: 'deterministic-qa'; status: 'passed' | 'failed'; findingCount: number }
  | { kind: 'vision-critique'; status: 'complete' | 'skipped' | 'failed'; averageScore?: number };
```

```ts
// packages/contracts/src/api/web-design-qa.ts
export type ConceptId = 'concept-a' | 'concept-b' | 'concept-c';
export interface ConceptPreview { conceptId: ConceptId; htmlPath: `${ConceptId}.html`; status: 'ready' | 'failed'; desktopPreview?: string; mobilePreview?: string; rationale: string; provenance: string[]; error?: string }
export interface ConceptPreviewResponse { concepts: ConceptPreview[]; minimumMet: boolean }
export interface SelectConceptRequest { conceptId: ConceptId }
export interface SelectConceptResponse { conceptId: ConceptId; canonicalPath: 'index.html'; changed: boolean }
export interface QaFinding { id: string; severity: 'error' | 'warning'; viewport?: 'desktop' | 'tablet' | 'mobile'; message: string; selector?: string; evidence?: string }
export interface QaViewportResult { name: 'desktop' | 'tablet' | 'mobile'; width: 1440 | 768 | 390; height: number; screenshotPath: string; nonBlank: boolean }
export interface PlaywrightQaReport { version: 1; conceptId: ConceptId; status: 'passed' | 'failed'; generatedAt: string; viewports: QaViewportResult[]; findings: QaFinding[] }
export interface VisionScore { score: number; comment: string }
export interface VisionFinding { category: string; severity: 'major' | 'minor'; evidence: string; correction: string }
export interface VisionCritiqueReport { version: 1; conceptId: ConceptId; status: 'complete' | 'skipped' | 'failed'; generatedAt: string; reason?: string; scores: Partial<Record<'hierarchy' | 'composition' | 'typography' | 'color' | 'imagery' | 'originality' | 'responsiveFraming' | 'conversionClarity' | 'briefAlignment', VisionScore>>; findings: VisionFinding[] }
```

Export both modules from `packages/contracts/src/index.ts`.

- [ ] **Step 4: Run contract tests and typecheck**

Run: `pnpm --dir packages/contracts exec vitest run tests/design-research.test.ts tests/web-design-qa.test.ts && pnpm --dir packages/contracts typecheck`

Expected: PASS with two test files and no TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add packages/contracts/src/api/design-research.ts packages/contracts/src/api/web-design-qa.ts packages/contracts/src/index.ts packages/contracts/tests/design-research.test.ts packages/contracts/tests/web-design-qa.test.ts
git commit -m "feat: add guided web design contracts"
```

## Task 2: Extend Question Forms With Stepper And Research Metadata

**Files:**
- Modify: `apps/web/src/artifacts/question-form.ts`
- Modify: `apps/web/tests/artifacts/question-form.test.ts`

- [ ] **Step 1: Add failing parser tests for final and streamed forms**

```ts
it('parses stepper research metadata and visual concept previews', () => {
  const input = `<question-form id="website-discovery" title="Website brief">{
    "presentation":"stepper",
    "research":{"auto":true,"queryFields":["goal","audience"],"referenceUrlFields":["references"],"referenceFileFields":["uploads"],"gracePeriodMs":20000},
    "questions":[{"id":"concept","label":"Choose","type":"direction-cards","options":["concept-a"],"cards":[{"id":"concept-a","label":"Concept A","mood":"Editorial clarity","references":["User upload"],"desktopPreview":"research/previews/concept-a-desktop.png","mobilePreview":"research/previews/concept-a-mobile.png","rationale":"Uses the supplied hierarchy","provenance":["user:upload-1"]}]}]
  }</question-form>`;
  const form = findFirstQuestionForm(input)?.form;
  expect(form?.presentation).toBe('stepper');
  expect(form?.research?.gracePeriodMs).toBe(20_000);
  expect(form?.questions[0]?.cards?.[0]?.desktopPreview).toContain('concept-a-desktop.png');
});
```

Add the same assertions to the existing partial-stream parser test after closing the JSON object incrementally.

- [ ] **Step 2: Verify the test fails on missing properties**

Run: `pnpm --dir apps/web exec vitest run tests/artifacts/question-form.test.ts`

Expected: FAIL because `presentation`, `research`, and preview metadata are discarded.

- [ ] **Step 3: Extend the types and parser conservatively**

```ts
export interface QuestionFormResearchConfig {
  auto: boolean;
  queryFields: string[];
  referenceUrlFields: string[];
  referenceFileFields: string[];
  gracePeriodMs: number;
}

export interface QuestionForm {
  id: string;
  title: string;
  description?: string;
  presentation?: 'list' | 'stepper';
  research?: QuestionFormResearchConfig;
  questions: FormQuestion[];
  submitLabel?: string;
}
```

Make the existing style-specific `DirectionCard` properties optional and add `desktopPreview`, `mobilePreview`, `rationale`, and `provenance`. In `tryParseForm`, only accept `presentation === 'stepper'`; otherwise use `list`. Clamp `gracePeriodMs` to `0..20_000`, filter field arrays to strings, and omit malformed preview paths so invalid streamed metadata falls back to the existing text card.

- [ ] **Step 4: Run parser tests**

Run: `pnpm --dir apps/web exec vitest run tests/artifacts/question-form.test.ts`

Expected: PASS, including all existing serialization tests.

- [ ] **Step 5: Commit**

```bash
git add apps/web/src/artifacts/question-form.ts apps/web/tests/artifacts/question-form.test.ts
git commit -m "feat: extend question forms for guided discovery"
```

## Task 3: Implement One-Question Step Navigation

**Files:**
- Create: `apps/web/src/components/question-form/stepper-state.ts`
- Create: `apps/web/tests/components/question-form/stepper-state.test.ts`
- Modify: `apps/web/src/components/QuestionForm.tsx`
- Modify: `apps/web/tests/components/QuestionForm.test.tsx`

- [ ] **Step 1: Write reducer and rendering tests**

```ts
import { describe, expect, it } from 'vitest';
import { createStepperState, moveStepper } from '../../../src/components/question-form/stepper-state';

describe('question stepper state', () => {
  it('clamps restored progress and preserves skipped ids', () => {
    const state = createStepperState(9, 3, ['audience']);
    expect(state.index).toBe(2);
    expect(moveStepper(state, 'back', 3).index).toBe(1);
    expect(state.skipped).toEqual(['audience']);
  });
});
```

Add a Testing Library case that renders a two-question `presentation: 'stepper'` form with `activeQuestionIndex={1}` and asserts only the second label is visible. Add another case verifying `onFilesSelected('uploads', files)` receives the actual `File[]` while the serialized answer remains file names.

- [ ] **Step 2: Run focused tests and verify failures**

Run: `pnpm --dir apps/web exec vitest run tests/components/question-form/stepper-state.test.ts tests/components/QuestionForm.test.tsx`

Expected: FAIL because the reducer module and new props do not exist.

- [ ] **Step 3: Add the pure state helper**

```ts
export interface QuestionStepperState { index: number; skipped: string[] }
export type StepperMove = 'back' | 'next';

export function createStepperState(index: number, total: number, skipped: string[] = []): QuestionStepperState {
  return { index: Math.max(0, Math.min(index, Math.max(0, total - 1))), skipped: [...new Set(skipped)] };
}

export function moveStepper(state: QuestionStepperState, move: StepperMove, total: number): QuestionStepperState {
  return createStepperState(state.index + (move === 'next' ? 1 : -1), total, state.skipped);
}
```

- [ ] **Step 4: Make `QuestionFormView` render the active question**

Add optional props:

```ts
activeQuestionIndex?: number;
onFilesSelected?: (questionId: string, files: File[]) => void;
```

When `form.presentation === 'stepper'`, derive `visibleQuestions` from the clamped active index; otherwise retain the current all-question behavior. Keep the complete `answers` object in component state so moving backward does not lose values. For a file input, call `onFilesSelected(question.id, Array.from(event.currentTarget.files ?? []))` before storing the file-name answer.

- [ ] **Step 5: Run focused tests**

Run: `pnpm --dir apps/web exec vitest run tests/components/question-form/stepper-state.test.ts tests/components/QuestionForm.test.tsx`

Expected: PASS with existing list-mode behavior unchanged.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/components/question-form/stepper-state.ts apps/web/src/components/QuestionForm.tsx apps/web/tests/components/question-form/stepper-state.test.ts apps/web/tests/components/QuestionForm.test.tsx
git commit -m "feat: add one-question form navigation"
```

## Task 4: Add Durable Stepper Controls And Draft Restoration

**Files:**
- Modify: `apps/web/src/components/QuestionsPanel.tsx`
- Create: `apps/web/tests/components/QuestionsPanel.stepper.test.tsx`
- Modify: `apps/web/src/styles/viewer/composio.css`
- Modify: `apps/web/src/i18n/types.ts`
- Modify: `apps/web/src/i18n/locales/en.ts`
- Modify: `apps/web/src/i18n/locales/*.ts`

- [ ] **Step 1: Write panel behavior tests**

```tsx
it('validates, advances, goes back, skips optional questions, and restores progress', async () => {
  const form = makeStepperForm([
    { id: 'goal', label: 'Goal', type: 'text', required: true },
    { id: 'feeling', label: 'Feeling', type: 'textarea' },
  ]);
  const first = render(<QuestionsPanel form={form} projectId="p1" onSubmit={vi.fn()} />);
  await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
  expect(screen.getByText('Goal is required')).toBeVisible();
  await userEvent.type(screen.getByLabelText('Goal'), 'Sell memberships');
  await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
  expect(screen.getByText('2 / 2')).toBeVisible();
  first.unmount();
  render(<QuestionsPanel form={form} projectId="p1" onSubmit={vi.fn()} />);
  expect(screen.getByLabelText('Feeling')).toBeVisible();
  await userEvent.click(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByDisplayValue('Sell memberships')).toBeVisible();
});
```

Add cases for Enter advancing a text control, Enter inserting a newline in textarea, and final submission preserving the existing `[form answers — website-discovery]` serialization.

- [ ] **Step 2: Run the panel test and verify failure**

Run: `pnpm --dir apps/web exec vitest run tests/components/QuestionsPanel.stepper.test.tsx`

Expected: FAIL because step navigation and stored index do not exist.

- [ ] **Step 3: Persist progress beside existing draft answers**

Store this value under the existing project/form draft key rather than creating an unrelated key:

```ts
interface PersistedQuestionDraft {
  answers: Record<string, string | string[]>;
  stepIndex: number;
  skipped: string[];
  updatedAt: string;
}
```

Read legacy answer-only drafts as `{ answers: legacy, stepIndex: 0, skipped: [] }`. Validate only the active required question before advancing. `Skip` is available only for optional questions. On the final question, `Continue` becomes the existing submit label. Do not call `onSubmit` during intermediate moves.

- [ ] **Step 4: Add restrained stepper styling and strings**

Add `questions.back`, `questions.continue`, `questions.skip`, `questions.progress`, and `questions.researching` to `i18n/types.ts`. Use these English values:

```ts
back: 'Back',
continue: 'Continue',
skip: 'Skip',
progress: '{{current}} / {{total}}',
researching: 'Finding relevant references',
```

Add the same keys to every locale so the locale shape typechecks, using accurate short translations where already established and English fallback otherwise. CSS must use a stable footer grid, a `max-width` readable question body, visible focus states, and responsive wrapping below 520px; do not add a palette or typeface.

- [ ] **Step 5: Run panel, i18n, and existing reveal tests**

Run: `pnpm --dir apps/web exec vitest run tests/components/QuestionsPanel.stepper.test.tsx tests/components/QuestionsPanel.reveal.test.tsx tests/components/QuestionForm.test.tsx`

Expected: PASS with list presentation unchanged.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/components/QuestionsPanel.tsx apps/web/tests/components/QuestionsPanel.stepper.test.tsx apps/web/src/styles/viewer/composio.css apps/web/src/i18n/types.ts apps/web/src/i18n/locales
git commit -m "feat: persist guided questionnaire progress"
```

## Task 5: Implement Precedence-Aware Research Jobs

**Files:**
- Create: `apps/daemon/src/design-research/evidence.ts`
- Create: `apps/daemon/src/design-research/job-store.ts`
- Create: `apps/daemon/tests/design-research-evidence.test.ts`
- Create: `apps/daemon/tests/design-research-job-store.test.ts`

- [ ] **Step 1: Write precedence, deduplication, and job identity tests**

```ts
it('deduplicates by canonical URL while preserving the stronger source', () => {
  const merged = mergeReferences([
    reference({ id: 'web', kind: 'web', priority: 5, url: 'https://example.com/work/' }),
    reference({ id: 'user', kind: 'url', priority: 2, url: 'https://example.com/work' }),
  ]);
  expect(merged).toHaveLength(1);
  expect(merged[0]?.id).toBe('user');
  expect(merged[0]?.priority).toBe(2);
});

it('refines the active job instead of starting another job', () => {
  const store = new DesignResearchJobStore(() => 'job-1');
  const started = store.start('p1', 'website-discovery', 'fitness studio');
  const same = store.refine('p1', started.jobId, { audience: 'busy parents' });
  expect(same.jobId).toBe(started.jobId);
  expect(store.list()).toHaveLength(1);
  expect(same.refinements).toEqual(['audience: busy parents']);
});
```

Also test stale job ids, one active job per project/form, status transitions, and provider error accumulation.

- [ ] **Step 2: Verify tests fail**

Run: `pnpm --dir apps/daemon exec vitest run tests/design-research-evidence.test.ts tests/design-research-job-store.test.ts`

Expected: FAIL because the modules do not exist.

- [ ] **Step 3: Implement canonical evidence merging**

```ts
export function mergeReferences(input: DesignReference[]): DesignReference[] {
  const byKey = new Map<string, DesignReference>();
  for (const ref of input) {
    const key = ref.url ? canonicalUrl(ref.url) : ref.filePath ? `file:${ref.filePath.toLowerCase()}` : `id:${ref.id}`;
    const current = byKey.get(key);
    if (!current || ref.priority < current.priority || (ref.priority === current.priority && ref.usefulness > current.usefulness)) byKey.set(key, ref);
  }
  return [...byKey.values()].sort((a, b) => a.priority - b.priority || b.usefulness - a.usefulness || b.relevance - a.relevance);
}
```

`canonicalUrl` must remove fragments, remove a trailing slash from non-root paths, lowercase the host, and retain meaningful query parameters.

- [ ] **Step 4: Implement the in-memory job store**

Use key `${projectId}:${formId}` and retain `jobId`, query, normalized answer refinements, provider errors, references, and an `AbortController`. `start` returns the existing running job for the same key. `refine` updates that job and rejects a mismatched id. Only the runner may transition to `partial`, `complete`, or `failed`.

- [ ] **Step 5: Run focused daemon tests**

Run: `pnpm --dir apps/daemon exec vitest run tests/design-research-evidence.test.ts tests/design-research-job-store.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/daemon/src/design-research/evidence.ts apps/daemon/src/design-research/job-store.ts apps/daemon/tests/design-research-evidence.test.ts apps/daemon/tests/design-research-job-store.test.ts
git commit -m "feat: add project scoped design research jobs"
```

## Task 6: Run Automatic Multi-Source Reference Research

**Files:**
- Create: `apps/daemon/src/design-research/providers.ts`
- Create: `apps/daemon/src/design-research/runner.ts`
- Create: `apps/daemon/tests/design-research-providers.test.ts`
- Create: `apps/daemon/tests/design-research-runner.test.ts`

- [ ] **Step 1: Write provider isolation and partial-result tests**

```ts
it('keeps successful references when another provider fails', async () => {
  const providers: DesignReferenceProvider[] = [
    { name: 'curated', search: vi.fn().mockResolvedValue([reference({ id: 'r1', kind: 'curated', priority: 4 })]) },
    { name: 'web', search: vi.fn().mockRejectedValue(new Error('timeout')) },
  ];
  const result = await runProviders(providers, { query: 'independent coffee shop', maxSources: 8, signal: new AbortController().signal });
  expect(result.references.map((ref) => ref.id)).toEqual(['r1']);
  expect(result.errors).toEqual([{ provider: 'web', message: 'timeout' }]);
});
```

Add a runner test with an injected file writer asserting `research/reference-board.json` is written first as `running`, then as `partial` when one provider fails, and never contains fabricated URLs.

- [ ] **Step 2: Verify focused tests fail**

Run: `pnpm --dir apps/daemon exec vitest run tests/design-research-providers.test.ts tests/design-research-runner.test.ts`

Expected: FAIL because provider and runner modules do not exist.

- [ ] **Step 3: Add the provider boundary and configured adapters**

```ts
export interface DesignReferenceSearchInput { query: string; maxSources: number; signal: AbortSignal }
export interface DesignReferenceProvider { name: string; search(input: DesignReferenceSearchInput): Promise<DesignReference[]> }

export async function runProviders(providers: DesignReferenceProvider[], input: DesignReferenceSearchInput) {
  const settled = await Promise.allSettled(providers.map((provider) => withTimeout(provider.search(input), 12_000, input.signal)));
  const references: DesignReference[] = [];
  const errors: Array<{ provider: string; message: string }> = [];
  settled.forEach((result, index) => result.status === 'fulfilled'
    ? references.push(...result.value)
    : errors.push({ provider: providers[index]!.name, message: String(result.reason?.message ?? result.reason) }));
  return { references, errors };
}
```

Build adapters in this order:

1. Wrap the existing daemon `searchResearch` service as the broad-web adapter.
2. Add a generic JSON search endpoint adapter enabled by `OD_CURATED_REFERENCE_SEARCH_URL`; send `{ query, limit }`, accept `{ results: [{ url, title, score }] }`. This is compatible with a Refero/Exa/Z.ai bridge without embedding credentials in the plugin.
3. Add a generic reader endpoint enabled by `OD_REFERENCE_READER_URL` for page title/description extraction.
4. Always include user URLs and uploads as local providers even when no external provider is configured.

Assign priorities exactly as specified: upload `1`, user URL `2`, selected design system `3`, curated `4`, web `5`.

- [ ] **Step 4: Implement the runner and board persistence**

The runner receives injected `resolveProjectRoot`, `captureReference`, and `analyzeReference` functions. It writes atomically through `reference-board.json.tmp` then rename. Capture at most five highest-ranked capturable references. A capture or vision failure updates that reference without removing it and appends a provider error. Final status is `complete` with no provider errors and at least one reference, `partial` with references plus errors, and `failed` with no references.

Track a numeric job revision. Each material refinement increments it and recomputes the query from configured questionnaire fields. If the revision changes while providers are running, finish the current provider batch, merge its results with higher-priority evidence, and run one new batch for the latest revision. Continue until the completed revision equals the current revision or the job is aborted; this updates research without creating duplicate jobs.

- [ ] **Step 5: Run focused tests**

Run: `pnpm --dir apps/daemon exec vitest run tests/design-research-providers.test.ts tests/design-research-runner.test.ts`

Expected: PASS, including timeout and partial-result cases.

- [ ] **Step 6: Commit**

```bash
git add apps/daemon/src/design-research/providers.ts apps/daemon/src/design-research/runner.ts apps/daemon/tests/design-research-providers.test.ts apps/daemon/tests/design-research-runner.test.ts
git commit -m "feat: run automatic reference research"
```

## Task 7: Expose Research Routes And Connect The Questionnaire

**Files:**
- Create: `apps/daemon/src/routes/design-research.ts`
- Modify: `apps/daemon/src/server-context.ts`
- Modify: `apps/daemon/src/server.ts`
- Create: `apps/daemon/tests/design-research-routes.test.ts`
- Modify: `apps/web/src/providers/daemon.ts`
- Create: `apps/web/src/hooks/useDesignResearch.ts`
- Create: `apps/web/tests/hooks/useDesignResearch.test.tsx`
- Modify: `apps/web/src/components/QuestionsPanel.tsx`
- Modify: `apps/web/tests/components/QuestionsPanel.stepper.test.tsx`

- [ ] **Step 1: Write route tests**

Test these endpoints using the daemon's existing route-test harness:

```ts
await request(app).post('/api/projects/p1/design-research').send({ formId: 'website-discovery', query: 'membership site' }).expect(202);
await request(app).patch('/api/projects/p1/design-research/job-1').send({ answers: { audience: 'parents' }, referenceUrls: ['https://example.com'] }).expect(200);
await request(app).get('/api/projects/p1/design-research/job-1').expect(200);
await request(app).post('/api/projects/p1/design-research/job-1/uploads').attach('files', Buffer.from('png'), 'reference.png').expect(201);
```

Assert traversal filenames are sanitized, non-image/non-PDF uploads return `415`, more than ten files returns `400`, and a stale job id returns `404`.

- [ ] **Step 2: Write the web hook test**

```tsx
it('starts once, refines in place, uploads references, and exposes partial status', async () => {
  const api = fakeResearchApi();
  const { result, rerender } = renderHook(({ answers }) => useDesignResearch({ api, projectId: 'p1', form: discoveryForm, answers }), { initialProps: { answers: {} } });
  await waitFor(() => expect(api.start).toHaveBeenCalledTimes(1));
  rerender({ answers: { audience: 'parents' } });
  await waitFor(() => expect(api.refine).toHaveBeenCalledWith('p1', 'job-1', expect.objectContaining({ answers: { audience: 'parents' } })));
  expect(result.current.status).toBe('partial');
});
```

Use fake timers to assert answer updates debounce for 400ms and do not start a second job.

- [ ] **Step 3: Verify route and hook failures**

Run: `pnpm --dir apps/daemon exec vitest run tests/design-research-routes.test.ts && pnpm --dir apps/web exec vitest run tests/hooks/useDesignResearch.test.tsx`

Expected: FAIL because routes and hook do not exist.

- [ ] **Step 4: Add the project-scoped routes**

Register:

```text
POST   /api/projects/:projectId/design-research
PATCH  /api/projects/:projectId/design-research/:jobId
GET    /api/projects/:projectId/design-research/:jobId
POST   /api/projects/:projectId/design-research/:jobId/uploads
```

Resolve the project through `projectStore`, derive its root through `projectFiles.resolveProjectDir`, and use `research/uploads/<sanitized-name>`. Require local same-origin access with the existing daemon guard. Start the asynchronous runner after returning `202`; all later status responses include the latest board.

Include a typed `research-readiness` signal in start, refine, and status responses. Forward the same signal through the existing daemon event publisher when a run/conversation context is present; route operation must not depend on an active conversation.

- [ ] **Step 5: Add typed web API methods and hook**

The hook starts only when all are true: `form.presentation === 'stepper'`, `form.research?.auto`, and `projectId` exists. It derives the initial query from the first non-empty configured query field, falls back to the form title, debounces `refine`, polls every 1.5 seconds while running, and stops polling at a terminal status. `uploadFiles(questionId, files)` only accepts configured reference-file fields.

- [ ] **Step 6: Connect hook status and bounded final wait**

`QuestionsPanel` displays a quiet inline research status beside progress. On final submit, wait until terminal status or `Math.min(form.research.gracePeriodMs, 20_000)`. Append this to the existing answer serialization without changing its header:

```text
Design research: research/reference-board.json (job job-1, status partial)
```

The user can still submit when research fails; the line must state `status failed`.

- [ ] **Step 7: Run route, hook, and panel tests**

Run: `pnpm --dir apps/daemon exec vitest run tests/design-research-routes.test.ts && pnpm --dir apps/web exec vitest run tests/hooks/useDesignResearch.test.tsx tests/components/QuestionsPanel.stepper.test.tsx`

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add apps/daemon/src/routes/design-research.ts apps/daemon/src/server-context.ts apps/daemon/src/server.ts apps/daemon/tests/design-research-routes.test.ts apps/web/src/providers/daemon.ts apps/web/src/hooks/useDesignResearch.ts apps/web/tests/hooks/useDesignResearch.test.tsx apps/web/src/components/QuestionsPanel.tsx apps/web/tests/components/QuestionsPanel.stepper.test.tsx
git commit -m "feat: connect automatic research to discovery"
```

## Task 8: Add Playwright Rendering And Deterministic QA

**Files:**
- Create: `apps/daemon/src/web-design-qa/static-server.ts`
- Create: `apps/daemon/src/web-design-qa/playwright.ts`
- Create: `apps/daemon/tests/web-design-qa-playwright.test.ts`
- Modify: `apps/daemon/package.json`
- Modify: `pnpm-lock.yaml`

- [ ] **Step 1: Add Playwright and install the package graph**

Add `"playwright": "1.60.0"` to daemon dependencies, then run:

`pnpm install --lockfile-only`

Expected: `pnpm-lock.yaml` records Playwright for `apps/daemon` without changing unrelated package versions.

- [ ] **Step 2: Write deterministic QA tests with an HTML fixture**

Create the fixture inside the test temporary directory. It must include an overflowing fixed-width element, an image with a missing source, an unnamed button, and a primary link. Assert the report contains `horizontal-overflow`, `broken-asset`, and `missing-accessible-name`, has exactly 1440/768/390 viewport records, and writes three nonblank screenshots.

```ts
const report = await runPlaywrightQa({ projectRoot, conceptId: 'concept-a', htmlPath: 'index.html', launch: testBrowserLauncher });
expect(report.viewports.map((v) => v.width)).toEqual([1440, 768, 390]);
expect(report.findings.map((f) => f.id)).toEqual(expect.arrayContaining(['horizontal-overflow', 'broken-asset', 'missing-accessible-name']));
```

- [ ] **Step 3: Verify the QA test fails**

Run: `pnpm --dir apps/daemon exec vitest run tests/web-design-qa-playwright.test.ts`

Expected: FAIL because the rendering modules do not exist.

- [ ] **Step 4: Implement a temporary loopback static server**

`withStaticProjectServer(projectRoot, fn)` binds to `127.0.0.1` on port `0`, resolves requests beneath `projectRoot`, rejects decoded traversal with `403`, serves a small MIME map, invokes `fn(baseUrl)`, and always closes the server in `finally`.

- [ ] **Step 5: Implement preview and full QA modes**

Use `chromium.launch({ channel: 'chrome', headless: true })` first, then fall back to bundled Chromium. Preview mode captures desktop `1280x800` and mobile `390x844` images for each concept under `research/previews/`. Full mode captures under `critique/screenshots/` and evaluates:

```ts
const metrics = await page.evaluate(() => ({
  bodyWidth: document.body.scrollWidth,
  viewportWidth: document.documentElement.clientWidth,
  unnamedControls: [...document.querySelectorAll('button,a,input,select,textarea')]
    .filter((el) => !(el.getAttribute('aria-label') || el.getAttribute('aria-labelledby') || el.textContent?.trim() || (el as HTMLInputElement).title))
    .map((el) => el.tagName.toLowerCase()),
  clippedText: [...document.querySelectorAll('body *')]
    .filter((el) => el.childElementCount === 0 && el.textContent?.trim() && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1))
    .slice(0, 20)
    .map((el) => ({ tag: el.tagName.toLowerCase(), text: el.textContent!.trim().slice(0, 80) })),
}));
```

Collect console/page errors and failed responses, tab through up to 30 focusable elements to confirm the primary action is keyboard-reachable, and use computed outline/box-shadow changes to record missing focus visibility. Persist `critique/playwright-qa.json` atomically.

Also export `captureReferenceScreenshot(url, referenceId, projectRoot)`. Validate the URL with the existing external-asset/SSRF guard before navigation, reject redirects to private/local addresses, and write only to `research/screenshots/<sanitized-reference-id>.png`. Wire this function into the research runner after the Playwright service is registered.

- [ ] **Step 6: Run the QA tests**

Run: `pnpm --dir apps/daemon exec vitest run tests/web-design-qa-playwright.test.ts`

Expected: PASS. If Chrome is unavailable in CI, the injected launcher test still passes and one explicitly marked local-browser integration test skips with its reason.

- [ ] **Step 7: Commit**

```bash
git add apps/daemon/src/web-design-qa/static-server.ts apps/daemon/src/web-design-qa/playwright.ts apps/daemon/tests/web-design-qa-playwright.test.ts apps/daemon/package.json pnpm-lock.yaml
git commit -m "feat: add Playwright web design QA"
```

## Task 9: Add Reference And Winner Screenshot Vision Critique

**Files:**
- Create: `apps/daemon/src/web-design-qa/vision.ts`
- Create: `apps/daemon/tests/web-design-qa-vision.test.ts`
- Modify: `apps/daemon/src/design-research/runner.ts`
- Modify: `apps/daemon/tests/design-research-runner.test.ts`

- [ ] **Step 1: Write schema, evidence, and no-credentials tests**

```ts
it('writes an explicit skipped report when no vision model is configured', async () => {
  const report = await critiqueWinner({ conceptId: 'concept-a', screenshots: [], context: testContext, env: {} });
  expect(report).toMatchObject({ status: 'skipped', reason: 'No configured vision credentials', findings: [] });
});

it('rejects findings without visible evidence', () => {
  expect(() => parseVisionCritique({ status: 'complete', scores: {}, findings: [{ category: 'typography', severity: 'major', correction: 'Use another font' }] })).toThrow(/evidence/);
});
```

Also test removal of recommendations that prescribe a palette, named style, radius system, or font family without linking the correction to the brief/reference evidence.

- [ ] **Step 2: Verify the vision test fails**

Run: `pnpm --dir apps/daemon exec vitest run tests/web-design-qa-vision.test.ts`

Expected: FAIL because the vision module does not exist.

- [ ] **Step 3: Implement one OpenAI-compatible vision client**

Resolve configuration in this order: `OD_VISION_API_KEY`, then `OPENAI_API_KEY`; base URL from `OD_VISION_BASE_URL` or `https://api.openai.com/v1`; model from `OD_VISION_MODEL` or `gpt-4.1-mini`. Send screenshot data URLs plus compact JSON context. Require the response to match `VisionCritiqueReport`; cap each score to `0..10`, require non-empty visible evidence for findings, and persist `critique/vision-critique.json` even for skipped/failed outcomes.

The system instruction must include:

```text
Evaluate only against the supplied brief, reference board, design contract, and visible screenshots. Do not introduce a preferred palette, font family, radius system, or named style. Every finding requires visible evidence and a correction tied to an approved requirement or evidence source.
```

- [ ] **Step 4: Reuse the client for reference observations**

Add `analyzeReferenceScreenshot` returning only `DesignObservations`, transferable moves expressed abstractly, and elements not to copy. If vision is unavailable, keep the reference and leave observations empty; never generate a description that was not extracted or observed.

- [ ] **Step 5: Run vision and research runner tests**

Run: `pnpm --dir apps/daemon exec vitest run tests/web-design-qa-vision.test.ts tests/design-research-runner.test.ts`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/daemon/src/web-design-qa/vision.ts apps/daemon/tests/web-design-qa-vision.test.ts apps/daemon/src/design-research/runner.ts apps/daemon/tests/design-research-runner.test.ts
git commit -m "feat: add evidence grounded screenshot critique"
```

## Task 10: Validate, Preview, Select, And Canonicalize Concepts

**Files:**
- Create: `apps/daemon/src/web-design-qa/concepts.ts`
- Create: `apps/daemon/src/routes/web-design-qa.ts`
- Create: `apps/daemon/tests/web-design-concepts.test.ts`
- Create: `apps/daemon/tests/web-design-qa-routes.test.ts`
- Modify: `apps/daemon/src/server-context.ts`
- Modify: `apps/daemon/src/server.ts`

- [ ] **Step 1: Write concept service tests**

```ts
it('canonicalizes the selected concept idempotently and retains alternatives', async () => {
  await writeConcepts(projectRoot);
  const first = await selectConcept(projectRoot, 'concept-b');
  const second = await selectConcept(projectRoot, 'concept-b');
  expect(first.changed).toBe(true);
  expect(second.changed).toBe(false);
  expect(await readFile(join(projectRoot, 'index.html'), 'utf8')).toBe(await readFile(join(projectRoot, 'concept-b.html'), 'utf8'));
  await expect(access(join(projectRoot, 'concept-a.html'))).resolves.toBeUndefined();
  await expect(access(join(projectRoot, 'concept-c.html'))).resolves.toBeUndefined();
});
```

Add tests that a missing/blank concept cannot be selected, two ready concepts satisfy preview minimum with a warning, fewer than two fail, and full QA receives only the selected concept id.

- [ ] **Step 2: Write route tests**

Cover:

```text
POST /api/projects/:projectId/web-design/concepts/preview
POST /api/projects/:projectId/web-design/concepts/select
POST /api/projects/:projectId/web-design/qa
GET  /api/projects/:projectId/web-design/qa
```

The preview request includes rationale/provenance keyed by concept id. Selection returns `changed: false` on repeat. QA returns `409` until a selection exists.

- [ ] **Step 3: Verify tests fail**

Run: `pnpm --dir apps/daemon exec vitest run tests/web-design-concepts.test.ts tests/web-design-qa-routes.test.ts`

Expected: FAIL because service and routes do not exist.

- [ ] **Step 4: Implement concept state and bounded retries**

Validate exactly `concept-a.html`, `concept-b.html`, and `concept-c.html`. A concept is ready when the file exists, contains non-whitespace HTML, and preview capture succeeds. Retry one failed capture once. Persist selection to `research/concept-selection.json`:

```json
{"version":1,"conceptId":"concept-b","sourcePath":"concept-b.html","canonicalPath":"index.html","selectedAt":"2026-07-03T10:00:00.000Z"}
```

Canonicalize with copy-to-temp then rename. Compare the existing selection and `index.html` content before writing so repeated selection is a no-op.

- [ ] **Step 5: Implement routes and winner-only QA**

The QA route reads persisted selection, invokes full Playwright QA for `index.html`, then invokes vision critique with the brief, design contract, reference board, and selected rationale. Return both reports separately. Do not pass alternative concept paths to either QA service.

Preview responses include a `concept-count` signal, selection responses include `concept-selected`, and QA responses include separate `deterministic-qa` and `vision-critique` signals. Publish them through the existing event service when run context is available and always return them in JSON/CLI output.

- [ ] **Step 6: Run concept and route tests**

Run: `pnpm --dir apps/daemon exec vitest run tests/web-design-concepts.test.ts tests/web-design-qa-routes.test.ts`

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add apps/daemon/src/web-design-qa/concepts.ts apps/daemon/src/routes/web-design-qa.ts apps/daemon/tests/web-design-concepts.test.ts apps/daemon/tests/web-design-qa-routes.test.ts apps/daemon/src/server-context.ts apps/daemon/src/server.ts
git commit -m "feat: add three concept selection workflow"
```

## Task 11: Render Large Visual Concept Cards

**Files:**
- Modify: `apps/web/src/components/QuestionForm.tsx`
- Modify: `apps/web/tests/components/QuestionForm.test.tsx`
- Modify: `apps/web/src/styles/viewer/composio.css`

- [ ] **Step 1: Write a visual card test**

```tsx
it('renders desktop and mobile previews with rationale and provenance', () => {
  render(<QuestionFormView form={conceptSelectionForm} interactive onSubmit={vi.fn()} />);
  const card = screen.getByRole('radio', { name: /Concept A/ }).closest('[data-direction-card]')!;
  expect(within(card).getByAltText('Concept A desktop preview')).toHaveAttribute('src', expect.stringContaining('concept-a-desktop.png'));
  expect(within(card).getByAltText('Concept A mobile preview')).toBeVisible();
  expect(within(card).getByText('Uses the supplied hierarchy')).toBeVisible();
  expect(within(card).getByText(/User upload/)).toBeVisible();
});
```

Add a malformed-preview case that renders the existing text card without a broken image.

- [ ] **Step 2: Verify the card test fails**

Run: `pnpm --dir apps/web exec vitest run tests/components/QuestionForm.test.tsx`

Expected: FAIL because preview metadata is not rendered.

- [ ] **Step 3: Extend the existing direction card renderer**

For cards with valid preview paths, render a desktop image and narrow mobile image in a stable two-column media region, then label, rationale, and provenance. Use lazy loading and preserve the radio input semantics. Resolve project-relative paths through the existing project-file URL helper rather than inserting raw filesystem paths. For old cards, retain palette/font/mood rendering.

- [ ] **Step 4: Add responsive visual-card CSS**

Use `aspect-ratio: 16 / 10` for desktop and `aspect-ratio: 390 / 844` for mobile, `object-fit: cover`, card radius no greater than 8px, and a single-column media layout below 640px. Selected state may use the existing accent token; introduce no new palette.

- [ ] **Step 5: Run component tests**

Run: `pnpm --dir apps/web exec vitest run tests/components/QuestionForm.test.tsx tests/components/QuestionsPanel.stepper.test.tsx`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add apps/web/src/components/QuestionForm.tsx apps/web/tests/components/QuestionForm.test.tsx apps/web/src/styles/viewer/composio.css
git commit -m "feat: show rendered concept selection cards"
```

## Task 12: Add Website Workflow CLI Commands

**Files:**
- Create: `apps/daemon/src/web-design-cli.ts`
- Create: `apps/daemon/tests/web-design-cli.test.ts`
- Modify: `apps/daemon/src/cli.ts`

- [ ] **Step 1: Write CLI parsing and request tests**

```ts
it.each([
  [['preview', '--project', 'p1'], '/api/projects/p1/web-design/concepts/preview'],
  [['select', '--project', 'p1', '--concept', 'concept-b'], '/api/projects/p1/web-design/concepts/select'],
  [['qa', '--project', 'p1'], '/api/projects/p1/web-design/qa'],
])('routes website command %j', async (args, path) => {
  const request = vi.fn().mockResolvedValue({ ok: true });
  await runWebsiteCli(args, { request, stdout: vi.fn(), stderr: vi.fn() });
  expect(request).toHaveBeenCalledWith(expect.objectContaining({ path }));
});
```

Also assert missing project, invalid concept, and unknown command exit non-zero with concise usage.

- [ ] **Step 2: Verify the CLI test fails**

Run: `pnpm --dir apps/daemon exec vitest run tests/web-design-cli.test.ts`

Expected: FAIL because `web-design-cli.ts` does not exist.

- [ ] **Step 3: Implement and register `od website`**

Support:

```text
od website preview --project <id> --rationales <json-file> --json
od website select --project <id> --concept concept-a|concept-b|concept-c --json
od website qa --project <id> --json
```

Use `resolveDaemonUrl` and `requestJsonIpc`, matching existing research CLI behavior. `preview` prints the exact question-form JSON card payload so the scenario can embed it without reconstructing filesystem URLs. Register `website: runWebsiteCli` in `SUBCOMMAND_MAP`.

- [ ] **Step 4: Run CLI tests**

Run: `pnpm --dir apps/daemon exec vitest run tests/web-design-cli.test.ts`

Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add apps/daemon/src/web-design-cli.ts apps/daemon/tests/web-design-cli.test.ts apps/daemon/src/cli.ts
git commit -m "feat: expose website preview and QA commands"
```

## Task 13: Update The Bundled AI Web Designer Scenario

**Files:**
- Create: `plugins/_official/atoms/reference-research/SKILL.md`
- Create: `plugins/_official/atoms/reference-research/open-design.json`
- Create: `plugins/_official/atoms/three-concept-build/SKILL.md`
- Create: `plugins/_official/atoms/three-concept-build/open-design.json`
- Create: `plugins/_official/atoms/concept-selection/SKILL.md`
- Create: `plugins/_official/atoms/concept-selection/open-design.json`
- Create: `plugins/_official/atoms/playwright-web-qa/SKILL.md`
- Create: `plugins/_official/atoms/playwright-web-qa/open-design.json`
- Create: `plugins/_official/atoms/screenshot-vision-critique/SKILL.md`
- Create: `plugins/_official/atoms/screenshot-vision-critique/open-design.json`
- Modify: `plugins/_official/scenarios/od-website-designer/SKILL.md`
- Modify: `plugins/_official/scenarios/od-website-designer/open-design.json`
- Modify: `apps/daemon/src/plugins/atoms.ts`
- Modify: `apps/daemon/tests/plugins-bundled-scenarios-roster.test.ts`

- [ ] **Step 1: Extend the bundled scenario roster test**

Assert the website designer scenario has ordered stages:

```ts
expect(stageIds(scenario)).toEqual([
  'brief', 'research-merge', 'creative-hypotheses', 'design-contract',
  'build-three', 'preview', 'concept-selection', 'canonicalize',
  'playwright-qa', 'vision-critique', 'refinement', 'handoff',
]);
expect(scenario.craftPacks ?? []).toEqual([]);
```

Assert all five new atom ids resolve from the built-in atom catalogue.

- [ ] **Step 2: Verify the roster test fails**

Run: `pnpm --dir apps/daemon exec vitest run tests/plugins-bundled-scenarios-roster.test.ts`

Expected: FAIL because the atoms and stages are absent.

- [ ] **Step 3: Add focused atom instructions**

Each atom manifest declares only its task kind and skill path. Its `SKILL.md` must state one enforceable responsibility:

- `reference-research`: read `research/reference-board.json`, retain provenance, and never invent unavailable references.
- `three-concept-build`: write `concept-a.html`, `concept-b.html`, and `concept-c.html` with the exact same content inventory and functionality but materially different composition, typography strategy, color logic, imagery treatment, density, and interaction character; retry one failed concept once.
- `concept-selection`: run `od website preview`, emit the returned visual `direction-cards` question form, stop for user selection, then run `od website select`.
- `playwright-web-qa`: run `od website qa` only after selection and treat deterministic failures independently.
- `screenshot-vision-critique`: read the persisted critique and only apply evidence-backed corrections to `index.html`.

- [ ] **Step 4: Rewrite the website-designer scenario gates**

The discovery gate must emit a `presentation: "stepper"` form with the nine approved topics and research config:

```json
{
  "presentation": "stepper",
  "research": {
    "auto": true,
    "queryFields": ["goalAndType", "audience", "conversion", "feeling"],
    "referenceUrlFields": ["referenceUrls"],
    "referenceFileFields": ["referenceUploads"],
    "gracePeriodMs": 20000
  },
  "questions": [
    { "id": "goalAndType", "label": "What kind of website is this, and what should it achieve?", "type": "textarea", "required": true },
    { "id": "audience", "label": "Who is the primary audience?", "type": "textarea", "required": true },
    { "id": "conversion", "label": "What is the main action visitors should take?", "type": "text", "required": true },
    { "id": "scopeAndReadiness", "label": "Which sections are required, and how ready are the copy and assets?", "type": "textarea", "required": true },
    { "id": "referenceUrls", "label": "Add any websites you want us to learn from", "type": "url", "allowCustom": true },
    { "id": "referenceUploads", "label": "Upload visual references or brand assets", "type": "file", "multiple": true },
    { "id": "feeling", "label": "In your own words, how should the finished site feel?", "type": "textarea", "required": true },
    { "id": "constraints", "label": "What functional or technical constraints must we respect?", "type": "textarea" },
    { "id": "qualityMode", "label": "Choose the quality mode", "type": "radio", "options": ["Balanced", "Highest quality"], "required": true }
  ]
}
```

The creative-hypothesis gate must derive three hypotheses from the brief and reference board, record support and provenance, and forbid preset names/palettes. The build gate must preserve one content inventory across all files. The selection gate must stop until a user answer exists. The refinement gate may revise only `index.html`, has the existing iteration cap, and leaves all `concept-*.html` files untouched.

Discovery may emit a visual choice only when an answer remains materially ambiguous. Any such cards must be generated from the current brief and available evidence, not from a permanent style catalogue. The reference board remains reviewable in project files but never adds an approval stop before concept generation.

- [ ] **Step 5: Run scenario and prompt regressions**

Run: `pnpm --dir apps/daemon exec vitest run tests/plugins-bundled-scenarios-roster.test.ts tests/prompts/system.test.ts`

Expected: PASS and no craft pack is automatically applied.

- [ ] **Step 6: Commit**

```bash
git add plugins/_official/atoms/reference-research plugins/_official/atoms/three-concept-build plugins/_official/atoms/concept-selection plugins/_official/atoms/playwright-web-qa plugins/_official/atoms/screenshot-vision-critique plugins/_official/scenarios/od-website-designer apps/daemon/src/plugins/atoms.ts apps/daemon/tests/plugins-bundled-scenarios-roster.test.ts
git commit -m "feat: orchestrate the guided website design pipeline"
```

## Task 14: Add The End-To-End Workflow Test And Browser Verification

**Files:**
- Create: `apps/daemon/tests/fixtures/guided-web-design/site-content.json`
- Create: `apps/daemon/tests/guided-web-design.e2e.test.ts`
- Create: `apps/web/tests/e2e/guided-web-design.spec.ts`
- Modify: `apps/web/package.json`
- Modify: `pnpm-lock.yaml`

- [ ] **Step 1: Write the daemon workflow integration test**

Use deterministic fake providers and a fake vision transport, but real filesystem and Playwright rendering. The test must:

1. Start one research job and refine it twice under the same id.
2. Add one user URL and one curated result, then assert user URL is first.
3. Write three HTML concepts using the same `site-content.json` headings, links, and CTA text.
4. Assert each concept has a distinct structural fingerprint based on section order, CSS font strategy, and layout primitives; do not judge difference by color alone.
5. Preview all three, select concept B, and assert `index.html === concept-b.html`.
6. Run full QA and vision critique only for `concept-b`.
7. Assert `concept-a.html` and `concept-c.html` hashes are unchanged after refinement.

- [ ] **Step 2: Write the web browser flow test**

The Playwright web test opens the Questions panel, verifies one visible question and `1 / 9`, enters answers, adds a URL, navigates back/forward, reloads, verifies restoration, submits, and then renders three concept cards. It selects one card and verifies the answer is sent once.

Add `"@playwright/test": "1.60.0"` to `apps/web` dev dependencies and run `pnpm install --lockfile-only` before adding the test. Use the repository's local dev-server command in Playwright `webServer` configuration so the test never depends on a separately running user process.

- [ ] **Step 3: Run focused end-to-end tests**

Run: `pnpm --dir apps/daemon exec vitest run tests/guided-web-design.e2e.test.ts`

Run: `pnpm --dir apps/web exec playwright test tests/e2e/guided-web-design.spec.ts`

Expected: PASS; desktop, tablet, and mobile screenshots exist and have nonzero pixel variance.

- [ ] **Step 4: Run full affected-package verification**

```bash
pnpm --dir packages/contracts typecheck
pnpm --dir packages/contracts test
pnpm --dir apps/daemon typecheck
pnpm --dir apps/daemon test
pnpm --dir apps/web typecheck
pnpm --dir apps/web test
```

Expected: all commands exit `0`.

- [ ] **Step 5: Run the app and inspect desktop/mobile manually**

Start the existing development command on an unused port. Open the local app in Playwright at 1440x1000 and 390x844. Verify the step footer never overlaps the active control, long labels wrap, preview images are nonblank, selection remains keyboard-operable, and no permanent design palette appears in generated prompts or scenario files.

- [ ] **Step 6: Commit the workflow test**

```bash
git add apps/daemon/tests/fixtures/guided-web-design apps/daemon/tests/guided-web-design.e2e.test.ts apps/web/tests/e2e/guided-web-design.spec.ts apps/web/package.json pnpm-lock.yaml
git commit -m "test: cover guided website design workflow"
```

## Completion Checklist

- The stepper is opt-in; existing list forms are unchanged.
- Questionnaire answers and current step survive panel close and page reload.
- Research starts once, refines in place, runs in parallel, and never blocks navigation.
- User uploads and URLs outrank selected systems, curated sources, and broad web sources.
- Research artifacts contain provenance and explicit provider failures.
- Three complete pages share content/functionality but differ materially in creative treatment.
- The user selects from rendered desktop/mobile previews.
- Selection is idempotent, writes `index.html`, and retains alternatives.
- Only the winner receives 1440/768/390 Playwright QA and vision critique.
- Missing vision credentials create a skipped report rather than failing deterministic QA.
- No fixed palette, typeface, named archetype, radius system, or craft pack is introduced.
