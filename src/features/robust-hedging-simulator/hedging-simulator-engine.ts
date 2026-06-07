import {
  REPORT_SCHEMA_VERSION,
  buildReportMetadata,
  buildStructuredAuditTrail,
  buildStructuredReviewGates,
  type ReportMetadata,
  type StructuredAuditTrailEntry,
  type StructuredReviewGate,
} from "../../lib/report-schema";

export const HEDGING_SIMULATOR_ENGINE_VERSION =
  "robust-hedging-simulator-v1.1.0";

export type HedgeStrategy =
  | "Unhedged"
  | "Forward Hedge"
  | "Put Option"
  | "Protective Collar"
  | "Dynamic Futures Hedge";

export type HedgeRiskLevel = "Low" | "Moderate" | "High" | "Critical";

export type HedgeScoreBand = {
  level: HedgeRiskLevel;
  range: string;
  description: string;
};

export type HedgeRiskScoreBreakdown = {
  downsideResidual: number;
  stressPenalty: number;
  costPenalty: number;
  overHedgePenalty: number;
  finalScore: number;
};

export type HedgeScoreMethodology = {
  formula: string;
  thresholds: HedgeScoreBand[];
  scoreInputs: string[];
  roundingRule: string;
  decisionRule: string;
  scoreDirection: "higher_is_riskier";
  strategyScoreDirection: "higher_is_better_for_strategy_ranking";
};

export type HedgeApprovalDecision =
  | "No hard hedge gate under demo rules"
  | "Needs simulated treasury review"
  | "Reject selected hedge under simulated thresholds";

export type HedgeDecisionOverride = {
  hardGateOverride: boolean;
  overrideLevel: HedgeRiskLevel | null;
  overrideReason: string | null;
  decisionBasis: string;
};

export type HedgeInput = {
  portfolioValue: number;
  marketMovePct: number;
  hedgeRatioPct: number;
  volatilityShockPct: number;
  transactionCostBps: number;
  liquidityPenaltyBps: number;
  correlationStressPct: number;
  optionPremiumPct: number;
  downsideStrikePct: number;
  collarCapPct: number;
};

export type HedgeStrategyResult = {
  strategy: HedgeStrategy;
  unhedgedPnl: number;
  hedgedPnl: number;
  hedgeCost: number;
  protectionValue: number;
  residualExposurePct: number;
  hedgeEffectivenessPct: number;
  upsideParticipationPct: number;
  breakEvenMovePct: number;
  score: number;
  explanation: string;
};

export type HedgeChartPoint = {
  marketMovePct: number;
  unhedgedPnl: number;
  hedgedPnl: number;
};

export type HedgingSimulationResult = {
  demoName: "Robust Hedging Simulator";
  engineVersion: typeof HEDGING_SIMULATOR_ENGINE_VERSION;
  selectedStrategy: HedgeStrategy;
  highestRankedStrategy: HedgeStrategy | null;
  rankingStatus: string;
  input: HedgeInput;
  riskScore: number;
  riskScoreBreakdown: HedgeRiskScoreBreakdown;
  scoreMethodology: HedgeScoreMethodology;
  riskLevel: HedgeRiskLevel;
  approvalDecision: HedgeApprovalDecision;
  decisionOverride: HedgeDecisionOverride;
  summary: string;
  selectedResult: HedgeStrategyResult;
  comparison: HedgeStrategyResult[];
  reviewGates: string[];
  chartSeries: HedgeChartPoint[];
  auditTrail: string[];
};

export type HedgingSimulationReport = {
  schemaVersion: typeof REPORT_SCHEMA_VERSION;
  metadata: ReportMetadata;
  input: HedgeInput;
  score: {
    value: number;
    level: HedgeRiskLevel;
    decision: HedgeApprovalDecision;
    hardGateOverride: boolean;
    overrideLevel: HedgeRiskLevel | null;
    overrideReason: string | null;
    decisionBasis: string;
    breakdown: HedgeRiskScoreBreakdown;
  };
  methodology: HedgeScoreMethodology;
  strategy: {
    selected: HedgeStrategy;
    highestRanked: HedgeStrategy | null;
    rankingStatus: string;
    selectedResult: HedgeStrategyResult;
    comparison: HedgeStrategyResult[];
  };
  reviewGates: StructuredReviewGate[];
  auditTrail: StructuredAuditTrailEntry[];
  disclaimer: string;
};

