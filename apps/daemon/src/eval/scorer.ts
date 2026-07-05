import type {
  EvalComparison,
  EvalDimension,
  EvalDimensionScore,
  EvalFinding,
  EvalScorecard,
} from '@open-design/contracts';

// Deterministic output-quality scorer for a generated HTML artifact.
//
// Every check is static (regex/heuristic over the source) so the same input
// always yields the same score — the property that makes A/B comparison
// meaningful. It is intentionally a *proxy* for quality: it catches the
// common, machine-detectable failure classes (placeholder content, token
// drift, AI tells, static accessibility violations, div-soup) that correlate
// strongly with "this looks generated". It does NOT render the page, so
// contrast-over-images and responsive-overflow are out of scope here — that
// is the browser+vision "deep mode" future layer. Bump SCORER_VERSION on any
// scoring change so historical scorecards stay comparable to their peers.

export const SCORER_VERSION = '2';

const WEIGHTS: Record<EvalDimension, number> = {
  content: 0.22,
  consistency: 0.18,
  'anti-slop': 0.18,
  accessibility: 0.22,
  semantics: 0.08,
  composition: 0.12,
};

const clamp = (n: number): number => Math.max(0, Math.min(100, Math.round(n)));

function countMatches(text: string, re: RegExp): number {
  const m = text.match(re);
  return m ? m.length : 0;
}

/** Strip <script>/<style> so prose checks don't score code as content. */
function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
}

function allCss(html: string): string {
  const styles = html.match(/<style[\s\S]*?<\/style>/gi) ?? [];
  const inline = html.match(/style\s*=\s*"[^"]*"/gi) ?? [];
  return [...styles, ...inline].join('\n');
}

// ---- Content realism -------------------------------------------------------

const SLOP_ADJECTIVES =
  /\b(powerful|seamless|innovative|cutting[- ]edge|revolutionary|world[- ]class|next[- ]gen|game[- ]changing|state[- ]of[- ]the[- ]art|robust|scalable|synerg\w+|leverage|empower\w*)\b/gi;

function scoreContent(html: string): EvalDimensionScore {
  const text = visibleText(html);
  const findings: EvalFinding[] = [];
  let score = 100;

  const lorem = countMatches(text, /\blorem ipsum\b/gi) + countMatches(text, /\bipsum dolor\b/gi);
  if (lorem > 0) {
    score -= Math.min(45, 25 + lorem * 10);
    findings.push({ dimension: 'content', severity: 'critical', message: `Lorem/placeholder prose (${lorem})` });
  }

  const stubs = countMatches(
    text,
    /\b(feature (one|two|three|1|2|3)|card title|section (title|heading)|item \d|your (text|content|title) here|placeholder)\b/gi,
  );
  if (stubs > 0) {
    score -= Math.min(30, stubs * 8);
    findings.push({ dimension: 'content', severity: 'critical', message: `Enumerated/placeholder stubs (${stubs})` });
  }

  const placeholders =
    countMatches(text, /\$X\b|\bcompany name\b|\byour company\b|\[date\]|\bexample@\w/gi) +
    countMatches(html, /src\s*=\s*"(#|placeholder|about:blank)"/gi);
  if (placeholders > 0) {
    score -= Math.min(20, placeholders * 6);
    findings.push({ dimension: 'content', severity: 'polish', message: `Placeholder data/assets (${placeholders})` });
  }

  const words = text.trim().split(/\s+/).filter(Boolean).length || 1;
  const adjectives = countMatches(text, SLOP_ADJECTIVES);
  const adjDensity = (adjectives / words) * 1000; // per 1k words
  if (adjDensity > 6) {
    score -= Math.min(20, Math.round(adjDensity));
    findings.push({ dimension: 'content', severity: 'polish', message: `Empty marketing adjectives (${adjectives})` });
  }

  return { dimension: 'content', score: clamp(score), weight: WEIGHTS.content, findings };
}

// ---- Token consistency -----------------------------------------------------

