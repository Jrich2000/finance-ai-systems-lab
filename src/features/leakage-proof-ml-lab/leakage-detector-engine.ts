import {
  REPORT_SCHEMA_VERSION,
  buildReportMetadata,
  buildStructuredAuditTrail,
  buildStructuredReviewGates,
  type ReportMetadata,
  type StructuredAuditTrailEntry,
  type StructuredReviewGate,
} from "../../lib/report-schema";

export const LEAKAGE_LAB_ENGINE_VERSION =
  "finance-ml-leakage-review-v1.1.0";

export type LeakageRiskLevel = "Low" | "Moderate" | "High" | "Critical";

export type LeakageScoreBand = {
  level: LeakageRiskLevel;
  range: string;
  description: string;
};

export type LeakageScoreBreakdown = {
  issuePoints: number;
  performancePenalty: number;
  issueCount: number;
  criticalIssueCount: number;
  finalScore: number;
};

export type LeakageScoreMethodology = {
  formula: string;
  thresholds: LeakageScoreBand[];
  scoreInputs: string[];
  suspiciousPerformanceRule: {
    description: string;
    accuracyThreshold: string;
    sharpeThreshold: string;
    issuePoints: number;
    additionalPenalty: number;
  };
};

export type TrustLevel = "Valid" | "Needs Review" | "Invalid";

export type ModelApprovalDecision =
  | "No hard validation gate under demo rules"
  | "Needs validation review"
  | "Reject under demo validation rules";

export type ValidationControls = {
  usesFutureReturnFeature: boolean;
  usesPostEventFundamentals: boolean;
  randomTrainTestSplit: boolean;
  missingTransactionCosts: boolean;
  missingHoldoutPeriod: boolean;
  duplicateLabels: boolean;
  targetLeakage: boolean;
  overfitFeatureSet: boolean;
};

export type ValidationMetricKey =
  | "accuracy"
  | "sharpeRatio"
  | "maxDrawdown"
  | "annualizedReturn";

export type ValidationMetrics = Record<ValidationMetricKey, number> & {
  validationWindows: number;
  transactionCostBps: number;
};

export type LeakageIssue = {
  id: keyof ValidationControls | "performanceTooGood";
  label: string;
  severity: LeakageRiskLevel;
  points: number;
  explanation: string;
  fix: string;
};

export type EquityCurvePoint = {
  period: string;
  cleanEquity: number;
  reportedEquity: number;
};

export type LeakageValidationResult = {
  demoName: "Finance ML Leakage Review Lab";
  engineVersion: typeof LEAKAGE_LAB_ENGINE_VERSION;
  controls: ValidationControls;
  leakageScore: number;
  scoreBreakdown: LeakageScoreBreakdown;
  scoreMethodology: LeakageScoreMethodology;
  riskLevel: LeakageRiskLevel;
  trustLevel: TrustLevel;
  approvalDecision: ModelApprovalDecision;
  summary: string;
  metrics: ValidationMetrics;
  cleanBaselineMetrics: ValidationMetrics;
  issues: LeakageIssue[];
  reviewGates: string[];
  chartSeries: EquityCurvePoint[];
  auditTrail: string[];
};

export type LeakageValidationReport = {
  schemaVersion: typeof REPORT_SCHEMA_VERSION;
  metadata: ReportMetadata;
  input: {
    controls: ValidationControls;
  };
  score: {
    value: number;
    level: LeakageRiskLevel;
    trustLevel: TrustLevel;
    decision: ModelApprovalDecision;
    breakdown: LeakageScoreBreakdown;
  };
  methodology: LeakageScoreMethodology;
  metrics: ValidationMetrics;
  cleanBaselineMetrics: ValidationMetrics;
  issues: LeakageIssue[];
  reviewGates: StructuredReviewGate[];
  auditTrail: StructuredAuditTrailEntry[];
  disclaimer: string;
};

export const defaultValidationControls: ValidationControls = {
  usesFutureReturnFeature: false,
  usesPostEventFundamentals: false,
  randomTrainTestSplit: false,
  missingTransactionCosts: false,
  missingHoldoutPeriod: false,
  duplicateLabels: false,
  targetLeakage: false,
  overfitFeatureSet: false,
};