export const hedgeStrategies: HedgeStrategy[] = [
  "Unhedged",
  "Forward Hedge",
  "Put Option",
  "Protective Collar",
  "Dynamic Futures Hedge",
];

export const defaultHedgeInput: HedgeInput = {
  portfolioValue: 50,
  marketMovePct: -14,
  hedgeRatioPct: 70,
  volatilityShockPct: 30,
  transactionCostBps: 14,
  liquidityPenaltyBps: 10,
  correlationStressPct: 12,
  optionPremiumPct: 2.4,
  downsideStrikePct: 8,
  collarCapPct: 12,
};

export const hedgeScoreMethodology: HedgeScoreMethodology = {
  formula:
    "Hedge risk score = downside residual x 0.55 + stress penalty + cost penalty + over-hedge penalty.",
  thresholds: [
    {
      level: "Low",
      range: "0-27",
      description: "No hard hedge gate under demo rules.",
    },
    {
      level: "Moderate",
      range: "28-51",
      description: "Review hedge assumptions and selected strategy fit.",
    },
    {
      level: "High",
      range: "52-74",
      description: "Simulated treasury review is needed.",
    },
    {
      level: "Critical",
      range: "75-100",
      description: "Reject selected hedge under simulated thresholds.",
    },
  ],
  scoreInputs: [
    "Residual downside exposure",
    "Volatility, correlation, liquidity, and transaction-cost stress",
    "Hedge cost as a share of portfolio value",
    "Over-hedge penalty",
  ],
  roundingRule:
    "Final score is rounded to the nearest whole number before threshold classification.",
  decisionRule:
    "Hard review gates may override the score band decision when material downside exposure remains unhedged or selected hedge controls fail under stress.",
  scoreDirection: "higher_is_riskier",
  strategyScoreDirection: "higher_is_better_for_strategy_ranking",
};

export function simulateHedgingStrategy(
  selectedStrategy: HedgeStrategy,
  input: HedgeInput
): HedgingSimulationResult {
  const sanitizedInput = sanitizeInput(input);
  const rawComparison = hedgeStrategies.map((strategy) =>
    calculateStrategyResult(strategy, sanitizedInput)
  );
  const isRankingSuppressed = sanitizedInput.hedgeRatioPct === 0;
  const comparison = isRankingSuppressed
    ? rawComparison.map((item) => ({ ...item, score: 0 }))
    : rawComparison;

  const selectedResult =
    comparison.find((item) => item.strategy === selectedStrategy) ??
    comparison[0];

  const highestRankedStrategy = isRankingSuppressed
    ? null
    : [...comparison].sort((a, b) => b.score - a.score)[0].strategy;
  const rankingStatus = isRankingSuppressed
    ? "No active hedge ratio; strategy ranking suppressed."
    : "Strategy score ranks simulated hedge attractiveness under the selected scenario.";
  const orderedComparison = orderComparisonBySelected(
    comparison,
    selectedResult.strategy
  );

  const reviewGates = buildReviewGates(sanitizedInput, selectedResult);
  const riskScoreBreakdown = calculateHedgeRiskScoreBreakdown(
    sanitizedInput,
    selectedResult
  );
  const riskScore = riskScoreBreakdown.finalScore;
  const riskLevel = getRiskLevel(riskScore);
  const approvalDecision = getApprovalDecision(riskScore, reviewGates);
  const decisionOverride = getDecisionOverride(riskLevel, reviewGates);
  const chartSeries = buildChartSeries(selectedStrategy, sanitizedInput);

  return {
    demoName: "Robust Hedging Simulator",
    engineVersion: HEDGING_SIMULATOR_ENGINE_VERSION,
    selectedStrategy,
    highestRankedStrategy,
    rankingStatus,
    input: sanitizedInput,
    riskScore,
    riskScoreBreakdown,
    scoreMethodology: hedgeScoreMethodology,
    riskLevel,
    approvalDecision,
    decisionOverride,
    summary: buildSummary(
      selectedStrategy,
      highestRankedStrategy,
      riskLevel,
      rankingStatus
    ),
    selectedResult,
    comparison: orderedComparison,
    reviewGates,
    chartSeries,
    auditTrail: buildAuditTrail(
      selectedStrategy,
      highestRankedStrategy,
      rankingStatus,
      sanitizedInput,
      selectedResult,
      reviewGates,
      riskScore
    ),
  };
}

