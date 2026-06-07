﻿"use client";

import { FinancialHallucinationDetector } from "../features/financial-hallucination-detector/FinancialHallucinationDetector";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { ModelRiskScorecard } from "../features/model-risk-scorecard/ModelRiskScorecard";
import { RobustHedgingSimulator } from "../features/robust-hedging-simulator/RobustHedgingSimulator";
import { LeakageProofMLLab } from "../features/leakage-proof-ml-lab/LeakageProofMLLab";
import { MultiDocumentFinanceRAGDemo } from "../features/multi-document-finance-rag-demo/MultiDocumentFinanceRAGDemo";

type DemoId =
  | "hedging"
  | "ml-leakage"
  | "model-risk"
  | "hallucination"
  | "finance-rag";

type DemoMeta = {
  id: DemoId;
  eyebrow: string;
  title: string;
  description: string;
  application: string;
  demonstrates: string;
  status: "Interactive Demo" | "Coming Next";
};

const demos: DemoMeta[] = [
  {
    id: "model-risk",
    eyebrow: "Governance",
    title: "AI Model-Risk Scorecard",
    description:
      "Score financial models across data quality, assumptions, validation, explainability, and use-case severity.",
    application:
      "Model governance, validation review, and risk-prioritization workflows for finance teams.",
    demonstrates:
      "Weighted scoring, threshold logic, review gates, driver ranking, and audit output.",
    status: "Interactive Demo",
  },
  {
    id: "hallucination",
    eyebrow: "Trust Layer",
    title: "Financial Hallucination Detector",
    description:
      "Break finance answers into claims, numbers, formulas, and recommendations, then route them through review gates.",
    application:
      "Pre-release review of analyst summaries, AI-written finance commentary, and client-facing drafts.",
    demonstrates:
      "Claim extraction, evidence matching, risk scoring, review decisions, and structured reporting.",
    status: "Interactive Demo",
  },
  {
    id: "ml-leakage",
    eyebrow: "Machine Learning",
    title: "Finance ML Leakage Review Lab",
    description:
      "Review common finance ML validation failures, inflated backtests, and clean walk-forward controls.",
    application:
      "Backtest review for finance ML models before research, risk, or investment workflows rely on them.",
    demonstrates:
      "Leakage detection, validation controls, walk-forward discipline, and performance inflation checks.",
    status: "Interactive Demo",
  },
  {
    id: "hedging",
    eyebrow: "Quant Finance",
    title: "Robust Hedging Simulator",
    description:
      "Compare hedging behavior under volatility, transaction costs, liquidity limits, and stress conditions.",
    application:
      "Hedge strategy review for downside protection, cost drag, and stress-test tradeoffs.",
    demonstrates:
      "Scenario controls, strategy ranking, P&L stress paths, review gates, and JSON export.",
    status: "Interactive Demo",
  },
  {
    id: "finance-rag",
    eyebrow: "Retrieval",
    title: "Multi-Document Finance RAG Demo",
    description:
      "Retrieve from a controlled finance document corpus to produce source-grounded demo answers.",
    application:
      "Evidence-grounded research support across filings, notes, memos, and management commentary.",
    demonstrates:
      "Retrieval ranking, grounding scores, evidence signals, review gates, and audit-friendly citations.",
    status: "Interactive Demo",
  },
];

const statCards = [
  {
    value: "5",
    label: "Advanced finance AI systems",
    sublabel:
      "Advanced, employer-relevant finance AI topics across model risk, RAG, validation, hallucination control, and hedging.",
  },
  {
    value: "AI",
    label: "Trust and governance controls",
    sublabel:
      "Each working model connects inputs to scoring, review gates, evidence checks, risk labels, and explainable decisions.",
  },
  {
    value: "JSON",
    label: "Audit-friendly structured output",
    sublabel:
      "The demos translate controlled interactions into portable reports an employer can inspect, test, and discuss.",
  },
];

