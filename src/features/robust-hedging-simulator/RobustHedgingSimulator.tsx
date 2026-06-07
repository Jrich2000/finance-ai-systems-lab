"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import {
  buildHedgingSimulationReport,
  hedgeStrategies,
  simulateHedgingStrategy,
  type HedgeChartPoint,
  type HedgeDecisionOverride,
  type HedgeInput,
  type HedgeRiskLevel,
  type HedgeStrategy,
  type HedgeStrategyResult,
} from "./hedging-simulator-engine";
import { ScoreMethodologyPanel } from "../../components/ScoreMethodologyPanel";
import { hedgingPresets } from "./hedging-presets";

const PREVIEW_REPORT_TIMESTAMP = "generated-on-copy-or-download";
const AUTO_PRESET_SECONDS = 45;
const TYPEWRITER_DURATION_MS = 3000;
const TYPEWRITER_FRAME_MS = 35;
const PNL_CHART_WIDTH = 420;
const PNL_CHART_HEIGHT = 300;
const PNL_CHART_LEFT = 34;
const PNL_CHART_RIGHT = 390;
const PNL_CHART_TOP = 54;
const PNL_CHART_BOTTOM = 236;
const PNL_CHART_LABEL_Y = 276;
const PNL_CHART_PLOT_WIDTH = PNL_CHART_RIGHT - PNL_CHART_LEFT;
const PNL_CHART_PLOT_HEIGHT = PNL_CHART_BOTTOM - PNL_CHART_TOP;

type HedgeChartCursor = {
  svgX: number;
  svgY: number;
  marketMovePct: number;
  unhedgedPnl: number;
  hedgedPnl: number;
};

type SliderDefinition = {
  key: keyof HedgeInput;
  label: string;
  description: string;
  min: number;
  max: number;
  step: number;
  suffix: string;
};

const sliderDefinitions: SliderDefinition[] = [
  {
    key: "portfolioValue",
    label: "Portfolio value",
    description: "Total exposure being evaluated in millions.",
    min: 5,
    max: 500,
    step: 5,
    suffix: "M",
  },
  {
    key: "marketMovePct",
    label: "Market move",
    description: "Stress move applied to the exposed portfolio.",
    min: -40,
    max: 30,
    step: 1,
    suffix: "%",
  },
  {
    key: "hedgeRatioPct",
    label: "Hedge ratio",
    description: "Percent of exposure covered by the hedge.",
    min: 0,
    max: 125,
    step: 5,
    suffix: "%",
  },
  {
    key: "volatilityShockPct",
    label: "Volatility shock",
    description: "Stress adjustment that increases option and rebalancing cost.",
    min: 0,
    max: 100,
    step: 5,
    suffix: "%",
  },
  {
    key: "transactionCostBps",
    label: "Transaction cost",
    description: "Estimated fees, spread, and execution cost.",
    min: 0,
    max: 100,
    step: 2,
    suffix: " bps",
  },
  {
    key: "liquidityPenaltyBps",
    label: "Liquidity penalty",
    description: "Additional cost from stressed liquidity conditions.",
    min: 0,
    max: 140,
    step: 5,
    suffix: " bps",
  },
  {
    key: "correlationStressPct",
    label: "Correlation stress",
    description: "How much hedge reliability weakens under stress.",
    min: 0,
    max: 80,
    step: 5,
    suffix: "%",
  },
  {
    key: "optionPremiumPct",
    label: "Option premium",
    description: "Base option premium used for put and collar strategies.",
    min: 0,
    max: 10,
    step: 0.2,
    suffix: "%",
  },
  {
    key: "downsideStrikePct",
    label: "Downside strike",
    description: "Loss threshold where option protection begins.",
    min: 0,
    max: 25,
    step: 1,
    suffix: "%",
  },
  {
    key: "collarCapPct",
    label: "Collar cap",
    description: "Upside cap where collar gives away gains.",
    min: 4,
    max: 35,
    step: 1,
    suffix: "%",
  },
];

