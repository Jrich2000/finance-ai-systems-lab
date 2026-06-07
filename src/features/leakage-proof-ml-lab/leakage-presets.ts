import {
  type ValidationControls,
  defaultValidationControls,
} from "./leakage-detector-engine";

export type LeakagePreset = {
  id: string;
  label: string;
  riskHint: "Low" | "Moderate" | "High" | "Critical";
  description: string;
  controls: ValidationControls;
};

export const leakagePresets: LeakagePreset[] = [
  {
    id: "clean-walk-forward",
    label: "Clean Walk-Forward",
    riskHint: "Low",
    description:
      "Time-aware validation with realistic costs, no future features, and a final holdout period.",
    controls: {
      ...defaultValidationControls,
    },
  },
  {
    id: "leaky-random-split",
    label: "Leaky Random Split",
    riskHint: "High",
    description:
      "A common finance ML mistake where random splitting leaks future market regimes into training.",
    controls: {
      ...defaultValidationControls,
      randomTrainTestSplit: true,
      missingHoldoutPeriod: true,
      overfitFeatureSet: true,
    },
  },
  {
    id: "look-ahead-features",
    label: "Look-Ahead Features",
    riskHint: "Critical",
    description:
      "The model sees future returns and post-event fundamentals before prediction time.",
    controls: {
      ...defaultValidationControls,
      usesFutureReturnFeature: true,
      usesPostEventFundamentals: true,
      randomTrainTestSplit: true,
    },
  },
  {
    id: "target-leakage",
    label: "Target Leakage",
    riskHint: "Critical",
    description:
      "The feature set accidentally encodes the label, creating suspiciously strong performance.",
    controls: {
      ...defaultValidationControls,
      targetLeakage: true,
      duplicateLabels: true,
      overfitFeatureSet: true,
    },
  },
  {
    id: "cost-free-backtest",
    label: "Cost-Free Backtest",
    riskHint: "Moderate",
    description:
      "The strategy looks better than it should because fees, spreads, slippage, and turnover are missing.",
    controls: {
      ...defaultValidationControls,
      missingTransactionCosts: true,
      overfitFeatureSet: true,
    },
  },
];
