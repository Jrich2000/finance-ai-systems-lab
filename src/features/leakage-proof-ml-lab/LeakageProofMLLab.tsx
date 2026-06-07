"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import {
  buildLeakageValidationReport,
  defaultValidationControls,
  evaluateLeakageControls,
  type EquityCurvePoint,
  type LeakageIssue,
  type LeakageRiskLevel,
  type ValidationControls,
  type ValidationMetricKey,
} from "./leakage-detector-engine";
import { ScoreMethodologyPanel } from "../../components/ScoreMethodologyPanel";
import { leakagePresets } from "./leakage-presets";

const PREVIEW_REPORT_TIMESTAMP = "generated-on-copy-or-download";
const AUTO_PRESET_SECONDS = 30;
const TYPEWRITER_DURATION_MS = 5000;
const TYPEWRITER_FRAME_MS = 35;
const EQUITY_CHART_WIDTH = 420;
const EQUITY_CHART_HEIGHT = 280;
const EQUITY_CHART_LEFT = 34;
const EQUITY_CHART_RIGHT = 390;
const EQUITY_CHART_TOP = 42;
const EQUITY_CHART_BOTTOM = 224;
const EQUITY_CHART_LABEL_Y = 260;
const EQUITY_CHART_PLOT_WIDTH = EQUITY_CHART_RIGHT - EQUITY_CHART_LEFT;
const EQUITY_CHART_PLOT_HEIGHT = EQUITY_CHART_BOTTOM - EQUITY_CHART_TOP;

type ChartCursor = {
  svgX: number;
  svgY: number;
  period: string;
  cleanEquity: number;
  reportedEquity: number;
};

type ControlDefinition = {
  key: keyof ValidationControls;
  label: string;
  description: string;
};

const controlDefinitions: ControlDefinition[] = [
  {
    key: "usesFutureReturnFeature",
    label: "Future return feature",
    description: "Model receives outcome information before prediction time.",
  },
  {
    key: "usesPostEventFundamentals",
    label: "Post-event fundamentals",
    description: "Features include data released after the decision date.",
  },
  {
    key: "randomTrainTestSplit",
    label: "Random split",
    description: "Time-series rows are randomly mixed across train and test.",
  },
  {
    key: "missingTransactionCosts",
    label: "No transaction costs",
    description: "Fees, spread, slippage, and turnover are ignored.",
  },
  {
    key: "missingHoldoutPeriod",
    label: "No final holdout",
    description: "The final evaluation period is touched during tuning.",
  },
  {
    key: "duplicateLabels",
    label: "Duplicate labels",
    description: "Overlapping outcomes contaminate multiple examples.",
  },
  {
    key: "targetLeakage",
    label: "Target leakage",
    description: "A feature directly or indirectly encodes the label.",
  },
  {
    key: "overfitFeatureSet",
    label: "Overfit feature set",
    description: "Too many tuned features make the backtest fragile.",
  },
];

const metricCards: {
  key: ValidationMetricKey;
  label: string;
  suffix: string;
}[] = [
  { key: "accuracy", label: "Accuracy", suffix: "%" },
  { key: "sharpeRatio", label: "Sharpe", suffix: "" },
  { key: "maxDrawdown", label: "Max drawdown", suffix: "%" },
  { key: "annualizedReturn", label: "Annual return", suffix: "%" },
];

