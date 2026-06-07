import {
  REPORT_SCHEMA_VERSION,
  buildReportMetadata,
  buildStructuredAuditTrail,
  buildStructuredReviewGates,
  type ReportMetadata,
  type StructuredAuditTrailEntry,
  type StructuredReviewGate,
} from "../../lib/report-schema";

export type RiskMetricKey =
  | "dataRisk"
  | "assumptionRisk"
  | "validationRisk"
  | "useCaseSeverity"
  | "explainabilityRisk";

export type RiskInput = Record<RiskMetricKey, number>;

export type FinanceModelType =
  | "DCF Valuation Model"
  | "Credit Risk Model"
  | "Cash Forecast Model"
  | "Fraud Screen Model"
  | "Portfolio Risk Model";

export type RiskLevel = "Low" | "Moderate" | "High" | "Critical";

export type ModelRiskScoreBand = {
  level: RiskLevel;
  range: string;
  description: string;
};

export type ModelRiskScoreMethodology = {
  formula: string;
  thresholds: ModelRiskScoreBand[];
  scoreInputs: string[];
  roundingRule: string;
};

export type RiskContribution = {
  key: RiskMetricKey;
  label: string;
  rawValue: number;
  weight: number;
  contribution: number;
  explanation: string;
};

export type ModelRiskProfile = {
  label: FinanceModelType;
  rationale: string;
  weights: Record<RiskMetricKey, number>;
};

export type RiskResult = {
  score: number;
  level: RiskLevel;
  humanReviewRequired: boolean;
  summary: string;
  profile: ModelRiskProfile;
  scoreMethodology: ModelRiskScoreMethodology;
  contributions: RiskContribution[];
  primaryDrivers: RiskContribution[];
  reviewTriggers: string[];
  auditTrail: string[];
};

export type ModelRiskReport = {
  schemaVersion: typeof REPORT_SCHEMA_VERSION;
  metadata: ReportMetadata;
  input: {
    modelType: FinanceModelType;
    riskInputs: RiskInput;
    modelRiskProfile: {
      rationale: string;
      weights: Record<RiskMetricKey, number>;
    };
  };
  score: {
    value: number;
    level: RiskLevel;
    humanReviewRequired: boolean;
    decision: string;
    breakdown: {
      contributions: RiskContribution[];
      primaryDrivers: RiskContribution[];
    };
  };
  methodology: ModelRiskScoreMethodology;
  reviewGates: StructuredReviewGate[];
  auditTrail: StructuredAuditTrailEntry[];
  disclaimer: string;
};

export const MODEL_RISK_ENGINE_VERSION = "model-risk-v1.1.0";

export const modelRiskScoreMethodology: ModelRiskScoreMethodology = {
  formula:
    "Weighted score = sum of each risk input from 0-100 multiplied by the selected model profile weight.",
  thresholds: [
    {
      level: "Low",
      range: "0-29.9",
      description: "No hard score gate under demo rules.",
    },
    {
      level: "Moderate",
      range: "30-54.9",
      description: "Assumptions and validation should be reviewed.",
    },
    {
      level: "High",
      range: "55-74.9",
      description: "Human review required before business use.",
    },
    {
      level: "Critical",
      range: "75-100",
      description: "Block decision use until controls improve.",
    },
  ],
  scoreInputs: [
    "Data risk",
    "Assumption risk",
    "Validation risk",
    "Use-case severity",
    "Explainability risk",
  ],
  roundingRule:
    "Final score is calculated from unrounded weighted inputs and rounded to one decimal place.",
};

export const riskMetricMetadata: Record<
  RiskMetricKey,
  {
    label: string;
    explanation: string;
  }
> = {
  dataRisk: {
    label: "Data Risk",
    explanation:
      "Measures missing periods, stale values, weak provenance, or unreliable source data.",
  },
  assumptionRisk: {
    label: "Assumption Risk",
    explanation:
      "Measures unsupported growth, margin, discount rate, default, or loss assumptions.",
  },
  validationRisk: {
    label: "Validation Risk",
    explanation:
      "Measures weak testing, no reconciliation, no backtest, or no challenger model.",
  },
  useCaseSeverity: {
    label: "Use-Case Severity",
    explanation:
      "Measures how serious the business impact would be if the model is wrong.",
  },
  explainabilityRisk: {
    label: "Explainability Risk",
    explanation:
      "Measures how difficult the model is for a reviewer to understand and challenge.",
  },
};

