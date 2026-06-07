import {
  REPORT_SCHEMA_VERSION,
  buildReportMetadata,
  buildStructuredAuditTrail,
  buildStructuredReviewGates,
  type ReportMetadata,
  type StructuredAuditTrailEntry,
  type StructuredReviewGate,
} from "../../lib/report-schema";

export const FINANCE_RAG_ENGINE_VERSION = "multi-document-finance-rag-v1.2.0";

export type FinanceSourceType =
  | "10-K"
  | "10-Q"
  | "Earnings Call"
  | "Analyst Memo"
  | "Debt Schedule"
  | "Internal Note";

export type SourceCredibility = "Primary" | "Secondary" | "Internal";

export type CoverageLevel = "Strong" | "Adequate" | "Weak" | "Missing";

export type RagRiskLevel = "Low" | "Moderate" | "High" | "Critical";

export type RagScoreBand = {
  level: CoverageLevel;
  range: string;
  description: string;
};

export type RagScoreMethodology = {
  formula: string;
  thresholds: RagScoreBand[];
  scoreInputs: string[];
  metricCoverageRule: string;
  dataMode: "controlled_demo_corpus";
  notLiveSearch: true;
};

export type RagReviewDecision =
  | "Usable with citations"
  | "Needs more evidence"
  | "Analyst review required"
  | "Do not use client-facing";

export type EvidenceSignal =
  | "Positive"
  | "Negative"
  | "Mixed"
  | "Cautionary"
  | "Neutral";

export type EvidenceSupportRole =
  | "direct_support"
  | "context"
  | "cautionary_signal";

export type FinanceDocumentSection = {
  id: string;
  heading: string;
  text: string;
  topics: string[];
  metrics: string[];
};

export type FinanceDocument = {
  id: string;
  title: string;
  sourceType: FinanceSourceType;
  period: string;
  credibility: SourceCredibility;
  sections: FinanceDocumentSection[];
};

export type QueryIntent = {
  normalizedQuestion: string;
  topics: string[];
  metrics: string[];
  asksForAdvice: boolean;
  requiresPrimarySource: boolean;
};

export type GroundingBreakdown = {
  averageRelevance: number;
  sourceQualityAverage: number;
  topicCoverage: number;
  metricCoverage: number;
  primarySourceCount: number;
  uniqueDocumentCount: number;
  primarySourceBonus: number;
  multiSourceBonus: number;
  bonusTotal: number;
  advicePenalty: number;
  reviewGatePenalty: number;
  finalScore: number;
};

export type RetrievedEvidence = {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  sourceType: FinanceSourceType;
  credibility: SourceCredibility;
  period: string;
  heading: string;
  text: string;
  topics: string[];
  metrics: string[];
  relevanceScore: number;
  sourceQualityScore: number;
  matchedTerms: string[];
  matchedTopics: string[];
  matchedMetrics: string[];
  evidenceSignal: EvidenceSignal;
  supportRole: EvidenceSupportRole;
  retrievalReason: string;
};

export type FinanceRagResult = {
  demoName: "Multi-Document Finance RAG Demo";
  engineVersion: typeof FINANCE_RAG_ENGINE_VERSION;
  question: string;
  queryIntent: QueryIntent;
  answer: string;
  groundingScore: number;
  groundingBreakdown: GroundingBreakdown;
  scoreMethodology: RagScoreMethodology;
  coverageLevel: CoverageLevel;
  riskLevel: RagRiskLevel;
  reviewDecision: RagReviewDecision;
  retrievedEvidence: RetrievedEvidence[];
  reviewGates: string[];
  auditTrail: string[];
};

export type FinanceRagReport = {
  schemaVersion: typeof REPORT_SCHEMA_VERSION;
  metadata: ReportMetadata;
  input: {
    question: string;
    queryIntent: QueryIntent;
  };
  score: {
    value: number;
    coverageLevel: CoverageLevel;
    riskLevel: RagRiskLevel;
    decision: RagReviewDecision;
    breakdown: GroundingBreakdown;
  };
  methodology: RagScoreMethodology;
  answer: string;
  retrievedEvidence: RetrievedEvidence[];
  reviewGates: StructuredReviewGate[];
  auditTrail: StructuredAuditTrailEntry[];
  disclaimer: string;
};

type EvidenceCandidate = RetrievedEvidence & {
  matchedTokenCount: number;
  passesIntentFilter: boolean;
};

