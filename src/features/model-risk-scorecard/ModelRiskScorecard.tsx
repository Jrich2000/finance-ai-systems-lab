"use client";

import { useEffect, useMemo, useState } from "react";
import {
  buildModelRiskReport,
  calculateModelRisk,
  getModelRiskDecision,
  modelRiskProfiles,
  riskMetricMetadata,
  type FinanceModelType,
  type RiskContribution,
  type RiskInput,
  type RiskLevel,
  type RiskResult,
  type RiskMetricKey,
} from "./model-risk-engine";
import { modelRiskPresets } from "./model-risk-presets";

const PREVIEW_REPORT_TIMESTAMP = "generated-on-copy-or-download";
const TYPEWRITER_DURATION_MS = 3000;
const TYPEWRITER_FRAME_MS = 35;

const defaultInput: RiskInput = {
  dataRisk: 45,
  assumptionRisk: 60,
  validationRisk: 70,
  useCaseSeverity: 65,
  explainabilityRisk: 40,
};

const sliderKeys: RiskMetricKey[] = [
  "dataRisk",
  "assumptionRisk",
  "validationRisk",
  "useCaseSeverity",
  "explainabilityRisk",
];

const modelTypes: FinanceModelType[] = [
  "DCF Valuation Model",
  "Credit Risk Model",
  "Cash Forecast Model",
  "Fraud Screen Model",
  "Portfolio Risk Model",
];

