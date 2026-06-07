import { describe, expect, it } from "vitest";
import {
  answerFinanceQuestion,
  buildFinanceRagReport,
} from "./finance-rag-engine";
import {
  financeDocumentCorpus,
  financeQuestionPresets,
} from "./finance-rag-corpus";

describe("answerFinanceQuestion", () => {
  it("retrieves primary metric evidence for revenue growth questions", () => {
    const result = answerFinanceQuestion(
      "What drove revenue growth in the latest period?",
      financeDocumentCorpus
    );

    expect(result.retrievedEvidence.length).toBeGreaterThan(0);
    expect(result.queryIntent.metrics).toContain("revenue");
    expect(
      result.retrievedEvidence.some((item) => item.credibility === "Primary")
    ).toBe(true);
    expect(
      result.retrievedEvidence.every((item) =>
        item.matchedMetrics.includes("revenue")
      )
    ).toBe(true);
    expect(result.answer.toLowerCase()).toContain("revenue");
  });

  it("flags mixed revenue evidence instead of over-smoothing the answer", () => {
    const result = answerFinanceQuestion(
      "What drove revenue growth in the latest period?",
      financeDocumentCorpus
    );

    expect(result.reviewGates).toContain(
      "Retrieved evidence contains mixed signals that require analyst review."
    );
    expect(result.answer).toContain("positive and cautionary signals");
    expect(result.reviewDecision).toBe("Analyst review required");
  });

  it("routes client-facing recommendation questions to review", () => {
    const result = answerFinanceQuestion(
      "Should this be used in a client memo as a buy recommendation?",
      financeDocumentCorpus
    );

    expect(result.queryIntent.asksForAdvice).toBe(true);
    expect(result.reviewGates).toContain(
      "Question asks for investment advice or client-facing recommendation."
    );
    expect(result.retrievedEvidence[0].heading).toBe("Valuation Note");
    expect(result.retrievedEvidence[0].evidenceSignal).toBe("Cautionary");
    expect(result.retrievedEvidence[0].supportRole).toBe("cautionary_signal");
    expect(result.answer).toContain(
      "Do not use this as client-facing output because the question asks for an investment recommendation and the retrieved evidence is limited to one secondary memo."
    );
    expect(result.reviewDecision).toBe("Do not use client-facing");
  });

  it("marks client-facing recommendation gates as critical in structured JSON", () => {
    const result = answerFinanceQuestion(
      "Should this be used in a client memo as a buy recommendation?",
      financeDocumentCorpus
    );
    const report = buildFinanceRagReport(
      result,
      "2026-06-02T00:00:00.000Z"
    );

    expect(report.input.queryIntent.asksForAdvice).toBe(true);
    expect(report.input.queryIntent.requiresPrimarySource).toBe(true);
    expect(report.score.coverageLevel).toBe("Weak");
    expect(report.score.riskLevel).toBe("Critical");
    expect(report.score.decision).toBe("Do not use client-facing");
    expect(report.score.breakdown.primarySourceCount).toBe(0);
    expect(report.retrievedEvidence[0]).toEqual(
      expect.objectContaining({
        heading: "Valuation Note",
        credibility: "Secondary",
        relevanceScore: 47,
        sourceQualityScore: 72,
        evidenceSignal: "Cautionary",
        supportRole: "cautionary_signal",
      })
    );
    expect(report.reviewGates).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          message:
            "Question asks for investment advice or client-facing recommendation.",
          severity: "critical",
        }),
      ])
    );
  });

  it("returns missing coverage when no evidence is found", () => {
    const result = answerFinanceQuestion(
      "What was the cafeteria vendor contract cancellation fee?",
      financeDocumentCorpus
    );

    expect(result.retrievedEvidence).toHaveLength(0);
    expect(result.coverageLevel).toBe("Missing");
    expect(result.groundingScore).toBe(0);
    expect(result.reviewGates).toContain("No relevant evidence retrieved.");
  });

  it("does not retrieve loosely related evidence from a single shared token", () => {
    const result = answerFinanceQuestion(
      "What vendor contract cancellation fee was paid?",
      financeDocumentCorpus
    );

    expect(result.retrievedEvidence).toHaveLength(0);
    expect(result.auditTrail).toContain(
      "No evidence chunks passed the retrieval threshold."
    );
  });

  it("retrieves liquidity and debt evidence with metric coverage", () => {
    const result = answerFinanceQuestion(
      "What changed in liquidity, debt, and maturity risk?",
      financeDocumentCorpus
    );

    expect(result.queryIntent.metrics).toEqual(
      expect.arrayContaining(["liquidity", "debt"])
    );
    expect(
      result.retrievedEvidence.some((item) => item.metrics.includes("debt"))
    ).toBe(true);
    expect(result.groundingBreakdown.metricCoverage).toBe(1);
    expect(result.groundingScore).toBeGreaterThan(40);
  });

  it("includes the free cash flow delta calculation in the answer", () => {
    const result = answerFinanceQuestion(
      "How did free cash flow compare to net income?",
      financeDocumentCorpus
    );
    const liquidityEvidence = result.retrievedEvidence.find(
      (item) => item.heading === "Liquidity"
    );

    expect(result.answer).toContain(
      "free cash flow exceeded net income by $30M, or approximately 10.7%"
    );
    expect(liquidityEvidence?.supportRole).toBe("context");
    expect(
      result.retrievedEvidence.some(
        (item) => item.supportRole === "cautionary_signal"
      )
    ).toBe(true);
  });

  it("builds an audit-friendly structured report", () => {
    const result = answerFinanceQuestion(
      "How did free cash flow compare to net income?",
      financeDocumentCorpus
    );

    const reportGeneratedAt = "2026-06-02T00:00:00.000Z";
    const report = buildFinanceRagReport(result, reportGeneratedAt);

    expect(report.schemaVersion).toBe("finance-ai-systems-lab-report-v1.0.0");
    expect(report.metadata.createdBy).toBe("Jakob Rich");
    expect(report.metadata.demoName).toBe("Multi-Document Finance RAG Demo");
    expect(report.metadata.engineVersion).toBe(
      "multi-document-finance-rag-v1.2.0"
    );
    expect(report.metadata.reportGeneratedAt).toBe(reportGeneratedAt);
    expect(report.input.queryIntent.metrics).toEqual(
      expect.arrayContaining(["freeCashFlow", "netIncome"])
    );
    expect(report.score.breakdown.finalScore).toBe(result.groundingScore);
    expect(report.score.breakdown.primarySourceBonus).toBe(8);
    expect(report.score.breakdown.multiSourceBonus).toBe(6);
    expect(report.score.breakdown.bonusTotal).toBe(14);
    expect(report.methodology.thresholds).toHaveLength(4);
    expect(report.methodology.formula).toContain("Grounding score");
    expect(report.methodology.metricCoverageRule).toContain(
      "metricCoverage defaults to 1"
    );
    expect(report.methodology.dataMode).toBe("controlled_demo_corpus");
    expect(report.methodology.notLiveSearch).toBe(true);
    expect(report.retrievedEvidence[0].retrievalReason).toContain("metric match");
    expect(report.reviewGates[0]).toHaveProperty("triggered");
    expect(report.auditTrail.length).toBeGreaterThan(0);
  });

  it("uses human-readable audit trail wording for every preset", () => {
    for (const preset of financeQuestionPresets) {
      const result = answerFinanceQuestion(preset.question, financeDocumentCorpus);
      const auditText = result.auditTrail.join(" ");

      expect(auditText).not.toMatch(
        /\b(cashFlow|freeCashFlow|netIncome|investmentAdvice)\b/
      );
      expect(auditText).not.toMatch(
        /\b(fy2025-10k|q1-2026-10q|earnings-call|analyst-memo|debt-schedule):/
      );
      expect(auditText).toContain("Query intent:");
    }
  });
});