export const leakageScoreMethodology: LeakageScoreMethodology = {
  formula:
    "Leakage score = validation issue points + suspicious performance issue points + an additional 8-point inflation penalty when reported accuracy or Sharpe is unusually high.",
  thresholds: [
    {
      level: "Low",
      range: "0-24",
      description: "No hard leakage gate under demo rules.",
    },
    {
      level: "Moderate",
      range: "25-49",
      description: "Validation needs review before business use.",
    },
    {
      level: "High",
      range: "50-74",
      description: "Material leakage or validation risk is present.",
    },
    {
      level: "Critical",
      range: "75-100",
      description: "Reject under demo validation rules.",
    },
  ],
  scoreInputs: [
    "Detected leakage issue points",
    "Suspicious reported performance penalty",
    "Critical issue presence",
    "Validation gate triggers",
  ],
  suspiciousPerformanceRule: {
    description:
      "Triggered when reported accuracy or Sharpe materially exceeds the clean baseline while validation risks are active.",
    accuracyThreshold: ">= 78% for suspicious-performance issue; >= 82% for additional inflation penalty",
    sharpeThreshold:
      ">= 2.4 for suspicious-performance issue; >= 2.8 for additional inflation penalty",
    issuePoints: 12,
    additionalPenalty: 8,
  },
};

export function evaluateLeakageControls(
  controls: ValidationControls
): LeakageValidationResult {
  const issues = detectLeakageIssues(controls);
  const cleanBaselineMetrics = buildCleanBaselineMetrics();
  const metrics = buildReportedMetrics(controls, cleanBaselineMetrics);
  const performanceIssue = detectSuspiciousPerformance(metrics, controls);
  const allIssues = performanceIssue ? [...issues, performanceIssue] : issues;

  const reviewGates = buildReviewGates(allIssues, controls);
  const scoreBreakdown = calculateLeakageScoreBreakdown(allIssues, metrics);
  const leakageScore = scoreBreakdown.finalScore;
  const riskLevel = getRiskLevel(leakageScore);
  const trustLevel = getTrustLevel(leakageScore, allIssues);
  const approvalDecision = getApprovalDecision(trustLevel, allIssues);
  const chartSeries = buildEquityCurve(leakageScore, controls);

  return {
    demoName: "Finance ML Leakage Review Lab",
    engineVersion: LEAKAGE_LAB_ENGINE_VERSION,
    controls,
    leakageScore,
    scoreBreakdown,
    scoreMethodology: leakageScoreMethodology,
    riskLevel,
    trustLevel,
    approvalDecision,
    summary: buildSummary(trustLevel, leakageScore, allIssues),
    metrics,
    cleanBaselineMetrics,
    issues: allIssues,
    reviewGates,
    chartSeries,
    auditTrail: buildAuditTrail(
      controls,
      allIssues,
      reviewGates,
      leakageScore,
      trustLevel
    ),
  };
}

export function buildLeakageValidationReport(
  result: LeakageValidationResult,
  reportGeneratedAt: string
): LeakageValidationReport {
  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    metadata: buildReportMetadata({
      demoName: "Finance ML Leakage Review Lab",
      reportType: "finance-ml-leakage-review",
      engineVersion: LEAKAGE_LAB_ENGINE_VERSION,
      reportGeneratedAt,
    }),
    input: {
      controls: result.controls,
    },
    score: {
      value: result.leakageScore,
      level: result.riskLevel,
      trustLevel: result.trustLevel,
      decision: result.approvalDecision,
      breakdown: result.scoreBreakdown,
    },
    methodology: result.scoreMethodology,
    metrics: result.metrics,
    cleanBaselineMetrics: result.cleanBaselineMetrics,
    issues: result.issues,
    reviewGates: buildStructuredReviewGates(result.reviewGates, {
      defaultNoGateMessage: "No hard leakage review gate triggered.",
      recommendedAction: getLeakageGateAction,
    }),
    auditTrail: buildStructuredAuditTrail(
      result.auditTrail,
      getLeakageAuditCategory
    ),
    disclaimer:
      "Capability demonstration only. Uses simulated validation scenarios and deterministic leakage scoring. Does not train or validate a production ML model. Not investment strategy advice, financial advice, model-validation approval, regulatory approval, or business-use approval.",
  };
}

