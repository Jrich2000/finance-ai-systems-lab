export const REPORT_SCHEMA_VERSION = "finance-ai-systems-lab-report-v1.0.0";

export type ReportType =
  | "model-risk-scorecard"
  | "financial-hallucination-detector"
  | "finance-ml-leakage-review"
  | "robust-hedging-simulator"
  | "multi-document-finance-rag";

export type ReviewGateSeverity =
  | "informational"
  | "low"
  | "moderate"
  | "high"
  | "critical";

export type ReportMetadata = {
  schemaVersion: typeof REPORT_SCHEMA_VERSION;
  createdBy: "Jakob Rich";
  demoName: string;
  reportType: ReportType;
  engineVersion: string;
  reportGeneratedAt: string;
  dataProfile: "simulated-demo-data";
};

export type StructuredReviewGate = {
  id: string;
  triggered: boolean;
  severity: ReviewGateSeverity;
  message: string;
  recommendedAction: string;
};

export type StructuredAuditTrailEntry = {
  id: string;
  category: string;
  message: string;
};

export function buildReportMetadata({
  demoName,
  reportType,
  engineVersion,
  reportGeneratedAt,
}: {
  demoName: string;
  reportType: ReportType;
  engineVersion: string;
  reportGeneratedAt: string;
}): ReportMetadata {
  return {
    schemaVersion: REPORT_SCHEMA_VERSION,
    createdBy: "Jakob Rich",
    demoName,
    reportType,
    engineVersion,
    reportGeneratedAt,
    dataProfile: "simulated-demo-data",
  };
}

export function buildStructuredReviewGates(
  messages: string[],
  options: {
    defaultNoGateMessage: string;
    recommendedAction: (message: string, triggered: boolean) => string;
  }
): StructuredReviewGate[] {
  const sourceMessages =
    messages.length > 0 ? messages : [options.defaultNoGateMessage];

  return sourceMessages.map((message, index) => {
    const triggered = !message.toLowerCase().includes("no hard");

    return {
      id: toStableId("gate", message, index),
      triggered,
      severity: triggered ? inferReviewGateSeverity(message) : "informational",
      message,
      recommendedAction: options.recommendedAction(message, triggered),
    };
  });
}

export function buildStructuredAuditTrail(
  messages: string[],
  categoryForMessage: (message: string) => string
): StructuredAuditTrailEntry[] {
  return messages.map((message, index) => ({
    id: toStableId("audit", message, index),
    category: categoryForMessage(message),
    message,
  }));
}

function inferReviewGateSeverity(message: string): ReviewGateSeverity {
  const lower = message.toLowerCase();

  if (
    lower.includes("critical") ||
    lower.includes("reject") ||
    lower.includes("block") ||
    lower.includes("do not use") ||
    lower.includes("investment recommendation") ||
    lower.includes("client-facing recommendation") ||
    lower.includes("investment advice or client-facing") ||
    lower.includes("no relevant evidence")
  ) {
    return "critical";
  }

  if (
    lower.includes("conflicting") ||
    lower.includes("metric or valuation mismatch") ||
    lower.includes("valuation claim") ||
    lower.includes("absolute or no-risk") ||
    lower.includes("forecast claim") ||
    lower.includes("unsupported generalization") ||
    lower.includes("validation risk") ||
    lower.includes("use-case severity") ||
    lower.includes("random split") ||
    lower.includes("walk-forward validation") ||
    lower.includes("final holdout") ||
    lower.includes("suspiciously strong performance") ||
    lower.includes("overfit feature set") ||
    lower.includes("dcf-specific") ||
    lower.includes("credit-specific") ||
    lower.includes("fraud-specific") ||
    lower.includes("portfolio-specific") ||
    lower.includes("downside hedge effectiveness is weak") ||
    lower.includes("cost of protection exceeds") ||
    lower.includes("liquidity penalty") ||
    lower.includes("correlation stress") ||
    lower.includes("volatility shock") ||
    lower.includes("material downside exposure remains unhedged") ||
    lower.includes("over-hedging") ||
    lower.includes("high") ||
    lower.includes("exceeds") ||
    lower.includes("unhedged") ||
    lower.includes("weak") ||
    lower.includes("reliability") ||
    lower.includes("investment advice") ||
    lower.includes("client-facing")
  ) {
    return "high";
  }

  if (
    lower.includes("review") ||
    lower.includes("needs") ||
    lower.includes("transaction costs") ||
    lower.includes("slippage") ||
    lower.includes("turnover penalties") ||
    lower.includes("missing") ||
    lower.includes("only one") ||
    lower.includes("no primary") ||
    lower.includes("partial") ||
    lower.includes("forecast")
  ) {
    return "moderate";
  }

  return "low";
}

function toStableId(prefix: string, message: string, index: number): string {
  const slug = message
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);

  return `${prefix}-${index + 1}-${slug || "entry"}`;
}
