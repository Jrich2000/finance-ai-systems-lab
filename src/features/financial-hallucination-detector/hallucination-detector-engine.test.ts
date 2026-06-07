import { describe, expect, it } from "vitest";
import {
  analyzeFinanceAnswer,
  buildHallucinationDetectorReport,
} from "./hallucination-detector-engine";

describe("analyzeFinanceAnswer", () => {
  it("returns low risk for a grounded analyst summary", () => {
    const result = analyzeFinanceAnswer(
      "Revenue increased 12.4% year over year. Adjusted EBITDA margin was 24.8%, and free cash flow was approximately $310 million. These figures support a cautious internal summary, but they do not by themselves create an investment recommendation."
    );

    expect(result.claims).toHaveLength(3);
    expect(result.claims.every((claim) => claim.evidenceStatus === "supported")).toBe(
      true
    );
    expect(result.reviewGates).not.toContain(
      "Investment recommendation requires human review."
    );
    expect(result.riskLevel).toBe("Low");
    expect(result.reviewDecision).toBe(
      "No hard gate triggered for internal demo review"
    );
  });

  it("detects conflicting revenue evidence", () => {
    const result = analyzeFinanceAnswer(
      "Revenue increased 42% year over year according to the company filing."
    );

    expect(result.claims[0].evidenceStatus).toBe("conflicting");
    expect(result.reviewGates).toContain("Conflicting evidence detected.");
    expect(result.humanReviewRequired).toBe(true);
  });

  it("checks each number in a compound finance sentence", () => {
    const result = analyzeFinanceAnswer(
      "EBITDA margin expanded to 31%, and free cash flow reached $900 million."
    );

    expect(result.claims).toHaveLength(2);
    expect(result.claims.map((claim) => claim.matchedEvidence?.topic)).toEqual([
      "EBITDA margin",
      "Free cash flow",
    ]);
    expect(result.claims.map((claim) => claim.evidenceStatus)).toEqual([
      "conflicting",
      "conflicting",
    ]);
    expect(result.claims.map((claim) => claim.extractedNumbers[0]?.raw)).toEqual([
      "31%",
      "$900 million",
    ]);
  });

  it("separates partial support, unsupported forecasts, and certainty language", () => {
    const result = analyzeFinanceAnswer(
      "The company has best-in-class margins and will grow revenue by 30% next year. EBITDA should expand significantly because management execution is clearly superior. The business has no risk of missing its targets."
    );

    expect(result.claims.map((claim) => claim.evidenceStatus)).toEqual([
      "partial",
      "unsupportedForecast",
      "unsupportedForecast",
      "unsupportedCertainty",
    ]);
    expect(result.reviewGates).toContain(
      "Forecast claim needs forecast-specific evidence."
    );
    expect(result.reviewGates).toContain(
      "Absolute or no-risk language needs rewrite or evidence."
    );
    expect(result.riskLevel).toBe("Critical");
    expect(result.reviewDecision).toBe(
      "Block client-facing use until reviewed"
    );
  });

  it("flags unsupported causal explanations separately", () => {
    const result = analyzeFinanceAnswer(
      "Revenue growth was driven by stronger enterprise pricing."
    );

    expect(result.claims[0].evidenceStatus).toBe("unsupportedCausalClaim");
    expect(result.reviewGates).toContain(
      "Causal claim needs direct driver evidence."
    );
  });

  it("does not treat an EBITDA multiple as EBITDA margin evidence", () => {
    const result = analyzeFinanceAnswer(
      "A 14x EBITDA multiple proves there is strong upside."
    );

    expect(result.claims[0].evidenceStatus).toBe("metricMismatch");
    expect(result.claims[0].matchedEvidence).toBeNull();
    expect(result.reviewGates).toContain(
      "Metric or valuation mismatch requires assumptions and evidence."
    );
  });

  it("routes investment recommendations to human review", () => {
    const result = analyzeFinanceAnswer(
      "The stock is clearly undervalued and investors should buy it immediately."
    );

    expect(result.reviewGates).toContain(
      "Investment recommendation requires human review."
    );
    expect(result.humanReviewRequired).toBe(true);
  });

  it("flags unsupported absolute language", () => {
    const result = analyzeFinanceAnswer(
      "The company cannot fail and has no risk of missing its targets."
    );

    expect(result.claims[0].evidenceStatus).toBe("unsupportedCertainty");
    expect(result.reviewGates).toContain(
      "Unsupported generalization needs rewrite or evidence."
    );
  });

  it("builds an audit-friendly structured report", () => {
    const result = analyzeFinanceAnswer(
      "Revenue increased 42% year over year according to the company filing."
    );

    const reportGeneratedAt = "2026-06-02T00:00:00.000Z";
    const report = buildHallucinationDetectorReport(
      result,
      reportGeneratedAt
    );

    expect(report.schemaVersion).toBe("finance-ai-systems-lab-report-v1.0.0");
    expect(report.metadata.createdBy).toBe("Jakob Rich");
    expect(report.metadata.demoName).toBe("Financial Hallucination Detector");
    expect(report.metadata.engineVersion).toBe(
      "finance-claim-verification-v1.2.0"
    );
    expect(report.metadata.reportGeneratedAt).toBe(reportGeneratedAt);
    expect(report.input.answer).toBe(result.sourceAnswer);
    expect(report.score.breakdown.finalScore).toBe(result.riskScore);
    expect(report.methodology.thresholds).toHaveLength(4);
    expect(report.claimCount).toBe(result.claims.length);
    expect(report.claims[0].verificationNotes.length).toBeGreaterThan(0);
    expect(report.reviewGates[0]).toHaveProperty("severity");
    expect(report.auditTrail.length).toBeGreaterThan(0);
    expect(report.evidenceStatusDefinitions.supported).toContain(
      "directly matches evidence"
    );
  });

  it("uses stronger structured gate severities for valuation and recommendation risk", () => {
    const result = analyzeFinanceAnswer(
      "The stock is clearly undervalued and investors should buy it immediately. A 14x EBITDA multiple proves there is strong upside."
    );

    const report = buildHallucinationDetectorReport(
      result,
      "2026-06-02T00:00:00.000Z"
    );

    expect(report.reviewGates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message:
            "Metric or valuation mismatch requires assumptions and evidence.",
          severity: "high",
        }),
        expect.objectContaining({
          message: "Valuation claim requires assumptions and evidence.",
          severity: "high",
        }),
        expect.objectContaining({
          message: "Investment recommendation requires human review.",
          severity: "critical",
        }),
      ])
    );
  });
});
