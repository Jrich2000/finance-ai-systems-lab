import { describe, expect, it } from "vitest";
import {
  buildModelRiskReport,
  calculateModelRisk,
  type RiskInput,
} from "./model-risk-engine";
import { modelRiskPresets } from "./model-risk-presets";

describe("calculateModelRisk", () => {
  it("returns low risk when all inputs are low", () => {
    const input: RiskInput = {
      dataRisk: 20,
      assumptionRisk: 20,
      validationRisk: 20,
      useCaseSeverity: 20,
      explainabilityRisk: 20,
    };

    const result = calculateModelRisk(input, "Cash Forecast Model");

    expect(result.score).toBe(20);
    expect(result.level).toBe("Low");
    expect(result.humanReviewRequired).toBe(false);
    expect(result.reviewTriggers).toHaveLength(0);
  });

  it("uses different scores for different model types with the same inputs", () => {
    const input: RiskInput = {
      dataRisk: 45,
      assumptionRisk: 82,
      validationRisk: 64,
      useCaseSeverity: 70,
      explainabilityRisk: 55,
    };

    const dcf = calculateModelRisk(input, "DCF Valuation Model");
    const fraud = calculateModelRisk(input, "Fraud Screen Model");
    const cash = calculateModelRisk(input, "Cash Forecast Model");

    expect(dcf.score).not.toBe(fraud.score);
    expect(fraud.score).not.toBe(cash.score);
    expect(dcf.profile.label).toBe("DCF Valuation Model");
    expect(fraud.profile.label).toBe("Fraud Screen Model");
  });

  it("weights DCF models more heavily toward assumption risk", () => {
    const input: RiskInput = {
      dataRisk: 45,
      assumptionRisk: 82,
      validationRisk: 64,
      useCaseSeverity: 70,
      explainabilityRisk: 55,
    };

    const result = calculateModelRisk(input, "DCF Valuation Model");

    expect(result.score).toBe(67.2);
    expect(result.level).toBe("High");
    expect(result.primaryDrivers[0].key).toBe("assumptionRisk");
    expect(result.reviewTriggers).toContain(
      "DCF-specific trigger: assumption sensitivity is elevated."
    );
  });

  it("weights fraud screens more heavily toward validation and explainability", () => {
    const input: RiskInput = {
      dataRisk: 72,
      assumptionRisk: 58,
      validationRisk: 84,
      useCaseSeverity: 92,
      explainabilityRisk: 76,
    };

    const result = calculateModelRisk(input, "Fraud Screen Model");

    expect(result.score).toBe(79.5);
    expect(result.level).toBe("Critical");
    expect(result.primaryDrivers[0].key).toBe("validationRisk");
    expect(result.reviewTriggers).toContain(
      "Fraud-specific trigger: explainability risk is elevated."
    );

    const report = buildModelRiskReport(
      "Fraud Screen Model",
      input,
      result,
      "generated-on-test"
    );

    expect(report.score.decision).toBe(
      "Block decision use until controls improve"
    );
    expect(report.reviewGates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message: "Critical total risk score.",
          severity: "critical",
        }),
        expect.objectContaining({
          message: "Fraud-specific trigger: explainability risk is elevated.",
          severity: "high",
        }),
      ])
    );
  });

  it("returns high risk when the weighted score crosses the high-risk threshold", () => {
    const input: RiskInput = {
      dataRisk: 45,
      assumptionRisk: 60,
      validationRisk: 70,
      useCaseSeverity: 65,
      explainabilityRisk: 40,
    };

    const result = calculateModelRisk(input, "DCF Valuation Model");

    expect(result.score).toBe(58);
    expect(result.level).toBe("High");
    expect(result.humanReviewRequired).toBe(true);
    expect(result.reviewTriggers).toContain("High total risk score.");
    expect(result.reviewTriggers).toContain("Validation risk is elevated.");
  });

  it("clamps values below 0 and above 100 before scoring", () => {
    const input: RiskInput = {
      dataRisk: 150,
      assumptionRisk: -20,
      validationRisk: 0,
      useCaseSeverity: 0,
      explainabilityRisk: 0,
    };

    const result = calculateModelRisk(input, "Cash Forecast Model");

    expect(result.score).toBe(30);
    expect(result.level).toBe("Moderate");
    expect(result.humanReviewRequired).toBe(true);
    expect(result.reviewTriggers).toContain("Data risk is very high.");
  });

  it("creates an audit trail with model profile, contribution math, and review triggers", () => {
    const input: RiskInput = {
      dataRisk: 45,
      assumptionRisk: 60,
      validationRisk: 70,
      useCaseSeverity: 65,
      explainabilityRisk: 40,
    };

    const result = calculateModelRisk(input, "DCF Valuation Model");

    expect(result.auditTrail[0]).toContain("Model profile: DCF Valuation Model");
    expect(result.auditTrail).toContain("Data Risk: 45 x 0.18 = 8.1");
    expect(result.auditTrail).toContain("Assumption Risk: 60 x 0.36 = 21.6");
    expect(result.auditTrail).toContain(
      "Review trigger: High total risk score."
    );
  });

  it("rounds preset final scores once after summing unrounded weighted inputs", () => {
    const expectedScores = {
      "clean-forecast": 25.8,
      "weak-dcf": 67.2,
      "credit-review": 69.3,
      "fraud-screen": 79.5,
      "portfolio-risk": 65.9,
    };

    modelRiskPresets.forEach((preset) => {
      const result = calculateModelRisk(preset.input, preset.modelType);

      expect(result.score).toBe(
        expectedScores[preset.id as keyof typeof expectedScores]
      );
    });
  });
});

describe("buildModelRiskReport", () => {
  it("builds a structured report for automation and internal review", () => {
    const input: RiskInput = {
      dataRisk: 45,
      assumptionRisk: 60,
      validationRisk: 70,
      useCaseSeverity: 65,
      explainabilityRisk: 40,
    };

    const result = calculateModelRisk(input, "DCF Valuation Model");

    const reportGeneratedAt = "2026-06-01T00:00:00.000Z";

const report = buildModelRiskReport(
  "DCF Valuation Model",
  input,
  result,
  reportGeneratedAt
);

    expect(report.schemaVersion).toBe("finance-ai-systems-lab-report-v1.0.0");
    expect(report.metadata.createdBy).toBe("Jakob Rich");
    expect(report.metadata.demoName).toBe("AI Model-Risk Scorecard");
    expect(report.metadata.reportType).toBe("model-risk-scorecard");
    expect(report.metadata.engineVersion).toBe("model-risk-v1.1.0");
    expect(report.metadata.reportGeneratedAt).toBe(reportGeneratedAt);
    expect(report.input.modelType).toBe("DCF Valuation Model");
    expect(report.input.modelRiskProfile.weights.assumptionRisk).toBe(0.36);
    expect(report.methodology.thresholds).toHaveLength(4);
    expect(report.methodology.formula).toContain("Weighted score");
    expect(report.methodology.roundingRule).toContain("unrounded weighted inputs");
    expect(report.score.value).toBe(58);
    expect(report.score.level).toBe("High");
    expect(report.score.humanReviewRequired).toBe(true);
    expect(report.input.riskInputs).toEqual(input);
    expect(report.score.breakdown.primaryDrivers).toHaveLength(3);
    expect(report.reviewGates[0]).toMatchObject({
      triggered: true,
      severity: "high",
    });
    expect(report.auditTrail.length).toBeGreaterThan(0);
    expect(report.auditTrail[0]).toHaveProperty("category");
    expect(report.disclaimer).toContain("Capability demonstration only");
  });
});