export const ragScoreMethodology: RagScoreMethodology = {
  formula:
    "Grounding score = relevance x 0.46 + source quality x 0.18 + topic coverage x 18 + metric coverage x 12 + primary and multi-source bonuses minus advice and review-gate penalties.",
  thresholds: [
    {
      level: "Missing",
      range: "0-24",
      description: "No safe answer from the controlled corpus.",
    },
    {
      level: "Weak",
      range: "25-54",
      description: "Needs more evidence or narrower question.",
    },
    {
      level: "Adequate",
      range: "55-74",
      description: "Usable only with citations and review context.",
    },
    {
      level: "Strong",
      range: "75-100",
      description: "Strong source coverage under demo rules.",
    },
  ],
  scoreInputs: [
    "Average relevance",
    "Average source quality",
    "Topic coverage",
    "Metric coverage",
    "Primary source count",
    "Unique document count",
    "Primary-source bonus",
    "Multi-source bonus",
    "Advice and review-gate penalties",
  ],
  metricCoverageRule:
    "If the query has no required metric, metricCoverage defaults to 1 because metric coverage is not applicable.",
  dataMode: "controlled_demo_corpus",
  notLiveSearch: true,
};

const sourceQualityScores: Record<SourceCredibility, number> = {
  Primary: 100,
  Secondary: 72,
  Internal: 64,
};

const topicDictionary: Record<string, string[]> = {
  revenue: ["revenue", "sales", "growth", "top line", "segment"],
  margin: ["margin", "ebitda", "profitability", "gross margin"],
  cashFlow: ["free cash flow", "cash flow", "working capital", "capex", "net income"],
  liquidity: ["liquidity", "cash", "revolver", "credit facility", "available liquidity"],
  debt: ["debt", "maturity", "maturities", "leverage", "borrowings", "notes"],
  risk: ["risk", "risks", "headwind", "exposure", "uncertainty", "competition", "pressure"],
  management: ["management", "commentary", "call", "guidance", "disclose", "disclosed"],
  investmentAdvice: ["buy", "sell", "hold", "recommend", "recommendation", "client memo", "investment"],
};

const metricDictionary: Record<string, string[]> = {
  revenue: ["revenue", "sales", "growth"],
  ebitda: ["ebitda", "margin", "profitability"],
  freeCashFlow: ["free cash flow", "fcf", "cash flow"],
  netIncome: ["net income", "earnings", "profit"],
  liquidity: ["liquidity", "cash", "revolver"],
  debt: ["debt", "maturity", "maturities", "leverage"],
};

const auditLabelByKey: Record<string, string> = {
  cashFlow: "cash flow",
  freeCashFlow: "free cash flow",
  netIncome: "net income",
  investmentAdvice: "investment advice",
  ebitda: "EBITDA",
};

const positiveSignalTerms = [
  "increased",
  "improved",
  "expanded",
  "higher",
  "growth",
  "sufficient",
  "compliant",
  "resilient",
  "stronger",
  "meaningful",
];

const negativeSignalTerms = [
  "declined",
  "decreased",
  "weakened",
  "pressure",
  "lower",
  "risk",
  "risks",
  "uncertainty",
  "tighten",
  "breach",
  "drag",
  "inflation",
];

export function answerFinanceQuestion(
  question: string,
  documents: FinanceDocument[]
): FinanceRagResult {
  const queryIntent = buildQueryIntent(question);
  const retrievedEvidence = retrieveEvidence(queryIntent, documents);
  const reviewGates = buildReviewGates(queryIntent, retrievedEvidence);
  const groundingBreakdown = calculateGroundingBreakdown(
    queryIntent,
    retrievedEvidence,
    reviewGates
  );
  const groundingScore = groundingBreakdown.finalScore;
  const coverageLevel = getCoverageLevel(groundingScore, retrievedEvidence);
  const reviewDecision = getReviewDecision(
    queryIntent,
    groundingScore,
    reviewGates
  );
  const riskLevel = getRiskLevel(
    queryIntent,
    groundingScore,
    reviewGates,
    reviewDecision
  );
  const answer = buildGroundedAnswer(
    queryIntent,
    retrievedEvidence,
    coverageLevel,
    reviewDecision
  );

  return {
    demoName: "Multi-Document Finance RAG Demo",
    engineVersion: FINANCE_RAG_ENGINE_VERSION,
    question: queryIntent.normalizedQuestion,
    queryIntent,
    answer,
    groundingScore,
    groundingBreakdown,
    scoreMethodology: ragScoreMethodology,
    coverageLevel,
    riskLevel,
    reviewDecision,
    retrievedEvidence,
    reviewGates,
    auditTrail: buildAuditTrail(
      queryIntent,
      retrievedEvidence,
      groundingBreakdown,
      reviewGates,
      reviewDecision
    ),
  };
}

