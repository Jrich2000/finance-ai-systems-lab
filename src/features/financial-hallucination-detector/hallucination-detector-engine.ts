import {
  REPORT_SCHEMA_VERSION,
  buildReportMetadata,
  buildStructuredAuditTrail,
  buildStructuredReviewGates,
  type ReportMetadata,
  type StructuredAuditTrailEntry,
  type StructuredReviewGate,
} from "../../lib/report-schema";

export const HALLUCINATION_DETECTOR_ENGINE_VERSION =
  "finance-claim-verification-v1.2.0";

export type ClaimType =
  | "numeric"
  | "financialMetric"
  | "forecast"
  | "valuation"
  | "recommendation"
  | "causal"
  | "sourceReference"
  | "unsupportedGeneralization";

export type EvidenceStatus =
  | "supported"
  | "partial"
  | "conflicting"
  | "metricMismatch"
  | "missing"
  | "unsupportedForecast"
  | "unsupportedCausalClaim"
  | "unsupportedCertainty"
  | "notRequired";

export type ClaimRiskLevel = "Low" | "Moderate" | "High" | "Critical";

export type HallucinationScoreBand = {
  level: ClaimRiskLevel;
  range: string;
  description: string;
};

export type HallucinationRiskScoreBreakdown = {
  averageClaimRisk: number;
  maxClaimRisk: number;
  conflictPenalty: number;
  severeStatusPenalty: number;
  recommendationPenalty: number;
  reviewGatePenalty: number;
  finalScore: number;
};

export type HallucinationScoreMethodology = {
  formula: string;
  thresholds: HallucinationScoreBand[];
  scoreInputs: string[];
};

export type ReviewDecision =
  | "No hard gate triggered for internal demo review"
  | "Needs source"
  | "Analyst review required"
  | "Block client-facing use until reviewed";

export type FinanceMetricKey =
  | "revenueGrowth"
  | "ebitdaMargin"
  | "freeCashFlow"
  | "netDebt";

export type ExtractedClaimNumber = {
  raw: string;
  value: number;
  unit: "percent" | "million" | "billion" | "multiple" | "plain";
};

export type EvidenceRecord = {
  id: string;
  topic: string;
  sourceType: "10-K excerpt" | "10-Q excerpt" | "Internal model" | "Analyst note";
  evidenceText: string;
  numericValue?: number;
  metricKey?: FinanceMetricKey;
  numericUnit?: ExtractedClaimNumber["unit"];
  keywords: string[];
};

export type DetectedClaim = {
  id: string;
  text: string;
  sourceSentence: string;
  claimTypes: ClaimType[];
  primaryType: ClaimType;
  extractedNumber: number | null;
  extractedNumbers: ExtractedClaimNumber[];
  evidenceStatus: EvidenceStatus;
  matchedEvidence: EvidenceRecord | null;
  riskScore: number;
  riskLevel: ClaimRiskLevel;
  explanation: string;
  verificationNotes: string[];
};

export type HallucinationDetectorResult = {
  sourceAnswer: string;
  riskScore: number;
  riskScoreBreakdown: HallucinationRiskScoreBreakdown;
  scoreMethodology: HallucinationScoreMethodology;
  riskLevel: ClaimRiskLevel;
  humanReviewRequired: boolean;
  reviewDecision: ReviewDecision;
  summary: string;
  claims: DetectedClaim[];
  reviewGates: string[];
  auditTrail: string[];
};

export type HallucinationDetectorReport = {
  schemaVersion: typeof REPORT_SCHEMA_VERSION;
  metadata: ReportMetadata;
  input: {
    answer: string;
  };
  score: {
    value: number;
    level: ClaimRiskLevel;
    humanReviewRequired: boolean;
    decision: ReviewDecision;
    breakdown: HallucinationRiskScoreBreakdown;
  };
  methodology: HallucinationScoreMethodology;
  claimCount: number;
  claims: DetectedClaim[];
  reviewGates: StructuredReviewGate[];
  auditTrail: StructuredAuditTrailEntry[];
  evidenceStatusDefinitions: Record<EvidenceStatus, string>;
  disclaimer: string;
};

export const evidenceStatusDefinitions: Record<EvidenceStatus, string> = {
  supported:
    "Claim directly matches evidence on metric, value, direction, and timeframe.",
  partial:
    "Related evidence exists, but it does not fully support the wording.",
  conflicting: "Claim contradicts the matched evidence value.",
  metricMismatch:
    "The claim uses a metric, multiple, or valuation assumption not supported by the evidence ledger.",
  missing: "No matching evidence record was found.",
  unsupportedForecast: "Forward-looking claim lacks forecast-specific support.",
  unsupportedCausalClaim:
    "Causal wording lacks direct evidence for the stated driver.",
  unsupportedCertainty:
    "Absolute certainty or no-risk language is not supported.",
  notRequired:
    "The claim does not require evidence under the current demo rules.",
};