export function ModelRiskScorecard() {
  const [input, setInput] = useState<RiskInput>(defaultInput);
  const [modelType, setModelType] =
    useState<FinanceModelType>("DCF Valuation Model");
  const [copied, setCopied] = useState(false);
  const [typingProgress, setTypingProgress] = useState(1);


  const result = useMemo(
    () => calculateModelRisk(input, modelType),
    [input, modelType]
  );

  const activeProfile = modelRiskProfiles[modelType];
  const reviewDecision = getModelRiskDecision(
    result.level,
    result.humanReviewRequired
  );
  const decisionLog = useMemo(
    () => buildModelRiskDecisionLog(result, modelType, reviewDecision),
    [result, modelType, reviewDecision]
  );


const report = useMemo(
  () =>
    buildModelRiskReport(
      modelType,
      input,
      result,
      PREVIEW_REPORT_TIMESTAMP
    ),
  [modelType, input, result]
);
  const reportPreview = useMemo(() => JSON.stringify(report, null, 2), [report]);

  useEffect(() => {
    const startedAt = Date.now();
    const resetTimer = window.setTimeout(() => setTypingProgress(0), 0);
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const progress = Math.min(1, elapsed / TYPEWRITER_DURATION_MS);

      setTypingProgress(progress);

      if (progress >= 1) {
        window.clearInterval(timer);
      }
    }, TYPEWRITER_FRAME_MS);

    return () => {
      window.clearTimeout(resetTimer);
      window.clearInterval(timer);
    };
  }, [modelType]);

  function updateInput(key: RiskMetricKey, value: number) {
    setInput((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function applyPreset(presetId: string) {
    const preset = modelRiskPresets.find((item) => item.id === presetId);

    if (!preset) return;

    setInput(preset.input);
    setModelType(preset.modelType);
    setCopied(false);
  }

function buildExportReport() {
  return buildModelRiskReport(
    modelType,
    input,
    result,
    new Date().toISOString()
  );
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
    anchor.download = "jakob-rich-model-risk-report.json";
    anchor.click();

    URL.revokeObjectURL(url);
  }

  return (
    <section className="mt-20 rounded-[2rem] border border-cyan-300/20 bg-white/[0.04] p-6 shadow-2xl shadow-cyan-950/40 md:p-8">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-cyan-300/15 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">
            Working Demo 01
          </p>

          <h2 className="mt-3 text-3xl font-bold text-white md:text-4xl">
            AI Model-Risk Scorecard
          </h2>

          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 md:text-base">
            Deterministic demo engine for model-risk scoring, review triggers,
            audit-friendly JSON output, and structured internal review
            documentation.
          </p>

          <p className="mt-3 max-w-3xl text-sm leading-6 text-cyan-100/80">
            Model choices and scoring controls feed the same risk engine. As
            inputs change, the score, review triggers, audit trail, and JSON
            report update together.
          </p>
        </div>

        <div className="rounded-2xl border border-cyan-300/25 bg-cyan-300/10 px-5 py-4">
          <p className="text-sm text-cyan-100">Created by</p>
          <p className="text-xl font-semibold text-white">Jakob Rich</p>
        </div>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_0.9fr]">
        <div className="rounded-3xl border border-cyan-300/15 bg-slate-950/60 p-5">
          <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
            Scenario Presets
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {modelRiskPresets.map((preset, index) => {
              const isFinalOddCard =
                index === modelRiskPresets.length - 1 &&
                modelRiskPresets.length % 2 === 1;

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={`flex min-h-44 flex-col justify-center rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-left transition hover:border-cyan-300/50 hover:bg-cyan-300/10 ${
                    isFinalOddCard ? "sm:col-span-2 sm:min-h-36" : ""
                  }`}
                >
                  <span className="mb-3 inline-flex w-fit rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-100">
                    Preset {String(index + 1).padStart(2, "0")}
                  </span>

                  <span className="block text-lg font-semibold leading-6 text-white">
                    {preset.label}
                  </span>

                  <span className="mt-2 block text-xs font-semibold uppercase tracking-[0.14em] text-cyan-200">
                    {preset.modelType}
                  </span>

                  <span className="mt-3 block text-sm leading-6 text-slate-300">
                    {preset.description}
                  </span>
                </button>
              );
            })}
          </div>

          <p className="mt-4 rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-3 text-xs leading-5 text-cyan-50/80">
            These five presets mirror the five model profiles in the selector.
            Selecting one updates the model type and sliders, while manual
            changes update the live score without reordering the preset cards.
          </p>
        </div>

        <div className="rounded-3xl border border-cyan-300/15 bg-slate-950/60 p-5">
          <label
            htmlFor="model-type"
            className="text-base uppercase tracking-[0.25em] text-cyan-300"
          >
            Model Type
          </label>

          <select
            id="model-type"
            value={modelType}
            onChange={(event) =>
              setModelType(event.target.value as FinanceModelType)
            }
            className="mt-4 w-full rounded-2xl border border-cyan-300/20 bg-slate-900 px-4 py-4 text-base font-semibold text-white outline-none focus:border-cyan-300"
          >
            {modelTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>

          <p className="mt-5 text-base leading-7 text-slate-300">
            This selector changes the model-specific weights. The same slider
            values can produce different scores depending on whether the model is
            a DCF, credit model, cash forecast, fraud screen, or portfolio risk
            model.
          </p>

          <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.04] p-5">
            <p className="text-lg font-semibold text-white">
              Active Risk Profile
            </p>

            <p className="mt-3 text-sm leading-6 text-slate-300">
              {getTypedText(activeProfile.rationale, typingProgress)}
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              {sliderKeys.map((key) => (
                <div
                  key={key}
                  className="min-w-0 rounded-xl border border-cyan-300/10 bg-slate-950/70 px-2.5 py-4 sm:p-4"
                >
                  <p className="max-w-full text-[0.63rem] font-semibold uppercase leading-5 tracking-normal text-cyan-300 sm:text-xs sm:tracking-[0.18em]">
                    {riskMetricMetadata[key].label}
                  </p>

                  <p className="mt-2 text-lg font-semibold text-white">
                    {getTypedText(
                      `${(activeProfile.weights[key] * 100).toFixed(0)}%`,
                      typingProgress
                    )}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
        <div className="rounded-3xl border border-white/10 bg-slate-950/60 p-5">
          <h3 className="text-xl font-semibold text-white">Model Inputs</h3>

          <p className="mt-2 text-sm text-slate-400">
            Move the sliders to simulate risk conditions in a financial model.
          </p>

          <div className="mt-6 space-y-6">
            {sliderKeys.map((key) => {
              const metadata = riskMetricMetadata[key];
              const activeWeight = activeProfile.weights[key];

              return (
                <div key={key}>
                  <div className="mb-2 flex items-start justify-between gap-4">
                    <div>
                      <label
                        htmlFor={key}
                        className="text-sm font-semibold text-white"
                      >
                        {metadata.label}
                      </label>

                      <p className="mt-1 text-xs leading-5 text-slate-400">
                        {metadata.explanation}
                      </p>

                      <p className="mt-1 text-[11px] font-semibold text-cyan-300">
                        Active model weight:{" "}
                        {(activeWeight * 100).toFixed(0)}%
                      </p>
                    </div>

                    <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-sm font-semibold text-cyan-100">
                      {input[key]}
                    </span>
                  </div>

                  <input
                    id={key}
                    name={key}
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={input[key]}
                    onChange={(event) =>
                      updateInput(key, event.target.valueAsNumber)
                    }
                    className="w-full cursor-pointer accent-cyan-300"
                  />
                </div>
              );
            })}
          </div>

          <InputContributionMap
            contributions={result.contributions}
            modelType={modelType}
            score={result.score}
          />
        </div>

        <div className="grid gap-6">
          <div className="rounded-3xl border border-cyan-300/20 bg-slate-900 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                  Risk Score
                </p>

                <p className="mt-3 text-6xl font-bold text-white">
                  {result.score}
                </p>
              </div>

              <span className={getBadgeClass(result.level)}>
                {result.level}
              </span>
            </div>

            <p className="mt-5 text-sm leading-6 text-slate-300">
              {result.summary}
            </p>

            <p className="mt-4 rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-3 text-xs leading-5 text-cyan-50/80">
              Score is calculated from the selected model type and the current
              model input sliders. Final scores are rounded once to one decimal
              place after summing the unrounded weighted inputs.
            </p>

            <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-sm font-semibold text-white">
                Review Decision
              </p>

              <p className="mt-2 text-sm text-slate-300">
                {reviewDecision}
              </p>
            </div>

            <ModelRiskMethodologyPanel
              formula={result.scoreMethodology.formula}
              thresholds={result.scoreMethodology.thresholds}
            />
          </div>

          <div className="flex min-h-[32rem] min-w-0 flex-col rounded-3xl border border-white/10 bg-white/[0.04] p-6">
            <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
              Primary Risk Drivers
            </p>

            <div className="mt-4 grid flex-1 gap-4">
              {result.primaryDrivers.map((driver) => (
                <div
                  key={driver.key}
                  className="flex min-h-32 flex-col justify-center rounded-2xl border border-white/10 bg-slate-950/60 p-5"
                >
                  <div className="flex items-center justify-between gap-4">
                    <p className="text-lg font-semibold leading-6 text-white">
                      {getTypedText(driver.label, typingProgress)}
                    </p>

                    <p className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-sm font-semibold text-cyan-100">
                      {getTypedText(`${driver.contribution}`, typingProgress)}
                    </p>
                  </div>

                  <p className="mt-3 text-sm leading-6 text-slate-300">
                    {getTypedText(driver.explanation, typingProgress)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
          <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
            Decision Log
          </p>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Compact review summary for the selected model profile, top drivers,
            and active gates.
          </p>

          <ul className="mt-4 space-y-3">
            {decisionLog.map((item) => (
              <li
                key={item}
                className="rounded-2xl border border-white/10 bg-slate-950/60 p-3 text-sm leading-6 text-slate-300"
              >
                {getTypedText(item, typingProgress)}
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
                Machine-readable output for dashboards, workflow automation, or
                internal review documentation.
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
            {getTypedText(reportPreview, typingProgress)}
          </pre>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-cyan-300/15 bg-cyan-300/5 p-4 text-sm leading-6 text-cyan-50">
        Capability demonstration only. Uses simulated model-risk inputs and
        deterministic scoring. Not financial, legal, tax, accounting, credit,
        investment, regulatory, model-validation, or business-use approval
        advice.
      </div>
    </section>
  );
}

function ModelRiskMethodologyPanel({
  formula,
  thresholds,
}: {
  formula: string;
  thresholds: RiskResult["scoreMethodology"]["thresholds"];
}) {
  return (
    <div className="mt-5 rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-5">
      <p className="text-xs uppercase tracking-[0.24em] text-cyan-300">
        Score Methodology
      </p>

      <p className="mt-3 text-sm leading-6 text-cyan-50/80">{formula}</p>

      <div className="mt-5 grid gap-4">
        {thresholds.map((threshold) => (
          <div
            key={`${threshold.level}-${threshold.range}`}
            className="flex min-h-28 flex-col justify-center rounded-xl border border-white/10 bg-slate-950/50 p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-lg font-semibold leading-6 text-white">
                {threshold.level}
              </p>
              <p className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-sm font-semibold text-cyan-100">
                {threshold.range}
              </p>
            </div>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              {threshold.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function getTypedText(text: string, progress: number) {
  if (progress >= 1) return text;

  const visibleLength = Math.max(1, Math.ceil(text.length * progress));

  return text.slice(0, visibleLength);
}

function buildModelRiskDecisionLog(
  result: RiskResult,
  modelType: FinanceModelType,
  reviewDecision: string
) {
  const topDrivers = result.primaryDrivers
    .map((driver) => `${driver.label} (${driver.contribution})`)
    .join(", ");

  return [
    `Profile selected: ${modelType}. ${result.profile.rationale}`,
    `Top score drivers: ${topDrivers}.`,
    result.humanReviewRequired
      ? `Review gates active: ${result.reviewTriggers.join(" ")}`
      : "Review gates active: none under the current demo thresholds.",
    `Current decision: ${reviewDecision}.`,
  ];
}

function InputContributionMap({
  contributions,
  modelType,
  score,
}: {
  contributions: RiskContribution[];
  modelType: FinanceModelType;
  score: number;
}) {
  const maxContribution = Math.max(
    ...contributions.map((item) => item.contribution),
    1
  );

  return (
    <div className="mt-8 rounded-3xl border border-cyan-300/15 bg-cyan-300/5 p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
            Input Contribution Map
          </p>
          <p className="mt-2 text-sm leading-6 text-slate-400">
            Shows how each slider turns into score pressure under the selected
            model profile.
          </p>
        </div>

        <div className="flex min-w-48 items-center justify-between gap-4 rounded-2xl border border-cyan-300/25 bg-slate-950/80 px-4 py-3 shadow-[0_0_20px_rgba(34,211,238,0.08)]">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
              Live total
            </p>
            <p className="mt-1 text-xs leading-5 text-slate-400">
              Weighted score
            </p>
          </div>

          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-300/20 bg-cyan-300/10">
            <p className="text-2xl font-bold leading-none text-white">
              {score}
            </p>
          </div>
        </div>
      </div>

      <p className="mt-4 rounded-2xl border border-white/10 bg-slate-950/60 p-3 text-xs leading-5 text-cyan-50/80">
        {modelType} applies its own weights, so the same slider value can matter
        more or less depending on the model being reviewed.
      </p>

      <div className="mt-4 space-y-3">
        {contributions.map((item) => {
          const barWidth = Math.max(
            8,
            Math.round((item.contribution / maxContribution) * 100)
          );

          return (
            <div
              key={item.key}
              className="rounded-2xl border border-white/10 bg-slate-950/60 p-4"
            >
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <p className="font-semibold leading-6 text-white">
                    {item.label}
                  </p>
                  <p className="mt-1 text-xs leading-5 text-slate-400">
                    {item.rawValue} input x {Math.round(item.weight * 100)}%
                    weight
                  </p>
                </div>

                <span className="shrink-0 justify-self-end rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-sm font-semibold text-cyan-100">
                  {item.contribution}
                </span>
              </div>

              <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.35)]"
                  style={{ width: `${barWidth}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function getBadgeClass(level: RiskLevel): string {
  const base = "rounded-full border px-4 py-2 text-sm font-semibold";

  if (level === "Critical") {
    return `${base} border-red-300/40 bg-red-400/10 text-red-100`;
  }

  if (level === "High") {
    return `${base} border-orange-300/40 bg-orange-400/10 text-orange-100`;
  }

  if (level === "Moderate") {
    return `${base} border-yellow-300/40 bg-yellow-400/10 text-yellow-100`;
  }

  return `${base} border-emerald-300/40 bg-emerald-100/10 text-emerald-100`;
}