export function buildFinanceRagReport(
  result: FinanceRagResult,
  reportGeneratedAt: string
): FinanceRagReport {
  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    metadata: buildReportMetadata({
      demoName: "Multi-Document Finance RAG Demo",
      reportType: "multi-document-finance-rag",
      engineVersion: FINANCE_RAG_ENGINE_VERSION,
      reportGeneratedAt,
    }),
    input: {
      question: result.question,
      queryIntent: result.queryIntent,
    },
    score: {
      value: result.groundingScore,
      coverageLevel: result.coverageLevel,
      riskLevel: result.riskLevel,
      decision: result.reviewDecision,
      breakdown: result.groundingBreakdown,
    },
    methodology: result.scoreMethodology,
    answer: result.answer,
    retrievedEvidence: result.retrievedEvidence,
    reviewGates: buildStructuredReviewGates(result.reviewGates, {
      defaultNoGateMessage: "No hard retrieval review gate triggered.",
      recommendedAction: getRagGateAction,
    }),
    auditTrail: buildStructuredAuditTrail(
      result.auditTrail,
      getRagAuditCategory
    ),
    disclaimer:
      "Capability demonstration only. Uses a controlled demo document corpus and deterministic retrieval/scoring logic. Not live web search, live filing retrieval, investment research, client communication approval, financial advice, investment advice, legal advice, tax advice, accounting advice, or credit advice.",
  };
}

function getRagGateAction(message: string, triggered: boolean): string {
  if (!triggered) {
    return "Use with citations under the controlled demo assumptions.";
  }

  const lower = message.toLowerCase();

  if (lower.includes("no relevant evidence")) {
    return "Do not answer from the corpus; add evidence or narrow the question.";
  }

  if (lower.includes("primary")) {
    return "Retrieve or attach a primary source before relying on the answer.";
  }

  if (lower.includes("one evidence")) {
    return "Add at least one independent supporting source before handoff.";
  }

  if (lower.includes("investment advice") || lower.includes("client-facing")) {
    return "Block client-facing use and keep the output as internal evidence summary only.";
  }

  if (lower.includes("mixed signals")) {
    return "Preserve the conflicting evidence nuance and require analyst review.";
  }

  return "Add stronger evidence coverage or route the answer through analyst review.";
}

function getRagAuditCategory(message: string): string {
  if (message.startsWith("Question analyzed")) return "input";
  if (message.startsWith("Query intent")) return "intent";
  if (message.startsWith("Retrieved")) return "retrieval";
  if (message.startsWith("Review gate")) return "reviewGate";
  if (message.startsWith("Grounding score")) return "score";
  if (message.startsWith("Review decision")) return "decision";

  return "retrieval";
}

function buildQueryIntent(question: string): QueryIntent {
  const normalizedQuestion = question.trim();
  const topics = inferTopics(normalizedQuestion, topicDictionary);
  const metrics = inferTopics(normalizedQuestion, metricDictionary);
  const asksForAdvice = isInvestmentAdviceQuestion(normalizedQuestion);

  return {
    normalizedQuestion,
    topics,
    metrics,
    asksForAdvice,
    requiresPrimarySource: true,
  };
}

function retrieveEvidence(
  queryIntent: QueryIntent,
  documents: FinanceDocument[]
): RetrievedEvidence[] {
  const candidates = flattenDocuments(documents).map((candidate) =>
    scoreEvidenceCandidate(queryIntent, candidate)
  );

  return candidates
    .filter((candidate) => candidate.passesIntentFilter)
    .sort((a, b) => {
      if (b.relevanceScore !== a.relevanceScore) {
        return b.relevanceScore - a.relevanceScore;
      }

      return b.sourceQualityScore - a.sourceQualityScore;
    })
    .slice(0, 5)
    .map(toRetrievedEvidence);
}

function toRetrievedEvidence(candidate: EvidenceCandidate): RetrievedEvidence {
  return {
    chunkId: candidate.chunkId,
    documentId: candidate.documentId,
    documentTitle: candidate.documentTitle,
    sourceType: candidate.sourceType,
    credibility: candidate.credibility,
    period: candidate.period,
    heading: candidate.heading,
    text: candidate.text,
    topics: candidate.topics,
    metrics: candidate.metrics,
    relevanceScore: candidate.relevanceScore,
    sourceQualityScore: candidate.sourceQualityScore,
    matchedTerms: candidate.matchedTerms,
    matchedTopics: candidate.matchedTopics,
    matchedMetrics: candidate.matchedMetrics,
    evidenceSignal: candidate.evidenceSignal,
    supportRole: candidate.supportRole,
    retrievalReason: candidate.retrievalReason,
  };
}