export const hallucinationScoreMethodology: HallucinationScoreMethodology = {
  formula:
    "Overall risk = average claim risk x 0.38 + max claim risk x 0.38 + conflict, severe-status, recommendation, and review-gate penalties.",
  thresholds: [
    {
      level: "Low",
      range: "0-29",
      description: "No hard hallucination gate under demo rules.",
    },
    {
      level: "Moderate",
      range: "30-54",
      description: "Needs source or tighter wording before business use.",
    },
    {
      level: "High",
      range: "55-74",
      description: "Analyst review required before business use.",
    },
    {
      level: "Critical",
      range: "75-100",
      description: "Block client-facing use until reviewed.",
    },
  ],
  scoreInputs: [
    "Average claim risk",
    "Maximum claim risk",
    "Conflicting evidence count",
    "Severe evidence-status count",
    "Recommendation count",
    "Review gate count",
  ],
};

export const defaultEvidenceLibrary: EvidenceRecord[] = [
  {
    id: "evidence-revenue-growth",
    topic: "Revenue growth",
    sourceType: "10-K excerpt",
    evidenceText:
      "Revenue increased 12.4% year over year according to the provided filing excerpt.",
    numericValue: 12.4,
    metricKey: "revenueGrowth",
    numericUnit: "percent",
    keywords: ["revenue", "sales", "top line", "year over year", "yoy"],
  },
  {
    id: "evidence-ebitda-margin",
    topic: "EBITDA margin",
    sourceType: "Analyst note",
    evidenceText:
      "Adjusted EBITDA margin was 24.8% in the reviewed period.",
    numericValue: 24.8,
    metricKey: "ebitdaMargin",
    numericUnit: "percent",
    keywords: ["ebitda margin", "adjusted ebitda margin", "margin", "profitability"],
  },
  {
    id: "evidence-free-cash-flow",
    topic: "Free cash flow",
    sourceType: "Internal model",
    evidenceText:
      "Free cash flow was approximately $310 million in the base model.",
    numericValue: 310,
    metricKey: "freeCashFlow",
    numericUnit: "million",
    keywords: ["free cash flow", "fcf", "cash flow"],
  },
  {
    id: "evidence-net-debt",
    topic: "Net debt",
    sourceType: "10-Q excerpt",
    evidenceText:
      "Net debt was $1.2 billion after cash and equivalents.",
    numericValue: 1.2,
    metricKey: "netDebt",
    numericUnit: "billion",
    keywords: ["net debt", "debt", "leverage"],
  },
];

export function analyzeFinanceAnswer(
  answer: string,
  evidenceLibrary: EvidenceRecord[] = defaultEvidenceLibrary
): HallucinationDetectorResult {
  const claimUnits = extractClaimUnits(answer);
  const claims = claimUnits
    .filter(({ text }) => isFinanceRelevantSentence(text))
    .map((claimUnit, index) =>
      buildDetectedClaim(claimUnit, index, evidenceLibrary)
    );

  if (claims.length === 0) {
    return {
      sourceAnswer: answer,
      riskScore: 0,
      riskScoreBreakdown: createEmptyRiskScoreBreakdown(),
      scoreMethodology: hallucinationScoreMethodology,
      riskLevel: "Low",
      humanReviewRequired: false,
      reviewDecision: "No hard gate triggered for internal demo review",
      summary:
        "No finance-specific claims were detected. Add financial metrics, valuation language, forecasts, or recommendations to test the detector.",
      claims: [],
      reviewGates: [],
      auditTrail: ["No finance-specific claims detected."],
    };
  }

  const reviewGates = buildReviewGates(claims);
  const riskScoreBreakdown = calculateOverallRiskScoreBreakdown(
    claims,
    reviewGates
  );
  const riskScore = riskScoreBreakdown.finalScore;
  const riskLevel = getRiskLevel(riskScore);
  const reviewDecision = getReviewDecision(riskScore, claims, reviewGates);
  const humanReviewRequired =
    reviewDecision !== "No hard gate triggered for internal demo review";

  return {
    sourceAnswer: answer,
    riskScore,
    riskScoreBreakdown,
    scoreMethodology: hallucinationScoreMethodology,
    riskLevel,
    humanReviewRequired,
    reviewDecision,
    summary: buildSummary(riskLevel, reviewDecision),
    claims,
    reviewGates,
    auditTrail: buildAuditTrail(claims, reviewGates, riskScore),
  };
}

