// Output-quality eval harness. Scores a generated HTML artifact against a
// deterministic rubric so prompt / model / skill changes can be A/B-compared
// with a stable, reproducible number instead of by eye. Scoring is static
// (no browser, no LLM) so the same input always yields the same score; a
// browser-rendered + vision-judge layer is a documented future extension.

export type EvalDimension =
  | 'content'
  | 'consistency'
  | 'anti-slop'
  | 'accessibility'
  | 'semantics'
  | 'composition';

export type EvalSeverity = 'blocker' | 'critical' | 'polish';

export interface EvalFinding {
  dimension: EvalDimension;
  severity: EvalSeverity;
  /** Human-readable one-liner naming the issue and, where useful, a count. */
  message: string;
}

export interface EvalDimensionScore {
  dimension: EvalDimension;
  /** 0–100, higher is better. */
  score: number;
  /** Contribution weight to the composite (weights sum to 1). */
  weight: number;
  findings: EvalFinding[];
}

export interface EvalScorecard {
  /** Weighted 0–100 composite. */
  composite: number;
  dimensions: EvalDimensionScore[];
  meta: {
    bytes: number;
    scoredAt: number;
    scorerVersion: string;
  };
}

/** A canonical brief to generate against, so runs compare like-for-like. */
export interface EvalBrief {
  id: string;
  title: string;
  category: string;
  prompt: string;
}

export interface EvalScoreResponse {
  scorecard: EvalScorecard;
}

export interface EvalBriefsResponse {
  briefs: EvalBrief[];
}

/** Baseline→candidate comparison, computed from two scorecards. */
export interface EvalComparison {
  baselineComposite: number;
  candidateComposite: number;
  /** candidate.composite − baseline.composite; positive = improvement. */
  delta: number;
  dimensionDeltas: Array<{ dimension: EvalDimension; delta: number }>;
}