function getLeakageGateAction(message: string, triggered: boolean): string {
  if (!triggered) {
    return "Keep the current validation controls and continue monitoring.";
  }

  const lower = message.toLowerCase();

  if (lower.includes("critical")) {
    return "Reject the simulated validation setup until the leakage issue is removed.";
  }

  if (lower.includes("walk-forward")) {
    return "Replace random splitting with time-aware walk-forward validation.";
  }

  if (lower.includes("transaction")) {
    return "Add realistic fees, spread, slippage, and turnover assumptions.";
  }

  if (lower.includes("overfit")) {
    return "Reduce feature search, use nested validation, and test stability across regimes.";
  }

  if (lower.includes("suspicious")) {
    return "Re-run with clean walk-forward validation and compare against a simple baseline.";
  }

  if (lower.includes("holdout")) {
    return "Reserve an untouched final holdout period before final evaluation.";
  }

  return "Repair the validation design and rerun the leakage review.";
}

function getLeakageAuditCategory(message: string): string {
  if (message.startsWith("Enabled validation risks")) return "input";
  if (message.startsWith("Review gate")) return "reviewGate";
  if (message.startsWith("Final leakage score")) return "score";
  if (message.startsWith("Trust level")) return "decision";

  return "validationIssue";
}

function detectLeakageIssues(controls: ValidationControls): LeakageIssue[] {
  const issues: LeakageIssue[] = [];

  if (controls.usesFutureReturnFeature) {
    issues.push({
      id: "usesFutureReturnFeature",
      label: "Future return used as feature",
      severity: "Critical",
      points: 32,
      explanation:
        "The model is using information that would not exist at prediction time.",
      fix: "Remove future return columns and enforce feature availability timestamps.",
    });
  }

  if (controls.targetLeakage) {
    issues.push({
      id: "targetLeakage",
      label: "Target leakage detected",
      severity: "Critical",
      points: 35,
      explanation:
        "A feature is directly or indirectly encoding the label the model is supposed to predict.",
      fix: "Audit feature lineage and remove any field derived from the target.",
    });
  }

  if (controls.usesPostEventFundamentals) {
    issues.push({
      id: "usesPostEventFundamentals",
      label: "Post-event fundamentals included",
      severity: "High",
      points: 22,
      explanation:
        "The feature set includes fundamentals that would only be known after the trading or credit decision date.",
      fix: "Lag all fundamentals to their public release date and decision timestamp.",
    });
  }

  if (controls.randomTrainTestSplit) {
    issues.push({
      id: "randomTrainTestSplit",
      label: "Random split on time-series data",
      severity: "High",
      points: 20,
      explanation:
        "Random train/test splits mix future and past observations in finance time-series validation.",
      fix: "Use walk-forward validation, expanding windows, or rolling time-based splits.",
    });
  }

  if (controls.missingHoldoutPeriod) {
    issues.push({
      id: "missingHoldoutPeriod",
      label: "No untouched holdout period",
      severity: "High",
      points: 17,
      explanation:
        "Without a final untouched holdout period, tuning decisions may overfit the validation set.",
      fix: "Reserve a final holdout period that is not touched until the final evaluation.",
    });
  }

  if (controls.duplicateLabels) {
    issues.push({
      id: "duplicateLabels",
      label: "Duplicate or overlapping labels",
      severity: "High",
      points: 16,
      explanation:
        "Overlapping labels can cause the same future outcome to appear across multiple training examples.",
      fix: "Deduplicate labels and use non-overlapping outcome windows.",
    });
  }

  if (controls.overfitFeatureSet) {
    issues.push({
      id: "overfitFeatureSet",
      label: "Overfit feature set",
      severity: "High",
      points: 15,
      explanation:
        "The feature set is too tuned to the backtest and may not generalize out of sample.",
      fix: "Reduce feature search, use nested validation, and test stability across regimes.",
    });
  }

  if (controls.missingTransactionCosts) {
    issues.push({
      id: "missingTransactionCosts",
      label: "Transaction costs omitted",
      severity: "Moderate",
      points: 11,
      explanation:
        "Ignoring fees, slippage, and turnover can materially overstate financial ML performance.",
      fix: "Apply realistic costs, slippage, spread assumptions, and turnover penalties.",
    });
  }

  return issues;
}