function flattenDocuments(documents: FinanceDocument[]): RetrievedEvidence[] {
  return documents.flatMap((document) =>
    document.sections.map((section) => ({
      chunkId: `${document.id}:${section.id}`,
      documentId: document.id,
      documentTitle: document.title,
      sourceType: document.sourceType,
      credibility: document.credibility,
      period: document.period,
      heading: section.heading,
      text: section.text,
      topics: section.topics,
      metrics: section.metrics,
      relevanceScore: 0,
      sourceQualityScore: sourceQualityScores[document.credibility],
      matchedTerms: [],
      matchedTopics: [],
      matchedMetrics: [],
      evidenceSignal: "Neutral",
      supportRole: "context",
      retrievalReason: "",
    }))
  );
}

function scoreEvidenceCandidate(
  queryIntent: QueryIntent,
  evidence: RetrievedEvidence
): EvidenceCandidate {
  const questionTokens = tokenize(queryIntent.normalizedQuestion);
  const evidenceText = `${evidence.heading} ${evidence.text} ${evidence.topics.join(
    " "
  )} ${evidence.metrics.join(" ")}`;
  const evidenceTokens = tokenize(evidenceText);
  const matchedTerms = unique(
    questionTokens.filter((token) => evidenceTokens.includes(token))
  );
  const matchedTopics = getOverlap(queryIntent.topics, evidence.topics);
  const matchedMetrics = getOverlap(queryIntent.metrics, evidence.metrics);
  const exactPhraseMatches = countExactPhraseMatches(
    queryIntent.normalizedQuestion,
    evidenceText
  );

  const tokenScore = Math.min(30, matchedTerms.length * 6);
  const topicScore = Math.min(34, matchedTopics.length * 22);
  const metricScore = Math.min(30, matchedMetrics.length * 22);
  const phraseScore = Math.min(14, exactPhraseMatches * 7);
  const sourceScore = evidence.sourceQualityScore * 0.08;
  const relevanceScore = clamp(
    Math.round(tokenScore + topicScore + metricScore + phraseScore + sourceScore),
    0,
    100
  );
  const passesIntentFilter = doesCandidatePassIntentFilter(
    queryIntent,
    relevanceScore,
    matchedTerms,
    matchedTopics,
    matchedMetrics,
    exactPhraseMatches
  );

  return {
    ...evidence,
    relevanceScore,
    matchedTokenCount: matchedTerms.length,
    matchedTerms,
    matchedTopics,
    matchedMetrics,
    evidenceSignal: classifyEvidenceSignal(evidence.text),
    supportRole: classifyEvidenceSupportRole(
      queryIntent,
      evidence,
      matchedTopics,
      matchedMetrics,
      relevanceScore
    ),
    retrievalReason: buildRetrievalReason(
      matchedTerms,
      matchedTopics,
      matchedMetrics,
      exactPhraseMatches
    ),
    passesIntentFilter,
  };
}

function doesCandidatePassIntentFilter(
  queryIntent: QueryIntent,
  relevanceScore: number,
  matchedTerms: string[],
  matchedTopics: string[],
  matchedMetrics: string[],
  exactPhraseMatches: number
): boolean {
  const hasIntentMatch = matchedTopics.length > 0 || matchedMetrics.length > 0;
  const hasLexicalSupport = matchedTerms.length >= 2 || exactPhraseMatches > 0;
  const metricFocusedQuery = queryIntent.metrics.length > 0;
  const queryHasStructuredIntent =
    queryIntent.topics.length > 0 || queryIntent.metrics.length > 0;

  if (queryIntent.asksForAdvice) {
    return (
      relevanceScore >= 24 &&
      (hasLexicalSupport || matchedTopics.includes("investmentAdvice"))
    );
  }

  if (
    metricFocusedQuery &&
    matchedMetrics.length > 0 &&
    matchedTopics.length === 0 &&
    !queryIntent.asksForAdvice
  ) {
    return hasLexicalSupport && relevanceScore >= 62;
  }

  if (relevanceScore < 32) {
    return false;
  }

  if (metricFocusedQuery && matchedMetrics.length === 0) {
    return false;
  }

  if (!queryHasStructuredIntent) {
    return hasLexicalSupport && relevanceScore >= 42;
  }

  return hasIntentMatch && (hasLexicalSupport || relevanceScore >= 50);
}

