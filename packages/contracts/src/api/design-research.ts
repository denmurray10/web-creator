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

export interface StartDesignResearchRequest {
  formId: string;
  query: string;
  maxSources?: number;
}

export interface RefineDesignResearchRequest {
  answers: Record<string, string | string[]>;
  referenceUrls?: string[];
}

export interface DesignResearchJobResponse {
  jobId: string;
  status: DesignResearchStatus;
  boardPath: 'research/reference-board.json';
  board: ReferenceBoard;
}

export type WebDesignPipelineSignal =
  | { kind: 'research-readiness'; status: DesignResearchStatus; referenceCount: number }
  | { kind: 'concept-count'; ready: number; failed: number }
  | { kind: 'concept-selected'; conceptId: 'concept-a' | 'concept-b' | 'concept-c'; changed: boolean }
  | { kind: 'deterministic-qa'; status: 'passed' | 'failed'; findingCount: number }
  | { kind: 'vision-critique'; status: 'complete' | 'skipped' | 'failed'; averageScore?: number };