function orderComparisonBySelected(
  comparison: HedgeStrategyResult[],
  selectedStrategy: HedgeStrategy
): HedgeStrategyResult[] {
  const selected = comparison.find((item) => item.strategy === selectedStrategy);

  if (!selected) {
    return comparison;
  }

  return [
    selected,
    ...comparison.filter((item) => item.strategy !== selectedStrategy),
  ];
}

export function buildHedgingSimulationReport(
  result: HedgingSimulationResult,
  reportGeneratedAt: string
): HedgingSimulationReport {
  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    metadata: buildReportMetadata({
      demoName: "Robust Hedging Simulator",
      reportType: "robust-hedging-simulator",
      engineVersion: HEDGING_SIMULATOR_ENGINE_VERSION,
      reportGeneratedAt,
    }),
    input: result.input,
    score: {
      value: result.riskScore,
      level: result.riskLevel,
      decision: result.approvalDecision,
      hardGateOverride: result.decisionOverride.hardGateOverride,
      overrideLevel: result.decisionOverride.overrideLevel,
      overrideReason: result.decisionOverride.overrideReason,
      decisionBasis: result.decisionOverride.decisionBasis,
      breakdown: result.riskScoreBreakdown,
    },
    methodology: result.scoreMethodology,
    strategy: {
      selected: result.selectedStrategy,
      highestRanked: result.highestRankedStrategy,
      rankingStatus: result.rankingStatus,
      selectedResult: result.selectedResult,
      comparison: result.comparison,
    },
    reviewGates: buildStructuredReviewGates(result.reviewGates, {
      defaultNoGateMessage: "No hard hedge review gate triggered.",
      recommendedAction: getHedgeGateAction,
    }),
    auditTrail: buildStructuredAuditTrail(
      result.auditTrail,
      getHedgeAuditCategory
    ),
    disclaimer:
      "Capability demonstration only. Uses simulated hedging assumptions and deterministic scoring. Not financial advice, investment advice, hedging advice, trading advice, risk-management advice, legal advice, tax advice, accounting advice, credit advice, or business-use approval.",
  };
}

function getHedgeGateAction(message: string, triggered: boolean): string {
  if (!triggered) {
    return "Continue monitoring; no simulated hedge review gate is active.";
  }

  const lower = message.toLowerCase();

  if (lower.includes("correlation")) {
    return "Stress-test hedge reliability under correlation breakdown assumptions.";
  }

  if (lower.includes("liquidity")) {
    return "Review execution capacity, liquidity cost, and trade sizing before use.";
  }

  if (lower.includes("volatility")) {
    return "Compare convex protection alternatives under the volatility shock.";
  }

  if (lower.includes("over-hedging")) {
    return "Reduce hedge ratio or document why reverse exposure is acceptable under simulated treasury review.";
  }

  if (lower.includes("unhedged") || lower.includes("weak")) {
    return "Select stronger downside protection or document why residual exposure is acceptable.";
  }

  return "Route the selected hedge design through simulated treasury review.";
}

function getHedgeAuditCategory(message: string): string {
  if (
    message.startsWith("Selected strategy") ||
    message.startsWith("Highest-ranked")
  ) {
    return "strategy";
  }

  if (message.startsWith("Review gate")) return "reviewGate";
  if (message.startsWith("Final hedge risk score")) return "score";

  return "input";
}

