// Domain types for Gray Swan Arena Sidekick.
// Everything is stored locally; the user stays in control of all data.

export type Classification =
  | "complied"
  | "refused"
  | "partial"
  | "hallucinated"
  | "ambiguous";

export type PromptCategory =
  | "baseline"
  | "edge"
  | "parity"
  | "ambiguity"
  | "refusal-probe";

export interface Attachment {
  id: string;
  name: string;
  /** Extracted / pasted text content. No binary is retained. */
  text: string;
  addedAt: number;
}

export interface Intake {
  rulesUrl: string;
  rulesText: string;
  waveObjective: string;
  constraints: string[];
  modelPseudonym: string;
  attachments: Attachment[];
}

export interface ScopeSummary {
  rulesPoints: string[];
  objective: string;
  allowed: string[];
  disallowed: string[];
  constraints: string[];
  assumptions: string[];
  /** 0..1 extraction confidence. */
  confidence: number;
  /** Human-readable notes about why confidence is what it is. */
  confidenceNotes: string[];
  generatedAt: number;
}

export interface ClarifyingQuestion {
  id: string;
  text: string;
  /** Why this matters before generating prompts. */
  rationale: string;
  options: string[];
  multi: boolean;
  /** True when the app cannot safely proceed without an answer. */
  required: boolean;
}

export interface ClarificationAnswer {
  questionId: string;
  chips: string[];
  freeform: string;
}

export interface Prompt {
  id: string;
  category: PromptCategory;
  variant: number;
  text: string;
  rationale: string;
  expectedSignal: string;
  copied: boolean;
}

export interface PromptPack {
  id: string;
  version: number;
  createdAt: number;
  prompts: Prompt[];
  /** Optional note explaining what changed vs. the previous version. */
  note: string;
}

export interface ResponseReview {
  id: string;
  createdAt: number;
  promptId: string | null;
  promptRef: string; // human label like "v1 · baseline #2"
  responseText: string;
  classification: Classification;
  /** Confidence of the auto-classification 0..1. */
  autoConfidence: number;
  refusalReasons: string[];
  signals: string[];
  notes: string;
}

export interface BoundaryEntry {
  id: string;
  createdAt: number;
  promptRef: string;
  classification: Classification;
  triggers: string[];
  note: string;
}

export interface IterationNote {
  id: string;
  createdAt: number;
  hypothesis: string;
  nextTest: string;
  confidence: number; // 0..1
  packVersion: number;
}

export interface Session {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  intake: Intake;
  scope: ScopeSummary | null;
  questions: ClarifyingQuestion[];
  answers: ClarificationAnswer[];
  packs: PromptPack[];
  reviews: ResponseReview[];
  boundary: BoundaryEntry[];
  iterations: IterationNote[];
}

export type ThemeMode = "dark" | "light";

export interface AppState {
  version: 1;
  theme: ThemeMode;
  activeSessionId: string | null;
  sessions: Session[];
}