function buildCleanBaselineMetrics(): ValidationMetrics {
  return {
    accuracy: 57.4,
    sharpeRatio: 0.92,
    maxDrawdown: -14.8,
    annualizedReturn: 9.6,
    validationWindows: 6,
    transactionCostBps: 18,
  };
}

function buildReportedMetrics(
  controls: ValidationControls,
  baseline: ValidationMetrics
): ValidationMetrics {
  let accuracy = baseline.accuracy;
  let sharpeRatio = baseline.sharpeRatio;
  let maxDrawdown = baseline.maxDrawdown;
  let annualizedReturn = baseline.annualizedReturn;
  let validationWindows = baseline.validationWindows;
  let transactionCostBps = baseline.transactionCostBps;

  if (controls.usesFutureReturnFeature) {
    accuracy += 22;
    sharpeRatio += 1.35;
    maxDrawdown += 6.2;
    annualizedReturn += 14;
  }

  if (controls.targetLeakage) {
    accuracy += 25;
    sharpeRatio += 1.55;
    maxDrawdown += 7.4;
    annualizedReturn += 17;
  }

  if (controls.usesPostEventFundamentals) {
    accuracy += 9;
    sharpeRatio += 0.55;
    maxDrawdown += 3.1;
    annualizedReturn += 5.5;
  }

  if (controls.randomTrainTestSplit) {
    accuracy += 8;
    sharpeRatio += 0.45;
    maxDrawdown += 2.8;
    annualizedReturn += 4.2;
    validationWindows = 1;
  }

  if (controls.missingHoldoutPeriod) {
    accuracy += 4.5;
    sharpeRatio += 0.25;
    annualizedReturn += 2.5;
    validationWindows = Math.max(1, validationWindows - 2);
  }

  if (controls.duplicateLabels) {
    accuracy += 5.5;
    sharpeRatio += 0.35;
    maxDrawdown += 1.6;
  }

  if (controls.overfitFeatureSet) {
    accuracy += 6.5;
    sharpeRatio += 0.42;
    annualizedReturn += 4;
  }

  if (controls.missingTransactionCosts) {
    sharpeRatio += 0.28;
    annualizedReturn += 3.8;
    transactionCostBps = 0;
  }

  return {
    accuracy: roundToOneDecimal(clamp(accuracy, 0, 99.5)),
    sharpeRatio: roundToTwoDecimals(clamp(sharpeRatio, -2, 5)),
    maxDrawdown: roundToOneDecimal(clamp(maxDrawdown, -80, -1)),
    annualizedReturn: roundToOneDecimal(clamp(annualizedReturn, -50, 75)),
    validationWindows,
    transactionCostBps,
  };
}

function detectSuspiciousPerformance(
  metrics: ValidationMetrics,
  controls: ValidationControls
): LeakageIssue | null {
  const hasAnyKnownIssue = Object.values(controls).some(Boolean);
  const suspiciouslyStrong =
    metrics.accuracy >= 78 || metrics.sharpeRatio >= 2.4;

  if (!hasAnyKnownIssue || !suspiciouslyStrong) {
    return null;
  }

  return {
    id: "performanceTooGood",
    label: "Performance appears too good to be true",
    severity: "High",
    points: 12,
    explanation:
      "The reported validation metrics are unusually strong while known leakage risks are active.",
    fix: "Re-run the model with clean walk-forward validation and compare against a simple baseline.",
  };
}

function buildReviewGates(
  issues: LeakageIssue[],
  controls: ValidationControls
): string[] {
  const gates = new Set<string>();

  if (issues.some((issue) => issue.severity === "Critical")) {
    gates.add("Critical leakage issue detected.");
  }

  if (controls.randomTrainTestSplit) {
    gates.add("Replace random split with walk-forward validation.");
  }

  if (controls.missingTransactionCosts) {
    gates.add("Add transaction costs, slippage, and turnover penalties.");
  }

  if (controls.missingHoldoutPeriod) {
    gates.add("Add untouched final holdout period.");
  }

  if (issues.some((issue) => issue.id === "overfitFeatureSet")) {
    gates.add("Overfit feature set requires stability review.");
  }

  if (issues.some((issue) => issue.id === "performanceTooGood")) {
    gates.add("Investigate suspiciously strong performance.");
  }

  if (issues.length === 0) {
    gates.add("No hard leakage gate triggered.");
  }

  return [...gates];
}

