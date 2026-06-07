import { describe, expect, it } from "vitest";
import {
  buildLeakageValidationReport,
  defaultValidationControls,
  evaluateLeakageControls,
} from "./leakage-detector-engine";

describe("evaluateLeakageControls", () => {
  it("passes clean walk-forward validation under demo rules", () => {
    const result = evaluateLeakageControls(defaultValidationControls);

    expect(result.leakageScore).toBe(0);
    expect(result.riskLevel).toBe("Low");
    expect(result.trustLevel).toBe("Valid");
    expect(result.approvalDecision).toBe(
      "No hard validation gate under demo rules"
    );
    expect(result.scoreBreakdown.finalScore).toBe(result.leakageScore);
    expect(result.scoreMethodology.thresholds).toHaveLength(4);
    expect(result.issues).toHaveLength(0);
  });

  it("rejects a backtest with future return leakage", () => {
    const result = evaluateLeakageControls({
      ...defaultValidationControls,
      usesFutureReturnFeature: true,
    });

    expect(result.trustLevel).toBe("Invalid");
    expect(result.approvalDecision).toBe(
      "Reject under demo validation rules"
    );
    expect(result.reviewGates).toContain("Critical leakage issue detected.");
    expect(result.issues.some((issue) => issue.id === "usesFutureReturnFeature")).toBe(
      true
    );
  });

  it("flags random train/test split for finance time series", () => {
    const result = evaluateLeakageControls({
      ...defaultValidationControls,
      randomTrainTestSplit: true,
    });

    expect(result.trustLevel).toBe("Needs Review");
    expect(result.reviewGates).toContain(
      "Replace random split with walk-forward validation."
    );
  });

  it("adds an overfit feature-set stability gate", () => {
    const result = evaluateLeakageControls({
      ...defaultValidationControls,
      overfitFeatureSet: true,
    });

    expect(result.reviewGates).toContain(
      "Overfit feature set requires stability review."
    );
  });

  it("adds transaction-cost review gate when costs are omitted", () => {
    const result = evaluateLeakageControls({
      ...defaultValidationControls,
      missingTransactionCosts: true,
    });

    expect(result.reviewGates).toContain(
      "Add transaction costs, slippage, and turnover penalties."
    );
    expect(result.metrics.transactionCostBps).toBe(0);
  });

  it("builds an audit-friendly structured report", () => {
    const result = evaluateLeakageControls({
      ...defaultValidationControls,
      targetLeakage: true,
    });

    const reportGeneratedAt = "2026-06-02T00:00:00.000Z";
    const report = buildLeakageValidationReport(result, reportGeneratedAt);

    expect(report.schemaVersion).toBe("finance-ai-systems-lab-report-v1.0.0");
    expect(report.metadata.createdBy).toBe("Jakob Rich");
    expect(report.metadata.demoName).toBe("Finance ML Leakage Review Lab");
    expect(report.metadata.engineVersion).toBe(
      "finance-ml-leakage-review-v1.1.0"
    );
    expect(report.metadata.reportGeneratedAt).toBe(reportGeneratedAt);
    expect(report.score.breakdown.finalScore).toBe(report.score.value);
    expect(report.methodology.formula).toContain("Leakage score");
    expect(report.methodology.suspiciousPerformanceRule.additionalPenalty).toBe(8);
    expect(report).not.toHaveProperty("suspiciousPerformanceRule");
    expect(report.score.decision).toBe(
      "Reject under demo validation rules"
    );
    expect(report.reviewGates[0]).toHaveProperty("recommendedAction");
    expect(report.auditTrail.length).toBeGreaterThan(0);
  });

  it("uses stronger structured severities for validation gate labels", () => {
    const result = evaluateLeakageControls({
      ...defaultValidationControls,
      randomTrainTestSplit: true,
      missingHoldoutPeriod: true,
      missingTransactionCosts: true,
      overfitFeatureSet: true,
    });

    const report = buildLeakageValidationReport(
      result,
      "2026-06-02T00:00:00.000Z"
    );

    expect(report.reviewGates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: "Replace random split with walk-forward validation.",
          severity: "high",
        }),
        expect.objectContaining({
          message: "Add untouched final holdout period.",
          severity: "high",
        }),
        expect.objectContaining({
          message: "Add transaction costs, slippage, and turnover penalties.",
          severity: "moderate",
        }),
        expect.objectContaining({
          message: "Overfit feature set requires stability review.",
          severity: "high",
        }),
      ])
    );
  });
});