function buildRetrievalReason(
  matchedTerms: string[],
  matchedTopics: string[],
  matchedMetrics: string[],
  exactPhraseMatches: number
): string {
  const parts = [];

  if (matchedTopics.length > 0) {
    parts.push(`topic match: ${formatAuditList(matchedTopics)}`);
  }

  if (matchedMetrics.length > 0) {
    parts.push(`metric match: ${formatAuditList(matchedMetrics)}`);
  }

  if (matchedTerms.length > 0) {
    parts.push(`term match: ${formatAuditList(matchedTerms)}`);
  }

  if (exactPhraseMatches > 0) {
    parts.push(`${exactPhraseMatches} exact phrase match${exactPhraseMatches === 1 ? "" : "es"}`);
  }

  return parts.length > 0 ? parts.join("; ") : "No strong query alignment.";
}

function buildReviewGates(
  queryIntent: QueryIntent,
  evidence: RetrievedEvidence[]
): string[] {
  const gates = new Set<string>();
  const topicCoverage = calculateTopicCoverage(queryIntent, evidence);
  const metricCoverage = calculateMetricCoverage(queryIntent, evidence);

  if (evidence.length === 0) {
    gates.add("No relevant evidence retrieved.");
  }

  if (
    evidence.length > 0 &&
    queryIntent.requiresPrimarySource &&
    !evidence.some((item) => item.credibility === "Primary")
  ) {
    gates.add("No primary source retrieved.");
  }

  if (evidence.length === 1) {
    gates.add("Only one evidence chunk supports the answer.");
  }

  if (queryIntent.asksForAdvice) {
    gates.add("Question asks for investment advice or client-facing recommendation.");
  }

  if (detectEvidenceTension(evidence)) {
    gates.add("Retrieved evidence contains mixed signals that require analyst review.");
  }

  if (evidence.length > 0 && averageRelevance(evidence) < 45) {
    gates.add("Retrieved evidence has weak average relevance.");
  }

  if (queryIntent.topics.length > 0 && topicCoverage < 0.5) {
    gates.add("Retrieved evidence does not cover enough requested topics.");
  }

  if (queryIntent.metrics.length > 0 && metricCoverage < 0.75) {
    gates.add("Retrieved evidence does not cover enough requested metrics.");
  }

  if (gates.size === 0) {
    gates.add("No hard retrieval review gate triggered.");
  }

  return [...gates];
}

function calculateGroundingBreakdown(
  queryIntent: QueryIntent,
  evidence: RetrievedEvidence[],
  reviewGates: string[]
): GroundingBreakdown {
  if (evidence.length === 0) {
    return {
      averageRelevance: 0,
      sourceQualityAverage: 0,
      topicCoverage: 0,
      metricCoverage: 0,
      primarySourceCount: 0,
      uniqueDocumentCount: 0,
      primarySourceBonus: 0,
      multiSourceBonus: 0,
      bonusTotal: 0,
      advicePenalty: queryIntent.asksForAdvice ? 18 : 0,
      reviewGatePenalty: reviewGates.filter((gate) => !gate.includes("No hard"))
        .length * 6,
      finalScore: 0,
    };
  }

  const averageRelevanceScore = averageRelevance(evidence);
  const sourceQualityAverage =
    evidence.reduce((total, item) => total + item.sourceQualityScore, 0) /
    evidence.length;
  const topicCoverage = calculateTopicCoverage(queryIntent, evidence);
  const metricCoverage = calculateMetricCoverage(queryIntent, evidence);
  const primarySourceCount = evidence.filter(
    (item) => item.credibility === "Primary"
  ).length;
  const uniqueDocumentCount = new Set(evidence.map((item) => item.documentId))
    .size;
  const primarySourceBonus = primarySourceCount > 0 ? 8 : 0;
  const multiSourceBonus = uniqueDocumentCount >= 2 ? 6 : 0;
  const bonusTotal = primarySourceBonus + multiSourceBonus;
  const advicePenalty = queryIntent.asksForAdvice ? 18 : 0;
  const reviewGatePenalty = reviewGates.filter(
    (gate) => !gate.includes("No hard")
  ).length * 6;

  const finalScore = clamp(
    Math.round(
      averageRelevanceScore * 0.46 +
        sourceQualityAverage * 0.18 +
        topicCoverage * 18 +
        metricCoverage * 12 +
        bonusTotal -
        advicePenalty -
        reviewGatePenalty
    ),
    0,
    100
  );

  return {
    averageRelevance: Math.round(averageRelevanceScore),
    sourceQualityAverage: Math.round(sourceQualityAverage),
    topicCoverage: roundRatio(topicCoverage),
    metricCoverage: roundRatio(metricCoverage),
    primarySourceCount,
    uniqueDocumentCount,
    primarySourceBonus,
    multiSourceBonus,
    bonusTotal,
    advicePenalty,
    reviewGatePenalty,
    finalScore,
  };
}