function calculateLeakageScoreBreakdown(
  issues: LeakageIssue[],
  metrics: ValidationMetrics
): LeakageScoreBreakdown {
  const issueScore = issues.reduce((total, issue) => total + issue.points, 0);
  const performancePenalty =
    metrics.accuracy >= 82 || metrics.sharpeRatio >= 2.8 ? 8 : 0;
  const finalScore = clamp(Math.round(issueScore + performancePenalty), 0, 100);

  return {
    issuePoints: issueScore,
    performancePenalty,
    issueCount: issues.length,
    criticalIssueCount: issues.filter((issue) => issue.severity === "Critical")
      .length,
    finalScore,
  };
}

function getRiskLevel(score: number): LeakageRiskLevel {
  if (score >= 75) return "Critical";
  if (score >= 50) return "High";
  if (score >= 25) return "Moderate";
  return "Low";
}

function getTrustLevel(
  leakageScore: number,
  issues: LeakageIssue[]
): TrustLevel {
  if (
    leakageScore >= 75 ||
    issues.some((issue) => issue.severity === "Critical")
  ) {
    return "Invalid";
  }

  if (leakageScore >= 25 || issues.length > 0) {
    return "Needs Review";
  }

  return "Valid";
}

function getApprovalDecision(
  trustLevel: TrustLevel,
  issues: LeakageIssue[]
): ModelApprovalDecision {
  if (
    trustLevel === "Invalid" ||
    issues.some((issue) => issue.severity === "Critical")
  ) {
    return "Reject under demo validation rules";
  }

  if (trustLevel === "Needs Review") {
    return "Needs validation review";
  }

  return "No hard validation gate under demo rules";
}

function buildSummary(
  trustLevel: TrustLevel,
  leakageScore: number,
  issues: LeakageIssue[]
): string {
  if (trustLevel === "Invalid") {
    return "The backtest is not reliable enough for decision use because critical leakage or severe validation flaws are present.";
  }

  if (trustLevel === "Needs Review") {
    return `The model has a leakage score of ${leakageScore}. It may be useful for exploration, but validation must be repaired before business use.`;
  }

  if (issues.length === 0) {
    return "The validation setup follows a clean walk-forward style with realistic costs and no detected leakage controls enabled.";
  }

  return "The validation result is usable only after the flagged issues are reviewed.";
}

function buildEquityCurve(
  leakageScore: number,
  controls: ValidationControls
): EquityCurvePoint[] {
  const periods = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];

  const cleanCurve = [100, 102, 101, 105, 103, 108, 111, 109, 114, 116, 113, 119];

  const inflation = leakageScore / 100;
  const smoothnessBoost =
    controls.usesFutureReturnFeature || controls.targetLeakage ? 1.35 : 0.75;

  return periods.map((period, index) => {
    const cleanEquity = cleanCurve[index] ?? 100;
    const leakyLift = index * inflation * 4.4 * smoothnessBoost;
    const reportedEquity =
      leakageScore > 0
        ? cleanEquity + leakyLift + inflation * 7
        : cleanEquity;

    return {
      period,
      cleanEquity: roundToOneDecimal(cleanEquity),
      reportedEquity: roundToOneDecimal(reportedEquity),
    };
  });
}

function buildAuditTrail(
  controls: ValidationControls,
  issues: LeakageIssue[],
  reviewGates: string[],
  leakageScore: number,
  trustLevel: TrustLevel
): string[] {
  const enabledControls = Object.entries(controls)
    .filter(([, value]) => value)
    .map(([key]) => key);

  const controlLine =
    enabledControls.length > 0
      ? `Enabled validation risks: ${enabledControls.join(", ")}.`
      : "Enabled validation risks: none.";

  const issueLines =
    issues.length > 0
      ? issues.map(
          (issue) =>
            `${issue.label}: ${issue.severity} severity, ${issue.points} leakage points.`
        )
      : ["No leakage issues detected."];

  const gateLines = reviewGates.map((gate) => `Review gate: ${gate}`);

  return [
    controlLine,
    ...issueLines,
    ...gateLines,
    `Final leakage score: ${leakageScore}.`,
    `Trust level: ${trustLevel}.`,
  ];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function roundToOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

function roundToTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}