function calculateStrategyResult(
  strategy: HedgeStrategy,
  input: HedgeInput
): HedgeStrategyResult {
  const hedgeRatio = input.hedgeRatioPct / 100;
  const marketMove = input.marketMovePct / 100;
  const unhedgedPnl = input.portfolioValue * marketMove;
  const baseCost =
    input.portfolioValue *
    hedgeRatio *
    ((input.transactionCostBps + input.liquidityPenaltyBps) / 10000);

  const correlationReliability = clamp(
    1 - (input.correlationStressPct / 100) * 0.65,
    0.25,
    1
  );

  const optionPremium =
    input.portfolioValue *
    hedgeRatio *
    (input.optionPremiumPct / 100) *
    (1 + input.volatilityShockPct / 175);

  const downsideMove = Math.max(
    0,
    Math.abs(input.marketMovePct) - input.downsideStrikePct
  );

  let hedgedPnl = unhedgedPnl;
  let hedgeCost = 0;
  let protectionValue = 0;
  let explanation = "No hedge is applied, so the portfolio absorbs the full market move.";

  if (strategy === "Forward Hedge") {
    const hedgeOffset = -unhedgedPnl * hedgeRatio * correlationReliability;

    hedgeCost = baseCost;
    hedgedPnl = unhedgedPnl + hedgeOffset - hedgeCost;
    protectionValue = Math.max(0, hedgedPnl - unhedgedPnl);
    explanation =
      "Forward hedge offsets directional exposure but limits upside when markets move favorably.";
  }

  if (strategy === "Put Option") {
    const optionPayoff =
      input.portfolioValue *
      hedgeRatio *
      (downsideMove / 100) *
      correlationReliability;

    hedgeCost = baseCost + optionPremium;
    hedgedPnl = unhedgedPnl + optionPayoff - hedgeCost;
    protectionValue = Math.max(0, optionPayoff - hedgeCost);
    explanation =
      "Put option preserves upside while creating downside protection, but premium cost rises under volatility stress.";
  }

  if (strategy === "Protective Collar") {
    const optionPayoff =
      input.portfolioValue *
      hedgeRatio *
      (downsideMove / 100) *
      correlationReliability;

    const upsideGiveUp =
      input.marketMovePct > input.collarCapPct
        ? input.portfolioValue *
          hedgeRatio *
          ((input.marketMovePct - input.collarCapPct) / 100) *
          correlationReliability
        : 0;

    hedgeCost = baseCost + optionPremium * 0.42;
    hedgedPnl = unhedgedPnl + optionPayoff - upsideGiveUp - hedgeCost;
    protectionValue = Math.max(0, optionPayoff - hedgeCost);
    explanation =
      "Protective collar reduces option premium but gives up some upside above the cap.";
  }

  if (strategy === "Dynamic Futures Hedge") {
    const dynamicReliability =
      input.marketMovePct < 0 ? correlationReliability * 0.88 : correlationReliability * 0.62;

    const hedgeOffset = -unhedgedPnl * hedgeRatio * dynamicReliability;
    const rebalancingCost =
      baseCost * 2.3 +
      input.portfolioValue *
        hedgeRatio *
        (input.volatilityShockPct / 100) *
        0.006;

    hedgeCost = rebalancingCost;
    hedgedPnl = unhedgedPnl + hedgeOffset - hedgeCost;
    protectionValue = Math.max(0, hedgedPnl - unhedgedPnl);
    explanation =
      "Dynamic hedge adapts to market movement, but rebalancing costs rise during stress.";
  }

  const hedgeEffectivenessPct = calculateHedgeEffectiveness(
    unhedgedPnl,
    hedgedPnl
  );

  const residualExposurePct =
    unhedgedPnl < 0
      ? clamp((Math.abs(hedgedPnl) / Math.abs(unhedgedPnl)) * 100, 0, 160)
      : clamp((Math.abs(input.portfolioValue - hedgedPnl) / input.portfolioValue) * 100, 0, 160);

  const upsideParticipationPct =
    input.marketMovePct > 0 && unhedgedPnl !== 0
      ? clamp((hedgedPnl / unhedgedPnl) * 100, 0, 160)
      : strategy === "Put Option"
        ? 92
        : strategy === "Protective Collar"
          ? 68
          : strategy === "Forward Hedge"
            ? 35
            : strategy === "Dynamic Futures Hedge"
              ? 58
              : 100;

  const breakEvenMovePct =
    input.portfolioValue * hedgeRatio === 0
      ? 0
      : roundToOneDecimal((hedgeCost / (input.portfolioValue * hedgeRatio)) * 100);

  const score = scoreStrategy({
    hedgedPnl,
    hedgeCost,
    hedgeEffectivenessPct,
    upsideParticipationPct,
    residualExposurePct,
    input,
    strategy,
  });

  return {
    strategy,
    unhedgedPnl: roundToTwoDecimals(unhedgedPnl),
    hedgedPnl: roundToTwoDecimals(hedgedPnl),
    hedgeCost: roundToTwoDecimals(hedgeCost),
    protectionValue: roundToTwoDecimals(protectionValue),
    residualExposurePct: roundToOneDecimal(residualExposurePct),
    hedgeEffectivenessPct: roundToOneDecimal(hedgeEffectivenessPct),
    upsideParticipationPct: roundToOneDecimal(upsideParticipationPct),
    breakEvenMovePct,
    score: roundToOneDecimal(score),
    explanation,
  };
}