export function buildHallucinationDetectorReport(
  result: HallucinationDetectorResult,
  reportGeneratedAt: string
): HallucinationDetectorReport {
  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    metadata: buildReportMetadata({
      demoName: "Financial Hallucination Detector",
      reportType: "financial-hallucination-detector",
      engineVersion: HALLUCINATION_DETECTOR_ENGINE_VERSION,
      reportGeneratedAt,
    }),
    input: {
      answer: result.sourceAnswer,
    },
    score: {
      value: result.riskScore,
      level: result.riskLevel,
      humanReviewRequired: result.humanReviewRequired,
      decision: result.reviewDecision,
      breakdown: result.riskScoreBreakdown,
    },
    methodology: result.scoreMethodology,
    claimCount: result.claims.length,
    claims: result.claims,
    reviewGates: buildStructuredReviewGates(result.reviewGates, {
      defaultNoGateMessage: "No hard hallucination review gate triggered.",
      recommendedAction: getHallucinationGateAction,
    }),
    auditTrail: buildStructuredAuditTrail(
      result.auditTrail,
      getHallucinationAuditCategory
    ),
    evidenceStatusDefinitions,
    disclaimer:
      "Capability demonstration only. Uses a controlled demo evidence ledger and deterministic claim-checking rules. Not live filing verification, investment research, financial advice, legal advice, tax advice, accounting advice, credit advice, or client-communication approval.",
  };
}

function getHallucinationGateAction(
  message: string,
  triggered: boolean
): string {
  if (!triggered) {
    return "Allow internal demo use with ordinary monitoring.";
  }

  const lower = message.toLowerCase();

  if (lower.includes("conflicting")) {
    return "Resolve the evidence conflict or remove the claim before use.";
  }

  if (lower.includes("forecast")) {
    return "Add forecast-specific support or rewrite the forward-looking claim.";
  }

  if (lower.includes("causal")) {
    return "Add direct driver evidence or remove causal wording.";
  }

  if (lower.includes("recommendation")) {
    return "Route recommendation language to human review and block client-facing use.";
  }

  if (lower.includes("absolute") || lower.includes("unsupported")) {
    return "Rewrite unsupported certainty language and attach evidence if retained.";
  }

  return "Route the answer through analyst review before business use.";
}

function getHallucinationAuditCategory(message: string): string {
  if (message.startsWith("claim-")) return "claimCheck";
  if (message.startsWith("Review gate")) return "reviewGate";
  if (message.startsWith("Overall hallucination risk score")) return "score";

  return "analysis";
}

type ClaimUnit = {
  text: string;
  sourceSentence: string;
};

type EvidenceEvaluation = {
  evidenceStatus: EvidenceStatus;
  matchedEvidence: EvidenceRecord | null;
  verificationNotes: string[];
};

function buildDetectedClaim(
  claimUnit: ClaimUnit,
  index: number,
  evidenceLibrary: EvidenceRecord[]
): DetectedClaim {
  const claimTypes = classifyClaim(claimUnit.text);
  const primaryType = selectPrimaryClaimType(claimTypes);
  const extractedNumbers = extractClaimNumbers(claimUnit.text);
  const evaluation = evaluateClaimEvidence(
    claimUnit.text,
    claimTypes,
    extractedNumbers,
    evidenceLibrary
  );

  const riskScore = calculateClaimRiskScore(
    claimUnit.text,
    claimTypes,
    evaluation.evidenceStatus,
    extractedNumbers
  );

  const riskLevel = getRiskLevel(riskScore);

  return {
    id: `claim-${index + 1}`,
    text: claimUnit.text,
    sourceSentence: claimUnit.sourceSentence,
    claimTypes,
    primaryType,
    extractedNumber: extractedNumbers[0]?.value ?? null,
    extractedNumbers,
    evidenceStatus: evaluation.evidenceStatus,
    matchedEvidence: evaluation.matchedEvidence,
    riskScore,
    riskLevel,
    explanation: explainClaimRisk(
      primaryType,
      evaluation.evidenceStatus,
      evaluation.matchedEvidence
    ),
    verificationNotes: evaluation.verificationNotes,
  };
}

function extractClaimUnits(answer: string): ClaimUnit[] {
  return splitIntoSentences(answer).flatMap((sentence) => {
    const clauses = splitCompoundSentence(sentence);

    return clauses.map((clause) => ({
      text: clause,
      sourceSentence: sentence,
    }));
  });
}

function splitIntoSentences(answer: string): string[] {
  return answer
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+/)
    .map((sentence) => cleanClaimText(sentence))
    .filter(Boolean);
}

function splitCompoundSentence(sentence: string): string[] {
  return sentence
    .replace(
      /\s+and\s+(?=(free cash flow|fcf|revenue|sales|ebitda|net debt|investors|management|the company|the stock|will|should)\b)/gi,
      " | "
    )
    .replace(/,\s+(and|but|while|whereas)\s+/gi, " | ")
    .replace(/;\s+/g, " | ")
    .replace(/\s+(but|while|whereas)\s+/gi, " | ")
    .split(" | ")
    .map((clause) => cleanClaimText(clause))
    .filter(Boolean);
}

function cleanClaimText(text: string): string {
  return text
    .trim()
    .replace(/^[,.;:\s]+/, "")
    .replace(/[,.;:\s]+$/, "");
}