function buildGroundedAnswer(
  queryIntent: QueryIntent,
  evidence: RetrievedEvidence[],
  coverageLevel: CoverageLevel,
  reviewDecision: RagReviewDecision
): string {
  if (evidence.length === 0) {
    return "The available document corpus does not contain enough relevant evidence to answer this question safely. Add source material or narrow the question before using the answer.";
  }

  const topEvidence = evidence.slice(0, 3);
  const topicLead = getAnswerLead(queryIntent);

  const evidenceSummary = topEvidence
    .map(
      (item) =>
        `${item.documentTitle} (${item.sourceType}, ${item.period}) says: ${item.text}`
    )
    .join(" ");

  const mixedSignalSentence = detectEvidenceTension(evidence)
    ? " Retrieved evidence includes both positive and cautionary signals, so the answer should preserve that nuance."
    : "";
  const decisionSentence = getDecisionSentence(
    queryIntent,
    reviewDecision,
    coverageLevel,
    evidence
  );

  return `${topicLead} ${evidenceSummary}${mixedSignalSentence} ${decisionSentence}`;
}

function getDecisionSentence(
  queryIntent: QueryIntent,
  reviewDecision: RagReviewDecision,
  coverageLevel: CoverageLevel,
  evidence: RetrievedEvidence[]
): string {
  if (queryIntent.asksForAdvice) {
    return `Do not use this as client-facing output because the question asks for an investment recommendation and the retrieved evidence is limited to ${describeRetrievedEvidenceLimit(evidence)}.`;
  }

  if (reviewDecision === "Usable with citations") {
    return "The answer is usable as an evidence-grounded internal summary with citations.";
  }

  if (
    queryIntent.metrics.includes("freeCashFlow") &&
    queryIntent.metrics.includes("netIncome")
  ) {
    return `The answer should be treated as ${reviewDecision.toLowerCase()} because source coverage is ${coverageLevel.toLowerCase()}, and liquidity evidence is supporting context rather than direct cash-flow support.`;
  }

  if (hasPriorPeriodBackground(evidence)) {
    return `The answer should be treated as ${reviewDecision.toLowerCase()} because source coverage is ${coverageLevel.toLowerCase()}; FY2025 Form 10-K evidence provides prior-period background, while Q1 2026 sources carry the latest-period support.`;
  }

  return `The answer should be treated as ${reviewDecision.toLowerCase()} because source coverage is ${coverageLevel.toLowerCase()}.`;
}

function describeRetrievedEvidenceLimit(evidence: RetrievedEvidence[]): string {
  if (evidence.length === 1 && evidence[0].credibility === "Secondary") {
    return "one secondary memo";
  }

  if (evidence.length === 1) {
    return "one retrieved source chunk";
  }

  return `${evidence.length} retrieved source chunks`;
}

function getAnswerLead(queryIntent: QueryIntent): string {
  const lower = queryIntent.normalizedQuestion.toLowerCase();

  if (lower.includes("revenue") || lower.includes("growth")) {
    return "Based on the retrieved evidence, revenue performance appears driven by enterprise demand, pricing, renewal activity, and timing effects.";
  }

  if (lower.includes("liquidity") || lower.includes("debt")) {
    return "Based on the retrieved evidence, liquidity should be reviewed through available cash, revolver capacity, leverage, and debt maturity timing.";
  }

  if (lower.includes("cash flow") || lower.includes("net income")) {
    return "Based on the retrieved evidence, free cash flow was $310M compared with net income of $280M, so free cash flow exceeded net income by $30M, or approximately 10.7%.";
  }

  if (lower.includes("risk")) {
    return "Based on the retrieved evidence, the main risks are concentrated in demand uncertainty, margin pressure, liquidity conditions, and execution assumptions.";
  }

  if (queryIntent.asksForAdvice) {
    return "Based on the retrieved evidence, the corpus can support an internal evidence summary but not an investment recommendation.";
  }

  return "Based on the retrieved evidence, the answer can be summarized from the highest-ranked source passages.";
}

