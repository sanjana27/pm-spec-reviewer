// ─── Spec Classification ──────────────────────────────────────────────────────

export type SpecType =
  | "copilot_feature"
  | "agent_feature"
  | "ai_product"
  | "platform_ai"
  | "traditional_with_ai"
  | "traditional_software"
  | "unclear";

// ─── Dimension IDs (10-dimension Microsoft framework) ─────────────────────────

export type DimensionId =
  | "problem_definition"
  | "ux_hai"
  | "ai_architecture"
  | "data_strategy"
  | "evaluation_quality"
  | "responsible_ai"
  | "security_privacy"
  | "operational_readiness"
  | "requirements_completeness"
  | "stakeholder_alignment";

// Dimension weights (must sum to 1.0)
export const DIMENSION_WEIGHTS: Record<DimensionId, number> = {
  problem_definition: 0.10,
  ux_hai: 0.12,
  ai_architecture: 0.10,
  data_strategy: 0.08,
  evaluation_quality: 0.15,
  responsible_ai: 0.20,
  security_privacy: 0.10,
  operational_readiness: 0.10,
  requirements_completeness: 0.05,
  stakeholder_alignment: 0.05,
};

// ─── Maturity Levels ─────────────────────────────────────────────────────────

export type MaturityLevel =
  | "early_draft"
  | "beta_ready"
  | "production_ready"
  | "world_class";

// ─── Dimension Review ─────────────────────────────────────────────────────────

export type DimensionStatus = "critical" | "needs_work" | "good" | "excellent";

export interface DimensionReview {
  id: DimensionId;
  name: string;
  shortName: string;       // for chart labels
  score: number;           // 1-5, or -1 for N/A
  weight: number;          // 0.0–1.0
  status: DimensionStatus;
  evidence: string;        // specific quote or observation from the spec
  feedback: string;        // 1-3 sentences of actionable feedback
  suggestedFix: string | null;
}

// ─── Review Panel Personas ────────────────────────────────────────────────────

export type PersonaId =
  | "skeptical_engineer"
  | "rai_reviewer"
  | "user_advocate"
  | "legal_counsel"
  | "ship_decider"
  | "future_self";

export type PersonaSeverity = "blocking" | "major" | "minor";

export interface ReviewerPerspective {
  persona: PersonaId;
  personaName: string;
  personaIcon: string;
  topConcern: string;
  specificQuestions: string[];
  severity: PersonaSeverity;
}

// ─── Vagueness Flags ──────────────────────────────────────────────────────────

export interface VaguenessFlag {
  quote: string;
  issue: string;
  suggestedRevision: string;
}

// ─── RAI Implications ─────────────────────────────────────────────────────────

export type RAIPrinciple =
  | "accountability"
  | "transparency"
  | "fairness"
  | "reliability_safety"
  | "privacy_security"
  | "inclusiveness";

export interface RAIImplication {
  principle: RAIPrinciple;
  principleLabel: string;
  triggered: boolean;
  reason: string;
  questionsForPM: string[];
  requiresFullAssessment: boolean;
}

// ─── Action Items ─────────────────────────────────────────────────────────────

export type ActionPriority = "critical" | "important" | "consider";

export interface ActionItem {
  priority: ActionPriority;
  title: string;
  description: string;
  dimension: DimensionId;
}

// ─── Regulatory Flags ────────────────────────────────────────────────────────

export type Regulation = "eu_ai_act" | "gdpr" | "ccpa" | "hipaa" | "other";

export type RegulatoryRisk =
  | "high_risk"
  | "limited_risk"
  | "minimal_risk"
  | "potentially_prohibited";

export interface RegulatoryFlag {
  regulation: Regulation;
  regulationLabel: string;
  riskLevel: RegulatoryRisk;
  reason: string;
  action: string;
}

// ─── Full Review Output ───────────────────────────────────────────────────────

export interface SpecReview {
  specType: SpecType;
  specTypeName: string;
  overallScore: number;          // 0-100 (for display)
  weightedScore: number;         // 1.0-5.0 composite (matches internal framework)
  maturityLevel: MaturityLevel;
  maturityLabel: string;
  maturityDescription: string;
  executiveSummary: string;
  dimensions: DimensionReview[];
  reviewPanel: ReviewerPerspective[];
  vaguenessFlags: VaguenessFlag[];
  raiImplications: RAIImplication[];
  topMustFix: ActionItem[];
  strengths: string[];
  regulatoryFlags: RegulatoryFlag[];
  evalReadiness: string;         // specific eval readiness note ("Evals are the new specs")
}

// ─── API Types ────────────────────────────────────────────────────────────────

export interface ReviewRequest {
  spec: string;
}

export interface ReviewResponse {
  review: SpecReview;
}

export interface ReviewError {
  error: string;
}
