"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  analyzeFinanceAnswer,
  buildHallucinationDetectorReport,
  defaultEvidenceLibrary,
  type ClaimRiskLevel,
  type DetectedClaim,
  type EvidenceStatus,
  type ReviewDecision,
} from "./hallucination-detector-engine";
import { ScoreMethodologyPanel } from "../../components/ScoreMethodologyPanel";
import { hallucinationPresets } from "./hallucination-detector-presets";

const PREVIEW_REPORT_TIMESTAMP = "generated-on-copy-or-download";
const AUTO_PRESET_SECONDS = 30;
const TYPEWRITER_DURATION_MS = 5000;
const TYPEWRITER_FRAME_MS = 35;

export function FinancialHallucinationDetector() {
  const [answer, setAnswer] = useState(hallucinationPresets[0].answer);
  const [selectedPresetId, setSelectedPresetId] = useState(
    hallucinationPresets[0].id
  );
  const [copied, setCopied] = useState(false);
  const [isAutoCycling, setIsAutoCycling] = useState(true);
  const [presetCountdown, setPresetCountdown] = useState(AUTO_PRESET_SECONDS);
  const [isTypingPreset, setIsTypingPreset] = useState(false);
  const [typingProgress, setTypingProgress] = useState(1);
  const typingIntervalRef = useRef<number | null>(null);

  const result = useMemo(() => analyzeFinanceAnswer(answer), [answer]);

  const previewReport = useMemo(
    () => buildHallucinationDetectorReport(result, PREVIEW_REPORT_TIMESTAMP),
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

  const typeAnswerIntoEditor = useCallback(
    (nextAnswer: string) => {
      clearTypingAnimation();
      setAnswer("");
      setIsTypingPreset(true);
      setTypingProgress(0);

      const startedAt = Date.now();

      typingIntervalRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const progress = Math.min(elapsed / TYPEWRITER_DURATION_MS, 1);
        const nextLength = Math.max(
          1,
          Math.ceil(nextAnswer.length * progress)
        );

        setTypingProgress(progress);
        setAnswer(nextAnswer.slice(0, nextLength));

        if (progress >= 1) {
          clearTypingAnimation();
        }
      }, TYPEWRITER_FRAME_MS);
    },
    [clearTypingAnimation]
  );

  useEffect(() => {
    if (!isAutoCycling) return;

    const intervalId = window.setInterval(() => {
      setPresetCountdown((currentCountdown) => {
        if (currentCountdown > 1) {
          return currentCountdown - 1;
        }

        const currentIndex = hallucinationPresets.findIndex(
          (preset) => preset.id === selectedPresetId
        );
        const nextPreset =
          hallucinationPresets[
            (Math.max(currentIndex, 0) + 1) % hallucinationPresets.length
          ];

        setSelectedPresetId(nextPreset.id);
        typeAnswerIntoEditor(nextPreset.answer);
        setCopied(false);

        return AUTO_PRESET_SECONDS;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [isAutoCycling, selectedPresetId, typeAnswerIntoEditor]);

  useEffect(() => {
    return () => {
      clearTypingAnimation();
    };
  }, [clearTypingAnimation]);

  function applyPreset(presetId: string) {
    const preset = hallucinationPresets.find((item) => item.id === presetId);

    if (!preset) return;

    setSelectedPresetId(preset.id);
    typeAnswerIntoEditor(preset.answer);
    setCopied(false);
    setPresetCountdown(AUTO_PRESET_SECONDS);
  }

  function buildExportReport() {
    return buildHallucinationDetectorReport(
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
    anchor.download = "jakob-rich-financial-hallucination-report.json";
    anchor.click();

    URL.revokeObjectURL(url);
  }

  return (
    <section className="mt-20 rounded-[2rem] border border-cyan-300/20 bg-white/[0.04] p-6 shadow-2xl shadow-cyan-950/40 md:p-8">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-cyan-300/15 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">
            Working Demo 02
          </p>

          <h2 className="mt-3 text-3xl font-bold text-white md:text-4xl">
            Financial Hallucination Detector
          </h2>

          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 md:text-base">
            A finance AI control-layer demo that reviews AI-generated analysis
            before simulated business use. It extracts claims, classifies risk,
            compares against a controlled evidence ledger, triggers review
            gates, and exports an audit-friendly structured report.
          </p>

          <p className="mt-3 max-w-3xl text-sm leading-6 text-cyan-100/80">
            Scenario responses and evidence records feed one deterministic claim
            engine. Each change updates the claims, risk score, review gates,
            audit trail, and JSON report together.
          </p>
        </div>

        <div className="rounded-2xl border border-cyan-300/25 bg-cyan-300/10 px-5 py-4">
          <p className="text-sm text-cyan-100">Created by</p>
          <p className="text-xl font-semibold text-white">Jakob Rich</p>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <div className="min-w-0 rounded-3xl border border-cyan-300/15 bg-slate-950/60 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                Scenario Presets
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Auto-rotates through cases unless the timer is paused.
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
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
            </div>
          </div>

          <div className="mt-10 grid gap-4 md:grid-cols-2">
            {hallucinationPresets.map((preset, index) => {
              const isActive = selectedPresetId === preset.id;

              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset.id)}
                  className={`flex min-h-48 flex-col justify-center rounded-2xl border p-5 text-left transition ${
                    isActive
                      ? "border-cyan-300/60 bg-cyan-300/10 shadow-[0_0_24px_rgba(34,211,238,0.14)]"
                      : "border-white/10 bg-white/[0.04] hover:border-cyan-300/40 hover:bg-white/[0.06]"
                  }`}
                >
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="inline-flex rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-cyan-100">
                      Preset {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className={`${getRiskBadgeClass(preset.riskHint)} shrink-0`}>
                      {preset.riskHint}
                    </span>
                  </div>

                  <div>
                    <p className="text-lg font-semibold leading-6 text-white">
                      {preset.label}
                    </p>

                    <p className="mt-4 text-sm leading-6 text-slate-300">
                      {preset.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-5 rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-cyan-300">
              Preset Flow
            </p>
            <p className="mt-2 text-sm leading-6 text-cyan-50/80">
              Each preset is a fixed sample answer that routes through the same
              claim extraction, evidence matching, and review-gate checks. The
              timer changes the sample case, while the preset order stays fixed
              for easy comparison.
            </p>
          </div>
        </div>

        <div className="min-w-0">
          <div className="rounded-3xl border border-cyan-300/20 bg-slate-900 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                  Hallucination Risk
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
              {result.summary}
            </p>

            <div className="mt-5 rounded-2xl border border-white/10 bg-white/5 p-4">
              <p className="text-sm font-semibold text-white">
                Review Decision
              </p>

              <p className={getDecisionClass(result.reviewDecision)}>
                {result.reviewDecision}
              </p>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricBox
                label="Scenarios"
                value={`${hallucinationPresets.length}`}
              />
              <MetricBox
                label="Detected claims"
                value={`${result.claims.length}`}
              />
              <MetricBox
                label="Review gates"
                value={`${result.reviewGates.length}`}
              />
              <MetricBox
                label="Human review"
                value={result.humanReviewRequired ? "Yes" : "No"}
              />
            </div>

            <ScoreMethodologyPanel
              formula={result.scoreMethodology.formula}
              thresholds={result.scoreMethodology.thresholds}
              breakdown={[
                {
                  label: "Average claim risk",
                  value: result.riskScoreBreakdown.averageClaimRisk,
                },
                {
                  label: "Max claim risk",
                  value: result.riskScoreBreakdown.maxClaimRisk,
                },
                {
                  label: "Conflict penalty",
                  value: result.riskScoreBreakdown.conflictPenalty,
                },
                {
                  label: "Severe-status penalty",
                  value: result.riskScoreBreakdown.severeStatusPenalty,
                },
                {
                  label: "Recommendation penalty",
                  value: result.riskScoreBreakdown.recommendationPenalty,
                },
                {
                  label: "Review gate penalty",
                  value: result.riskScoreBreakdown.reviewGatePenalty,
                },
              ]}
            />
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
          <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
            Review Gates
          </p>

          <div className="mt-4 space-y-3">
            {result.reviewGates.length > 0 ? (
              result.reviewGates.map((gate) => (
                <div
                  key={gate}
                  className="rounded-2xl border border-orange-300/20 bg-orange-400/10 p-3 text-sm leading-6 text-orange-100"
                >
                  {gate}
                </div>
              ))
            ) : (
              <div className="rounded-2xl border border-emerald-300/20 bg-emerald-400/10 p-3 text-sm leading-6 text-emerald-100">
                No hard review gate triggered.
              </div>
            )}
          </div>
        </div>

        <div className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                Structured Report
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Exportable JSON for internal review or automation handoff.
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
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="min-w-0 rounded-3xl border border-white/10 bg-slate-950/60 p-5">
          <label
            htmlFor="finance-answer"
            className="text-sm uppercase tracking-[0.25em] text-cyan-300"
          >
            AI-Style Finance Answer
          </label>

          <textarea
            id="finance-answer"
            value={answer}
            onChange={(event) => {
              clearTypingAnimation();
              setAnswer(event.target.value);
              setCopied(false);
            }}
            className={`mt-4 min-h-80 w-full resize-y rounded-2xl border bg-slate-950/80 p-5 text-base font-medium leading-8 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50 ${
              isTypingPreset
                ? "border-cyan-300/60 shadow-[0_0_30px_rgba(34,211,238,0.14)]"
                : "border-cyan-300/15"
            }`}
          />

          <p className="mt-4 text-sm leading-6 text-slate-400">
            {isTypingPreset
              ? "Typing selected scenario into the sample answer..."
              : "Controlled demo input. Deterministic rules check automated sample responses against the evidence ledger. Not a live AI model."}
          </p>
        </div>

        <div className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.04] p-5">
          <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
            Evidence Ledger
          </p>

            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {defaultEvidenceLibrary.map((record) => (
                <div
                  key={record.id}
                  className={`rounded-2xl border bg-slate-950/60 p-4 transition ${
                    isTypingPreset
                      ? "border-cyan-300/30 shadow-[0_0_22px_rgba(34,211,238,0.1)]"
                      : "border-white/10"
                  }`}
                >
                  <p className="text-base font-semibold leading-6 text-white">
                    {getTypedText(record.topic, typingProgress)}
                  </p>

                  <p className="mt-1 text-xs font-semibold text-cyan-200">
                    {getTypedText(record.sourceType, typingProgress)}
                  </p>

                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    {getTypedText(record.evidenceText, typingProgress)}
                  </p>
                </div>
              ))}
          </div>
        </div>
      </div>

      <div className="mt-6 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
        <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
          Detected Claims
        </p>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          {result.claims.map((claim) => (
            <ClaimCard key={claim.id} claim={claim} />
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="min-w-0 rounded-3xl border border-white/10 bg-white/[0.04] p-6">
          <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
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

        <div className="min-w-0 rounded-3xl border border-cyan-300/15 bg-cyan-300/5 p-6">
          <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
            What This Demonstrates
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {[
              "Typed claim taxonomy",
              "Deterministic risk engine",
              "Evidence conflict checks",
              "Review-gate workflow",
              "Structured JSON export",
              "Audit trail generation",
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
            Capability demonstration only. Uses a controlled demo evidence
            ledger and deterministic claim-checking rules. Not live filing
            verification, investment research, financial advice, legal advice,
            tax advice, accounting advice, credit advice, or client-communication
            approval.
          </p>
        </div>
      </div>
    </section>
  );
}

function ClaimCard({ claim }: { claim: DetectedClaim }) {
  return (
    <article className="rounded-3xl border border-white/10 bg-slate-950/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.25em] text-cyan-300">
          {claim.id}
        </p>

        <div className="flex flex-wrap gap-2">
          <span className={getRiskBadgeClass(claim.riskLevel)}>
            {claim.riskLevel}
          </span>

          <span className={getEvidenceBadgeClass(claim.evidenceStatus)}>
            {formatEvidenceStatus(claim.evidenceStatus)}
          </span>
        </div>
      </div>

      <p className="mt-4 text-sm leading-7 text-slate-200">{claim.text}</p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <MiniDetail label="Primary type" value={claim.primaryType} />
        <MiniDetail
          label="Numbers checked"
          value={formatExtractedNumbers(claim)}
        />
        <MiniDetail label="Risk score" value={`${claim.riskScore}`} />
        <MiniDetail
          label="Evidence"
          value={claim.matchedEvidence?.topic ?? "No match"}
        />
      </div>

      <p className="mt-4 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-xs leading-5 text-slate-400">
        {claim.explanation}
      </p>

      {claim.verificationNotes.length > 0 ? (
        <div className="mt-3 space-y-2">
          {claim.verificationNotes.map((note) => (
            <p
              key={note}
              className="rounded-xl border border-cyan-300/10 bg-cyan-300/5 p-2 text-xs leading-5 text-cyan-50/80"
            >
              {note}
            </p>
          ))}
        </div>
      ) : null}
    </article>
  );
}

function MetricBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
      <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-300">
        {label}
      </p>
      <p className="mt-1 text-sm font-semibold text-white">{value}</p>
    </div>
  );
}

function MiniDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-3">
      <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-300">
        {label}
      </p>
      <p className="mt-1 text-xs font-semibold text-white">{value}</p>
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

function formatExtractedNumbers(claim: DetectedClaim): string {
  if (claim.extractedNumbers.length === 0) {
    return "None";
  }

  return claim.extractedNumbers.map((number) => number.raw).join(", ");
}

function formatEvidenceStatus(status: EvidenceStatus): string {
  const labels: Record<EvidenceStatus, string> = {
    supported: "Supported",
    partial: "Partial",
    conflicting: "Conflicting",
    metricMismatch: "Metric mismatch",
    missing: "Missing",
    unsupportedForecast: "Unsupported forecast",
    unsupportedCausalClaim: "Unsupported cause",
    unsupportedCertainty: "Unsupported certainty",
    notRequired: "Not required",
  };

  return labels[status];
}

function getRiskBadgeClass(level: ClaimRiskLevel): string {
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

function getEvidenceBadgeClass(status: EvidenceStatus): string {
  const base = "rounded-full border px-3 py-1 text-xs font-semibold capitalize";

  if (
    status === "conflicting" ||
    status === "unsupportedCertainty" ||
    status === "metricMismatch"
  ) {
    return `${base} border-red-300/40 bg-red-400/10 text-red-100`;
  }

  if (
    status === "missing" ||
    status === "unsupportedForecast" ||
    status === "unsupportedCausalClaim"
  ) {
    return `${base} border-orange-300/40 bg-orange-400/10 text-orange-100`;
  }

  if (status === "partial") {
    return `${base} border-yellow-300/40 bg-yellow-400/10 text-yellow-100`;
  }

  if (status === "supported") {
    return `${base} border-emerald-300/40 bg-emerald-400/10 text-emerald-100`;
  }

  return `${base} border-slate-300/20 bg-slate-400/10 text-slate-200`;
}

function getDecisionClass(decision: ReviewDecision): string {
  const base = "mt-2 text-sm font-semibold";

  if (decision === "Block client-facing use until reviewed") {
    return `${base} text-red-100`;
  }

  if (decision === "Analyst review required") {
    return `${base} text-orange-100`;
  }

  if (decision === "Needs source") {
    return `${base} text-yellow-100`;
  }

  return `${base} text-emerald-100`;
}
