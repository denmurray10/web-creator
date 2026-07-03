export type ConceptId = 'concept-a' | 'concept-b' | 'concept-c';

export interface ConceptPreview {
  conceptId: ConceptId;
  htmlPath: `${ConceptId}.html`;
  status: 'ready' | 'failed';
  desktopPreview?: string;
  mobilePreview?: string;
  rationale: string;
  provenance: string[];
  error?: string;
}

export interface ConceptPreviewResponse {
  concepts: ConceptPreview[];
  minimumMet: boolean;
}

export interface SelectConceptRequest {
  conceptId: ConceptId;
}

export interface SelectConceptResponse {
  conceptId: ConceptId;
  canonicalPath: 'index.html';
  changed: boolean;
}

export interface QaFinding {
  id: string;
  severity: 'error' | 'warning';
  viewport?: 'desktop' | 'tablet' | 'mobile';
  message: string;
  selector?: string;
  evidence?: string;
}

export interface QaViewportResult {
  name: 'desktop' | 'tablet' | 'mobile';
  width: 1440 | 768 | 390;
  height: number;
  screenshotPath: string;
  nonBlank: boolean;
}

export interface PlaywrightQaReport {
  version: 1;
  conceptId: ConceptId;
  status: 'passed' | 'failed';
  generatedAt: string;
  viewports: QaViewportResult[];
  findings: QaFinding[];
}

export interface VisionScore {
  score: number;
  comment: string;
}

export interface VisionFinding {
  category: string;
  severity: 'major' | 'minor';
  evidence: string;
  correction: string;
}

export interface VisionCritiqueReport {
  version: 1;
  conceptId: ConceptId;
  status: 'complete' | 'skipped' | 'failed';
  generatedAt: string;
  reason?: string;
  scores: Partial<Record<'hierarchy' | 'composition' | 'typography' | 'color' | 'imagery' | 'originality' | 'responsiveFraming' | 'conversionClarity' | 'briefAlignment', VisionScore>>;
  findings: VisionFinding[];
}