export function LeakageProofMLLab() {
  const [controls, setControls] = useState<ValidationControls>({
    ...defaultValidationControls,
  });
  const [selectedPresetId, setSelectedPresetId] = useState(
    leakagePresets[0].id
  );
  const [copied, setCopied] = useState(false);
  const [isAutoCycling, setIsAutoCycling] = useState(true);
  const [presetCountdown, setPresetCountdown] = useState(AUTO_PRESET_SECONDS);
  const [isTypingPreset, setIsTypingPreset] = useState(false);
  const [typingProgress, setTypingProgress] = useState(1);
  const typingIntervalRef = useRef<number | null>(null);

  const result = useMemo(() => evaluateLeakageControls(controls), [controls]);

  const previewReport = useMemo(
    () => buildLeakageValidationReport(result, PREVIEW_REPORT_TIMESTAMP),
    [result]
  );

  const clearTypingAnimation = useCallback(() => {
    if (typingIntervalRef.current !== null) {
      window.clearInterval(typingIntervalRef.current);
      typingIntervalRef.current = null;
    }

    setIsTypingPreset(false);
    setTypingProgress(1);
  }, []);

  const animatePresetChange = useCallback(() => {
    clearTypingAnimation();
    setIsTypingPreset(true);
    setTypingProgress(0);

    const startedAt = Date.now();

    typingIntervalRef.current = window.setInterval(() => {
      const progress = Math.min(
        (Date.now() - startedAt) / TYPEWRITER_DURATION_MS,
        1
      );

      setTypingProgress(progress);

      if (progress >= 1) {
        clearTypingAnimation();
      }
    }, TYPEWRITER_FRAME_MS);
  }, [clearTypingAnimation]);

  const applyPresetControls = useCallback(
    (presetId: string) => {
      const preset = leakagePresets.find((item) => item.id === presetId);

      if (!preset) return;

      setSelectedPresetId(preset.id);
      setControls(preset.controls);
      setCopied(false);
      setPresetCountdown(AUTO_PRESET_SECONDS);
      animatePresetChange();
    },
    [animatePresetChange]
  );

  useEffect(() => {
    if (!isAutoCycling) return;

    const intervalId = window.setInterval(() => {
      setPresetCountdown((currentCountdown) => {
        if (currentCountdown > 1) {
          return currentCountdown - 1;
        }

        const currentIndex = leakagePresets.findIndex(
          (preset) => preset.id === selectedPresetId
        );
        const nextPreset =
          leakagePresets[
            (Math.max(currentIndex, 0) + 1) % leakagePresets.length
          ];

        applyPresetControls(nextPreset.id);

        return AUTO_PRESET_SECONDS;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [applyPresetControls, isAutoCycling, selectedPresetId]);

  useEffect(() => {
    return () => {
      clearTypingAnimation();
    };
  }, [clearTypingAnimation]);

  function applyPreset(presetId: string) {
    applyPresetControls(presetId);
  }

  function toggleControl(key: keyof ValidationControls) {
    clearTypingAnimation();
    setControls((current) => ({
      ...current,
      [key]: !current[key],
    }));
    setSelectedPresetId("custom");
    setCopied(false);
  }

  function resetControls() {
    clearTypingAnimation();
    setControls({ ...defaultValidationControls });
    setSelectedPresetId("clean-walk-forward");
    setCopied(false);
    setPresetCountdown(AUTO_PRESET_SECONDS);
  }

  function buildExportReport() {
    return buildLeakageValidationReport(result, new Date().toISOString());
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
    anchor.download = "jakob-rich-leakage-proof-ml-report.json";
    anchor.click();

    URL.revokeObjectURL(url);
  }

  return (
    <section className="mt-20 rounded-[2rem] border border-cyan-300/20 bg-white/[0.04] p-6 shadow-2xl shadow-cyan-950/40 md:p-8">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-cyan-300/15 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">
            Working Demo 03
          </p>

          <h2 className="mt-3 text-3xl font-bold text-white md:text-4xl">
            Finance ML Leakage Review Lab
          </h2>

          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 md:text-base">
            Deterministic demo engine for identifying common finance ML
            validation failures. It compares suspiciously strong backtests
            against clean walk-forward discipline and flags look-ahead bias,
            target leakage, random split mistakes, missing costs, and validation
            design flaws.
          </p>

          <p className="mt-3 max-w-3xl text-sm leading-6 text-cyan-100/80">
            Validation scenarios and control toggles flow through one leakage
            review engine. The equity curve, metrics, issues, gates, audit
            trail, and JSON report update from the same state.
          </p>
        </div>

        <div className="rounded-2xl border border-cyan-300/25 bg-cyan-300/10 px-5 py-4">
          <p className="text-sm text-cyan-100">Created by</p>
          <p className="text-xl font-semibold text-white">Jakob Rich</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
        <div className="space-y-6">
          <div className="rounded-3xl border border-cyan-300/15 bg-slate-950/60 p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                  Validation Scenarios
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Auto-rotates through validation cases unless the timer is paused.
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
                  onClick={resetControls}
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-semibold text-white transition hover:bg-white/10"
                >
                  Reset
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {leakagePresets.map((preset) => {
                const isActive = selectedPresetId === preset.id;

                return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    isActive
                      ? "border-cyan-300/60 bg-cyan-300/10 shadow-[0_0_24px_rgba(34,211,238,0.14)]"
                      : isTypingPreset
                        ? "border-cyan-300/25 bg-cyan-300/[0.03]"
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
              Leakage Controls
            </p>

            <div className="mt-4 grid gap-3">
              {controlDefinitions.map((definition) => {
                const isEnabled = controls[definition.key];

                return (
                  <button
                    key={definition.key}
                    type="button"
                    aria-pressed={isEnabled}
                  onClick={() => toggleControl(definition.key)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    isEnabled
                      ? "border-orange-300/50 bg-orange-400/10"
                      : isTypingPreset
                        ? "border-cyan-300/25 bg-cyan-300/[0.03]"
                      : "border-white/10 bg-white/[0.04] hover:border-cyan-300/35 hover:bg-white/[0.06]"
                  }`}
                >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-white">
                          {getTypedText(definition.label, typingProgress)}
                        </p>
                        <p className="mt-1 text-xs leading-5 text-slate-400">
                          {getTypedText(
                            definition.description,
                            typingProgress
                          )}
                        </p>
                      </div>

                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                          isEnabled
                            ? "border-orange-300/30 bg-orange-400/10 text-orange-100"
                            : "border-emerald-300/30 bg-emerald-400/10 text-emerald-100"
                        }`}
                      >
                        {isEnabled ? "On" : "Clean"}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            <LeakageControlPulse
              activeControls={controlDefinitions.filter(
                (definition) => controls[definition.key]
              ).length}
              issueCount={result.issues.length}
              riskLevel={result.riskLevel}
              trustLevel={result.trustLevel}
            />
          </div>
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border border-cyan-300/20 bg-slate-900 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                  Leakage Score
                </p>

                <p className="mt-3 text-6xl font-bold text-white">
                  {result.leakageScore}
                </p>
              </div>

              <span className={getRiskBadgeClass(result.riskLevel)}>
                {result.riskLevel}
              </span>
            </div>

            <p className="mt-5 text-sm leading-6 text-slate-300">
              {result.summary}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <DecisionBox label="Trust level" value={result.trustLevel} />
              <DecisionBox
                label="Review decision"
                value={result.approvalDecision}
              />
            </div>

            <ScoreMethodologyPanel
              formula={result.scoreMethodology.formula}
              thresholds={result.scoreMethodology.thresholds}
              breakdown={[
                {
                  label: "Issue points",
                  value: result.scoreBreakdown.issuePoints,
                },
                {
                  label: "Performance penalty",
                  value: result.scoreBreakdown.performancePenalty,
                },
                {
                  label: "Critical issues",
                  value: result.scoreBreakdown.criticalIssueCount,
                },
                {
                  label: "Final score",
                  value: result.scoreBreakdown.finalScore,
                },
              ]}
            />
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                  Backtest Comparison
                </p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Reported performance versus clean walk-forward baseline.
                </p>
                <p className="mt-2 text-sm leading-6 text-cyan-100/80">
                  Reported performance is a deterministic simulation of
                  backtest inflation, not the output of a trained ML model.
                </p>
              </div>

              {result.leakageScore >= 50 && (
                <span className="rounded-full border border-red-300/30 bg-red-400/10 px-3 py-1 text-xs font-semibold text-red-100">
                  Performance inflation risk
                </span>
              )}
            </div>

            <EquityCurveChart series={result.chartSeries} />

            <div className="mt-5 grid gap-3 sm:grid-cols-4">
              {metricCards.map((metric) => (
                <MetricCard
                  key={metric.key}
                  label={metric.label}
                  value={`${result.metrics[metric.key]}${metric.suffix}`}
                  baseline={`${result.cleanBaselineMetrics[metric.key]}${metric.suffix}`}
                />
              ))}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <MetricCard
                label="Validation windows"
                value={`${result.metrics.validationWindows}`}
                baseline={`${result.cleanBaselineMetrics.validationWindows}`}
              />
              <MetricCard
                label="Transaction costs"
                value={`${result.metrics.transactionCostBps} bps`}
                baseline={`${result.cleanBaselineMetrics.transactionCostBps} bps`}
              />
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
              Leakage Audit
            </p>

            <div className="mt-4 space-y-3">
              {result.issues.length > 0 ? (
                result.issues.map((issue) => (
                  <LeakageIssueCard key={issue.id} issue={issue} />
                ))
              ) : (
                <div className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 p-4 text-sm leading-6 text-emerald-100">
                  No leakage issues detected. The validation setup is clean
                  under the current demo rules.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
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
                Exportable JSON for demo validation review or workflow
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

          <pre className="mt-4 max-h-80 max-w-full overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-white/10 bg-slate-950/80 p-4 text-xs leading-5 text-cyan-100">
            {JSON.stringify(previewReport, null, 2)}
          </pre>

          <div className="mt-5 rounded-3xl border border-cyan-300/15 bg-cyan-300/5 p-5">
            <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
              What This Demonstrates
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                "Time-series validation",
                "Look-ahead bias detection",
                "Target leakage controls",
                "Walk-forward discipline",
                "Backtest realism",
                "Audit-friendly JSON",
                "Typed risk engine",
                "Unit-testable logic",
              ].map((item) => (
                <div
                  key={item}
                  className="rounded-2xl border border-cyan-300/10 bg-slate-950/50 p-3 text-sm font-semibold text-cyan-50"
                >
                  {getTypedText(item, typingProgress)}
                </div>
              ))}
            </div>

            <p className="mt-5 text-sm leading-6 text-cyan-50">
              {getTypedText(
                "Capability demonstration only. Uses simulated validation scenarios and deterministic leakage scoring. Does not train or validate a production ML model. Not investment strategy advice, financial advice, model-validation approval, regulatory approval, or business-use approval.",
                typingProgress
              )}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function EquityCurveChart({ series }: { series: EquityCurvePoint[] }) {
  const [cursor, setCursor] = useState<ChartCursor | null>(null);
  const cleanPath = buildEquityPath(series, "cleanEquity");
  const reportedPath = buildEquityPath(series, "reportedEquity");
  const gridLines = [42, 88, 134, 180, 224];

  return (
    <div
      className="relative mt-5 cursor-crosshair overflow-hidden rounded-3xl border border-white/10 bg-slate-950/70 p-3 sm:p-4"
      onMouseMove={(event) => setCursor(getChartCursor(event, series))}
      onMouseLeave={() => setCursor(null)}
    >
      <div className="pointer-events-none relative z-10 mb-2 rounded-2xl border border-cyan-300/25 bg-slate-950/85 px-3 py-2 text-xs shadow-[0_0_20px_rgba(34,211,238,0.1)] backdrop-blur sm:absolute sm:left-5 sm:top-5 sm:mb-0 sm:max-w-[calc(100%-2.5rem)] sm:px-4 sm:py-3 sm:text-sm">
        <p className="text-[0.68rem] font-semibold uppercase leading-4 tracking-[0.12em] text-cyan-300 sm:text-xs sm:tracking-[0.18em]">
          Performance Compare
        </p>
        <p className="mt-1 font-mono leading-4 text-cyan-100">
          {cursor ? cursor.period : "Hover over chart points"}
        </p>
        <p className="mt-1 leading-4 text-slate-400">
          {cursor
            ? `Clean ${cursor.cleanEquity} / Reported ${cursor.reportedEquity}`
            : "Compare clean vs reported"}
        </p>
      </div>

      <svg
        viewBox={`0 0 ${EQUITY_CHART_WIDTH} ${EQUITY_CHART_HEIGHT}`}
        role="img"
        aria-label="Backtest equity curve comparison"
        className="aspect-[4/3] w-full sm:aspect-[3/2]"
      >
        <defs>
          <linearGradient id="reported-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="rgb(34 211 238)" stopOpacity="0.28" />
            <stop offset="100%" stopColor="rgb(34 211 238)" stopOpacity="0.03" />
          </linearGradient>
        </defs>

        {gridLines.map((lineY) => (
          <path
            key={lineY}
            d={`M ${EQUITY_CHART_LEFT} ${lineY} H ${EQUITY_CHART_RIGHT}`}
            stroke="rgb(148 163 184)"
            strokeOpacity="0.16"
            strokeWidth="1"
          />
        ))}

        <path
          d={reportedPath.area}
          fill="url(#reported-area)"
          opacity="0.95"
        />

        <path
          d={cleanPath.line}
          fill="none"
          stroke="rgb(148 163 184)"
          strokeDasharray="6 7"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="3.5"
        />

        <path
          d={reportedPath.line}
          fill="none"
          stroke="rgb(34 211 238)"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="4.5"
        />

        {series.map((point, index) => {
          const reported = getEquityCoordinates(
            point.reportedEquity,
            index,
            series
          );

          return (
            <circle
              key={point.period}
              cx={reported.x}
              cy={reported.y}
              r={5}
              fill="rgb(34 211 238)"
              opacity="0.85"
              stroke="rgb(2 8 23)"
              strokeWidth="2"
            />
          );
        })}

        {cursor && <ChartCursorOverlay cursor={cursor} />}

        <text
          x={EQUITY_CHART_LEFT}
          y={EQUITY_CHART_LABEL_Y}
          fill="rgb(148 163 184)"
          fontSize="13"
          fontWeight="600"
        >
          Clean baseline
        </text>
        <text
          x="174"
          y={EQUITY_CHART_LABEL_Y}
          fill="rgb(34 211 238)"
          fontSize="13"
          fontWeight="600"
        >
          Reported backtest
        </text>
      </svg>
    </div>
  );
}

function ChartCursorOverlay({ cursor }: { cursor: ChartCursor }) {
  return (
    <g aria-hidden="true">
      <line
        x1={cursor.svgX}
        x2={cursor.svgX}
        y1={EQUITY_CHART_TOP}
        y2={EQUITY_CHART_BOTTOM}
        stroke="rgb(125 211 252)"
        strokeDasharray="5 6"
        strokeOpacity="0.5"
      />
      <line
        x1={EQUITY_CHART_LEFT}
        x2={EQUITY_CHART_RIGHT}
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

function LeakageIssueCard({ issue }: { issue: LeakageIssue }) {
  return (
    <article className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold text-white">{issue.label}</p>

        <span className={getRiskBadgeClass(issue.severity)}>
          {issue.severity}
        </span>
      </div>

      <p className="mt-3 text-sm leading-6 text-slate-300">
        {issue.explanation}
      </p>

      <p className="mt-3 rounded-xl border border-cyan-300/10 bg-cyan-300/5 p-3 text-xs leading-5 text-cyan-50">
        Fix: {issue.fix}
      </p>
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
  baseline,
}: {
  label: string;
  value: string;
  baseline: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
      <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-300">
        {label}
      </p>
      <p className="mt-1 text-lg font-bold text-white">{value}</p>
      <p className="mt-1 text-xs text-slate-500">Clean: {baseline}</p>
    </div>
  );
}

function getTypedText(text: string, progress: number): string {
  if (progress >= 1) {
    return text;
  }

  const visibleLength = Math.max(1, Math.ceil(text.length * progress));

  return text.slice(0, visibleLength);
}

function LeakageControlPulse({
  activeControls,
  issueCount,
  riskLevel,
  trustLevel,
}: {
  activeControls: number;
  issueCount: number;
  riskLevel: LeakageRiskLevel;
  trustLevel: string;
}) {
  const intensity = Math.min(100, Math.max(12, activeControls * 12 + issueCount * 8));

  return (
    <div className="relative mt-4 overflow-hidden rounded-2xl border border-cyan-300/20 bg-slate-950/70 p-4 shadow-[0_0_14px_rgba(34,211,238,0.04)]">
      <style>{`
        @keyframes leakage-spark-flight {
          0% { transform: translate3d(-14px, 16px, 0) scale(0.4); opacity: 0; }
          18% { opacity: 1; }
          100% { transform: translate3d(110px, -34px, 0) scale(1); opacity: 0; }
        }

        @keyframes leakage-pulse-scan {
          0%, 100% { transform: translateX(-72%); opacity: 0.09; }
          50% { transform: translateX(78%); opacity: 0.28; }
        }
      `}</style>

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_50%,rgba(34,211,238,0.08),transparent_32%)]" />
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-cyan-300/5 blur-xl"
        style={{ animation: "leakage-pulse-scan 2.8s ease-in-out infinite" }}
      />
      {[0, 1, 2, 3, 4].map((spark) => (
        <span
          key={spark}
          className="pointer-events-none absolute bottom-3 left-7 h-1 w-1 rounded-full bg-cyan-200/80 shadow-[0_0_3px_rgba(103,232,249,0.38)]"
          style={{
            animation: `leakage-spark-flight ${1.5 + spark * 0.16}s ease-out infinite`,
            animationDelay: `${spark * 0.18}s`,
          }}
        />
      ))}

      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
            Leakage Control Pulse
          </p>
          <p className="mt-2 text-base leading-7 text-cyan-50/85">
            Active toggles and detected issues feed this control signal after the
            leakage checklist.
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-400">
            Signal width and spacing adjust as presets or toggles change.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className={getRiskBadgeClass(riskLevel)}>{riskLevel}</span>
          <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-100">
            {trustLevel}
          </span>
        </div>
      </div>

      <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-cyan-300 shadow-[0_0_4px_rgba(34,211,238,0.18)] transition-all"
          style={{ width: `${intensity}%` }}
        />
      </div>
    </div>
  );
}

function getChartCursor(
  event: MouseEvent<HTMLDivElement>,
  series: EquityCurvePoint[]
): ChartCursor | null {
  if (series.length === 0) {
    return null;
  }

  const bounds = event.currentTarget.getBoundingClientRect();
  const rawX = event.clientX - bounds.left;
  const svgX = clampNumber(
    Math.round((rawX / bounds.width) * EQUITY_CHART_WIDTH),
    EQUITY_CHART_LEFT,
    EQUITY_CHART_RIGHT
  );
  const nearestIndex = clampNumber(
    Math.round(
      ((svgX - EQUITY_CHART_LEFT) / EQUITY_CHART_PLOT_WIDTH) *
        (series.length - 1)
    ),
    0,
    series.length - 1
  );
  const point = series[nearestIndex];
  const coordinates = getEquityCoordinates(
    point.reportedEquity,
    nearestIndex,
    series
  );

  return {
    svgX: Math.round(coordinates.x),
    svgY: Math.round(coordinates.y),
    period: point.period,
    cleanEquity: point.cleanEquity,
    reportedEquity: point.reportedEquity,
  };
}

function buildEquityPath(
  series: EquityCurvePoint[],
  key: "cleanEquity" | "reportedEquity"
): { line: string; area: string } {
  if (series.length === 0) {
    return { line: "", area: "" };
  }

  const line = series
    .map((point, index) => {
      const coordinates = getEquityCoordinates(point[key], index, series);

      return `${index === 0 ? "M" : "L"} ${coordinates.x.toFixed(
        1
      )} ${coordinates.y.toFixed(1)}`;
    })
    .join(" ");

  const first = getEquityCoordinates(series[0][key], 0, series);
  const last = getEquityCoordinates(
    series[series.length - 1][key],
    series.length - 1,
    series
  );

  return {
    line,
    area: `${line} L ${last.x.toFixed(1)} ${EQUITY_CHART_BOTTOM} L ${first.x.toFixed(
      1
    )} ${EQUITY_CHART_BOTTOM} Z`,
  };
}

function getEquityCoordinates(
  value: number,
  index: number,
  series: EquityCurvePoint[]
): { x: number; y: number } {
  const values = series.flatMap((point) => [
    point.cleanEquity,
    point.reportedEquity,
  ]);
  const minValue = Math.min(...values) - 4;
  const maxValue = Math.max(...values) + 4;
  const range = Math.max(maxValue - minValue, 1);
  const denominator = Math.max(series.length - 1, 1);
  const x = EQUITY_CHART_LEFT + (index / denominator) * EQUITY_CHART_PLOT_WIDTH;
  const y =
    EQUITY_CHART_TOP +
    EQUITY_CHART_PLOT_HEIGHT -
    ((value - minValue) / range) * EQUITY_CHART_PLOT_HEIGHT;

  return { x, y };
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getRiskBadgeClass(level: LeakageRiskLevel): string {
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