export const modelRiskProfiles: Record<FinanceModelType, ModelRiskProfile> = {
  "DCF Valuation Model": {
    label: "DCF Valuation Model",
    rationale:
      "DCF models are highly sensitive to assumptions, especially terminal growth, margins, reinvestment, and discount rates.",
    weights: {
      dataRisk: 0.18,
      assumptionRisk: 0.36,
      validationRisk: 0.18,
      useCaseSeverity: 0.18,
      explainabilityRisk: 0.1,
    },
  },
  "Credit Risk Model": {
    label: "Credit Risk Model",
    rationale:
      "Credit models are most sensitive to validation quality, repayment capacity, covenant pressure, and decision severity.",
    weights: {
      dataRisk: 0.22,
      assumptionRisk: 0.18,
      validationRisk: 0.25,
      useCaseSeverity: 0.27,
      explainabilityRisk: 0.08,
    },
  },
  "Cash Forecast Model": {
    label: "Cash Forecast Model",
    rationale:
      "Cash forecasts depend heavily on data quality, timing, collections, working capital assumptions, and validation checks.",
    weights: {
      dataRisk: 0.3,
      assumptionRisk: 0.2,
      validationRisk: 0.25,
      useCaseSeverity: 0.15,
      explainabilityRisk: 0.1,
    },
  },
  "Fraud Screen Model": {
    label: "Fraud Screen Model",
    rationale:
      "Fraud screens require strong validation, explainability, and severity controls because false positives and false negatives both matter.",
    weights: {
      dataRisk: 0.18,
      assumptionRisk: 0.12,
      validationRisk: 0.3,
      useCaseSeverity: 0.25,
      explainabilityRisk: 0.15,
    },
  },
  "Portfolio Risk Model": {
    label: "Portfolio Risk Model",
    rationale:
      "Portfolio risk models depend on data quality, validation, correlations, stress behavior, and explainable risk drivers.",
    weights: {
      dataRisk: 0.24,
      assumptionRisk: 0.16,
      validationRisk: 0.27,
      useCaseSeverity: 0.18,
      explainabilityRisk: 0.15,
    },
  },
};

export function calculateModelRisk(
  input: RiskInput,
  modelType: FinanceModelType = "DCF Valuation Model"
): RiskResult {
  const safeInput = sanitizeInput(input);
  const profile = modelRiskProfiles[modelType];
  const contributions = createContributions(safeInput, profile);

  const score = calculateWeightedScore(safeInput, profile);

  const level = getRiskLevel(score);
  const reviewTriggers = createReviewTriggers(safeInput, level, modelType);
  const humanReviewRequired = reviewTriggers.length > 0;

  return {
    score,
    level,
    humanReviewRequired,
    summary: createSummary(level, humanReviewRequired),
    profile,
    scoreMethodology: modelRiskScoreMethodology,
    contributions,
    primaryDrivers: [...contributions]
      .sort((a, b) => b.contribution - a.contribution)
      .slice(0, 3),
    reviewTriggers,
    auditTrail: createAuditTrail(contributions, reviewTriggers, profile),
  };
}

export function buildModelRiskReport(
  modelType: FinanceModelType,
  input: RiskInput,
  result: RiskResult,
  reportGeneratedAt: string
): ModelRiskReport {
  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    metadata: buildReportMetadata({
      demoName: "AI Model-Risk Scorecard",
      reportType: "model-risk-scorecard",
      engineVersion: MODEL_RISK_ENGINE_VERSION,
      reportGeneratedAt,
    }),
    input: {
      modelType,
      riskInputs: sanitizeInput(input),
      modelRiskProfile: {
        rationale: result.profile.rationale,
        weights: result.profile.weights,
      },
    },
    score: {
      value: result.score,
      level: result.level,
      humanReviewRequired: result.humanReviewRequired,
      decision: getModelRiskDecision(
        result.level,
        result.humanReviewRequired
      ),
      breakdown: {
        contributions: result.contributions,
        primaryDrivers: result.primaryDrivers,
      },
    },
    methodology: result.scoreMethodology,
    reviewGates: buildStructuredReviewGates(result.reviewTriggers, {
      defaultNoGateMessage: "No hard model-risk review gate triggered.",
      recommendedAction: getModelRiskGateAction,
    }),
    auditTrail: buildStructuredAuditTrail(
      result.auditTrail,
      getModelRiskAuditCategory
    ),
    disclaimer:
      "Capability demonstration only. Uses simulated model-risk inputs and deterministic scoring. Not financial, legal, tax, accounting, credit, investment, regulatory, model-validation, or business-use approval advice.",
  };
}

export function getModelRiskDecision(
  level: RiskLevel,
  humanReviewRequired: boolean
): string {
  if (level === "Critical") {
    return "Block decision use until controls improve";
  }

  if (humanReviewRequired) {
    return "Human review required before business use";
  }

  return "No hard review gate triggered for demo use";
}

function getModelRiskGateAction(message: string, triggered: boolean): string {
  if (!triggered) {
    return "Continue monitoring; no hard demo gate is active.";
  }

  const lower = message.toLowerCase();

  if (lower.includes("dcf-specific")) {
    return "Document terminal growth, margin, reinvestment, and discount-rate assumptions before business use.";
  }

  if (lower.includes("validation")) {
    return "Document validation evidence and independent review before business use.";
  }

  if (lower.includes("assumption") || lower.includes("dcf")) {
    return "Document assumption support, sensitivities, and reviewer approval.";
  }

  if (lower.includes("data")) {
    return "Reconcile source data quality and provenance before relying on the model.";
  }

  return "Route the model output through documented human review before business use.";
}