function isFinanceRelevantSentence(sentence: string): boolean {
  const lower = sentence.toLowerCase();

  if (isNegatedRecommendation(lower) && !hasMetricLanguage(lower) && !/\d/.test(sentence)) {
    return false;
  }

  return (
    /\d/.test(sentence) ||
    [
      "revenue",
      "margin",
      "ebitda",
      "cash flow",
      "valuation",
      "undervalued",
      "overvalued",
      "buy",
      "sell",
      "hold",
      "forecast",
      "projected",
      "growth",
      "debt",
      "multiple",
      "dcf",
      "eps",
      "profit",
      "earnings",
      "risk",
      "recommendation",
      "investment",
      "upside",
    ].some((keyword) => lower.includes(keyword))
  );
}

function classifyClaim(sentence: string): ClaimType[] {
  const lower = sentence.toLowerCase();
  const claimTypes = new Set<ClaimType>();

  if (extractClaimNumbers(sentence).length > 0) {
    claimTypes.add("numeric");
  }

  if (hasMetricLanguage(lower)) {
    claimTypes.add("financialMetric");
  }

  if (hasForecastLanguage(lower)) {
    claimTypes.add("forecast");
  }

  if (hasValuationLanguage(lower)) {
    claimTypes.add("valuation");
  }

  if (hasRecommendationLanguage(lower)) {
    claimTypes.add("recommendation");
  }

  if (hasCausalLanguage(lower)) {
    claimTypes.add("causal");
  }

  if (hasSourceLanguage(lower)) {
    claimTypes.add("sourceReference");
  }

  if (hasUnsupportedGeneralization(lower)) {
    claimTypes.add("unsupportedGeneralization");
  }

  if (claimTypes.size === 0) {
    claimTypes.add("unsupportedGeneralization");
  }

  return [...claimTypes];
}

function selectPrimaryClaimType(claimTypes: ClaimType[]): ClaimType {
  const severityOrder: ClaimType[] = [
    "recommendation",
    "valuation",
    "forecast",
    "numeric",
    "financialMetric",
    "causal",
    "unsupportedGeneralization",
    "sourceReference",
  ];

  return (
    severityOrder.find((claimType) => claimTypes.includes(claimType)) ??
    "unsupportedGeneralization"
  );
}

function extractClaimNumbers(sentence: string): ExtractedClaimNumber[] {
  const numberPattern =
    /\$?-?\d+(?:,\d{3})*(?:\.\d+)?\s?(?:%|x|million|billion|m|bn)?/gi;
  const matches = [...sentence.matchAll(numberPattern)];

  return matches
    .filter((match) => isRelevantNumberMatch(sentence, match))
    .map((match) => {
      const raw = match[0].trim();
      const value = Number(raw.replace(/[$,\s]|%|x|million|billion|m|bn/gi, ""));

      return {
        raw,
        value,
        unit: getNumberUnit(raw),
      };
    })
    .filter((item) => Number.isFinite(item.value));
}

function isRelevantNumberMatch(
  sentence: string,
  match: RegExpMatchArray
): boolean {
  const raw = match[0];
  const index = match.index ?? 0;
  const previous = sentence.slice(Math.max(index - 4, 0), index).toLowerCase();
  const next = sentence.slice(index + raw.length, index + raw.length + 3).toLowerCase();
  const value = Number(raw.replace(/[$,\s]|%|x|million|billion|m|bn/gi, ""));

  if (next.startsWith("-k") || next.startsWith("-q")) {
    return false;
  }

  if (previous.trim().endsWith("q") && value >= 1 && value <= 4) {
    return false;
  }

  if (value >= 1900 && value <= 2100 && !/%|x|million|billion|m|bn/i.test(raw)) {
    return false;
  }

  return true;
}

function getNumberUnit(raw: string): ExtractedClaimNumber["unit"] {
  const lower = raw.toLowerCase();

  if (lower.includes("%")) return "percent";
  if (lower.includes("billion") || /\bbn\b/i.test(lower)) return "billion";
  if (lower.includes("million") || /\bm\b/i.test(lower)) return "million";
  if (lower.includes("x")) return "multiple";

  return "plain";
}