export function RobustHedgingSimulator() {
  const [selectedStrategy, setSelectedStrategy] =
    useState<HedgeStrategy>("Forward Hedge");
  const [selectedPresetId, setSelectedPresetId] = useState(hedgingPresets[0].id);
  const [input, setInput] = useState<HedgeInput>(hedgingPresets[0].input);
  const [copied, setCopied] = useState(false);
  const [isAutoCycling, setIsAutoCycling] = useState(true);
  const [presetCountdown, setPresetCountdown] = useState(AUTO_PRESET_SECONDS);
  const [typingProgress, setTypingProgress] = useState(1);
  const typingIntervalRef = useRef<number | null>(null);

  const result = useMemo(
    () => simulateHedgingStrategy(selectedStrategy, input),
    [selectedStrategy, input]
  );
  const orderedComparison = useMemo(
    () =>
      orderStrategyComparison(
        result.comparison,
        result.selectedStrategy,
        result.highestRankedStrategy
      ),
    [result.comparison, result.highestRankedStrategy, result.selectedStrategy]
  );
  const highestRankedLabel =
    result.highestRankedStrategy ?? "Not applicable - hedge ratio is 0%";

  const previewReport = useMemo(
    () => buildHedgingSimulationReport(result, PREVIEW_REPORT_TIMESTAMP),
    [result]
  );

  const clearTypewriter = useCallback(() => {
    if (typingIntervalRef.current !== null) {
      window.clearInterval(typingIntervalRef.current);
      typingIntervalRef.current = null;
    }

    setTypingProgress(1);
  }, []);

  const startTypewriter = useCallback(() => {
    clearTypewriter();
    setTypingProgress(0);

    const startedAt = Date.now();

    typingIntervalRef.current = window.setInterval(() => {
      const progress = Math.min(
        (Date.now() - startedAt) / TYPEWRITER_DURATION_MS,
        1
      );

      setTypingProgress(progress);

      if (progress >= 1 && typingIntervalRef.current !== null) {
        window.clearInterval(typingIntervalRef.current);
        typingIntervalRef.current = null;
      }
    }, TYPEWRITER_FRAME_MS);
  }, [clearTypewriter]);

  const applyPreset = useCallback(
    (presetId: string) => {
      const preset = hedgingPresets.find((item) => item.id === presetId);

      if (!preset) return;

      setSelectedPresetId(preset.id);
      setSelectedStrategy(preset.strategy);
      setInput(preset.input);
      setCopied(false);
      setPresetCountdown(AUTO_PRESET_SECONDS);
      startTypewriter();
    },
    [startTypewriter]
  );

  useEffect(() => {
    return () => {
      if (typingIntervalRef.current !== null) {
        window.clearInterval(typingIntervalRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isAutoCycling) return;

    const intervalId = window.setInterval(() => {
      setPresetCountdown((currentCountdown) => {
        if (currentCountdown > 1) {
          return currentCountdown - 1;
        }

        const currentIndex = hedgingPresets.findIndex(
          (preset) => preset.id === selectedPresetId
        );
        const nextPreset =
          hedgingPresets[
            (Math.max(currentIndex, 0) + 1) % hedgingPresets.length
          ];

        applyPreset(nextPreset.id);

        return AUTO_PRESET_SECONDS;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [applyPreset, isAutoCycling, selectedPresetId]);

  function updateInput(key: keyof HedgeInput, value: number) {
    clearTypewriter();
    setInput((current) => ({
      ...current,
      [key]: value,
    }));
    setSelectedPresetId("custom");
    setCopied(false);
    setPresetCountdown(AUTO_PRESET_SECONDS);
  }

  function resetPresetTimer() {
    setIsAutoCycling(true);
    setPresetCountdown(AUTO_PRESET_SECONDS);
  }

  function buildExportReport() {
    return buildHedgingSimulationReport(result, new Date().toISOString());
  }

  async function copyReportToClipboard() {
    await navigator.clipboard.writeText(
      JSON.stringify(buildExportReport(), null, 2)
    );

    setCopied(true);

    window.setTimeout(() => {
      setCopied(false);
    }, 1600);
  }

  function downloadReport() {
    const file = new Blob([JSON.stringify(buildExportReport(), null, 2)], {
      type: "application/json",
    });

    const url = URL.createObjectURL(file);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = "jakob-rich-robust-hedging-report.json";
    anchor.click();

    URL.revokeObjectURL(url);
  }

  return (
    <section className="mt-20 rounded-[2rem] border border-cyan-300/20 bg-white/[0.04] p-6 shadow-2xl shadow-cyan-950/40 md:p-8">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-cyan-300/15 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">
            Working Demo 04
          </p>

          <h2 className="mt-3 text-3xl font-bold text-white md:text-4xl">
            Robust Hedging Simulator
          </h2>

          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 md:text-base">
            A quant finance risk console for stress-testing hedge strategies
            against market moves, volatility shocks, transaction costs,
            liquidity penalties, and correlation breakdown.
          </p>

          <p className="mt-3 max-w-3xl text-sm leading-6 text-cyan-100/80">
            Stress presets, strategy choices, and sliders run through one hedge
            scoring engine. The chart, comparison cards, risk score, review
            gates, audit trail, and JSON report stay connected.
          </p>
        </div>

        <div className="rounded-2xl border border-cyan-300/25 bg-cyan-300/10 px-5 py-4">
          <p className="text-sm text-cyan-100">Created by</p>
          <p className="text-xl font-semibold text-white">Jakob Rich</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">
          <div className="rounded-3xl border border-cyan-300/15 bg-slate-950/60 p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                  Stress Presets
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Auto-rotates through hedge stresses unless the timer is
                  paused.
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    isAutoCycling
                      ? "border-cyan-300/30 bg-cyan-300/10 text-cyan-100"
                      : "border-white/10 bg-white/5 text-slate-300"
                  }`}
                >
                  {isAutoCycling ? `Next in ${presetCountdown}s` : "Timer paused"}
                </span>

                <button
                  type="button"
                  onClick={() => {
                    setIsAutoCycling((current) => !current);
                    setPresetCountdown(AUTO_PRESET_SECONDS);
                  }}
                  className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-300/20"
                >
                  {isAutoCycling ? "Pause timer" : "Resume timer"}
                </button>

                <button
                  type="button"
                  onClick={resetPresetTimer}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-white transition hover:bg-white/10"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {hedgingPresets.map((preset) => {
                const isActive = selectedPresetId === preset.id;

                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => applyPreset(preset.id)}
                    className={`rounded-2xl border p-4 text-left transition ${
                      isActive
                        ? "border-cyan-300/60 bg-cyan-300/10 shadow-[0_0_24px_rgba(34,211,238,0.14)]"
                        : "border-white/10 bg-white/[0.04] hover:border-cyan-300/40 hover:bg-white/[0.06]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold text-white">
                        {preset.label}
                      </p>

                      <span className={getRiskBadgeClass(preset.riskHint)}>
                        {preset.riskHint}
                      </span>
                    </div>

                    <p className="mt-2 text-xs leading-5 text-slate-400">
                      {preset.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-5">
            <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
              Hedge Strategy
            </p>

            <div className="mt-4 grid gap-3">
              {hedgeStrategies.map((strategy) => {
                const isActive = selectedStrategy === strategy;

                return (
                  <button
                    key={strategy}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => {
                      clearTypewriter();
                      setSelectedStrategy(strategy);
                      setSelectedPresetId("custom");
                      setPresetCountdown(AUTO_PRESET_SECONDS);
                    }}
                    className={`rounded-2xl border p-4 text-left transition ${
                      isActive
                        ? "border-cyan-300/60 bg-cyan-300/10"
                        : "border-white/10 bg-white/[0.04] hover:border-cyan-300/35 hover:bg-white/[0.06]"
                    }`}
                  >
                    <p className="font-semibold text-white">
                      {strategy}
                    </p>
                    <p className="mt-1 text-xs leading-5 text-slate-400">
                      {getStrategyDescription(strategy)}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-5">
            <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
              Stress Controls
            </p>

            <div className="mt-5 space-y-5">
              {sliderDefinitions.map((definition) => (
                <SliderControl
                  key={definition.key}
                  definition={definition}
                  value={input[definition.key]}
                  onChange={(value) => updateInput(definition.key, value)}
                />
              ))}
            </div>
          </div>

          <HedgeSupportSignal
            result={result.selectedResult}
            riskLevel={result.riskLevel}
            decisionOverride={result.decisionOverride}
          />
        </div>

        <div className="flex h-full flex-col gap-6">
          <div className="rounded-3xl border border-cyan-300/20 bg-slate-900 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                  Hedge Risk Score
                </p>

                <p className="mt-3 text-6xl font-bold text-white">
                  {result.riskScore}
                </p>
              </div>

              <span className={getRiskBadgeClass(result.riskLevel)}>
                {result.riskLevel}
              </span>
            </div>

            <p className="mt-5 text-sm leading-6 text-slate-300">
              {getTypedText(result.summary, typingProgress)}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <DecisionBox
                label="Selected"
                value={getTypedText(result.selectedStrategy, typingProgress)}
              />
              <DecisionBox
                label="Highest-ranked"
                value={getTypedText(highestRankedLabel, typingProgress)}
              />
              <DecisionBox
                label="Review decision"
                value={getTypedText(result.approvalDecision, typingProgress)}
              />
              <DecisionBox
                label="Effectiveness"
                value={getTypedText(
                  `${result.selectedResult.hedgeEffectivenessPct}%`,
                  typingProgress
                )}
              />
            </div>

            <ScoreMethodologyPanel
              formula={result.scoreMethodology.formula}
              thresholds={result.scoreMethodology.thresholds}
              breakdown={[
                {
                  label: "Downside residual",
                  value: result.riskScoreBreakdown.downsideResidual,
                },
                {
                  label: "Stress penalty",
                  value: result.riskScoreBreakdown.stressPenalty,
                },
                {
                  label: "Cost penalty",
                  value: result.riskScoreBreakdown.costPenalty,
                },
                {
                  label: "Over-hedge penalty",
                  value: result.riskScoreBreakdown.overHedgePenalty,
                },
              ]}
            />
          </div>

          <div className="flex flex-1 flex-col justify-center rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                  Stress-Tested P&L
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Unhedged portfolio versus selected hedge across market moves.
                </p>
              </div>

              <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-100">
                $ millions
              </span>
            </div>

            <HedgePnlChart series={result.chartSeries} />

            <div className="mt-5 grid auto-rows-fr grid-cols-2 gap-4">
              <MetricCard
                label="Unhedged P&L"
                value={getTypedText(
                  `$${result.selectedResult.unhedgedPnl}M`,
                  typingProgress
                )}
                className="min-h-24"
              />
              <MetricCard
                label="Hedged P&L"
                value={getTypedText(
                  `$${result.selectedResult.hedgedPnl}M`,
                  typingProgress
                )}
                className="min-h-24"
              />
              <MetricCard
                label="Hedge cost"
                value={getTypedText(
                  `$${result.selectedResult.hedgeCost}M`,
                  typingProgress
                )}
                className="min-h-24"
              />
              <MetricCard
                label="Residual"
                value={getTypedText(
                  `${result.selectedResult.residualExposurePct}%`,
                  typingProgress
                )}
                className="min-h-24"
              />
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
              Strategy Comparison
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Strategy score ranks simulated hedge attractiveness under the
              selected scenario. Higher strategy score is better; hedge risk
              score is worse when higher.
            </p>

            <div className="mt-4 grid gap-3">
              {orderedComparison.map((strategyResult) => (
                <StrategyComparisonCard
                  key={strategyResult.strategy}
                  result={strategyResult}
                  isRecommended={
                    result.highestRankedStrategy !== null &&
                    strategyResult.strategy === result.highestRankedStrategy
                  }
                  isSelected={
                    strategyResult.strategy === result.selectedStrategy
                  }
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="flex h-full min-h-0 min-w-0 flex-col rounded-3xl border border-white/10 bg-white/[0.04] p-6">
          <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
            Review Gates
          </p>

          <div className="mt-4 space-y-3">
            {result.reviewGates.map((gate) => (
              <div
                key={gate}
                className="rounded-2xl border border-white/10 bg-slate-950/60 p-3 text-sm leading-6 text-slate-300"
              >
                {gate}
              </div>
            ))}
          </div>

          <p className="mt-6 text-sm uppercase tracking-[0.25em] text-cyan-300">
            Audit Trail
          </p>

          <ul className="mt-4 space-y-3">
            {result.auditTrail.map((item) => (
              <li
                key={item}
                className="rounded-2xl border border-white/10 bg-slate-950/60 p-3 text-sm leading-6 text-slate-300"
              >
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                Structured Report
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Exportable JSON for hedge review, risk governance, or workflow
                automation.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copyReportToClipboard}
                className="rounded-xl border border-cyan-300/25 bg-cyan-300/10 px-3 py-2 text-xs font-semibold text-cyan-100 transition hover:bg-cyan-300/20"
              >
                {copied ? "Copied" : "Copy JSON"}
              </button>

              <button
                type="button"
                onClick={downloadReport}
                className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
              >
                Download
              </button>
            </div>
          </div>

          <pre className="mt-4 max-h-[32rem] max-w-full flex-1 overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-white/10 bg-slate-950/80 p-4 text-xs leading-5 text-cyan-100">
            {JSON.stringify(previewReport, null, 2)}
          </pre>
        </div>
      </div>

      <div className="mt-6 rounded-3xl border border-cyan-300/15 bg-cyan-300/5 p-6">
        <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
          What This Demonstrates
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            "Quant risk modeling",
            "Stress testing",
            "Hedge effectiveness",
            "Transaction costs",
            "Liquidity penalties",
            "Correlation breakdown",
            "Strategy ranking",
            "Audit-friendly JSON",
          ].map((item) => (
            <div
              key={item}
              className="rounded-2xl border border-cyan-300/10 bg-slate-950/50 p-3 text-sm font-semibold text-cyan-50"
            >
              {item}
            </div>
          ))}
        </div>

        <p className="mt-5 text-sm leading-6 text-cyan-50">
          Capability demonstration only. Uses simulated hedging assumptions and
          deterministic scoring. Not financial advice, investment advice,
          hedging advice, trading advice, risk-management advice, legal advice,
          tax advice, accounting advice, credit advice, or business-use
          approval.
        </p>
      </div>
    </section>
  );
}

function SliderControl({
  definition,
  value,
  onChange,
}: {
  definition: SliderDefinition;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div>
      <div className="mb-2 flex items-start justify-between gap-4">
        <div>
          <label
            htmlFor={definition.key}
            className="text-sm font-semibold text-white"
          >
            {definition.label}
          </label>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            {definition.description}
          </p>
        </div>

        <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-sm font-semibold text-cyan-100">
          {value}
          {definition.suffix}
        </span>
      </div>

      <input
        id={definition.key}
        type="range"
        min={definition.min}
        max={definition.max}
        step={definition.step}
        value={value}
        onChange={(event) => onChange(event.target.valueAsNumber)}
        className="w-full cursor-pointer accent-cyan-300"
      />
    </div>
  );
}

function HedgeSupportSignal({
  result,
  riskLevel,
  decisionOverride,
}: {
  result: HedgeStrategyResult;
  riskLevel: HedgeRiskLevel;
  decisionOverride: HedgeDecisionOverride;
}) {
  const protection = clampNumber(Math.round(result.hedgeEffectivenessPct), 0, 100);
  const costDrag = clampNumber(
    Math.round(
      (result.hedgeCost / Math.max(Math.abs(result.unhedgedPnl), 1)) * 100
    ),
    0,
    100
  );
  const residual = clampNumber(Math.round(result.residualExposurePct), 0, 100);
  const supportScore = clampNumber(
    Math.round(protection * 0.7 + (100 - residual) * 0.22 - costDrag * 0.12),
    0,
    100
  );
  const signalValues = buildSupportSignalValues(
    supportScore,
    protection,
    costDrag,
    residual
  );
  const signalPath = buildSupportSignalPath(signalValues);
  const signalAreaPath = buildSupportSignalAreaPath(signalValues);
  const endpoint = getSupportSignalCoordinates(
    signalValues[signalValues.length - 1],
    signalValues.length - 1,
    signalValues.length
  );
  const status =
    decisionOverride.hardGateOverride || riskLevel === "Critical"
      ? "Stress lock"
      : riskLevel === "High"
        ? "Guard up"
        : riskLevel === "Moderate"
          ? "Balanced"
          : "Clear lane";

  return (
    <div className="relative mx-auto flex min-h-[32rem] w-full max-w-[34rem] flex-col overflow-hidden rounded-3xl border border-cyan-300/15 bg-slate-950/60 p-5 shadow-inner shadow-cyan-950/20">
      <style>
        {`
          @keyframes hedge-signal-draw {
            from { stroke-dashoffset: 460; }
            to { stroke-dashoffset: 0; }
          }

          @keyframes hedge-signal-sweep {
            0% { transform: translateX(-32%); opacity: 0; }
            18% { opacity: 0.85; }
            82% { opacity: 0.85; }
            100% { transform: translateX(132%); opacity: 0; }
          }

          @keyframes hedge-node-pulse {
            0%, 100% { opacity: 0.35; transform: scale(0.94); }
            50% { opacity: 0.95; transform: scale(1.08); }
          }
        `}
      </style>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
            Hedge Support Signal
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-400">
            This mini signal blends shield, drag, and open risk into one support
            score. It looks different from the P&L chart because it is a compact
            health indicator, not a full market-move path.
          </p>
        </div>

        <span className={getRiskBadgeClass(riskLevel)}>{status}</span>
      </div>

      <div className="relative mt-5 h-44 overflow-hidden rounded-2xl border border-cyan-300/10 bg-slate-950/70">
        <div
          className="absolute inset-y-0 w-24 bg-cyan-300/10 blur-xl"
          style={{ animation: "hedge-signal-sweep 4.8s ease-in-out infinite" }}
        />
        <div className="absolute inset-x-8 top-8 h-px bg-cyan-300/15" />
        <div className="absolute inset-x-8 top-1/2 h-px bg-cyan-300/10" />
        <div className="absolute inset-x-8 bottom-10 h-px bg-cyan-300/15" />

        <svg
          viewBox="0 0 360 176"
          role="img"
          aria-label="Selected hedge support signal"
          className="relative h-full w-full"
        >
          <defs>
            <linearGradient
              id="hedge-support-area"
              x1="0"
              x2="0"
              y1="0"
              y2="1"
            >
              <stop offset="0%" stopColor="rgb(34 211 238)" stopOpacity="0.3" />
              <stop offset="100%" stopColor="rgb(34 211 238)" stopOpacity="0.02" />
            </linearGradient>
            <filter id="hedge-support-glow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <path d={signalAreaPath} fill="url(#hedge-support-area)" />
          <path
            d={signalPath}
            fill="none"
            stroke="rgb(34 211 238)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="8"
            strokeOpacity="0.14"
            filter="url(#hedge-support-glow)"
          />
          <path
            d={signalPath}
            fill="none"
            stroke="rgb(34 211 238)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3.5"
            strokeDasharray="460"
            style={{ animation: "hedge-signal-draw 2.4s ease-out both" }}
          />

          {signalValues.map((value, index) => {
            const point = getSupportSignalCoordinates(
              value,
              index,
              signalValues.length
            );

            return (
              <circle
                key={`${value}-${index}`}
                cx={point.x}
                cy={point.y}
                r={index === signalValues.length - 1 ? 5 : 3.5}
                fill="rgb(34 211 238)"
                opacity={index === signalValues.length - 1 ? 1 : 0.64}
              />
            );
          })}

          <circle
            cx={endpoint.x}
            cy={endpoint.y}
            r="13"
            fill="transparent"
            stroke="rgb(34 211 238)"
            strokeOpacity="0.45"
            strokeWidth="2"
            style={{
              animation: "hedge-node-pulse 2.2s ease-in-out infinite",
              transformBox: "fill-box",
              transformOrigin: "center",
            }}
          />
        </svg>

        <div className="pointer-events-none absolute left-1/2 top-4 -translate-x-1/2 rounded-xl border border-cyan-300/20 bg-slate-950/80 px-3 py-2 text-[10px] shadow-[0_0_18px_rgba(34,211,238,0.1)] backdrop-blur">
          <p className="font-semibold uppercase tracking-[0.16em] text-cyan-300">
            Support
          </p>
          <p className="mt-0.5 font-mono text-base font-bold text-cyan-100">
            {supportScore}
          </p>
        </div>

        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[9px] font-semibold text-slate-500">
          <span>Stress</span>
          <span>Path</span>
          <span>Support</span>
        </div>
      </div>

      <div className="mt-4 grid flex-1 grid-cols-3 gap-2">
        <SupportSignalStat
          label="Shield"
          value={`${protection}%`}
          detail="Downside protection created by the selected hedge."
          tone="cyan"
          percent={protection}
        />
        <SupportSignalStat
          label="Drag"
          value={`${costDrag}%`}
          detail="Estimated cost drag relative to the unhedged downside."
          tone="amber"
          percent={costDrag}
        />
        <SupportSignalStat
          label="Risk"
          value={`${residual}%`}
          detail="Residual exposure still open after the hedge effect."
          tone="rose"
          percent={residual}
        />
      </div>
    </div>
  );
}

function SupportSignalStat({
  label,
  value,
  detail,
  tone,
  percent,
}: {
  label: string;
  value: string;
  detail: string;
  tone: "cyan" | "amber" | "rose";
  percent: number;
}) {
  const barColor =
    tone === "cyan"
      ? "bg-cyan-300"
      : tone === "amber"
        ? "bg-amber-300"
        : "bg-rose-300";
  const textColor =
    tone === "cyan"
      ? "text-cyan-100"
      : tone === "amber"
        ? "text-amber-100"
        : "text-rose-100";

  return (
    <div className="flex min-w-0 flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-3">
      <p className="text-[10px] uppercase tracking-[0.12em] text-cyan-300">
        {label}
      </p>
      <p className={`mt-1 text-base font-bold ${textColor}`}>
        {value}
      </p>
      <p className="mt-2 flex-1 text-[11px] leading-4 text-slate-400">
        {detail}
      </p>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full ${barColor}`}
          style={{ width: `${clampNumber(percent, 0, 100)}%` }}
        />
      </div>
    </div>
  );
}

function HedgePnlChart({ series }: { series: HedgeChartPoint[] }) {
  const [cursor, setCursor] = useState<HedgeChartCursor | null>(null);
  const unhedgedPath = buildPnlPath(series, "unhedgedPnl");
  const hedgedPath = buildPnlPath(series, "hedgedPnl");
  const zeroLine = getPnlYCoordinate(0, series);
  const gridLines = [54, 100, 146, 192, 236];

  return (
    <div
      className="relative mt-5 cursor-crosshair overflow-hidden rounded-3xl border border-white/10 bg-slate-950/70 p-3 sm:p-4"
      onMouseMove={(event) => setCursor(getHedgeChartCursor(event, series))}
      onMouseLeave={() => setCursor(null)}
    >
      <div className="pointer-events-none relative z-10 mb-3 rounded-2xl border border-cyan-300/25 bg-slate-950/85 px-4 py-3 text-sm shadow-[0_0_24px_rgba(34,211,238,0.12)] backdrop-blur sm:absolute sm:left-5 sm:top-5 sm:mb-0 sm:max-w-[calc(100%-2.5rem)]">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">
          P&L Compare
        </p>
        <p className="mt-1 font-mono text-cyan-100">
          {cursor ? `${cursor.marketMovePct}% move` : "Hover over chart points"}
        </p>
        <p className="mt-1 text-slate-400">
          {cursor
            ? `Unhedged $${cursor.unhedgedPnl}M / Hedged $${cursor.hedgedPnl}M`
            : "Compare P&L paths"}
        </p>
      </div>

      <svg
        viewBox={`0 0 ${PNL_CHART_WIDTH} ${PNL_CHART_HEIGHT}`}
        role="img"
        aria-label="Stress tested hedge P&L chart"
        className="aspect-[7/5] w-full"
      >
        <rect
          x={PNL_CHART_LEFT}
          y={zeroLine}
          width={PNL_CHART_PLOT_WIDTH}
          height={PNL_CHART_BOTTOM - zeroLine}
          fill="rgb(248 113 113)"
          opacity="0.1"
        />

        {gridLines.map((lineY) => (
          <path
            key={lineY}
            d={`M ${PNL_CHART_LEFT} ${lineY} H ${PNL_CHART_RIGHT}`}
            stroke="rgb(148 163 184)"
            strokeOpacity="0.16"
            strokeWidth="1"
          />
        ))}

        <path
          d={`M ${PNL_CHART_LEFT} ${zeroLine} H ${PNL_CHART_RIGHT}`}
          stroke="rgb(34 211 238)"
          strokeOpacity="0.25"
          strokeWidth="2"
        />

        <path
          d={unhedgedPath}
          fill="none"
          stroke="rgb(148 163 184)"
          strokeDasharray="7 7"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3.5"
        />

        <path
          d={hedgedPath}
          fill="none"
          stroke="rgb(34 211 238)"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="4.5"
        />

        {series.map((point, index) => {
          const coordinates = getPnlCoordinates(point.hedgedPnl, index, series);

          return (
            <circle
              key={`${point.marketMovePct}-${point.hedgedPnl}`}
              cx={coordinates.x}
              cy={coordinates.y}
              r={5}
              fill="rgb(34 211 238)"
              stroke="rgb(2 8 23)"
              strokeWidth="2"
            />
          );
        })}

        {cursor && <HedgeChartCursorOverlay cursor={cursor} />}

        <text
          x={PNL_CHART_LEFT}
          y={PNL_CHART_LABEL_Y}
          fill="rgb(148 163 184)"
          fontSize="13"
          fontWeight="600"
        >
          Unhedged
        </text>
        <text
          x="110"
          y={PNL_CHART_LABEL_Y}
          fill="rgb(34 211 238)"
          fontSize="13"
          fontWeight="600"
        >
          Selected hedge
        </text>
        <text
          x="294"
          y={PNL_CHART_LABEL_Y}
          fill="rgb(248 113 113)"
          fontSize="13"
          fontWeight="600"
        >
          Downside zone
        </text>
      </svg>
    </div>
  );
}

function HedgeChartCursorOverlay({ cursor }: { cursor: HedgeChartCursor }) {
  return (
    <g aria-hidden="true">
      <line
        x1={cursor.svgX}
        x2={cursor.svgX}
        y1={PNL_CHART_TOP}
        y2={PNL_CHART_BOTTOM}
        stroke="rgb(125 211 252)"
        strokeDasharray="5 6"
        strokeOpacity="0.5"
      />
      <line
        x1={PNL_CHART_LEFT}
        x2={PNL_CHART_RIGHT}
        y1={cursor.svgY}
        y2={cursor.svgY}
        stroke="rgb(125 211 252)"
        strokeDasharray="5 6"
        strokeOpacity="0.35"
      />
      <circle
        cx={cursor.svgX}
        cy={cursor.svgY}
        r="8"
        fill="rgb(34 211 238)"
        stroke="rgb(2 8 23)"
        strokeWidth="3"
      />
    </g>
  );
}

function StrategyComparisonCard({
  result,
  isRecommended,
  isSelected,
}: {
  result: HedgeStrategyResult;
  isRecommended: boolean;
  isSelected: boolean;
}) {
  return (
    <article
      className={`rounded-2xl border p-4 ${
        isSelected
          ? "border-cyan-300/50 bg-cyan-300/10 shadow-[0_0_22px_rgba(34,211,238,0.1)]"
          : "border-white/10 bg-slate-950/60"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-white">{result.strategy}</p>
          <p className="mt-1 text-xs leading-5 text-slate-400">
            {result.explanation}
          </p>
        </div>

        <div className="flex gap-2">
          {isSelected && (
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-white">
              Selected
            </span>
          )}
          {isRecommended && (
            <span className="rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-100">
              Highest-ranked
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <MetricCard label="Score" value={`${result.score}`} />
        <MetricCard label="P&L" value={`$${result.hedgedPnl}M`} />
        <MetricCard label="Cost" value={`$${result.hedgeCost}M`} />
        <MetricCard label="Protection" value={`${result.hedgeEffectivenessPct}%`} />
      </div>
    </article>
  );
}

function DecisionBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-300">
        {label}
      </p>
      <p className="mt-2 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function MetricCard({
  label,
  value,
  className = "",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-white/10 bg-white/[0.04] p-3 ${className}`}
    >
      <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-300">
        {label}
      </p>
      <p className="mt-1 text-sm font-bold text-white">{value}</p>
    </div>
  );
}

function getTypedText(text: string, progress: number) {
  if (progress >= 1) return text;

  const visibleLength = Math.max(1, Math.ceil(text.length * progress));

  return text.slice(0, visibleLength);
}

function orderStrategyComparison(
  comparison: HedgeStrategyResult[],
  selectedStrategy: HedgeStrategy,
  highestRankedStrategy: HedgeStrategy | null
) {
  const priority = (strategy: HedgeStrategy) => {
    if (strategy === selectedStrategy) return 0;
    if (highestRankedStrategy !== null && strategy === highestRankedStrategy) {
      return 1;
    }
    return 2;
  };

  return [...comparison].sort((a, b) => {
    const priorityDelta = priority(a.strategy) - priority(b.strategy);

    if (priorityDelta !== 0) return priorityDelta;

    return b.score - a.score;
  });
}

function getHedgeChartCursor(
  event: MouseEvent<HTMLDivElement>,
  series: HedgeChartPoint[]
): HedgeChartCursor | null {
  if (series.length === 0) {
    return null;
  }

  const bounds = event.currentTarget.getBoundingClientRect();
  const rawX = event.clientX - bounds.left;
  const svgX = clampNumber(
    Math.round((rawX / bounds.width) * PNL_CHART_WIDTH),
    PNL_CHART_LEFT,
    PNL_CHART_RIGHT
  );
  const nearestIndex = clampNumber(
    Math.round(
      ((svgX - PNL_CHART_LEFT) / PNL_CHART_PLOT_WIDTH) *
        (series.length - 1)
    ),
    0,
    series.length - 1
  );
  const point = series[nearestIndex];
  const coordinates = getPnlCoordinates(point.hedgedPnl, nearestIndex, series);

  return {
    svgX: Math.round(coordinates.x),
    svgY: Math.round(coordinates.y),
    marketMovePct: point.marketMovePct,
    unhedgedPnl: point.unhedgedPnl,
    hedgedPnl: point.hedgedPnl,
  };
}

function buildSupportSignalValues(
  supportScore: number,
  protection: number,
  costDrag: number,
  residual: number
): number[] {
  const residualRelief = 100 - residual;
  const costRelief = 100 - costDrag;

  return [
    clampNumber(Math.round(residualRelief * 0.38 + protection * 0.2), 8, 96),
    clampNumber(Math.round(protection * 0.52 + costRelief * 0.1), 8, 96),
    clampNumber(Math.round(supportScore * 0.72 + 10), 8, 96),
    clampNumber(Math.round(protection * 0.65 + residualRelief * 0.18), 8, 96),
    clampNumber(Math.round(supportScore - costDrag * 0.12 + 8), 8, 96),
    clampNumber(Math.round(residualRelief * 0.42 + supportScore * 0.42), 8, 96),
    clampNumber(supportScore, 8, 96),
  ];
}

function buildSupportSignalPath(values: number[]): string {
  return values
    .map((value, index) => {
      const coordinates = getSupportSignalCoordinates(
        value,
        index,
        values.length
      );

      return `${index === 0 ? "M" : "L"} ${coordinates.x.toFixed(
        1
      )} ${coordinates.y.toFixed(1)}`;
    })
    .join(" ");
}

function buildSupportSignalAreaPath(values: number[]): string {
  if (values.length === 0) return "";

  const linePath = buildSupportSignalPath(values);
  const firstPoint = getSupportSignalCoordinates(values[0], 0, values.length);
  const lastPoint = getSupportSignalCoordinates(
    values[values.length - 1],
    values.length - 1,
    values.length
  );

  return `${linePath} L ${lastPoint.x.toFixed(1)} 150 L ${firstPoint.x.toFixed(
    1
  )} 150 Z`;
}

function getSupportSignalCoordinates(
  value: number,
  index: number,
  totalPoints: number
): { x: number; y: number } {
  const x = 24 + (index / Math.max(totalPoints - 1, 1)) * 312;
  const y = 26 + 112 - (clampNumber(value, 0, 100) / 100) * 112;

  return { x, y };
}

function buildPnlPath(
  series: HedgeChartPoint[],
  key: "unhedgedPnl" | "hedgedPnl"
): string {
  return series
    .map((point, index) => {
      const coordinates = getPnlCoordinates(point[key], index, series);

      return `${index === 0 ? "M" : "L"} ${coordinates.x.toFixed(
        1
      )} ${coordinates.y.toFixed(1)}`;
    })
    .join(" ");
}

function getPnlCoordinates(
  value: number,
  index: number,
  series: HedgeChartPoint[]
): { x: number; y: number } {
  const x =
    PNL_CHART_LEFT +
    (index / Math.max(series.length - 1, 1)) * PNL_CHART_PLOT_WIDTH;
  const y = getPnlYCoordinate(value, series);

  return { x, y };
}

function getPnlYCoordinate(value: number, series: HedgeChartPoint[]): number {
  const values = series.flatMap((point) => [point.unhedgedPnl, point.hedgedPnl, 0]);
  const minValue = Math.min(...values) - 2;
  const maxValue = Math.max(...values) + 2;
  const range = Math.max(maxValue - minValue, 1);

  return (
    PNL_CHART_TOP +
    PNL_CHART_PLOT_HEIGHT -
    ((value - minValue) / range) * PNL_CHART_PLOT_HEIGHT
  );
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getStrategyDescription(strategy: HedgeStrategy): string {
  if (strategy === "Forward Hedge") {
    return "Strong directional protection with lower cost, but upside is reduced.";
  }

  if (strategy === "Put Option") {
    return "Convex downside protection that preserves upside but requires premium.";
  }

  if (strategy === "Protective Collar") {
    return "Premium-efficient structure that trades some upside for protection.";
  }

  if (strategy === "Dynamic Futures Hedge") {
    return "Adaptive hedge with rebalancing flexibility and higher execution risk.";
  }

  return "No hedge protection; useful as a baseline for raw exposure.";
}

function getRiskBadgeClass(level: HedgeRiskLevel): string {
  const base = "rounded-full border px-3 py-1 text-xs font-semibold";

  if (level === "Critical") {
    return `${base} border-red-300/40 bg-red-400/10 text-red-100`;
  }

  if (level === "High") {
    return `${base} border-orange-300/40 bg-orange-400/10 text-orange-100`;
  }

  if (level === "Moderate") {
    return `${base} border-yellow-300/40 bg-yellow-400/10 text-yellow-100`;
  }

  return `${base} border-emerald-300/40 bg-emerald-400/10 text-emerald-100`;
}