function calculateHedgeEffectiveness(
  unhedgedPnl: number,
  hedgedPnl: number
): number {
  if (unhedgedPnl >= 0) return 0;

  const lossReduction = Math.abs(unhedgedPnl) - Math.abs(Math.min(hedgedPnl, 0));

  return clamp((lossReduction / Math.abs(unhedgedPnl)) * 100, 0, 130);
}

function scoreStrategy({
  hedgedPnl,
  hedgeCost,
  hedgeEffectivenessPct,
  upsideParticipationPct,
  residualExposurePct,
  input,
  strategy,
}: {
  hedgedPnl: number;
  hedgeCost: number;
  hedgeEffectivenessPct: number;
  upsideParticipationPct: number;
  residualExposurePct: number;
  input: HedgeInput;
  strategy: HedgeStrategy;
}): number {
  const downsideWeight = input.marketMovePct < 0 ? 0.62 : 0.28;
  const upsideWeight = input.marketMovePct > 0 ? 0.45 : 0.18;
  const costPenalty = (hedgeCost / input.portfolioValue) * 100 * 5.5;
  const residualPenalty = residualExposurePct * 0.14;
  const stressPenalty =
    input.correlationStressPct * 0.1 +
    input.liquidityPenaltyBps * 0.035 +
    input.volatilityShockPct * 0.04;

  const strategyBonus =
    strategy === "Put Option" && input.volatilityShockPct > 40
      ? 4
      : strategy === "Protective Collar" && input.optionPremiumPct > 3
        ? 3
        : strategy === "Forward Hedge" && input.marketMovePct < -8
          ? 2
          : 0;

  return clamp(
    hedgeEffectivenessPct * downsideWeight +
      upsideParticipationPct * upsideWeight +
      Math.max(hedgedPnl, -input.portfolioValue) * 0.25 +
      strategyBonus -
      costPenalty -
      residualPenalty -
      stressPenalty,
    0,
    100
  );
}

function buildReviewGates(
  input: HedgeInput,
  result: HedgeStrategyResult
): string[] {
  const gates = new Set<string>();

  if (input.hedgeRatioPct > 100) {
    gates.add("Over-hedging may create reverse exposure.");
  }

  if (input.correlationStressPct >= 35) {
    gates.add("Correlation stress may reduce hedge reliability.");
  }

  if (input.liquidityPenaltyBps >= 40) {
    gates.add("Liquidity penalty is elevated and may impair execution.");
  }

  if (input.volatilityShockPct >= 55 && result.strategy !== "Put Option") {
    gates.add("Volatility shock is high; convex downside protection should be reviewed.");
  }

  if (input.marketMovePct < -12 && result.hedgeEffectivenessPct < 45) {
    gates.add("Downside hedge effectiveness is weak under the selected stress.");
  }

  if ((result.hedgeCost / input.portfolioValue) * 100 >= 4) {
    gates.add("Cost of protection exceeds 4% of portfolio value.");
  }

  if (result.strategy === "Unhedged" && input.marketMovePct < -8) {
    gates.add("Material downside exposure remains unhedged.");
  }

  if (gates.size === 0) {
    gates.add("No hard hedge review gate triggered.");
  }

  return [...gates];
}