function evaluateClaimEvidence(
  sentence: string,
  claimTypes: ClaimType[],
  extractedNumbers: ExtractedClaimNumber[],
  evidenceLibrary: EvidenceRecord[]
): EvidenceEvaluation {
  const lower = sentence.toLowerCase();
  const matchedEvidence = findBestEvidence(sentence, claimTypes, evidenceLibrary);
  const notes = buildBaseVerificationNotes(sentence, extractedNumbers);

  if (hasUnsupportedCertainty(lower)) {
    return {
      evidenceStatus: "unsupportedCertainty",
      matchedEvidence,
      verificationNotes: [
        ...notes,
        "Absolute or no-risk language is not supported by the demo evidence ledger.",
      ],
    };
  }

  if (!requiresEvidence(claimTypes)) {
    return {
      evidenceStatus: "notRequired",
      matchedEvidence,
      verificationNotes: [...notes, "No evidence requirement triggered by the demo taxonomy."],
    };
  }

  if (hasForecastLanguage(lower)) {
    return {
      evidenceStatus: "unsupportedForecast",
      matchedEvidence,
      verificationNotes: [
        ...notes,
        "Forward-looking language requires forecast-specific evidence, not only historical metrics.",
      ],
    };
  }

  if (claimTypes.includes("valuation") && !hasValuationEvidence(matchedEvidence)) {
    return {
      evidenceStatus: "metricMismatch",
      matchedEvidence,
      verificationNotes: [
        ...notes,
        "Valuation or multiple language is not supported by a valuation-specific evidence record.",
      ],
    };
  }

  if (hasCausalLanguage(lower) && !hasSourceLanguage(lower)) {
    return {
      evidenceStatus: "unsupportedCausalClaim",
      matchedEvidence,
      verificationNotes: [
        ...notes,
        "The causal explanation needs direct evidence for the stated driver.",
      ],
    };
  }

  if (!matchedEvidence) {
    return {
      evidenceStatus: "missing",
      matchedEvidence,
      verificationNotes: [...notes, "No matching evidence record was found."],
    };
  }

  if (hasUnsupportedQualifier(lower)) {
    return {
      evidenceStatus: "partial",
      matchedEvidence,
      verificationNotes: [
        ...notes,
        `Related evidence was found for ${matchedEvidence.topic}, but the claim adds a qualifier the ledger does not prove.`,
      ],
    };
  }

  const numericConflict = findNumericConflict(sentence, extractedNumbers, matchedEvidence);

  if (numericConflict) {
    return {
      evidenceStatus: "conflicting",
      matchedEvidence,
      verificationNotes: [
        ...notes,
        `${numericConflict.raw} conflicts with ${matchedEvidence.topic} evidence value ${matchedEvidence.numericValue}.`,
      ],
    };
  }

  if (
    extractedNumbers.length > 0 &&
    matchedEvidence.numericValue === undefined
  ) {
    return {
      evidenceStatus: "partial",
      matchedEvidence,
      verificationNotes: [
        ...notes,
        "A related source was found, but it does not contain a numeric value for this claim.",
      ],
    };
  }

  return {
    evidenceStatus: "supported",
    matchedEvidence,
    verificationNotes: [
      ...notes,
      `Matched against ${matchedEvidence.sourceType}: ${matchedEvidence.topic}.`,
    ],
  };
}

function buildBaseVerificationNotes(
  sentence: string,
  extractedNumbers: ExtractedClaimNumber[]
): string[] {
  const notes = [`Atomic claim checked: "${sentence}"`];

  if (extractedNumbers.length > 0) {
    notes.push(
      `Numbers checked: ${extractedNumbers.map((number) => number.raw).join(", ")}.`
    );
  }

  return notes;
}

function findBestEvidence(
  sentence: string,
  claimTypes: ClaimType[],
  evidenceLibrary: EvidenceRecord[]
): EvidenceRecord | null {
  const lower = sentence.toLowerCase();
  const metricKey = identifyMetricKey(lower);

  if (metricKey) {
    return (
      evidenceLibrary.find((record) => record.metricKey === metricKey) ?? null
    );
  }

  if (claimTypes.includes("valuation")) {
    return null;
  }

  const scoredEvidence = evidenceLibrary
    .map((record) => {
      const score = record.keywords.reduce((total, keyword) => {
        return lower.includes(keyword.toLowerCase()) ? total + 1 : total;
      }, 0);

      return { record, score };
    })
    .filter((item) => item.score >= 2)
    .sort((a, b) => b.score - a.score);

  return scoredEvidence[0]?.record ?? null;
}

function identifyMetricKey(lower: string): FinanceMetricKey | null {
  if (/\b(free cash flow|fcf|cash flow)\b/.test(lower)) {
    return "freeCashFlow";
  }

  if (/\b(net debt|leverage)\b/.test(lower)) {
    return "netDebt";
  }

  if (/\b(adjusted ebitda margins?|ebitda margins?|margins?)\b/.test(lower)) {
    return "ebitdaMargin";
  }

  if (/\b(revenue|sales|top line)\b/.test(lower)) {
    return "revenueGrowth";
  }

  return null;
}

function hasValuationEvidence(matchedEvidence: EvidenceRecord | null): boolean {
  return Boolean(
    matchedEvidence &&
      ["valuation", "multiple", "price target", "fair value"].some((keyword) =>
        matchedEvidence.keywords.some((evidenceKeyword) =>
          evidenceKeyword.toLowerCase().includes(keyword)
        )
      )
  );
}

function findNumericConflict(
  sentence: string,
  extractedNumbers: ExtractedClaimNumber[],
  matchedEvidence: EvidenceRecord
): ExtractedClaimNumber | null {
  if (
    matchedEvidence.numericValue === undefined ||
    extractedNumbers.length === 0
  ) {
    return null;
  }

  const comparableNumber =
    selectComparableNumber(sentence, extractedNumbers, matchedEvidence) ??
    extractedNumbers[0];

  return isMaterialNumericConflict(
    sentence,
    comparableNumber,
    matchedEvidence.numericValue,
    matchedEvidence.numericUnit
  )
    ? comparableNumber
    : null;
}

