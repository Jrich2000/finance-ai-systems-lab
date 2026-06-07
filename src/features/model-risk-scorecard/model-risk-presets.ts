import type { FinanceModelType, RiskInput } from "./model-risk-engine";

export type ModelRiskPreset = {
  id: string;
  label: string;
  modelType: FinanceModelType;
  description: string;
  input: RiskInput;
};

export const modelRiskPresets: ModelRiskPreset[] = [
  {
    id: "clean-forecast",
    label: "Clean Forecast",
    modelType: "Cash Forecast Model",
    description:
      "A lower-risk cash forecast with clean inputs, clear assumptions, and basic validation coverage.",
    input: {
      dataRisk: 20,
      assumptionRisk: 25,
      validationRisk: 30,
      useCaseSeverity: 35,
      explainabilityRisk: 20,
    },
  },
  {
    id: "weak-dcf",
    label: "Weak DCF",
    modelType: "DCF Valuation Model",
    description:
      "A valuation model where terminal growth, margin, and discount-rate assumptions drive the risk score.",
    input: {
      dataRisk: 45,
      assumptionRisk: 82,
      validationRisk: 64,
      useCaseSeverity: 70,
      explainabilityRisk: 55,
    },
  },
  {
    id: "credit-review",
    label: "Credit Review",
    modelType: "Credit Risk Model",
    description:
      "A credit model where borrower impact, validation strength, and decision severity require review.",
    input: {
      dataRisk: 55,
      assumptionRisk: 62,
      validationRisk: 78,
      useCaseSeverity: 85,
      explainabilityRisk: 45,
    },
  },
  {
    id: "fraud-screen",
    label: "Fraud Screen",
    modelType: "Fraud Screen Model",
    description:
      "A high-stakes anomaly screen where false positives, false negatives, and explainability drive controls.",
    input: {
      dataRisk: 72,
      assumptionRisk: 58,
      validationRisk: 84,
      useCaseSeverity: 92,
      explainabilityRisk: 76,
    },
  },
  {
    id: "portfolio-risk",
    label: "Portfolio Risk",
    modelType: "Portfolio Risk Model",
    description:
      "A portfolio exposure model where concentration, stress coverage, and correlation assumptions drive review risk.",
    input: {
      dataRisk: 50,
      assumptionRisk: 64,
      validationRisk: 74,
      useCaseSeverity: 88,
      explainabilityRisk: 52,
    },
  },
];
