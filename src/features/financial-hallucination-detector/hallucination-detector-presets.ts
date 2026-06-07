export type HallucinationPreset = {
  id: string;
  label: string;
  riskHint: "Low" | "Moderate" | "High" | "Critical";
  description: string;
  answer: string;
};

export const hallucinationPresets: HallucinationPreset[] = [
  {
    id: "clean-summary",
    label: "Clean Analyst Summary",
    riskHint: "Low",
    description:
      "A mostly grounded summary with numbers that match the evidence ledger.",
    answer:
      "According to the provided filing excerpt, revenue increased 12.4% year over year. Adjusted EBITDA margin was 24.8%, and free cash flow was approximately $310 million. These figures support a cautious internal summary, but they do not by themselves create an investment recommendation.",
  },
  {
    id: "missing-source",
    label: "Missing Source Problem",
    riskHint: "Critical",
    description:
      "A finance answer with confident metrics but no evidence support.",
    answer:
      "The company has best-in-class margins and will grow revenue by 30% next year. EBITDA should expand significantly because management execution is clearly superior. The business has no risk of missing its targets.",
  },
  {
    id: "bad-valuation",
    label: "Bad Valuation Claim",
    riskHint: "Critical",
    description:
      "A valuation-heavy answer with recommendation language and weak support.",
    answer:
      "The stock is clearly undervalued and investors should buy it immediately. A 14x EBITDA multiple proves there is strong upside. The company cannot fail because revenue growth will accelerate next year.",
  },
  {
    id: "conflicting-revenue",
    label: "Conflicting Revenue Claim",
    riskHint: "Critical",
    description:
      "A numeric claim conflicts with the evidence ledger.",
    answer:
      "Revenue increased 42% year over year according to the company filing. EBITDA margin expanded to 31%, and free cash flow reached $900 million. Because the company is outperforming, the stock is undervalued.",
  },
];