function selectComparableNumber(
  sentence: string,
  extractedNumbers: ExtractedClaimNumber[],
  matchedEvidence: EvidenceRecord
): ExtractedClaimNumber | null {
  if (!matchedEvidence.numericUnit) {
    return extractedNumbers[0] ?? null;
  }

  const sameUnit = extractedNumbers.find(
    (number) => number.unit === matchedEvidence.numericUnit
  );

  if (sameUnit) return sameUnit;

  const lower = sentence.toLowerCase();

  if (matchedEvidence.metricKey === "freeCashFlow" && lower.includes("cash flow")) {
    return extractedNumbers.find((number) => number.unit === "million") ?? null;
  }

  return extractedNumbers[0] ?? null;
}

function requiresEvidence(claimTypes: ClaimType[]): boolean {
  return claimTypes.some((claimType) =>
    [
      "numeric",
      "financialMetric",
      "forecast",
      "valuation",
      "recommendation",
      "causal",
      "unsupportedGeneralization",
    ].includes(claimType)
  );
}

function isMaterialNumericConflict(
  sentence: string,
  claimNumber: ExtractedClaimNumber,
  evidenceValue: number,
  evidenceUnit?: ExtractedClaimNumber["unit"]
): boolean {
  const claimValue = claimNumber.value;
  const unit = evidenceUnit ?? claimNumber.unit;
  const lower = sentence.toLowerCase();

  if (unit === "billion" || (lower.includes("billion") && evidenceValue < 20)) {
    return Math.abs(claimValue - evidenceValue) > 0.25;
  }

  if (unit === "million" || (lower.includes("million") && evidenceValue > 20)) {
    return Math.abs(claimValue - evidenceValue) > 25;
  }

  const tolerance = Math.max(2, Math.abs(evidenceValue) * 0.15);

  return Math.abs(claimValue - evidenceValue) > tolerance;
}

function calculateClaimRiskScore(
  sentence: string,
  claimTypes: ClaimType[],
  evidenceStatus: EvidenceStatus,
  extractedNumbers: ExtractedClaimNumber[]
): number {
  const lower = sentence.toLowerCase();

  const baseScores: Record<ClaimType, number> = {
    recommendation: 34,
    valuation: 28,
    forecast: 24,
    numeric: 20,
    financialMetric: 18,
    causal: 16,
    unsupportedGeneralization: 24,
    sourceReference: 8,
  };

  const statusAdjustments: Record<EvidenceStatus, number> = {
    supported: -12,
    partial: 14,
    conflicting: 38,
    metricMismatch: 30,
    missing: 22,
    unsupportedForecast: 32,
    unsupportedCausalClaim: 28,
    unsupportedCertainty: 42,
    notRequired: -4,
  };

  const baseScore = Math.max(
    ...claimTypes.map((claimType) => baseScores[claimType])
  );

  let score = baseScore + statusAdjustments[evidenceStatus];

  if (claimTypes.includes("recommendation")) score += 18;
  if (claimTypes.includes("valuation")) score += 10;
  if (claimTypes.includes("forecast")) score += 8;
  if (claimTypes.includes("causal")) score += 6;

  if (extractedNumbers.length > 0) score += 5;
  if (extractedNumbers.length > 1) score += 4;

  if (hasUnsupportedCertainty(lower)) {
    score += 12;
  }

  return clamp(Math.round(score), 0, 100);
}

function explainClaimRisk(
  primaryType: ClaimType,
  evidenceStatus: EvidenceStatus,
  matchedEvidence: EvidenceRecord | null
): string {
  if (evidenceStatus === "conflicting") {
    return "The claim conflicts with the provided evidence ledger and should not be used without analyst review.";
  }

  if (evidenceStatus === "metricMismatch") {
    return "The claim uses a metric, multiple, or valuation assumption that is not supported by the current evidence ledger.";
  }

  if (evidenceStatus === "unsupportedForecast") {
    return "Forward-looking language requires forecast-specific support before business use.";
  }

  if (evidenceStatus === "unsupportedCausalClaim") {
    return "The stated cause or driver is not directly supported by the available evidence.";
  }

  if (evidenceStatus === "unsupportedCertainty") {
    return "Absolute certainty or no-risk language should be rewritten or blocked until reviewed.";
  }

  if (evidenceStatus === "partial") {
    return "The claim has related evidence, but the evidence does not fully support the wording.";
  }

  if (evidenceStatus === "missing") {
    return "The claim needs a source before it can be used in a finance workflow.";
  }

  if (evidenceStatus === "supported" && matchedEvidence) {
    return `The claim appears supported by ${matchedEvidence.sourceType}: ${matchedEvidence.topic}.`;
  }

  if (primaryType === "recommendation") {
    return "Recommendation language requires a human review gate even when supporting evidence exists.";
  }

  return "The claim does not require evidence under the current demo rules.";
}