function distinct(css: string, re: RegExp): Set<string> {
  const out = new Set<string>();
  for (const m of css.matchAll(re)) out.add(m[0].toLowerCase().replace(/\s+/g, ''));
  return out;
}

function scoreConsistency(html: string): EvalDimensionScore {
  const css = allCss(html);
  const findings: EvalFinding[] = [];
  let score = 100;

  const fontSizes = distinct(css, /font-size\s*:\s*[\d.]+(px|rem|em)/gi);
  if (fontSizes.size > 8) {
    score -= Math.min(30, (fontSizes.size - 8) * 4);
    findings.push({ dimension: 'consistency', severity: 'critical', message: `${fontSizes.size} distinct font sizes (a scale is ~5–7)` });
  }

  const colors = distinct(css, /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi);
  if (colors.size > 14) {
    score -= Math.min(25, (colors.size - 14) * 2);
    findings.push({ dimension: 'consistency', severity: 'polish', message: `${colors.size} distinct colors (likely drift/near-duplicates)` });
  }

  const spacings = distinct(css, /(margin|padding|gap)[^:;{]*:\s*[\d.]+(px|rem)/gi);
  if (spacings.size > 16) {
    score -= Math.min(20, (spacings.size - 16) * 2);
    findings.push({ dimension: 'consistency', severity: 'polish', message: `${spacings.size} distinct spacing values (no clear base unit)` });
  }

  // Reward tokenization: custom properties mean the page has a system.
  const customProps = new Set([...css.matchAll(/--[\w-]+\s*:/g)].map((m) => m[0]));
  if (customProps.size >= 6) score += 8;

  return { dimension: 'consistency', score: clamp(score), weight: WEIGHTS.consistency, findings };
}

// ---- Anti-slop tells -------------------------------------------------------

function scoreAntiSlop(html: string): EvalDimensionScore {
  const css = allCss(html);
  const findings: EvalFinding[] = [];
  let score = 100;

  // Purposeless purple/blue glow gradients — the canonical AI tell.
  const slopGradients = countMatches(
    css,
    /linear-gradient\([^)]*(#(8|9|a|b|c|d)[0-9a-f]{2}(ff|fe|fd)|#(6|7)[0-9a-f]?[0-9a-f]?f[0-9a-f]|purple|violet|indigo|#7c3aed|#6366f1|#8b5cf6)/gi,
  );
  if (slopGradients > 0) {
    score -= Math.min(30, slopGradients * 12);
    findings.push({ dimension: 'anti-slop', severity: 'polish', message: `Purple/blue glow gradient tell (${slopGradients})` });
  }

  // Cards nested in cards — a common over-nesting smell.
  const nestedCards = countMatches(
    html,
    /class\s*=\s*"[^"]*card[^"]*"[\s\S]{0,400}?class\s*=\s*"[^"]*card[^"]*"/gi,
  );
  if (nestedCards > 2) {
    score -= Math.min(20, nestedCards * 3);
    findings.push({ dimension: 'anti-slop', severity: 'polish', message: `Cards-in-cards nesting (${nestedCards})` });
  }

  // Emoji used as UI icons (very common in generated pages).
  const emoji = countMatches(visibleText(html), /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu);
  if (emoji > 8) {
    score -= Math.min(15, emoji);
    findings.push({ dimension: 'anti-slop', severity: 'polish', message: `Heavy emoji-as-icon usage (${emoji})` });
  }

  return { dimension: 'anti-slop', score: clamp(score), weight: WEIGHTS['anti-slop'], findings };
}

// ---- Accessibility (static subset) -----------------------------------------

function scoreAccessibility(html: string): EvalDimensionScore {
  const findings: EvalFinding[] = [];
  let score = 100;

  const imgs = html.match(/<img\b[^>]*>/gi) ?? [];
  const imgsNoAlt = imgs.filter((t) => !/\balt\s*=/.test(t)).length;
  if (imgsNoAlt > 0) {
    score -= Math.min(20, imgsNoAlt * 5);
    findings.push({ dimension: 'accessibility', severity: 'critical', message: `Images without alt (${imgsNoAlt})` });
  }

  const inputs = html.match(/<(input|select|textarea)\b[^>]*>/gi) ?? [];
  const unlabeled = inputs.filter(
    (t) => !/\baria-label\s*=|\baria-labelledby\s*=|\bid\s*=/.test(t) && !/type\s*=\s*"(hidden|submit|button)"/i.test(t),
  ).length;
  if (unlabeled > 0) {
    score -= Math.min(20, unlabeled * 6);
    findings.push({ dimension: 'accessibility', severity: 'critical', message: `Form controls without a label hook (${unlabeled})` });
  }

  const landmarks = ['<main', '<header', '<nav', '<footer'].filter((t) => new RegExp(t, 'i').test(html)).length;
  if (landmarks < 2) {
    score -= (2 - landmarks) * 12;
    findings.push({ dimension: 'accessibility', severity: 'critical', message: `Missing landmarks (only ${landmarks} of main/header/nav/footer)` });
  }

  const h1 = countMatches(html, /<h1\b/gi);
  if (h1 !== 1) {
    score -= 10;
    findings.push({ dimension: 'accessibility', severity: 'polish', message: `Page has ${h1} <h1> (want exactly 1)` });
  }

  // outline:none without any :focus rule = focus likely invisible.
  const css = allCss(html);
  if (/outline\s*:\s*(none|0)/i.test(css) && !/:focus(-visible)?/i.test(css)) {
    score -= 15;
    findings.push({ dimension: 'accessibility', severity: 'critical', message: 'Focus outline removed with no :focus replacement' });
  }

  const clickableDivs = countMatches(html, /<(div|span)\b[^>]*\bonclick\b[^>]*>/gi);
  if (clickableDivs > 0) {
    score -= Math.min(12, clickableDivs * 4);
    findings.push({ dimension: 'accessibility', severity: 'polish', message: `Clickable div/span not a button/link (${clickableDivs})` });
  }

  return { dimension: 'accessibility', score: clamp(score), weight: WEIGHTS.accessibility, findings };
}

// ---- Semantic structure ----------------------------------------------------

function scoreSemantics(html: string): EvalDimensionScore {
  const findings: EvalFinding[] = [];
  let score = 100;

  if (!/<!doctype html>/i.test(html)) {
    score -= 8;
    findings.push({ dimension: 'semantics', severity: 'polish', message: 'Missing <!doctype html>' });
  }
  if (!/<html[^>]*\blang\s*=/i.test(html)) {
    score -= 8;
    findings.push({ dimension: 'semantics', severity: 'polish', message: 'Missing lang on <html>' });
  }
  if (!/<meta[^>]*name\s*=\s*"viewport"/i.test(html)) {
    score -= 10;
    findings.push({ dimension: 'semantics', severity: 'critical', message: 'Missing responsive viewport meta' });
  }

  const semantic = countMatches(html, /<(section|article|nav|header|footer|main|aside|figure)\b/gi);
  const divs = countMatches(html, /<div\b/gi);
  if (divs > 20 && semantic / (divs || 1) < 0.15) {
    score -= 15;
    findings.push({ dimension: 'semantics', severity: 'polish', message: `Div-soup: ${divs} divs to ${semantic} semantic elements` });
  }

  return { dimension: 'semantics', score: clamp(score), weight: WEIGHTS.semantics, findings };
}

// ---- Structural composition ------------------------------------------------

// Measures section-level structure and rhythm — the "assembled vs designed"
// axis the other dimensions are blind to (they score CSS/markup tells, not
// how the page is composed). Deterministic proxies for the page-rhythm rule
// in craft/section-patterns.md: a real page groups content into distinct
// sections and does NOT repeat the same section shape down the page. Page-
// structure checks are gated on a word count so scoring a small component
// isn't penalised for lacking sections.
function scoreComposition(html: string): EvalDimensionScore {
  const css = allCss(html);
  const findings: EvalFinding[] = [];
  let score = 100;

  const words = visibleText(html).trim().split(/\s+/).filter(Boolean).length;
  const isPage = words > 120;

  // Distinct structural regions the eye can group.
  const sections = countMatches(html, /<(section|article)\b/gi);

  // 1. Thin structure — a full page split into <3 regions is one undivided
  //    blob, not a composed page.
  if (isPage && sections < 3) {
    score -= sections <= 1 ? 22 : 12;
    findings.push({
      dimension: 'composition',
      severity: 'critical',
      message: `Thin structure: only ${sections} section region(s) for a full page`,
    });
  }

  // 2. Monotonous rhythm — the same section shape repeated is the strongest
  //    "assembled, not designed" tell. Copy-pasted / per-section grid selectors
  //    with an identical template betray it even when the markup looks varied.
  const templates = [...css.matchAll(/grid-template-columns\s*:\s*([^;}"']+)/gi)]
    .map((m) => (m[1] ?? '').toLowerCase().replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const templateCounts = new Map<string, number>();
  for (const t of templates) templateCounts.set(t, (templateCounts.get(t) ?? 0) + 1);
  const mostRepeated = templateCounts.size ? Math.max(...templateCounts.values()) : 0;
  if (mostRepeated >= 3) {
    score -= Math.min(24, (mostRepeated - 2) * 8);
    findings.push({
      dimension: 'composition',
      severity: 'polish',
      message: `Section shape repeats ${mostRepeated}× (same grid template) — no page rhythm`,
    });
  }

  // 3. Flat centered stack — every region centers its text and there is no grid
  //    anywhere. The symmetric "AI stack"; section-patterns.md: never centre
  //    everything.
  const centered = countMatches(css, /text-align\s*:\s*center/gi);
  const hasGrid = /display\s*:\s*grid|grid-template/i.test(css);
  if (isPage && sections >= 3 && centered >= sections && !hasGrid) {
    score -= 12;
    findings.push({
      dimension: 'composition',
      severity: 'polish',
      message: 'Every region stacked and centered with no grid layout (no asymmetry)',
    });
  }

  // 4. Reward varied rhythm — several sections built from >1 distinct layout.
  if (isPage && sections >= 4 && templateCounts.size >= 2) score += 8;

  return { dimension: 'composition', score: clamp(score), weight: WEIGHTS.composition, findings };
}

// ---- Composite -------------------------------------------------------------

export function scoreArtifact(html: string): EvalScorecard {
  const source = typeof html === 'string' ? html : '';
  const dimensions: EvalDimensionScore[] = [
    scoreContent(source),
    scoreConsistency(source),
    scoreAntiSlop(source),
    scoreAccessibility(source),
    scoreSemantics(source),
    scoreComposition(source),
  ];
  const composite = clamp(
    dimensions.reduce((sum, d) => sum + d.score * d.weight, 0),
  );
  return {
    composite,
    dimensions,
    meta: {
      bytes: Buffer.byteLength(source, 'utf8'),
      scoredAt: Date.now(),
      scorerVersion: SCORER_VERSION,
    },
  };
}

/** Baseline→candidate comparison from two scorecards (computed, not scored). */
export function compareScorecards(
  baseline: EvalScorecard,
  candidate: EvalScorecard,
): EvalComparison {
  const byDim = (card: EvalScorecard) =>
    new Map<EvalDimension, number>(card.dimensions.map((d) => [d.dimension, d.score]));
  const b = byDim(baseline);
  const c = byDim(candidate);
  const dims = new Set<EvalDimension>([...b.keys(), ...c.keys()]);
  return {
    baselineComposite: baseline.composite,
    candidateComposite: candidate.composite,
    delta: candidate.composite - baseline.composite,
    dimensionDeltas: [...dims].map((dimension) => ({
      dimension,
      delta: (c.get(dimension) ?? 0) - (b.get(dimension) ?? 0),
    })),
  };
}