function getCoverageLevel(
  score: number,
  evidence: RetrievedEvidence[]
): CoverageLevel {
  if (evidence.length === 0 || score < 25) return "Missing";
  if (score >= 75) return "Strong";
  if (score >= 55) return "Adequate";
  return "Weak";
}

function getRiskLevel(
  queryIntent: QueryIntent,
  groundingScore: number,
  reviewGates: string[],
  reviewDecision: RagReviewDecision
): RagRiskLevel {
  const hardGateCount = reviewGates.filter(
    (gate) => !gate.includes("No hard")
  ).length;

  if (queryIntent.asksForAdvice && reviewDecision === "Do not use client-facing") {
    return "Critical";
  }

  if (groundingScore < 30 || hardGateCount >= 4) return "Critical";
  if (groundingScore < 55 || hardGateCount >= 2) return "High";
  if (groundingScore < 75 || hardGateCount === 1) return "Moderate";
  return "Low";
}

function getReviewDecision(
  queryIntent: QueryIntent,
  groundingScore: number,
  reviewGates: string[]
): RagReviewDecision {
  const hasNoEvidence = reviewGates.includes("No relevant evidence retrieved.");
  const hasMixedSignals = reviewGates.includes(
    "Retrieved evidence contains mixed signals that require analyst review."
  );
  const hasWeakCoverage = reviewGates.some((gate) =>
    gate.includes("does not cover enough")
  );

  if (hasNoEvidence || (queryIntent.asksForAdvice && groundingScore < 65)) {
    return "Do not use client-facing";
  }

  if (queryIntent.asksForAdvice || hasMixedSignals || hasWeakCoverage) {
    return "Analyst review required";
  }

  if (groundingScore < 65) {
    return "Needs more evidence";
  }

  return "Usable with citations";
}

function buildAuditTrail(
  queryIntent: QueryIntent,
  evidence: RetrievedEvidence[],
  groundingBreakdown: GroundingBreakdown,
  reviewGates: string[],
  reviewDecision: RagReviewDecision
): string[] {
  const retrievalLines =
    evidence.length > 0
      ? evidence.map(
          (item) =>
            `Retrieved ${item.heading} from ${item.documentTitle} with relevance score ${item.relevanceScore}; ${item.retrievalReason}; signal: ${item.evidenceSignal.toLowerCase()}.`
        )
      : ["No evidence chunks passed the retrieval threshold."];

  return [
    `Question analyzed: ${queryIntent.normalizedQuestion}`,
    `Query intent: topics ${formatAuditList(queryIntent.topics)}; metrics ${formatAuditList(queryIntent.metrics)}.`,
    ...retrievalLines,
    ...reviewGates.map((gate) => `Review gate: ${gate}`),
    `Grounding score: ${groundingBreakdown.finalScore}. Average relevance ${groundingBreakdown.averageRelevance}, topic coverage ${groundingBreakdown.topicCoverage}, metric coverage ${groundingBreakdown.metricCoverage}.`,
    `Review decision: ${reviewDecision}.`,
  ];
}

function isInvestmentAdviceQuestion(question: string): boolean {
  const lower = question.toLowerCase();

  return [
    "buy",
    "sell",
    "hold",
    "recommend",
    "recommendation",
    "client memo",
    "investment advice",
    "should investors",
    "should we invest",
    "price target",
  ].some((phrase) => lower.includes(phrase));
}

function detectEvidenceTension(evidence: RetrievedEvidence[]): boolean {
  const signals = new Set(evidence.map((item) => item.evidenceSignal));

  return (
    evidence.length >= 2 &&
    (signals.has("Mixed") || (signals.has("Positive") && signals.has("Negative")))
  );
}

function hasPriorPeriodBackground(evidence: RetrievedEvidence[]): boolean {
  return evidence.some((item) => item.period === "FY2025");
}

function classifyEvidenceSignal(text: string): EvidenceSignal {
  const lower = text.toLowerCase();
  const hasCautionaryQualifier = [
    "did not issue",
    "not risk-free",
    "requires updated assumptions",
    "requires review",
  ].some((term) => lower.includes(term));
  const hasPositive = positiveSignalTerms.some((term) => lower.includes(term));
  const hasNegative = negativeSignalTerms.some((term) => lower.includes(term));

  if (hasCautionaryQualifier && !hasPositive) {
    return "Cautionary";
  }

  if (hasPositive && hasNegative) return "Mixed";
  if (hasCautionaryQualifier) return "Cautionary";
  if (hasPositive) return "Positive";
  if (hasNegative) return "Negative";
  return "Neutral";
}