export default function Home() {
  const [activeDemo, setActiveDemo] = useState<DemoId | null>(null);
  const detailRef = useRef<HTMLElement | null>(null);

  const activeDemoMeta = demos.find((demo) => demo.id === activeDemo) ?? null;

  function handleDemoClick(id: DemoId) {
    setActiveDemo(id);

    requestAnimationFrame(() => {
      detailRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });
  }

  return (
    <main className="min-h-screen bg-[#020817] text-white">
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
        <header className="mb-10 flex items-start justify-between gap-4 border-b border-cyan-300/15 pb-6">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-cyan-300">
              Finance AI Systems Lab
            </p>
            <p className="mt-2 text-2xl font-semibold text-white">
              Created by Jakob Rich
            </p>
          </div>

          <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm font-medium text-cyan-100">
            Portfolio Demo
          </span>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1.08fr_1fr] lg:items-stretch">
          <div className="flex h-full flex-col justify-between rounded-[2rem] border border-cyan-300/15 bg-slate-950/60 p-6 shadow-2xl shadow-cyan-950/30 sm:p-8">
            <div>
              <span className="inline-flex rounded-full border border-cyan-300/30 bg-cyan-300/10 px-4 py-2 text-sm font-medium text-cyan-100">
                Advanced finance AI demos for employers
              </span>

              <h1 className="mt-8 max-w-2xl text-5xl font-bold leading-[1.02] tracking-tight text-white sm:text-6xl">
                The finance dossier, turned into working software.
              </h1>

              <p className="mt-8 max-w-2xl text-lg leading-9 text-slate-300">
                Interactive demonstrations of financial modeling, validation,
                hallucination control, model-risk scoring, and
                retrieval-augmented finance analysis. Built to demonstrate
                senior-style product patterns: typed inputs, deterministic
                scoring, review gates, audit trails, and structured JSON
                outputs.
              </p>

              <p className="mt-5 max-w-2xl rounded-2xl border border-cyan-300/15 bg-cyan-300/5 p-4 text-sm leading-6 text-cyan-50">
                Capability demo only. Uses simulated/demo data and controlled
                document examples. Not financial, investment, legal, tax,
                accounting, credit, hedging, or model-validation advice.
              </p>

              <FinanceSignalVisualizer />
            </div>

            <div className="mt-10 flex min-h-[19rem] flex-col justify-center gap-4">
              {statCards.map((item) => (
                <div
                  key={`${item.value}-${item.label}`}
                  className="flex items-center gap-5 rounded-3xl border border-white/10 bg-white/[0.04] px-6 py-5 shadow-[0_0_24px_rgba(34,211,238,0.05)]"
                >
                  <div className="flex h-20 min-w-28 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 text-center">
                    <p className="text-4xl font-bold leading-none text-cyan-300">
                      {item.value}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="text-xl font-semibold leading-7 text-white">
                      {item.label}
                    </p>
                    <p className="mt-2 text-base leading-7 text-slate-300">
                      {item.sublabel}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid h-full auto-rows-fr gap-4">
            {demos.map((demo) => {
              const isActive = activeDemo === demo.id;

              return (
                <button
                  key={demo.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleDemoClick(demo.id)}
                  className={`group relative flex h-full flex-col overflow-hidden rounded-3xl border p-5 text-left transition duration-200 ${
                    isActive
                      ? "border-cyan-300/70 bg-cyan-300/10 shadow-[0_0_35px_rgba(34,211,238,0.16)]"
                      : "border-cyan-300/15 bg-slate-950/60 hover:-translate-y-0.5 hover:border-cyan-300/45 hover:bg-white/[0.05]"
                  }`}
                >
                  {isActive && (
                    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300 to-transparent" />
                  )}

                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.3em] text-cyan-300">
                        {demo.eyebrow}
                      </p>

                      <h2 className="mt-2 text-2xl font-bold leading-7 text-white">
                        {demo.title}
                      </h2>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        isActive
                          ? "border border-cyan-300/40 bg-cyan-300/15 text-cyan-100"
                          : demo.status === "Interactive Demo"
                            ? "border border-emerald-300/30 bg-emerald-400/10 text-emerald-100"
                            : "border border-white/10 bg-white/5 text-slate-300"
                      }`}
                    >
                      {isActive ? "Currently open" : demo.status}
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-7 text-slate-300">
                    {demo.description}
                  </p>

                  <div className="mt-4 grid gap-3">
                    <div className="rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
                        Real-world application
                      </p>
                      <p className="mt-1 text-sm leading-6 text-cyan-50/85">
                        {demo.application}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
                        Demonstrates
                      </p>
                      <p className="mt-1 text-sm leading-6 text-slate-200">
                        {demo.demonstrates}
                      </p>
                    </div>
                  </div>

                  <div className="mt-auto flex items-center justify-between gap-4 pt-5">
                    <p
                      className={`text-sm font-semibold ${
                        isActive ? "text-cyan-100" : "text-cyan-200"
                      }`}
                    >
                      {demo.status === "Interactive Demo"
                        ? isActive
                          ? "Demo loaded below"
                          : "Open demo"
                        : isActive
                          ? "Concept preview loaded"
                          : "Preview demo concept"}
                    </p>

                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                        isActive
                          ? "border-cyan-300/50 bg-cyan-300/15 text-cyan-100"
                          : "border-white/10 bg-white/5 text-slate-300 group-hover:border-cyan-300/40 group-hover:text-cyan-100"
                      }`}
                      aria-hidden="true"
                    >
                      &rarr;
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {activeDemo && activeDemoMeta && (
          <section ref={detailRef} className="mt-12">
            <div className="mb-6 flex flex-col gap-3 rounded-3xl border border-cyan-300/15 bg-slate-950/50 p-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-cyan-300">
                  Selected Demo
                </p>
                <h3 className="mt-2 text-3xl font-bold text-white">
                  {activeDemoMeta.title}
                </h3>
                <p className="mt-3 max-w-3xl text-base leading-7 text-slate-300">
                  {activeDemoMeta.description}
                </p>

                <div className="mt-4 grid max-w-4xl gap-3 md:grid-cols-2">
                  <div className="rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
                      Real-world application
                    </p>
                    <p className="mt-1 text-sm leading-6 text-cyan-50/85">
                      {activeDemoMeta.application}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
                      Demonstrates
                    </p>
                    <p className="mt-1 text-sm leading-6 text-slate-200">
                      {activeDemoMeta.demonstrates}
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveDemo(null)}
                className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:bg-white/10"
              >
                Close demo
              </button>
            </div>

            {activeDemo === "hedging" ? (
              <RobustHedgingSimulator />
            ) : activeDemo === "model-risk" ? (
              <ModelRiskScorecard />
            ) : activeDemo === "hallucination" ? (
              <FinancialHallucinationDetector />
            ) : activeDemo === "ml-leakage" ? (
              <LeakageProofMLLab />
            ) : activeDemo === "finance-rag" ? (
              <MultiDocumentFinanceRAGDemo />
            ) : (
              <DemoPlaceholder demo={activeDemoMeta} />
            )}
          </section>
        )}
      </section>
    </main>
  );
}

type PulseMode = "market" | "credit" | "fraud";

type SignalRisk = "Low" | "Moderate" | "High" | "Critical";

type SignalPoint = {
  label: string;
  value: number;
};

type SignalReading = {
  metric: string;
  signal: string;
  risk: SignalRisk;
  points: SignalPoint[];
  eventLog: string[];
};

type FinanceSignalMode = {
  label: string;
  shortLabel: string;
  description: string;
  readings: SignalReading[];
};

type SignalAnalytics = {
  highPoint: SignalPoint;
  highIndex: number;
  lowPoint: SignalPoint;
  lowIndex: number;
  average: number;
  direction: "Rising" | "Falling" | "Mixed";
};

type SignalCursor = {
  svgX: number;
  svgY: number;
  value: number;
  periodLabel: string;
  nearestPoint: SignalPoint;
};

const signalChart = {
  viewBoxWidth: 340,
  viewBoxHeight: 260,
  plotWidth: 300,
  plotHeight: 178,
  leftPadding: 20,
  topPadding: 36,
  baselineY: 236,
  labelXOffset: 20,
  labelYOffset: 72,
  labelMinX: 38,
  labelMaxX: 300,
  labelMinY: 12,
  labelMaxY: 214,
} as const;

const signalModeOrder: PulseMode[] = ["market", "credit", "fraud"];

const signalModes: Record<PulseMode, FinanceSignalMode> = {
  market: {
    label: "Market Pulse",
    shortLabel: "Market",
    description: "Tracks volatility pressure and market stress behavior.",
    readings: [
      {
        metric: "Volatility",
        signal: "+18.4%",
        risk: "Moderate",
        points: [
          { label: "t-12", value: 34 },
          { label: "t-11", value: 48 },
          { label: "t-10", value: 41 },
          { label: "t-9", value: 62 },
          { label: "t-8", value: 55 },
          { label: "t-7", value: 72 },
          { label: "t-6", value: 61 },
          { label: "t-5", value: 79 },
          { label: "t-4", value: 66 },
          { label: "t-3", value: 74 },
          { label: "t-2", value: 70 },
          { label: "now", value: 84 },
        ],
        eventLog: [
          "Volatility regime moved above baseline.",
          "Liquidity buffer remains within review tolerance.",
          "Current signal is elevated but not blocked.",
        ],
      },
      {
        metric: "Volatility",
        signal: "+11.6%",
        risk: "Low",
        points: [
          { label: "t-12", value: 22 },
          { label: "t-11", value: 28 },
          { label: "t-10", value: 26 },
          { label: "t-9", value: 35 },
          { label: "t-8", value: 31 },
          { label: "t-7", value: 42 },
          { label: "t-6", value: 38 },
          { label: "t-5", value: 45 },
          { label: "t-4", value: 39 },
          { label: "t-3", value: 48 },
          { label: "t-2", value: 44 },
          { label: "now", value: 52 },
        ],
        eventLog: [
          "Market pulse normalized after earlier spike.",
          "High point is controlled within the active window.",
          "Signal can support monitoring mode.",
        ],
      },
    ],
  },
  credit: {
    label: "Credit Stress",
    shortLabel: "Credit",
    description: "Tracks borrower stress, repayment pressure, and default risk.",
    readings: [
      {
        metric: "Default Signal",
        signal: "+27.9%",
        risk: "High",
        points: [
          { label: "t-12", value: 22 },
          { label: "t-11", value: 28 },
          { label: "t-10", value: 36 },
          { label: "t-9", value: 44 },
          { label: "t-8", value: 53 },
          { label: "t-7", value: 61 },
          { label: "t-6", value: 68 },
          { label: "t-5", value: 74 },
          { label: "t-4", value: 81 },
          { label: "t-3", value: 78 },
          { label: "t-2", value: 86 },
          { label: "now", value: 91 },
        ],
        eventLog: [
          "Borrower stress is trending upward.",
          "Review gate: inspect validation assumptions.",
          "High signal requires analyst confirmation.",
        ],
      },
      {
        metric: "Default Signal",
        signal: "+34.1%",
        risk: "Critical",
        points: [
          { label: "t-12", value: 36 },
          { label: "t-11", value: 42 },
          { label: "t-10", value: 47 },
          { label: "t-9", value: 51 },
          { label: "t-8", value: 59 },
          { label: "t-7", value: 67 },
          { label: "t-6", value: 75 },
          { label: "t-5", value: 82 },
          { label: "t-4", value: 90 },
          { label: "t-3", value: 88 },
          { label: "t-2", value: 94 },
          { label: "now", value: 97 },
        ],
        eventLog: [
          "Credit stress crossed the critical review band.",
          "Decision use should require human review under demo rules.",
          "Primary driver is severity plus recent acceleration.",
        ],
      },
    ],
  },
  fraud: {
    label: "Fraud Spike",
    shortLabel: "Fraud",
    description: "Tracks anomaly movement and suspicious transaction behavior.",
    readings: [
      {
        metric: "Anomaly Score",
        signal: "+41.2%",
        risk: "Critical",
        points: [
          { label: "t-12", value: 16 },
          { label: "t-11", value: 20 },
          { label: "t-10", value: 27 },
          { label: "t-9", value: 24 },
          { label: "t-8", value: 39 },
          { label: "t-7", value: 35 },
          { label: "t-6", value: 56 },
          { label: "t-5", value: 48 },
          { label: "t-4", value: 74 },
          { label: "t-3", value: 61 },
          { label: "t-2", value: 92 },
          { label: "now", value: 87 },
        ],
        eventLog: [
          "Anomaly score spiked inside the latest window.",
          "High point requires explanation before routing.",
          "Fraud screen should preserve audit evidence.",
        ],
      },
      {
        metric: "Anomaly Score",
        signal: "+29.7%",
        risk: "High",
        points: [
          { label: "t-12", value: 18 },
          { label: "t-11", value: 24 },
          { label: "t-10", value: 29 },
          { label: "t-9", value: 33 },
          { label: "t-8", value: 45 },
          { label: "t-7", value: 40 },
          { label: "t-6", value: 58 },
          { label: "t-5", value: 54 },
          { label: "t-4", value: 69 },
          { label: "t-3", value: 64 },
          { label: "t-2", value: 77 },
          { label: "now", value: 72 },
        ],
        eventLog: [
          "Fraud pressure remains elevated but below block level.",
          "Recent signal is lower than the window peak.",
          "Reviewer should inspect the top anomaly cluster.",
        ],
      },
    ],
  },
};

function FinanceSignalVisualizer() {
  const [mode, setMode] = useState<PulseMode>("market");
  const [frame, setFrame] = useState(0);
  const [countdown, setCountdown] = useState(10);
  const [cursor, setCursor] = useState<SignalCursor | null>(null);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setCountdown((currentCountdown) => {
        if (currentCountdown > 1) {
          return currentCountdown - 1;
        }

        setMode((currentMode) => {
          const currentIndex = signalModeOrder.indexOf(currentMode);
          const nextIndex = (currentIndex + 1) % signalModeOrder.length;

          return signalModeOrder[nextIndex];
        });

        setFrame((currentFrame) => currentFrame + 1);

        return 10;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  const activeMode = signalModes[mode];
  const activeReading =
    activeMode.readings[frame % activeMode.readings.length];

  const analytics = useMemo(
    () => analyzeSignal(activeReading.points),
    [activeReading.points]
  );

  const chartPath = useMemo(
    () => buildSignalPath(activeReading.points),
    [activeReading.points]
  );

  const chartAreaPath = useMemo(
    () => buildSignalAreaPath(activeReading.points),
    [activeReading.points]
  );

  const lowCoordinates = getSignalCoordinates(
    analytics.lowPoint.value,
    analytics.lowIndex,
    activeReading.points.length
  );
  const highCoordinates = getSignalCoordinates(
    analytics.highPoint.value,
    analytics.highIndex,
    activeReading.points.length
  );

  function handleSignalModeClick(nextMode: PulseMode) {
    setMode(nextMode);
    setFrame((currentFrame) => currentFrame + 1);
    setCountdown(10);
  }

  function handleChartMouseMove(event: MouseEvent<HTMLDivElement>) {
    setCursor(getSignalCursor(event, activeReading.points));
  }

  const countdownAnimation =
    countdown <= 2
      ? "countdown-blink 0.32s ease-in-out infinite"
      : countdown <= 4
        ? "countdown-blink 0.62s ease-in-out infinite"
        : undefined;

  return (
    <div className="mt-10 overflow-hidden rounded-[2rem] border border-cyan-300/15 bg-slate-950/70 p-5 shadow-inner shadow-cyan-950/30">
      <style>
        {`
          @keyframes signal-draw {
            from { stroke-dashoffset: 620; }
            to { stroke-dashoffset: 0; }
          }

          @keyframes marker-opacity {
            0%, 100% { opacity: 0.52; }
            50% { opacity: 1; }
          }

          @keyframes base-glow {
            0%, 100% { opacity: 0.28; }
            50% { opacity: 0.85; }
          }

          @keyframes countdown-blink {
            0%, 100% {
              opacity: 1;
              box-shadow: 0 0 0 rgba(34, 211, 238, 0);
            }

            50% {
              opacity: 0.48;
              box-shadow: 0 0 18px rgba(34, 211, 238, 0.42);
            }
          }
        `}
      </style>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-xs uppercase tracking-[0.3em] text-cyan-300">
              Simulated Finance Signal
            </p>

            <span
              className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-100 transition ${
                countdown <= 4
                  ? "border-cyan-200/60 bg-cyan-300/20"
                  : "border-cyan-300/20 bg-cyan-300/10"
              }`}
              style={{ animation: countdownAnimation }}
            >
              Auto {countdown}s
            </span>
          </div>

          <h3 className="mt-2 text-2xl font-bold text-white">
            {activeMode.label}
          </h3>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Auto-cycling demo signal monitor with typed scenarios,
            calculated high/low markers, and state-driven risk badges.
          </p>

          <p className="mt-2 text-xs leading-5 text-cyan-100">
            Simulated demo signals only: not live market, credit, fraud, or
            investment signals.
          </p>
        </div>

        <div className="rounded-2xl border border-cyan-300/20 bg-cyan-300/10 px-4 py-3 text-right shadow-[0_0_28px_rgba(34,211,238,0.12)]">
          <p className="text-xs uppercase tracking-[0.2em] text-cyan-200">
            {activeReading.metric}
          </p>

          <p className="mt-1 text-2xl font-bold text-white">
            {activeReading.signal}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_0.72fr]">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#030b1f] p-4">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(34,211,238,0.16),transparent_34%),radial-gradient(circle_at_84%_22%,rgba(14,165,233,0.13),transparent_30%)]" />

          <div
            className="relative h-[22rem] cursor-crosshair overflow-hidden rounded-2xl border border-cyan-300/10 bg-slate-950/30"
            onMouseMove={handleChartMouseMove}
            onMouseLeave={() => setCursor(null)}
          >
            <div className="absolute inset-x-4 top-1/2 h-px bg-cyan-300/20" />
            <div className="absolute inset-x-4 top-1/4 h-px bg-cyan-300/10" />
            <div className="absolute inset-x-4 top-3/4 h-px bg-cyan-300/10" />

            <div
              className="absolute bottom-12 left-10 right-10 h-10 rounded-full bg-cyan-300/10 blur-2xl"
              style={{ animation: "base-glow 3.2s ease-in-out infinite" }}
            />

            <svg
              viewBox="0 0 340 260"
              role="img"
              aria-label={`${activeMode.label} chart`}
              className="relative h-full w-full"
            >
              <defs>
                <linearGradient
                  id={`signal-area-${mode}`}
                  x1="0"
                  x2="0"
                  y1="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="rgb(34 211 238)"
                    stopOpacity="0.32"
                  />
                  <stop
                    offset="100%"
                    stopColor="rgb(34 211 238)"
                    stopOpacity="0.02"
                  />
                </linearGradient>

                <filter id={`signal-glow-${mode}`}>
                  <feGaussianBlur stdDeviation="3.6" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                <radialGradient id={`scan-pulse-${mode}`}>
                  <stop
                    offset="0%"
                    stopColor="rgb(165 243 252)"
                    stopOpacity="0.75"
                  />
                  <stop
                    offset="42%"
                    stopColor="rgb(34 211 238)"
                    stopOpacity="0.3"
                  />
                  <stop
                    offset="100%"
                    stopColor="rgb(34 211 238)"
                    stopOpacity="0"
                  />
                </radialGradient>
              </defs>

              <g key={`scan-${mode}-${frame}`} pointerEvents="none">
                <line
                  x1={lowCoordinates.x}
                  y1={lowCoordinates.y}
                  x2={highCoordinates.x}
                  y2={highCoordinates.y}
                  stroke="rgb(34 211 238)"
                  strokeLinecap="round"
                  strokeWidth="16"
                  strokeOpacity="0.14"
                >
                  <animate
                    attributeName="stroke-opacity"
                    dur="5s"
                    keyTimes="0;0.12;0.82;1"
                    repeatCount="indefinite"
                    values="0;0.18;0.18;0"
                  />
                </line>

                <circle
                  cx={lowCoordinates.x}
                  cy={lowCoordinates.y}
                  r="24"
                  fill={`url(#scan-pulse-${mode})`}
                >
                  <animate
                    attributeName="cx"
                    dur="5s"
                    from={lowCoordinates.x}
                    repeatCount="indefinite"
                    to={highCoordinates.x}
                  />
                  <animate
                    attributeName="cy"
                    dur="5s"
                    from={lowCoordinates.y}
                    repeatCount="indefinite"
                    to={highCoordinates.y}
                  />
                  <animate
                    attributeName="opacity"
                    dur="5s"
                    keyTimes="0;0.12;0.82;1"
                    repeatCount="indefinite"
                    values="0;0.95;0.95;0"
                  />
                </circle>
              </g>

              <path
                key={`area-${mode}-${frame}`}
                d={chartAreaPath}
                fill={`url(#signal-area-${mode})`}
                opacity="0.95"
              />

              <path
                key={`glow-${mode}-${frame}`}
                d={chartPath}
                fill="none"
                stroke="rgb(34 211 238)"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="9"
                strokeOpacity="0.16"
                filter={`url(#signal-glow-${mode})`}
              />

              <path
                key={`line-${mode}-${frame}`}
                d={chartPath}
                fill="none"
                stroke="rgb(34 211 238)"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="4"
                strokeDasharray="620"
                style={{ animation: "signal-draw 2.7s ease-out both" }}
              />

              {activeReading.points.map((point, index) => {
                const coordinates = getSignalCoordinates(
                  point.value,
                  index,
                  activeReading.points.length
                );

                const isHighPoint =
                  point.label === analytics.highPoint.label &&
                  point.value === analytics.highPoint.value;

                const isLowPoint =
                  point.label === analytics.lowPoint.label &&
                  point.value === analytics.lowPoint.value;

                return (
                  <g key={`${mode}-${frame}-${point.label}`}>
                    {(isHighPoint || isLowPoint) && (
                      <circle
                        cx={coordinates.x}
                        cy={coordinates.y}
                        r={12}
                        fill="transparent"
                        stroke={
                          isHighPoint
                            ? "rgb(248 113 113)"
                            : "rgb(45 212 191)"
                        }
                        strokeOpacity="0.85"
                        strokeWidth="2"
                        style={{ animation: "marker-opacity 1.8s ease-in-out infinite" }}
                      />
                    )}

                    <circle
                      cx={coordinates.x}
                      cy={coordinates.y}
                      r={point.label === "now" ? 6 : 4}
                      fill="rgb(34 211 238)"
                      opacity={point.label === "now" ? 1 : 0.72}
                    />
                  </g>
                );
              })}

              <SignalPointLabel
                label="High"
                point={analytics.highPoint}
                index={analytics.highIndex}
                totalPoints={activeReading.points.length}
                tone="high"
              />

              <SignalPointLabel
                label="Low"
                point={analytics.lowPoint}
                index={analytics.lowIndex}
                totalPoints={activeReading.points.length}
                tone="low"
              />

              {cursor && <SignalCursorOverlay cursor={cursor} />}
            </svg>

            <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-sm font-medium text-cyan-100/70">
              <span>t-12</span>
              <span>signal window</span>
              <span>now</span>
            </div>

            <div className="pointer-events-none absolute left-4 top-3 z-10 w-44 rounded-xl border border-cyan-300/25 bg-slate-950/80 px-3 py-2 text-[10px] shadow-[0_0_18px_rgba(34,211,238,0.1)] backdrop-blur">
              <p className="font-semibold uppercase tracking-[0.16em] text-cyan-300">
                Coordinates
              </p>
              <p className="mt-0.5 font-mono text-cyan-100">
                X {cursor ? cursor.svgX : "--"} / Y{" "}
                {cursor ? cursor.svgY : "--"}
              </p>
              <p className="mt-0.5 truncate text-xs font-semibold text-sky-300">
                {cursor
                  ? `${cursor.periodLabel} value ${cursor.value}`
                  : "Hover over chart"}
              </p>
            </div>
          </div>

          <div className="relative mt-5 flex min-h-[16rem] flex-col items-center justify-center">
            <div className="w-full max-w-[14rem]">
              <p className="mb-3 text-center text-sm font-semibold uppercase tracking-[0.22em] text-cyan-200">
                Signal summary
              </p>

              <div className="grid auto-rows-fr gap-3">
                <SignalMiniStat
                  label="Window"
                  value="12 periods"
                  detail="Rolling sample used for the plotted line, high/low tags, and hover coordinates."
                />
                <SignalMiniStat
                  label="Average"
                  value={`${analytics.average}`}
                  detail="Mean signal level across the active scenario; updates as the mini model rotates."
                />
                <SignalMiniStat
                  label="Trend"
                  value={analytics.direction}
                  detail="Direction is calculated from the active path and summarized for quick review."
                />
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-3">
          {signalModeOrder.map((key) => {
            const isActive = key === mode;
            const item = signalModes[key];
            const reading = getModeReading(key, frame);

            return (
              <button
                key={key}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSignalModeClick(key)}
                className={`rounded-2xl border p-4 text-left transition ${
                  isActive
                    ? "border-cyan-300/60 bg-cyan-300/10 shadow-[0_0_24px_rgba(34,211,238,0.14)]"
                    : "border-white/10 bg-white/[0.04] hover:border-cyan-300/35 hover:bg-white/[0.07]"
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold leading-6 text-white">
                      {item.label}
                    </p>
                    <p className="mt-2 text-sm leading-5 text-slate-400">
                      {item.description}
                    </p>
                  </div>

                  <span className={getSignalRiskBadgeClass(reading.risk)}>
                    {reading.risk}
                  </span>
                </div>

                <p className="mt-4 text-sm leading-5 text-slate-300">
                  {reading.metric}:{" "}
                  <span className="font-semibold text-cyan-100">
                    {reading.signal}
                  </span>
                </p>

                {isActive && (
                  <div className="mt-3 space-y-2">
                    {reading.eventLog.map((event) => (
                      <p
                        key={event}
                        className="rounded-xl border border-cyan-300/10 bg-slate-950/70 px-3 py-2 text-sm leading-6 text-slate-200"
                      >
                        {event}
                      </p>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function SignalPointLabel({
  label,
  point,
  index,
  totalPoints,
  tone,
}: {
  label: string;
  point: SignalPoint;
  index: number;
  totalPoints: number;
  tone: "high" | "low";
}) {
  const coordinates = getSignalCoordinates(point.value, index, totalPoints);
  const labelX = clampNumber(
    coordinates.x + signalChart.labelXOffset,
    signalChart.labelMinX,
    signalChart.labelMaxX
  );
  const labelY = clampNumber(
    coordinates.y - signalChart.labelYOffset,
    signalChart.labelMinY,
    signalChart.labelMaxY
  );
  const fill = tone === "high" ? "rgb(248 113 113)" : "rgb(45 212 191)";

  return (
    <g>
      <rect
        x={labelX - 28}
        y={labelY - 12}
        width="56"
        height="24"
        rx="12"
        fill="rgb(2 8 23)"
        stroke={fill}
        strokeOpacity="0.58"
      />
      <text
        x={labelX}
        y={labelY + 4}
        textAnchor="middle"
        fill={fill}
        fontSize="11"
        fontWeight="700"
      >
        {label} {point.value}
      </text>
    </g>
  );
}

function SignalCursorOverlay({ cursor }: { cursor: SignalCursor }) {
  return (
    <g aria-hidden="true">
      <line
        x1={cursor.svgX}
        x2={cursor.svgX}
        y1="18"
        y2="236"
        stroke="rgb(125 211 252)"
        strokeDasharray="4 5"
        strokeOpacity="0.48"
      />
      <line
        x1="12"
        x2="328"
        y1={cursor.svgY}
        y2={cursor.svgY}
        stroke="rgb(125 211 252)"
        strokeDasharray="4 5"
        strokeOpacity="0.42"
      />
      <circle
        cx={cursor.svgX}
        cy={cursor.svgY}
        r="6"
        fill="rgb(34 211 238)"
        stroke="rgb(2 8 23)"
        strokeWidth="2"
      />
    </g>
  );
}

function SignalMiniStat({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="flex min-h-[8.5rem] flex-col justify-center rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-4">
      <p className="text-[11px] uppercase tracking-[0.18em] text-cyan-300">
        {label}
      </p>
      <p className="mt-2 text-xl font-semibold leading-tight text-white">{value}</p>
      <p className="mt-2 text-xs leading-5 text-slate-300">{detail}</p>
    </div>
  );
}

function getModeReading(mode: PulseMode, frame: number): SignalReading {
  const modeConfig = signalModes[mode];

  return modeConfig.readings[frame % modeConfig.readings.length];
}

function getSignalCursor(
  event: MouseEvent<HTMLDivElement>,
  points: SignalPoint[]
): SignalCursor {
  const bounds = event.currentTarget.getBoundingClientRect();
  const rawX = event.clientX - bounds.left;
  const rawY = event.clientY - bounds.top;
  const svgX = Math.round(
    clampNumber(
      (rawX / bounds.width) * signalChart.viewBoxWidth,
      0,
      signalChart.viewBoxWidth
    )
  );
  const svgY = Math.round(
    clampNumber(
      (rawY / bounds.height) * signalChart.viewBoxHeight,
      0,
      signalChart.viewBoxHeight
    )
  );
  const pointIndex = getNearestSignalPointIndex(svgX, points.length);
  const nearestPoint = points[pointIndex] ?? { label: "n/a", value: 0 };
  const value = Math.round(
    clampNumber(
      ((signalChart.topPadding + signalChart.plotHeight - svgY) /
        signalChart.plotHeight) *
        100,
      0,
      100
    )
  );

  return {
    svgX,
    svgY,
    value,
    periodLabel: nearestPoint.label,
    nearestPoint,
  };
}

function getNearestSignalPointIndex(svgX: number, totalPoints: number): number {
  if (totalPoints <= 1) {
    return 0;
  }

  const plotPercent =
    (svgX - signalChart.leftPadding) / signalChart.plotWidth;
  const rawIndex = Math.round(plotPercent * (totalPoints - 1));

  return Math.round(clampNumber(rawIndex, 0, totalPoints - 1));
}

function analyzeSignal(points: SignalPoint[]): SignalAnalytics {
  const fallbackPoint = { label: "n/a", value: 0 };

  if (points.length === 0) {
    return {
      highPoint: fallbackPoint,
      highIndex: 0,
      lowPoint: fallbackPoint,
      lowIndex: 0,
      average: 0,
      direction: "Mixed",
    };
  }

  const firstPoint = points[0];
  let highPoint = firstPoint;
  let lowPoint = firstPoint;
  let highIndex = 0;
  let lowIndex = 0;

  points.forEach((point, index) => {
    if (point.value > highPoint.value) {
      highPoint = point;
      highIndex = index;
    }

    if (point.value < lowPoint.value) {
      lowPoint = point;
      lowIndex = index;
    }
  });

  const total = points.reduce((sum, point) => sum + point.value, 0);
  const average = Math.round((total / points.length) * 10) / 10;
  const firstValue = firstPoint.value;
  const lastValue = points[points.length - 1]?.value ?? firstValue;

  return {
    highPoint,
    highIndex,
    lowPoint,
    lowIndex,
    average,
    direction: getSignalDirection(firstValue, lastValue),
  };
}

function getSignalDirection(
  firstValue: number,
  lastValue: number
): SignalAnalytics["direction"] {
  const difference = lastValue - firstValue;

  if (difference >= 8) return "Rising";
  if (difference <= -8) return "Falling";

  return "Mixed";
}

function getSignalCoordinates(
  value: number,
  index: number,
  totalPoints: number
): { x: number; y: number } {
  const denominator = Math.max(totalPoints - 1, 1);
  const x =
    signalChart.leftPadding + (index / denominator) * signalChart.plotWidth;
  const y =
    signalChart.topPadding +
    signalChart.plotHeight -
    (value / 100) * signalChart.plotHeight;

  return { x, y };
}

function buildSignalPath(points: SignalPoint[]): string {
  return points
    .map((point, index) => {
      const { x, y } = getSignalCoordinates(point.value, index, points.length);

      return `${index === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(" ");
}

function buildSignalAreaPath(points: SignalPoint[]): string {
  if (points.length === 0) {
    return "";
  }

  const linePath = buildSignalPath(points);
  const firstPoint = getSignalCoordinates(points[0].value, 0, points.length);
  const lastPoint = getSignalCoordinates(
    points[points.length - 1].value,
    points.length - 1,
    points.length
  );

  return `${linePath} L ${lastPoint.x.toFixed(1)} ${
    signalChart.baselineY
  } L ${firstPoint.x.toFixed(1)} ${signalChart.baselineY} Z`;
}

function getSignalRiskBadgeClass(risk: SignalRisk): string {
  const base = "rounded-full border px-2.5 py-1 text-xs font-semibold";

  if (risk === "Critical") {
    return `${base} border-red-300/30 bg-red-400/10 text-red-100`;
  }

  if (risk === "High") {
    return `${base} border-orange-300/30 bg-orange-400/10 text-orange-100`;
  }

  if (risk === "Moderate") {
    return `${base} border-yellow-300/30 bg-yellow-400/10 text-yellow-100`;
  }

  return `${base} border-emerald-300/30 bg-emerald-400/10 text-emerald-100`;
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function DemoPlaceholder({ demo }: { demo: DemoMeta }) {
  return (
    <section className="rounded-[2rem] border border-cyan-300/15 bg-white/[0.04] p-8">
      <p className="text-xs uppercase tracking-[0.3em] text-cyan-300">
        {demo.eyebrow}
      </p>

      <h4 className="mt-3 text-3xl font-bold text-white">{demo.title}</h4>

      <p className="mt-4 max-w-3xl text-base leading-8 text-slate-300">
        This module has been designed and framed, but the live interactive
        implementation is coming next. The current model-risk demo is the first
        completed production-style module in the lab.
      </p>

      <div className="mt-6 rounded-2xl border border-white/10 bg-slate-950/60 p-5">
        <p className="text-sm font-semibold text-white">Planned build focus</p>

        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-slate-300">
          <li>Typed domain logic</li>
          <li>Interactive UI with scenario controls</li>
          <li>Structured JSON output</li>
          <li>Audit-friendly review workflow</li>
          <li>Senior-style product patterns</li>
        </ul>
      </div>
    </section>
  );
}