function getModelRiskAuditCategory(message: string): string {
  if (message.startsWith("Model profile")) return "profile";
  if (message.startsWith("Review trigger")) return "reviewGate";

  return "scoreComputation";
}

function sanitizeInput(input: RiskInput): RiskInput {
  return {
    dataRisk: clamp(input.dataRisk),
    assumptionRisk: clamp(input.assumptionRisk),
    validationRisk: clamp(input.validationRisk),
    useCaseSeverity: clamp(input.useCaseSeverity),
    explainabilityRisk: clamp(input.explainabilityRisk),
  };
}

function clamp(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

function createContributions(
  input: RiskInput,
  profile: ModelRiskProfile
): RiskContribution[] {
  return Object.entries(riskMetricMetadata).map(([key, metadata]) => {
    const metricKey = key as RiskMetricKey;
    const rawValue = input[metricKey];
    const weight = profile.weights[metricKey];

    return {
      key: metricKey,
      label: metadata.label,
      rawValue,
      weight,
      contribution: roundToOneDecimal(rawValue * weight),
      explanation: metadata.explanation,
    };
  });
}

function calculateWeightedScore(
  input: RiskInput,
  profile: ModelRiskProfile
): number {
  const rawScore = Object.keys(riskMetricMetadata).reduce((total, key) => {
    const metricKey = key as RiskMetricKey;

    return total + input[metricKey] * profile.weights[metricKey];
  }, 0);

  return roundToOneDecimal(rawScore);
}

function getRiskLevel(score: number): RiskLevel {
  if (score >= 75) return "Critical";
  if (score >= 55) return "High";
  if (score >= 30) return "Moderate";
  return "Low";
}

function createReviewTriggers(
  input: RiskInput,
  level: RiskLevel,
  modelType: FinanceModelType
): string[] {
  const triggers: string[] = [];

  if (level === "Critical") {
    triggers.push("Critical total risk score.");
  }

  if (level === "High") {
    triggers.push("High total risk score.");
  }

  if (input.validationRisk >= 70) {
    triggers.push("Validation risk is elevated.");
  }

  if (input.useCaseSeverity >= 70) {
    triggers.push("Use-case severity is elevated.");
  }

  if (input.dataRisk >= 80) {
    triggers.push("Data risk is very high.");
  }

  if (input.assumptionRisk >= 80) {
    triggers.push("Assumption risk is very high.");
  }

  if (modelType === "DCF Valuation Model" && input.assumptionRisk >= 75) {
    triggers.push("DCF-specific trigger: assumption sensitivity is elevated.");
  }

  if (modelType === "Credit Risk Model" && input.useCaseSeverity >= 75) {
    triggers.push("Credit-specific trigger: decision severity is high.");
  }

  if (modelType === "Cash Forecast Model" && input.dataRisk >= 70) {
    triggers.push("Cash forecast-specific trigger: source data needs review.");
  }

  if (modelType === "Fraud Screen Model" && input.explainabilityRisk >= 70) {
    triggers.push("Fraud-specific trigger: explainability risk is elevated.");
  }

  if (modelType === "Portfolio Risk Model" && input.validationRisk >= 70) {
    triggers.push("Portfolio-specific trigger: stress validation needs review.");
  }

  return triggers;
}

function createAuditTrail(
  contributions: RiskContribution[],
  reviewTriggers: string[],
  profile: ModelRiskProfile
): string[] {
  const profileLine = `Model profile: ${profile.label}. ${profile.rationale}`;

  const contributionLines = contributions.map(
    (item) =>
      `${item.label}: ${item.rawValue} x ${item.weight} = ${item.contribution}`
  );

  const triggerLines =
    reviewTriggers.length > 0
      ? reviewTriggers.map((trigger) => `Review trigger: ${trigger}`)
      : ["Review trigger: no hard review gate triggered for demo use."];

  return [profileLine, ...contributionLines, ...triggerLines];
}

function createSummary(
  level: RiskLevel,
  humanReviewRequired: boolean
): string {
  if (level === "Critical") {
    return "Critical model risk. This output should be blocked from decision use until data quality, assumptions, validation, and review controls are improved.";
  }

  if (level === "High") {
    return "High model risk. The model may support exploration, but it requires documented human review before business use.";
  }

  if (level === "Moderate") {
    return "Moderate model risk. The model can support analysis, but assumptions and validation should be reviewed.";
  }

  if (humanReviewRequired) {
    return "The total score is low, but at least one review trigger is elevated. Human review is still recommended.";
  }

  return "Low model risk for demonstration purposes. Professional review is still required before real-world use.";
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}