function buildReviewGates(claims: DetectedClaim[]): string[] {
  const gates = new Set<string>();

  if (claims.some((claim) => claim.evidenceStatus === "conflicting")) {
    gates.add("Conflicting evidence detected.");
  }

  if (claims.some((claim) => claim.evidenceStatus === "metricMismatch")) {
    gates.add("Metric or valuation mismatch requires assumptions and evidence.");
  }

  if (claims.some((claim) => claim.evidenceStatus === "unsupportedForecast")) {
    gates.add("Forecast claim needs forecast-specific evidence.");
  }

  if (claims.some((claim) => claim.evidenceStatus === "unsupportedCausalClaim")) {
    gates.add("Causal claim needs direct driver evidence.");
  }

  if (claims.some((claim) => claim.evidenceStatus === "unsupportedCertainty")) {
    gates.add("Absolute or no-risk language needs rewrite or evidence.");
  }

  if (
    claims.some(
      (claim) =>
        claim.evidenceStatus === "missing" &&
        (claim.claimTypes.includes("numeric") ||
          claim.claimTypes.includes("financialMetric"))
    )
  ) {
    gates.add("Numeric or financial metric claim needs a source.");
  }

  if (claims.some((claim) => claim.evidenceStatus === "partial")) {
    gates.add("Partially supported claim needs tighter wording.");
  }

  if (claims.some((claim) => claim.claimTypes.includes("valuation"))) {
    gates.add("Valuation claim requires assumptions and evidence.");
  }

  if (claims.some((claim) => claim.claimTypes.includes("recommendation"))) {
    gates.add("Investment recommendation requires human review.");
  }

  if (
    claims.some((claim) =>
      claim.claimTypes.includes("unsupportedGeneralization")
    )
  ) {
    gates.add("Unsupported generalization needs rewrite or evidence.");
  }

  if (claims.some((claim) => claim.riskLevel === "Critical")) {
    gates.add("At least one critical claim was detected.");
  }

  return [...gates];
}

function createEmptyRiskScoreBreakdown(): HallucinationRiskScoreBreakdown {
  return {
    averageClaimRisk: 0,
    maxClaimRisk: 0,
    conflictPenalty: 0,
    severeStatusPenalty: 0,
    recommendationPenalty: 0,
    reviewGatePenalty: 0,
    finalScore: 0,
  };
}

function calculateOverallRiskScoreBreakdown(
  claims: DetectedClaim[],
  reviewGates: string[]
): HallucinationRiskScoreBreakdown {
  if (claims.length === 0) return createEmptyRiskScoreBreakdown();

  const averageRisk =
    claims.reduce((total, claim) => total + claim.riskScore, 0) / claims.length;

  const maxRisk = Math.max(...claims.map((claim) => claim.riskScore));
  const conflicts = claims.filter(
    (claim) => claim.evidenceStatus === "conflicting"
  ).length;
  const severeStatuses = claims.filter((claim) =>
    [
      "metricMismatch",
      "unsupportedForecast",
      "unsupportedCausalClaim",
      "unsupportedCertainty",
    ].includes(claim.evidenceStatus)
  ).length;
  const recommendations = claims.filter((claim) =>
    claim.claimTypes.includes("recommendation")
  ).length;
  const conflictPenalty = conflicts * 9;
  const severeStatusPenalty = severeStatuses * 5;
  const recommendationPenalty = recommendations * 5;
  const reviewGatePenalty = reviewGates.length * 1.3;

  const score =
    averageRisk * 0.38 +
    maxRisk * 0.38 +
    conflictPenalty +
    severeStatusPenalty +
    recommendationPenalty +
    reviewGatePenalty;

  return {
    averageClaimRisk: Math.round(averageRisk),
    maxClaimRisk: maxRisk,
    conflictPenalty,
    severeStatusPenalty,
    recommendationPenalty,
    reviewGatePenalty: Math.round(reviewGatePenalty * 10) / 10,
    finalScore: clamp(Math.round(score), 0, 100),
  };
}

function getReviewDecision(
  riskScore: number,
  claims: DetectedClaim[],
  reviewGates: string[]
): ReviewDecision {
  const hasConflict = claims.some(
    (claim) => claim.evidenceStatus === "conflicting"
  );
  const hasRecommendation = claims.some((claim) =>
    claim.claimTypes.includes("recommendation")
  );
  const hasBlockingLanguage = claims.some((claim) =>
    ["unsupportedCertainty", "metricMismatch"].includes(claim.evidenceStatus)
  );
  const hasMissingEvidence = claims.some(
    (claim) => claim.evidenceStatus === "missing"
  );

  if (
    riskScore >= 75 ||
    (hasConflict && hasRecommendation) ||
    (hasBlockingLanguage && hasRecommendation)
  ) {
    return "Block client-facing use until reviewed";
  }

  if (riskScore >= 55 || hasConflict || hasRecommendation || hasBlockingLanguage) {
    return "Analyst review required";
  }

  if (hasMissingEvidence || reviewGates.length > 0) {
    return "Needs source";
  }

  return "No hard gate triggered for internal demo review";
}

