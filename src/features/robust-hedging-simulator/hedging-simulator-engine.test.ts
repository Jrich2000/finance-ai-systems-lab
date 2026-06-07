import { describe, expect, it } from "vitest";
import {
  buildHedgingSimulationReport,
  defaultHedgeInput,
  simulateHedgingStrategy,
} from "./hedging-simulator-engine";
import { hedgingPresets } from "./hedging-presets";

describe("simulateHedgingStrategy", () => {
  it("calculates unhedged downside loss", () => {
    const result = simulateHedgingStrategy("Unhedged", {
      ...defaultHedgeInput,
      marketMovePct: -20,
      hedgeRatioPct: 0,
    });

    expect(result.selectedResult.hedgedPnl).toBe(-10);
    expect(result.selectedResult.hedgeCost).toBe(0);
    expect(result.reviewGates).toContain("Material downside exposure remains unhedged.");
  });

  it("forward hedge reduces downside loss", () => {
    const unhedged = simulateHedgingStrategy("Unhedged", {
      ...defaultHedgeInput,
      marketMovePct: -20,
      hedgeRatioPct: 0,
    });

    const hedged = simulateHedgingStrategy("Forward Hedge", {
      ...defaultHedgeInput,
      marketMovePct: -20,
      hedgeRatioPct: 80,
    });

    expect(hedged.selectedResult.hedgedPnl).toBeGreaterThan(
      unhedged.selectedResult.hedgedPnl
    );
    expect(hedged.selectedResult.hedgeEffectivenessPct).toBeGreaterThan(0);
  });

  it("put option includes premium cost", () => {
    const result = simulateHedgingStrategy("Put Option", {
      ...defaultHedgeInput,
      marketMovePct: -25,
      hedgeRatioPct: 80,
      optionPremiumPct: 4,
    });

    expect(result.selectedResult.hedgeCost).toBeGreaterThan(0);
    expect(result.selectedResult.protectionValue).toBeGreaterThanOrEqual(0);
  });

  it("flags correlation stress as a review gate", () => {
    const result = simulateHedgingStrategy("Forward Hedge", {
      ...defaultHedgeInput,
      correlationStressPct: 50,
    });

    expect(result.reviewGates).toContain(
      "Correlation stress may reduce hedge reliability."
    );
  });

  it("places the selected hedge first in the comparison list", () => {
    const result = simulateHedgingStrategy("Dynamic Futures Hedge", {
      ...defaultHedgeInput,
      marketMovePct: -16,
    });

    expect(result.selectedStrategy).toBe("Dynamic Futures Hedge");
    expect(result.comparison[0].strategy).toBe("Dynamic Futures Hedge");
  });

  it("builds an audit-friendly structured report", () => {
    const result = simulateHedgingStrategy("Protective Collar", {
      ...defaultHedgeInput,
      marketMovePct: -18,
    });

    const reportGeneratedAt = "2026-06-02T00:00:00.000Z";
    const report = buildHedgingSimulationReport(result, reportGeneratedAt);

    expect(report.schemaVersion).toBe("finance-ai-systems-lab-report-v1.0.0");
    expect(report.metadata.createdBy).toBe("Jakob Rich");
    expect(report.metadata.demoName).toBe("Robust Hedging Simulator");
    expect(report.metadata.engineVersion).toBe("robust-hedging-simulator-v1.1.0");
    expect(report.metadata.reportGeneratedAt).toBe(reportGeneratedAt);
    expect(report.score.breakdown.finalScore).toBe(report.score.value);
    expect(report.methodology.formula).toContain("Hedge risk score");
    expect(report.methodology.roundingRule).toContain("rounded");
    expect(report.methodology.decisionRule).toContain("Hard review gates");
    expect(report.methodology.scoreDirection).toBe("higher_is_riskier");
    expect(report.methodology.strategyScoreDirection).toBe(
      "higher_is_better_for_strategy_ranking"
    );
    expect(report.strategy.selected).toBe("Protective Collar");
    expect(report.strategy.highestRanked).toBe(result.highestRankedStrategy);
    expect(report.reviewGates[0]).toHaveProperty("recommendedAction");
    expect(report.auditTrail.length).toBeGreaterThan(0);
  });

  it("keeps the five demo presets aligned with the reviewed score outcomes", () => {
    const expectedOutcomes = [
      {
        id: "base-forward",
        score: 30,
        level: "Moderate",
        highestRanked: "Forward Hedge",
      },
      {
        id: "volatility-spike-put",
        score: 91,
        level: "Critical",
        highestRanked: "Forward Hedge",
      },
      {
        id: "liquidity-freeze",
        score: 75,
        level: "Critical",
        highestRanked: "Forward Hedge",
      },
      {
        id: "correlation-breakdown",
        score: 82,
        level: "Critical",
        highestRanked: "Forward Hedge",
      },
      {
        id: "unhedged-downside",
        score: 64,
        level: "High",
        highestRanked: null,
      },
    ];

    expectedOutcomes.forEach((expected) => {
      const preset = hedgingPresets.find((item) => item.id === expected.id);

      expect(preset).toBeDefined();

      if (!preset) return;

      const result = simulateHedgingStrategy(preset.strategy, preset.input);

      expect(result.riskScore).toBe(expected.score);
      expect(result.riskLevel).toBe(expected.level);
      expect(result.highestRankedStrategy).toBe(expected.highestRanked);
    });
  });

  it("suppresses strategy ranking when no hedge ratio is active", () => {
    const result = simulateHedgingStrategy("Unhedged", {
      ...defaultHedgeInput,
      marketMovePct: -20,
      hedgeRatioPct: 0,
    });

    const report = buildHedgingSimulationReport(
      result,
      "2026-06-02T00:00:00.000Z"
    );

    expect(result.highestRankedStrategy).toBeNull();
    expect(result.rankingStatus).toContain("strategy ranking suppressed");
    expect(result.riskLevel).toBe("High");
    expect(result.approvalDecision).toBe(
      "Reject selected hedge under simulated thresholds"
    );
    expect(report.score.hardGateOverride).toBe(true);
    expect(report.score.overrideLevel).toBe("Critical");
    expect(report.score.overrideReason).toBe(
      "Material downside exposure remains unhedged."
    );
    expect(report.score.decisionBasis).toBe(
      "Hard gate override: material downside exposure remains unhedged."
    );
    expect(report.strategy.highestRanked).toBeNull();
    expect(result.selectedResult.score).toBe(0);
    expect(result.comparison.every((item) => item.score === 0)).toBe(true);
    expect(report.strategy.comparison.every((item) => item.score === 0)).toBe(
      true
    );
  });

  it("flags over-hedging as a review gate", () => {
    const result = simulateHedgingStrategy("Forward Hedge", {
      ...defaultHedgeInput,
      hedgeRatioPct: 125,
    });

    expect(result.reviewGates).toContain(
      "Over-hedging may create reverse exposure."
    );
    expect(result.riskScoreBreakdown.overHedgePenalty).toBeGreaterThan(0);
    expect(result.approvalDecision).not.toBe(
      "No hard hedge gate under demo rules"
    );
  });

  it("marks elevated liquidity gates as high severity in the report", () => {
    const result = simulateHedgingStrategy("Forward Hedge", {
      ...defaultHedgeInput,
      liquidityPenaltyBps: 80,
    });

    const report = buildHedgingSimulationReport(
      result,
      "2026-06-02T00:00:00.000Z"
    );

    expect(report.reviewGates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: "Liquidity penalty is elevated and may impair execution.",
          severity: "high",
        }),
      ])
    );
  });
});