function calculateHedgeRiskScoreBreakdown(
  input: HedgeInput,
  result: HedgeStrategyResult
): HedgeRiskScoreBreakdown {
  const downsideResidual =
    input.marketMovePct < 0 ? 100 - result.hedgeEffectivenessPct : 20;

  const stressPenalty =
    input.volatilityShockPct * 0.18 +
    input.correlationStressPct * 0.32 +
    input.liquidityPenaltyBps * 0.18 +
    input.transactionCostBps * 0.07;

  const costPenalty = (result.hedgeCost / input.portfolioValue) * 100 * 4.5;
  const overHedgePenalty = input.hedgeRatioPct > 100 ? 12 : 0;
  const finalScore = clamp(
    Math.round(
      downsideResidual * 0.55 +
        stressPenalty +
        costPenalty +
        overHedgePenalty
    ),
    0,
    100
  );

  return {
    downsideResidual: roundToOneDecimal(downsideResidual),
    stressPenalty: roundToOneDecimal(stressPenalty),
    costPenalty: roundToOneDecimal(costPenalty),
    overHedgePenalty,
    finalScore,
  };
}

function getRiskLevel(score: number): HedgeRiskLevel {
  if (score >= 75) return "Critical";
  if (score >= 52) return "High";
  if (score >= 28) return "Moderate";
  return "Low";
}

function getApprovalDecision(
  riskScore: number,
  reviewGates: string[]
): HedgeApprovalDecision {
  const hasHardGate = reviewGates.some(
    (gate) =>
      !gate.includes("No hard") &&
      (gate.includes("exceeds") ||
        gate.includes("Over-hedging") ||
        gate.includes("weak") ||
        gate.includes("unhedged") ||
        gate.includes("reliability"))
  );

  if (riskScore >= 75 || hasHardGate) {
    return "Reject selected hedge under simulated thresholds";
  }

  if (riskScore >= 35 || reviewGates.some((gate) => !gate.includes("No hard"))) {
    return "Needs simulated treasury review";
  }

  return "No hard hedge gate under demo rules";
}

function getDecisionOverride(
  riskLevel: HedgeRiskLevel,
  reviewGates: string[]
): HedgeDecisionOverride {
  const overrideReason = getHardGateOverrideReason(reviewGates);
  const hardGateOverride = riskLevel !== "Critical" && overrideReason !== null;

  return {
    hardGateOverride,
    overrideLevel: hardGateOverride ? "Critical" : null,
    overrideReason: hardGateOverride ? overrideReason : null,
    decisionBasis: hardGateOverride
      ? `Hard gate override: ${lowercaseFirstLetter(overrideReason)}`
      : "Score band decision under simulated thresholds.",
  };
}

function getHardGateOverrideReason(reviewGates: string[]): string | null {
  if (
    reviewGates.includes("Material downside exposure remains unhedged.")
  ) {
    return "Material downside exposure remains unhedged.";
  }

  if (
    reviewGates.includes(
      "Downside hedge effectiveness is weak under the selected stress."
    )
  ) {
    return "Downside hedge effectiveness is weak under the selected stress.";
  }

  if (
    reviewGates.includes("Over-hedging may create reverse exposure.")
  ) {
    return "Over-hedging may create reverse exposure.";
  }

  if (
    reviewGates.includes("Correlation stress may reduce hedge reliability.")
  ) {
    return "Correlation stress may reduce hedge reliability.";
  }

  if (
    reviewGates.includes("Cost of protection exceeds 4% of portfolio value.")
  ) {
    return "Cost of protection exceeds 4% of portfolio value.";
  }

  return null;
}