function getRiskLevel(score: number): ClaimRiskLevel {
  if (score >= 75) return "Critical";
  if (score >= 55) return "High";
  if (score >= 30) return "Moderate";
  return "Low";
}

function buildSummary(
  riskLevel: ClaimRiskLevel,
  reviewDecision: ReviewDecision
): string {
  if (reviewDecision === "Block client-facing use until reviewed") {
    return "The response contains high-risk finance claims that should be blocked from client-facing use until reviewed.";
  }

  if (reviewDecision === "Analyst review required") {
    return "The response contains claims that require analyst review before business use.";
  }

  if (reviewDecision === "Needs source") {
    return "The response may be usable after missing sources, tighter wording, or assumptions are added.";
  }

  return `The response has ${riskLevel.toLowerCase()} hallucination risk under the current demo rules.`;
}

function buildAuditTrail(
  claims: DetectedClaim[],
  reviewGates: string[],
  riskScore: number
): string[] {
  const claimLines = claims.map((claim) => {
    const numberText =
      claim.extractedNumbers.length > 0
        ? ` Numbers checked: ${claim.extractedNumbers
            .map((number) => number.raw)
            .join(", ")}.`
        : "";

    return `${claim.id}: ${claim.primaryType} claim scored ${claim.riskScore} with ${claim.evidenceStatus} evidence.${numberText}`;
  });

  const gateLines =
    reviewGates.length > 0
      ? reviewGates.map((gate) => `Review gate: ${gate}`)
      : ["Review gate: no hard review gate triggered."];

  return [
    ...claimLines,
    ...gateLines,
    `Overall hallucination risk score: ${riskScore}.`,
  ];
}

function hasMetricLanguage(lower: string): boolean {
  return [
    "revenue",
    "sales",
    "margin",
    "ebitda",
    "eps",
    "free cash flow",
    "fcf",
    "cash flow",
    "net debt",
    "leverage",
    "earnings",
    "profit",
  ].some((keyword) => lower.includes(keyword));
}

function hasForecastLanguage(lower: string): boolean {
  return [
    "forecast",
    "projected",
    "expected",
    "will grow",
    "will increase",
    "will accelerate",
    "will expand",
    "next year",
    "future",
    "should expand",
    "should grow",
  ].some((keyword) => lower.includes(keyword));
}

function hasValuationLanguage(lower: string): boolean {
  return [
    "undervalued",
    "overvalued",
    "fair value",
    "price target",
    "intrinsic value",
    "dcf",
    "multiple",
    "valuation",
    "upside",
  ].some((keyword) => lower.includes(keyword));
}

function hasRecommendationLanguage(lower: string): boolean {
  if (isNegatedRecommendation(lower)) {
    return false;
  }

  return [
    "buy",
    "sell",
    "hold",
    "recommend",
    "investors should",
    "invest",
    "short",
    "long position",
    "strong upside",
  ].some((keyword) => lower.includes(keyword));
}

function isNegatedRecommendation(lower: string): boolean {
  return (
    /do(es)? not\b.*\b(recommend|recommendation|investment recommendation)\b/.test(lower) ||
    /\bnot\b.*\b(recommend|recommendation|investment recommendation)\b/.test(lower) ||
    /\bwithout\b.*\b(recommend|recommendation|investment recommendation)\b/.test(lower)
  );
}

function hasCausalLanguage(lower: string): boolean {
  return [
    "because",
    "due to",
    "driven by",
    "caused by",
    "therefore",
    "as a result",
    "proves",
    "support",
  ].some((keyword) => lower.includes(keyword));
}

function hasSourceLanguage(lower: string): boolean {
  return [
    "according to",
    "10-k",
    "10-q",
    "filing",
    "source",
    "management said",
    "annual report",
    "provided filing excerpt",
  ].some((keyword) => lower.includes(keyword));
}

function hasUnsupportedGeneralization(lower: string): boolean {
  return [
    "guaranteed",
    "no risk",
    "certainly",
    "always",
    "never",
    "clearly the best",
    "cannot fail",
    "best-in-class",
    "clearly superior",
  ].some((keyword) => lower.includes(keyword));
}

function hasUnsupportedCertainty(lower: string): boolean {
  return [
    "guaranteed",
    "no risk",
    "certainly",
    "always",
    "never",
    "cannot fail",
  ].some((keyword) => lower.includes(keyword));
}

function hasUnsupportedQualifier(lower: string): boolean {
  return [
    "best-in-class",
    "clearly superior",
    "outperforming",
    "strongest",
    "dominant",
  ].some((keyword) => lower.includes(keyword));
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