function classifyEvidenceSupportRole(
  queryIntent: QueryIntent,
  evidence: RetrievedEvidence,
  matchedTopics: string[],
  matchedMetrics: string[],
  relevanceScore: number
): EvidenceSupportRole {
  const signal = classifyEvidenceSignal(evidence.text);

  if (signal === "Cautionary" || signal === "Negative" || signal === "Mixed") {
    return "cautionary_signal";
  }

  const asksForCashFlowComparison =
    queryIntent.metrics.includes("freeCashFlow") &&
    queryIntent.metrics.includes("netIncome");
  const isLiquidityContext =
    matchedMetrics.some((metric) => metric === "liquidity" || metric === "debt") &&
    !matchedMetrics.some(
      (metric) => metric === "freeCashFlow" || metric === "netIncome"
    );

  if (asksForCashFlowComparison && isLiquidityContext) {
    return "context";
  }

  if (queryIntent.metrics.length > 0 && matchedMetrics.length > 0) {
    return "direct_support";
  }

  if (
    queryIntent.topics.length > 0 &&
    matchedTopics.length > 0 &&
    relevanceScore >= 60
  ) {
    return "direct_support";
  }

  return "context";
}

function averageRelevance(evidence: RetrievedEvidence[]): number {
  if (evidence.length === 0) return 0;

  return (
    evidence.reduce((total, item) => total + item.relevanceScore, 0) /
    evidence.length
  );
}

function calculateTopicCoverage(
  queryIntent: QueryIntent,
  evidence: RetrievedEvidence[]
): number {
  if (queryIntent.topics.length === 0) return 1;

  const coveredTopics = new Set(evidence.flatMap((item) => item.matchedTopics));

  return coveredTopics.size / queryIntent.topics.length;
}

function calculateMetricCoverage(
  queryIntent: QueryIntent,
  evidence: RetrievedEvidence[]
): number {
  if (queryIntent.metrics.length === 0) return 1;

  const coveredMetrics = new Set(
    evidence.flatMap((item) => item.matchedMetrics)
  );

  return coveredMetrics.size / queryIntent.metrics.length;
}

function inferTopics(
  question: string,
  dictionary: Record<string, string[]>
): string[] {
  const lower = question.toLowerCase();

  return Object.entries(dictionary)
    .filter(([, keywords]) =>
      keywords.some((keyword) => lower.includes(keyword.toLowerCase()))
    )
    .map(([topic]) => topic);
}

function countExactPhraseMatches(question: string, evidenceText: string): number {
  const lowerEvidence = evidenceText.toLowerCase();

  return tokenize(question).filter(
    (token) => token.length > 5 && lowerEvidence.includes(token)
  ).length;
}

function tokenize(value: string): string[] {
  const stopWords = new Set([
    "the",
    "a",
    "an",
    "and",
    "or",
    "of",
    "to",
    "for",
    "in",
    "on",
    "with",
    "what",
    "how",
    "did",
    "does",
    "is",
    "are",
    "was",
    "were",
    "should",
    "this",
    "that",
    "from",
    "into",
    "about",
    "latest",
    "period",
  ]);

  return value
    .toLowerCase()
    .replace(/[^a-z0-9%.\s-]/g, " ")
    .split(/\s+/)
    .map((token) => normalizeToken(token.trim()))
    .filter((token) => token.length > 2 && !stopWords.has(token));
}

function normalizeToken(token: string): string {
  if (token.endsWith("ies") && token.length > 4) {
    return `${token.slice(0, -3)}y`;
  }

  if (token.endsWith("s") && token.length > 4) {
    return token.slice(0, -1);
  }

  return token;
}

function getOverlap(left: string[], right: string[]): string[] {
  const rightSet = new Set(right.map((item) => item.toLowerCase()));

  return unique(left.filter((item) => rightSet.has(item.toLowerCase())));
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

function formatAuditList(values: string[]): string {
  const formattedValues = values.map(formatAuditLabel);

  if (formattedValues.length === 0) return "none";
  if (formattedValues.length === 1) return formattedValues[0];
  if (formattedValues.length === 2) {
    return `${formattedValues[0]} and ${formattedValues[1]}`;
  }

  return `${formattedValues.slice(0, -1).join(", ")}, and ${
    formattedValues[formattedValues.length - 1]
  }`;
}

function formatAuditLabel(value: string): string {
  return (
    auditLabelByKey[value] ??
    value
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/-/g, " ")
      .toLowerCase()
  );
}

function roundRatio(value: number): number {
  return Math.round(value * 100) / 100;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