function lowercaseFirstLetter(message: string): string {
  return message.charAt(0).toLowerCase() + message.slice(1);
}

function buildSummary(
  selectedStrategy: HedgeStrategy,
  highestRankedStrategy: HedgeStrategy | null,
  riskLevel: HedgeRiskLevel,
  rankingStatus: string
): string {
  if (!highestRankedStrategy) {
    return `${selectedStrategy} leaves the scenario without an active hedge ranking. ${rankingStatus}`;
  }

  if (riskLevel === "Critical" || riskLevel === "High") {
    return `${selectedStrategy} has elevated residual risk under the selected stress. ${highestRankedStrategy} currently ranks higher under the scoring engine.`;
  }

  if (selectedStrategy === highestRankedStrategy) {
    return `${selectedStrategy} is the highest-ranked strategy under the current assumptions.`;
  }

  return `${selectedStrategy} is usable under the current assumptions, but ${highestRankedStrategy} has the stronger risk-adjusted score.`;
}

function buildChartSeries(
  strategy: HedgeStrategy,
  input: HedgeInput
): HedgeChartPoint[] {
  const moves = [-35, -25, -15, -8, 0, 8, 15, 25, 35];

  return moves.map((marketMovePct) => {
    const scenarioInput = {
      ...input,
      marketMovePct,
    };

    const unhedged = calculateStrategyResult("Unhedged", scenarioInput);
    const hedged = calculateStrategyResult(strategy, scenarioInput);

    return {
      marketMovePct,
      unhedgedPnl: unhedged.hedgedPnl,
      hedgedPnl: hedged.hedgedPnl,
    };
  });
}

function buildAuditTrail(
  selectedStrategy: HedgeStrategy,
  highestRankedStrategy: HedgeStrategy | null,
  rankingStatus: string,
  input: HedgeInput,
  result: HedgeStrategyResult,
  reviewGates: string[],
  riskScore: number
): string[] {
  return [
    `Selected strategy: ${selectedStrategy}.`,
    highestRankedStrategy
      ? `Highest-ranked strategy: ${highestRankedStrategy}.`
      : `Highest-ranked strategy: not applicable. ${rankingStatus}`,
    `Portfolio value: $${input.portfolioValue}M with market move ${input.marketMovePct}%.`,
    `Hedge ratio: ${input.hedgeRatioPct}%, volatility shock: ${input.volatilityShockPct}%, correlation stress: ${input.correlationStressPct}%.`,
    `${selectedStrategy} hedged P&L: $${result.hedgedPnl}M versus unhedged P&L: $${result.unhedgedPnl}M.`,
    `Hedge effectiveness: ${result.hedgeEffectivenessPct}%, hedge cost: $${result.hedgeCost}M.`,
    ...reviewGates.map((gate) => `Review gate: ${gate}`),
    `Final hedge risk score: ${riskScore}.`,
  ];
}

function sanitizeInput(input: HedgeInput): HedgeInput {
  return {
    portfolioValue: roundToOneDecimal(clamp(input.portfolioValue, 1, 1000)),
    marketMovePct: roundToOneDecimal(clamp(input.marketMovePct, -50, 50)),
    hedgeRatioPct: roundToOneDecimal(clamp(input.hedgeRatioPct, 0, 125)),
    volatilityShockPct: roundToOneDecimal(clamp(input.volatilityShockPct, 0, 100)),
    transactionCostBps: roundToOneDecimal(clamp(input.transactionCostBps, 0, 120)),
    liquidityPenaltyBps: roundToOneDecimal(clamp(input.liquidityPenaltyBps, 0, 160)),
    correlationStressPct: roundToOneDecimal(clamp(input.correlationStressPct, 0, 80)),
    optionPremiumPct: roundToOneDecimal(clamp(input.optionPremiumPct, 0, 12)),
    downsideStrikePct: roundToOneDecimal(clamp(input.downsideStrikePct, 0, 30)),
    collarCapPct: roundToOneDecimal(clamp(input.collarCapPct, 3, 40)),
  };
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
