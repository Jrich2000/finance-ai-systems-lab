import {
  type HedgeInput,
  type HedgeStrategy,
  defaultHedgeInput,
} from "./hedging-simulator-engine";

export type HedgingPreset = {
  id: string;
  label: string;
  riskHint: "Low" | "Moderate" | "High" | "Critical";
  strategy: HedgeStrategy;
  description: string;
  input: HedgeInput;
};

export const hedgingPresets: HedgingPreset[] = [
  {
    id: "base-forward",
    label: "Base Forward Hedge",
    riskHint: "Moderate",
    strategy: "Forward Hedge",
    description:
      "Directional downside protection with low option premium, but limited upside.",
    input: {
      ...defaultHedgeInput,
      marketMovePct: -12,
      hedgeRatioPct: 70,
      volatilityShockPct: 25,
      transactionCostBps: 12,
      liquidityPenaltyBps: 8,
      correlationStressPct: 10,
    },
  },
  {
    id: "volatility-spike-put",
    label: "Volatility Spike Put",
    riskHint: "Critical",
    strategy: "Put Option",
    description:
      "Convex protection during a volatility spike, with higher premium cost.",
    input: {
      ...defaultHedgeInput,
      marketMovePct: -20,
      hedgeRatioPct: 75,
      volatilityShockPct: 68,
      transactionCostBps: 18,
      liquidityPenaltyBps: 20,
      correlationStressPct: 18,
      optionPremiumPct: 4.6,
      downsideStrikePct: 7,
    },
  },
  {
    id: "liquidity-freeze",
    label: "Liquidity Freeze",
    riskHint: "Critical",
    strategy: "Dynamic Futures Hedge",
    description:
      "Dynamic hedge under severe liquidity and execution stress.",
    input: {
      ...defaultHedgeInput,
      marketMovePct: -24,
      hedgeRatioPct: 85,
      volatilityShockPct: 72,
      transactionCostBps: 35,
      liquidityPenaltyBps: 70,
      correlationStressPct: 28,
      optionPremiumPct: 5.2,
    },
  },
  {
    id: "correlation-breakdown",
    label: "Correlation Breakdown",
    riskHint: "Critical",
    strategy: "Protective Collar",
    description:
      "A collar under correlation stress where hedge reliability weakens.",
    input: {
      ...defaultHedgeInput,
      marketMovePct: -18,
      hedgeRatioPct: 80,
      volatilityShockPct: 45,
      transactionCostBps: 20,
      liquidityPenaltyBps: 25,
      correlationStressPct: 48,
      optionPremiumPct: 3.8,
      downsideStrikePct: 8,
      collarCapPct: 10,
    },
  },
  {
    id: "unhedged-downside",
    label: "Unhedged Downside",
    riskHint: "Critical",
    strategy: "Unhedged",
    description:
      "Shows the raw loss profile when material downside exposure is not hedged.",
    input: {
      ...defaultHedgeInput,
      marketMovePct: -22,
      hedgeRatioPct: 0,
      volatilityShockPct: 50,
      transactionCostBps: 0,
      liquidityPenaltyBps: 0,
      correlationStressPct: 0,
    },
  },
];
