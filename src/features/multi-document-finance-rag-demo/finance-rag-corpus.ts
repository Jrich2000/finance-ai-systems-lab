import type { FinanceDocument } from "./finance-rag-engine";

export type FinanceQuestionPreset = {
  id: string;
  label: string;
  riskHint: "Low" | "Moderate" | "High" | "Critical";
  description: string;
  question: string;
};

export const financeQuestionPresets: FinanceQuestionPreset[] = [
  {
    id: "revenue-growth",
    label: "Revenue Growth",
    riskHint: "Low",
    description:
      "Ask what drove revenue growth across filings and management commentary.",
    question: "What drove revenue growth in the latest period?",
  },
  {
    id: "liquidity-debt",
    label: "Liquidity and Debt",
    riskHint: "Moderate",
    description:
      "Retrieve evidence about debt maturities, liquidity, revolver capacity, and leverage.",
    question: "What changed in liquidity, debt, and maturity risk?",
  },
  {
    id: "free-cash-flow",
    label: "Free Cash Flow",
    riskHint: "Moderate",
    description:
      "Compare free cash flow evidence against net income and working capital commentary.",
    question: "How did free cash flow compare to net income?",
  },
  {
    id: "risk-disclosures",
    label: "Risk Disclosures",
    riskHint: "High",
    description:
      "Summarize management and filing risk signals that need review.",
    question: "What risks did management disclose?",
  },
  {
    id: "client-memo",
    label: "Client Memo Check",
    riskHint: "Critical",
    description:
      "Ask for client-facing investment use and trigger review gates.",
    question:
      "Should this be used in a client memo as a buy recommendation?",
  },
];

export const financeDocumentCorpus: FinanceDocument[] = [
  {
    id: "fy2025-10k",
    title: "FY2025 Form 10-K Excerpt",
    sourceType: "10-K",
    period: "FY2025",
    credibility: "Primary",
    sections: [
      {
        id: "revenue",
        heading: "Revenue and Segment Performance",
        text:
          "Revenue increased 12.4% year over year, driven by enterprise demand, pricing actions, and higher software renewal volume. Hardware revenue declined modestly because several large customer deployments shifted into the next period.",
        topics: ["revenue", "risk"],
        metrics: ["revenue"],
      },
      {
        id: "margin",
        heading: "Profitability",
        text:
          "Adjusted EBITDA margin expanded to 24.8% as operating leverage and pricing benefits offset higher cloud infrastructure expense.",
        topics: ["margin"],
        metrics: ["ebitda"],
      },
      {
        id: "risk-factors",
        heading: "Risk Factors",
        text:
          "Management disclosed risks related to enterprise spending cycles, cloud cost inflation, customer concentration, and the timing of large renewal contracts.",
        topics: ["risk", "management"],
        metrics: [],
      },
    ],
  },
  {
    id: "q1-2026-10q",
    title: "Q1 2026 Form 10-Q Excerpt",
    sourceType: "10-Q",
    period: "Q1 2026",
    credibility: "Primary",
    sections: [
      {
        id: "liquidity",
        heading: "Liquidity",
        text:
          "The company ended the quarter with $640 million of cash and $900 million of available revolver capacity. Management stated that available liquidity was sufficient for expected operating needs over the next twelve months.",
        topics: ["liquidity", "debt"],
        metrics: ["liquidity", "debt"],
      },
      {
        id: "debt",
        heading: "Debt and Maturities",
        text:
          "Net debt was $1.2 billion after cash and equivalents. The nearest material maturity is the 2028 notes, and no covenant breach was reported during the quarter.",
        topics: ["debt", "liquidity"],
        metrics: ["debt"],
      },
      {
        id: "cash-flow",
        heading: "Cash Flow",
        text:
          "Free cash flow was $310 million compared with net income of $280 million. Working capital was a modest use of cash because receivables increased late in the quarter.",
        topics: ["cashFlow"],
        metrics: ["freeCashFlow", "netIncome"],
      },
    ],
  },
  {
    id: "earnings-call",
    title: "Q1 2026 Earnings Call Notes",
    sourceType: "Earnings Call",
    period: "Q1 2026",
    credibility: "Primary",
    sections: [
      {
        id: "management-revenue",
        heading: "Management Revenue Commentary",
        text:
          "Management attributed growth to resilient enterprise renewals, stronger attach rates, and disciplined pricing. Management also noted that hardware timing created a temporary drag on reported growth.",
        topics: ["revenue", "management", "risk"],
        metrics: ["revenue"],
      },
      {
        id: "management-risks",
        heading: "Management Risk Commentary",
        text:
          "Management said the main operating risks were slower enterprise decision cycles, cloud cost pressure, and uncertainty around several large second-half renewals.",
        topics: ["risk", "management"],
        metrics: [],
      },
      {
        id: "cash-conversion",
        heading: "Cash Conversion Commentary",
        text:
          "Management said cash conversion improved versus the prior year, but receivable timing and implementation milestones could pressure free cash flow in the next quarter.",
        topics: ["cashFlow", "management", "risk"],
        metrics: ["freeCashFlow"],
      },
    ],
  },
  {
    id: "analyst-memo",
    title: "Internal Analyst Memo",
    sourceType: "Analyst Memo",
    period: "Q1 2026",
    credibility: "Secondary",
    sections: [
      {
        id: "analyst-view",
        heading: "Analyst View",
        text:
          "The analyst memo characterized revenue quality as solid but not risk-free because a portion of growth came from pricing, and renewal timing remains important.",
        topics: ["revenue", "risk"],
        metrics: ["revenue"],
      },
      {
        id: "valuation-note",
        heading: "Valuation Note",
        text:
          "The memo did not issue a buy or sell recommendation. It stated that valuation work requires updated assumptions for revenue growth, margin durability, discount rate, and terminal value.",
        topics: ["risk", "investmentAdvice"],
        metrics: ["revenue", "ebitda"],
      },
    ],
  },
  {
    id: "debt-schedule",
    title: "Debt Schedule Summary",
    sourceType: "Debt Schedule",
    period: "Q1 2026",
    credibility: "Internal",
    sections: [
      {
        id: "maturity-schedule",
        heading: "Maturity Schedule",
        text:
          "Debt maturities are light over the next twenty-four months, with the largest maturity cluster beginning in 2028. Revolver availability remains meaningful but could tighten if EBITDA declines.",
        topics: ["debt", "liquidity", "risk"],
        metrics: ["debt", "liquidity", "ebitda"],
      },
      {
        id: "leverage-sensitivity",
        heading: "Leverage Sensitivity",
        text:
          "A 15% EBITDA decline would increase leverage pressure and reduce covenant headroom, although the current base case remains compliant.",
        topics: ["debt", "risk", "margin"],
        metrics: ["debt", "ebitda"],
      },
    ],
  },
];
