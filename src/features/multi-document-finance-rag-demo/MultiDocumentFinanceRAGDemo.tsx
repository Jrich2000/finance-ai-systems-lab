"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  answerFinanceQuestion,
  buildFinanceRagReport,
  type CoverageLevel,
  type FinanceDocument,
  type RagRiskLevel,
  type RetrievedEvidence,
} from "./finance-rag-engine";
import {
  financeDocumentCorpus,
  financeQuestionPresets,
} from "./finance-rag-corpus";
import { ScoreMethodologyPanel } from "../../components/ScoreMethodologyPanel";

const PREVIEW_REPORT_TIMESTAMP = "generated-on-copy-or-download";
const AUTO_PRESET_SECONDS = 45;
const TYPEWRITER_DURATION_MS = 5000;
const TYPEWRITER_FRAME_MS = 35;

export function MultiDocumentFinanceRAGDemo() {
  const [question, setQuestion] = useState(financeQuestionPresets[0].question);
  const [selectedPresetId, setSelectedPresetId] = useState(
    financeQuestionPresets[0].id
  );
  const [copied, setCopied] = useState(false);
  const [isAutoCycling, setIsAutoCycling] = useState(true);
  const [presetCountdown, setPresetCountdown] = useState(AUTO_PRESET_SECONDS);
  const [typingProgress, setTypingProgress] = useState(0);
  const typingIntervalRef = useRef<number | null>(null);

  const result = useMemo(
    () => answerFinanceQuestion(question, financeDocumentCorpus),
    [question]
  );

  const previewReport = useMemo(
    () => buildFinanceRagReport(result, PREVIEW_REPORT_TIMESTAMP),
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
      const preset = financeQuestionPresets.find(
        (item) => item.id === presetId
      );

      if (!preset) return;

      setSelectedPresetId(preset.id);
      setQuestion(preset.question);
      setCopied(false);
      setPresetCountdown(AUTO_PRESET_SECONDS);
      startTypewriter();
    },
    [startTypewriter]
  );

  useEffect(() => {
    const timeoutId = window.setTimeout(startTypewriter, 0);

    return () => {
      window.clearTimeout(timeoutId);

      if (typingIntervalRef.current !== null) {
        window.clearInterval(typingIntervalRef.current);
      }
    };
  }, [startTypewriter]);

  useEffect(() => {
    if (!isAutoCycling) return;

    const intervalId = window.setInterval(() => {
      setPresetCountdown((currentCountdown) => {
        if (currentCountdown > 1) {
          return currentCountdown - 1;
        }

        const currentIndex = financeQuestionPresets.findIndex(
          (preset) => preset.id === selectedPresetId
        );
        const nextPreset =
          financeQuestionPresets[
            (Math.max(currentIndex, 0) + 1) % financeQuestionPresets.length
          ];

        applyPreset(nextPreset.id);

        return AUTO_PRESET_SECONDS;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [applyPreset, isAutoCycling, selectedPresetId]);

  function resetPresetTimer() {
    setIsAutoCycling(true);
    setPresetCountdown(AUTO_PRESET_SECONDS);
  }

  function buildExportReport() {
    return buildFinanceRagReport(result, new Date().toISOString());
  }

  async function copyReportToClipboard() {
    const reportText = JSON.stringify(buildExportReport(), null, 2);

    try {
      await navigator.clipboard.writeText(reportText);
    } catch {
      fallbackCopyText(reportText);
    }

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
    anchor.download = "jakob-rich-finance-rag-report.json";
    anchor.click();

    URL.revokeObjectURL(url);
  }

  return (
    <section className="mt-20 rounded-[2rem] border border-cyan-300/20 bg-white/[0.04] p-6 shadow-2xl shadow-cyan-950/40 md:p-8">
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-cyan-300/15 pb-6 md:flex-row md:items-end">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-cyan-300">
            Working Demo 05
          </p>

          <h2 className="mt-3 text-3xl font-bold text-white md:text-4xl">
            Multi-Document Finance RAG Demo
          </h2>

          <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300 md:text-base">
            A finance evidence retrieval console that answers questions from a
            controlled document corpus, ranks source evidence, checks grounding
            strength, triggers review gates, and exports an audit-friendly JSON
            report.
          </p>

          <p className="mt-3 max-w-3xl text-sm leading-6 text-cyan-100/80">
            Question presets run through one retrieval and grounding engine. The
            answer, evidence ranking, score, review decision, audit trail, and
            JSON report update from the same controlled corpus.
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
              <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                Question Presets
              </p>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <span
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    isAutoCycling
                      ? "border-cyan-300/30 bg-cyan-300/10 text-cyan-100"
                      : "border-white/10 bg-white/5 text-slate-300"
                  }`}
                >
                  {isAutoCycling
                    ? `Next in ${presetCountdown}s`
                    : "Timer paused"}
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
              {financeQuestionPresets.map((preset) => {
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
            <label
              htmlFor="finance-rag-question"
              className="text-sm uppercase tracking-[0.25em] text-cyan-300"
            >
              Research Question
            </label>

            <textarea
              id="finance-rag-question"
              value={getTypedText(question, typingProgress)}
              onChange={(event) => {
                clearTypewriter();
                setQuestion(event.target.value);
                setSelectedPresetId("custom");
                setCopied(false);
                setPresetCountdown(AUTO_PRESET_SECONDS);
              }}
              className="mt-4 min-h-32 w-full resize-y rounded-2xl border border-cyan-300/15 bg-slate-950/80 p-4 text-sm leading-7 text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-cyan-300/50"
            />

            <p className="mt-3 text-xs leading-5 text-slate-500">
              {getTypedText(
                "Selected preset question for the deterministic retrieval demo. The engine ranks controlled evidence, checks grounding, and updates the review decision.",
                typingProgress
              )}
            </p>
          </div>

          <DocumentCorpusPanel documents={financeDocumentCorpus} />

          <EvidencePullMap
            question={question}
            evidence={result.retrievedEvidence}
            reviewDecision={result.reviewDecision}
            typingProgress={typingProgress}
          />
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border border-cyan-300/20 bg-slate-900 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                  Grounding Score
                </p>

                <p className="mt-3 text-6xl font-bold text-white">
                  {result.groundingScore}
                </p>
              </div>

              <span className={getCoverageBadgeClass(result.coverageLevel)}>
                {result.coverageLevel}
              </span>
            </div>

            <p className="mt-5 text-sm leading-6 text-slate-300">
              {getTypedText(result.answer, typingProgress)}
            </p>

            <p className="mt-4 rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-3 text-xs leading-5 text-cyan-50/80">
              {getTypedText(
                `Score basis: average relevance ${result.groundingBreakdown.averageRelevance}, source quality ${result.groundingBreakdown.sourceQualityAverage}, topic coverage ${formatCoverageRatio(result.groundingBreakdown.topicCoverage)}, metric coverage ${formatCoverageRatio(result.groundingBreakdown.metricCoverage)}, plus ${result.groundingBreakdown.bonusTotal} bonus points before penalties.`,
                typingProgress
              )}
            </p>

            <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricBox
                label="Evidence"
                value={`${result.retrievedEvidence.length}`}
                detail="Retrieved chunks that passed the question relevance threshold."
              />
              <MetricBox
                label="Avg relevance"
                value={`${result.groundingBreakdown.averageRelevance}`}
                detail="Mean relevance score across the supporting source set."
              />
              <MetricBox
                label="Primary"
                value={`${result.groundingBreakdown.primarySourceCount}`}
                detail="Primary-source count used to support the grounding score."
              />
              <MetricBox
                label="Decision"
                value={result.reviewDecision}
                detail="Review outcome produced by evidence quality and coverage."
              />
            </div>

            <ScoreMethodologyPanel
              formula={result.scoreMethodology.formula}
              thresholds={result.scoreMethodology.thresholds}
              breakdown={[
                {
                  label: "Avg relevance",
                  value: result.groundingBreakdown.averageRelevance,
                },
                {
                  label: "Source quality",
                  value: result.groundingBreakdown.sourceQualityAverage,
                },
                {
                  label: "Topic coverage",
                  value: formatCoverageRatio(
                    result.groundingBreakdown.topicCoverage
                  ),
                },
                {
                  label: "Metric coverage",
                  value: formatCoverageRatio(
                    result.groundingBreakdown.metricCoverage
                  ),
                },
                {
                  label: "Primary sources",
                  value: result.groundingBreakdown.primarySourceCount,
                },
                {
                  label: "Primary bonus",
                  value: result.groundingBreakdown.primarySourceBonus,
                },
                {
                  label: "Multi-source bonus",
                  value: result.groundingBreakdown.multiSourceBonus,
                },
                {
                  label: "Review penalty",
                  value: result.groundingBreakdown.reviewGatePenalty,
                },
              ]}
            />
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
              Retrieved Evidence
            </p>

            <div className="mt-4 space-y-3">
              {result.retrievedEvidence.length > 0 ? (
                result.retrievedEvidence.map((evidence) => (
                  <EvidenceCard
                    key={evidence.chunkId}
                    evidence={evidence}
                    typingProgress={typingProgress}
                  />
                ))
              ) : (
                <div className="rounded-2xl border border-red-300/20 bg-red-400/10 p-4 text-sm leading-6 text-red-100">
                  {getTypedText(
                    "No evidence passed the retrieval threshold.",
                    typingProgress
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
            <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
              Review Gates
            </p>

            <div className="mt-4 space-y-3">
              {result.reviewGates.map((gate) => (
                <div
                  key={gate}
                  className={`rounded-2xl border p-3 text-sm leading-6 ${
                    gate.includes("No hard")
                      ? "border-emerald-300/20 bg-emerald-400/10 text-emerald-100"
                      : "border-orange-300/20 bg-orange-400/10 text-orange-100"
                  }`}
                >
                  {gate}
                </div>
              ))}
            </div>

            <ReviewGatePulse
              gates={result.reviewGates}
              riskLevel={result.riskLevel}
              reviewDecision={result.reviewDecision}
            />
          </div>
        </div>
      </div>

      <div className="mt-6 grid items-stretch gap-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col overflow-hidden rounded-3xl border border-white/10 bg-white/[0.04] p-6 lg:h-[40rem]">
          <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
            Retrieval Audit Trail
          </p>

          <ul className="mt-4 min-h-0 space-y-3 overflow-auto pr-1">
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

        <div className="flex min-w-0 flex-col rounded-3xl border border-white/10 bg-white/[0.04] p-6 lg:h-[40rem]">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
                Structured Report
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-400">
                Exportable JSON for RAG evaluation, internal review, or workflow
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

          <pre className="mt-4 max-h-[30rem] min-h-[20rem] max-w-full overflow-auto whitespace-pre rounded-2xl border border-white/10 bg-slate-950/80 p-4 text-[0.68rem] leading-5 text-cyan-100 sm:text-xs lg:min-h-0 lg:flex-1">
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
            "Typed document model",
            "Evidence chunk ranking",
            "Source-quality weighting",
            "Grounding score",
            "Review gates",
            "Citation discipline",
            "RAG audit trail",
            "Structured JSON export",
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
          Capability demonstration only. Uses a controlled demo document corpus
          and deterministic retrieval/scoring logic. Not live web search, live
          filing retrieval, investment research, client communication approval,
          financial advice, investment advice, legal advice, tax advice,
          accounting advice, or credit advice.
        </p>
      </div>
    </section>
  );
}

function DocumentCorpusPanel({ documents }: { documents: FinanceDocument[] }) {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-5">
      <p className="text-sm uppercase tracking-[0.25em] text-cyan-300">
        Document Corpus
      </p>

      <div className="mt-4 grid gap-3">
        {documents.map((document) => (
          <div
            key={document.id}
            className="rounded-2xl border border-white/10 bg-slate-950/60 p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-semibold text-white">{document.title}</p>

              <div className="flex gap-2">
                <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-100">
                  {document.sourceType}
                </span>
                <span className={getCredibilityBadgeClass(document.credibility)}>
                  {document.credibility}
                </span>
              </div>
            </div>

            <p className="mt-2 text-xs text-slate-500">
              {document.period} - {document.sections.length} sections
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function EvidenceCard({
  evidence,
  typingProgress,
}: {
  evidence: RetrievedEvidence;
  typingProgress: number;
}) {
  return (
    <article className="rounded-2xl border border-white/10 bg-slate-950/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-semibold text-white">
            {getTypedText(evidence.heading, typingProgress)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {getTypedText(
              `${evidence.documentTitle} - ${evidence.period}`,
              typingProgress
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-100">
            Rel {evidence.relevanceScore}
          </span>
          <span className="rounded-full border border-cyan-300/20 bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-100">
            Src {evidence.sourceQualityScore}
          </span>
          <span className={getCredibilityBadgeClass(evidence.credibility)}>
            {evidence.credibility}
          </span>
          <span className={getSignalBadgeClass(evidence.evidenceSignal)}>
            {evidence.evidenceSignal}
          </span>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-semibold text-slate-200">
            {formatSupportRole(evidence.supportRole)}
          </span>
        </div>
      </div>

      <p className="mt-3 text-sm leading-6 text-slate-300">
        {getTypedText(evidence.text, typingProgress)}
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {[...evidence.topics, ...evidence.metrics].map((topic, index) => (
          <span
            key={`${topic}-${index}`}
            className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs text-slate-300"
          >
            {getTypedText(topic, typingProgress)}
          </span>
        ))}
      </div>

      <div className="mt-3 rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-4">
        <p className="text-xs uppercase tracking-[0.2em] text-cyan-300">
          Retrieval reason
        </p>
        <p className="mt-2 text-sm leading-6 text-cyan-50/85">
          {getTypedText(evidence.retrievalReason, typingProgress)}
        </p>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          {getTypedText(
            `Matched terms: ${
              evidence.matchedTerms.length > 0
                ? evidence.matchedTerms.join(", ")
                : "none"
            }`,
            typingProgress
          )}
        </p>
      </div>
    </article>
  );
}

function ReviewGatePulse({
  gates,
  riskLevel,
  reviewDecision,
}: {
  gates: string[];
  riskLevel: RagRiskLevel;
  reviewDecision: string;
}) {
  const gatePressure = gates.some((gate) => gate.includes("No hard"))
    ? 18
    : Math.min(100, Math.max(36, gates.length * 24));

  return (
    <div className="relative mt-4 overflow-hidden rounded-2xl border border-cyan-300/20 bg-slate-950/70 p-4 shadow-[0_0_24px_rgba(34,211,238,0.08)]">
      <style>{`
        @keyframes rag-gate-spark {
          0% { transform: translate3d(-12px, 14px, 0) scale(0.35); opacity: 0; }
          20% { opacity: 1; }
          100% { transform: translate3d(120px, -30px, 0) scale(1); opacity: 0; }
        }

        @keyframes rag-gate-scan {
          0%, 100% { transform: translateX(-70%); opacity: 0.16; }
          50% { transform: translateX(80%); opacity: 0.6; }
        }
      `}</style>

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_45%,rgba(34,211,238,0.16),transparent_30%)]" />
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-cyan-300/10 blur-xl"
        style={{ animation: "rag-gate-scan 2.6s ease-in-out infinite" }}
      />
      {[0, 1, 2, 3, 4].map((spark) => (
        <span
          key={spark}
          className="pointer-events-none absolute bottom-3 left-7 h-1 w-1 rounded-full bg-cyan-200 shadow-[0_0_6px_rgba(103,232,249,0.75)]"
          style={{
            animation: `rag-gate-spark ${1.45 + spark * 0.15}s ease-out infinite`,
            animationDelay: `${spark * 0.16}s`,
          }}
        />
      ))}

      <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-300">
            Gate Signal
          </p>
          <p className="mt-2 text-base leading-7 text-cyan-50/85">
            Review gates compress into this signal after the retrieval check.
          </p>
          <p className="mt-1 text-sm leading-6 text-slate-400">
            Signal width and spacing adjust as the selected question changes.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <span className={getRiskBadgeClass(riskLevel)}>{riskLevel}</span>
          <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-xs font-semibold text-cyan-100">
            {reviewDecision}
          </span>
        </div>
      </div>

      <div className="relative mt-4 h-2 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(34,211,238,0.35)] transition-all"
          style={{ width: `${gatePressure}%` }}
        />
      </div>
    </div>
  );
}

function EvidencePullMap({
  question,
  evidence,
  reviewDecision,
  typingProgress,
}: {
  question: string;
  evidence: RetrievedEvidence[];
  reviewDecision: string;
  typingProgress: number;
}) {
  const mapEvidence = evidence.slice(0, 5);
  const nodeCoordinates = getEvidenceNodeCoordinates(mapEvidence.length);
  const strongestEvidence = mapEvidence[0];
  const averageRelevance =
    mapEvidence.length > 0
      ? Math.round(
          mapEvidence.reduce(
            (total, item) => total + item.relevanceScore,
            0
          ) / mapEvidence.length
        )
      : 0;
  const mapCenter = { x: 210, y: 280 };
  const mapStrengthLevel = getEvidenceMapStrength(
    averageRelevance,
    mapEvidence.length
  );

  return (
    <div className="relative overflow-hidden rounded-3xl border border-cyan-300/15 bg-slate-950/60 p-5 shadow-inner shadow-cyan-950/20">
      <style>{`
        @keyframes evidence-map-pulse {
          0%, 100% { opacity: 0.35; stroke-dashoffset: 28; }
          50% { opacity: 0.95; stroke-dashoffset: 0; }
        }

        @keyframes evidence-node-float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-4px); }
        }

        @keyframes evidence-core-glow {
          0%, 100% { box-shadow: 0 0 18px rgba(34, 211, 238, 0.12); }
          50% { box-shadow: 0 0 34px rgba(34, 211, 238, 0.28); }
        }
      `}</style>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-base uppercase tracking-[0.25em] text-cyan-300">
            Evidence Pull Map
          </p>
          <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">
            Retrieval strength pulls source chunks toward the question. Cyan
            lines show primary support, amber lines flag mixed evidence, and the
            map updates with the same ranking engine as the cards.
          </p>
          <p className="mt-3 max-w-xl rounded-2xl border border-cyan-300/10 bg-cyan-300/5 p-4 text-sm leading-6 text-cyan-50/85">
            Rel means relevance to the selected question, not whether the
            evidence is favorable. This map is a visual aid for the controlled
            demo; the retrieved cards, audit trail, and JSON remain the source
            of truth.
          </p>
        </div>

        <span className={getCoverageBadgeClass(mapStrengthLevel)}>
          {mapStrengthLevel}
        </span>
      </div>

      <div className="relative mt-5 min-h-[38rem] overflow-hidden rounded-3xl border border-cyan-300/10 bg-slate-950/70">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_36%_42%,rgba(34,211,238,0.18),transparent_34%),linear-gradient(180deg,rgba(34,211,238,0.07),transparent_55%)]" />
        <div className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-cyan-300/10" />
        <div className="absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-cyan-300/10" />

        <svg
          aria-label="Question-to-evidence retrieval pull map"
          className="absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
          role="img"
          viewBox="0 0 420 560"
        >
          <defs>
            <linearGradient
              id="evidence-pull-primary"
              x1="0"
              x2="1"
              y1="0"
              y2="0"
            >
              <stop offset="0%" stopColor="rgb(34 211 238)" stopOpacity="0.2" />
              <stop offset="100%" stopColor="rgb(34 211 238)" stopOpacity="0.95" />
            </linearGradient>
            <linearGradient id="evidence-pull-mixed" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="rgb(34 211 238)" stopOpacity="0.16" />
              <stop offset="100%" stopColor="rgb(250 204 21)" stopOpacity="0.85" />
            </linearGradient>
            <linearGradient id="evidence-pull-risk" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0%" stopColor="rgb(34 211 238)" stopOpacity="0.14" />
              <stop offset="100%" stopColor="rgb(248 113 113)" stopOpacity="0.8" />
            </linearGradient>
            <filter id="evidence-line-glow">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {mapEvidence.map((item, index) => {
            const coordinate = nodeCoordinates[index];
            const relevancePull = Math.max(0.28, item.relevanceScore / 100);
            const endX = coordinate.x;
            const endY = coordinate.y;
            const controlX = mapCenter.x + (endX - mapCenter.x) * 0.5;
            const controlY = Math.min(
              500,
              Math.max(58, endY - 36 + index * 10)
            );

            return (
              <g key={item.chunkId}>
                <path
                  d={`M ${mapCenter.x} ${mapCenter.y} Q ${controlX} ${controlY} ${endX} ${endY}`}
                  fill="none"
                  filter="url(#evidence-line-glow)"
                  stroke={`url(#${getEvidenceLineGradient(item.evidenceSignal)})`}
                  strokeDasharray="5 8"
                  strokeLinecap="round"
                  strokeWidth={Math.max(1.5, 1.8 + item.relevanceScore / 30)}
                  style={{
                    animation: `evidence-map-pulse ${2.6 + index * 0.25}s ease-in-out infinite`,
                  }}
                />
                <circle
                  cx={endX}
                  cy={endY}
                  fill={getEvidenceSignalColor(item.evidenceSignal)}
                  opacity="0.88"
                  r={3.5 + item.relevanceScore / 42}
                  style={{
                    transformBox: "fill-box",
                    transformOrigin: "center",
                    transform: `scale(${0.84 + relevancePull * 0.16})`,
                  }}
                />
              </g>
            );
          })}
        </svg>

        <div
          className="absolute left-1/2 top-1/2 z-10 w-48 max-w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-cyan-300/30 bg-slate-950/90 p-4 text-center backdrop-blur sm:w-56"
          style={{ animation: "evidence-core-glow 3.4s ease-in-out infinite" }}
        >
          <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-300">
            Question
          </p>
          <p className="mt-2 break-words text-sm font-semibold leading-5 text-white">
            {getTypedText(question, typingProgress)}
          </p>
        </div>

        {mapEvidence.map((item, index) => {
          const coordinate = nodeCoordinates[index];
          const offsetX = `${(coordinate.x / 420) * 100}%`;
          const offsetY = `${(coordinate.y / 560) * 100}%`;

          return (
            <div
              key={item.chunkId}
              className="absolute z-10 w-24 -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/10 bg-slate-950/85 p-3 backdrop-blur sm:w-36"
              style={{
                animation: `evidence-node-float ${3.2 + index * 0.2}s ease-in-out infinite`,
                left: offsetX,
                top: offsetY,
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[10px] uppercase tracking-[0.16em] text-cyan-300">
                  Rel {item.relevanceScore}
                </p>
                <span className={getTinySignalClass(item.evidenceSignal)}>
                  {getEvidenceSignalLabel(item.evidenceSignal)}
                </span>
              </div>
              <p className="mt-2 line-clamp-2 text-xs font-semibold leading-4 text-white">
                {getTypedText(item.heading, typingProgress)}
              </p>
              <p className="mt-1 text-[10px] text-slate-500">
                {getTypedText(getEvidenceSourceLabel(item), typingProgress)}
              </p>
            </div>
          );
        })}

        {mapEvidence.length === 0 && (
          <div className="absolute inset-6 flex items-center justify-center rounded-3xl border border-red-300/20 bg-red-400/10 p-6 text-center text-sm leading-6 text-red-100">
            No source chunks reached the retrieval threshold for this question.
          </div>
        )}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <MetricBox
          label="Avg pull"
          value={getTypedText(`${averageRelevance}`, typingProgress)}
          detail={getTypedText(
            "Average relevance strength across the visible retrieved chunks.",
            typingProgress
          )}
        />
        <MetricBox
          label="Top pull"
          value={getTypedText(
            strongestEvidence ? strongestEvidence.credibility : "None",
            typingProgress
          )}
          detail={getTypedText(
            "Source type of the highest-relevance retrieved chunk.",
            typingProgress
          )}
        />
        <MetricBox
          label="Gate"
          value={getTypedText(reviewDecision, typingProgress)}
          detail={getTypedText(
            "Review state produced by retrieval quality, coverage, and evidence signals.",
            typingProgress
          )}
        />
      </div>
    </div>
  );
}

function MetricBox({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="flex min-h-32 flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-4">
      <p className="text-[10px] uppercase tracking-[0.2em] text-cyan-300">
        {label}
      </p>
      <p className="mt-2 text-base font-semibold leading-6 text-white">
        {value}
      </p>
      <p className="mt-2 flex-1 text-xs leading-5 text-slate-400">{detail}</p>
    </div>
  );
}

function getTypedText(text: string, progress: number) {
  if (progress >= 1) return text;

  const visibleLength = Math.max(1, Math.ceil(text.length * progress));

  return text.slice(0, visibleLength);
}

function formatSupportRole(role: RetrievedEvidence["supportRole"]): string {
  if (role === "direct_support") return "Direct support";
  if (role === "cautionary_signal") return "Cautionary signal";

  return "Context";
}

function fallbackCopyText(text: string) {
  const textArea = document.createElement("textarea");

  textArea.value = text;
  textArea.setAttribute("readonly", "true");
  textArea.style.position = "fixed";
  textArea.style.opacity = "0";

  document.body.appendChild(textArea);
  textArea.select();
  document.execCommand("copy");
  document.body.removeChild(textArea);
}

function formatCoverageRatio(value: number): string {
  return `${Math.round(value * 100)}%`;
}

function getRiskBadgeClass(level: RagRiskLevel): string {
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

function getCoverageBadgeClass(level: CoverageLevel): string {
  const base = "rounded-full border px-3 py-1 text-xs font-semibold";

  if (level === "Strong") {
    return `${base} border-emerald-300/40 bg-emerald-400/10 text-emerald-100`;
  }

  if (level === "Adequate") {
    return `${base} border-cyan-300/40 bg-cyan-300/10 text-cyan-100`;
  }

  if (level === "Weak") {
    return `${base} border-orange-300/40 bg-orange-400/10 text-orange-100`;
  }

  return `${base} border-red-300/40 bg-red-400/10 text-red-100`;
}

function getCredibilityBadgeClass(credibility: string): string {
  const base = "rounded-full border px-3 py-1 text-xs font-semibold";

  if (credibility === "Primary") {
    return `${base} border-emerald-300/40 bg-emerald-400/10 text-emerald-100`;
  }

  if (credibility === "Secondary") {
    return `${base} border-yellow-300/40 bg-yellow-400/10 text-yellow-100`;
  }

  return `${base} border-slate-300/20 bg-slate-400/10 text-slate-200`;
}

function getSignalBadgeClass(signal: string): string {
  const base = "rounded-full border px-3 py-1 text-xs font-semibold";

  if (signal === "Positive") {
    return `${base} border-emerald-300/40 bg-emerald-400/10 text-emerald-100`;
  }

  if (signal === "Negative") {
    return `${base} border-red-300/40 bg-red-400/10 text-red-100`;
  }

  if (signal === "Mixed" || signal === "Cautionary") {
    return `${base} border-orange-300/40 bg-orange-400/10 text-orange-100`;
  }

  return `${base} border-slate-300/20 bg-slate-400/10 text-slate-200`;
}

function getEvidenceNodeCoordinates(count: number) {
  const coordinates = [
    { x: 105, y: 90 },
    { x: 315, y: 90 },
    { x: 315, y: 430 },
    { x: 105, y: 430 },
    { x: 210, y: 505 },
  ];

  return coordinates.slice(0, count);
}

function getEvidenceLineGradient(signal: string) {
  if (signal === "Positive") return "evidence-pull-primary";
  if (signal === "Mixed" || signal === "Cautionary") return "evidence-pull-mixed";

  return "evidence-pull-risk";
}

function getEvidenceSignalColor(signal: string) {
  if (signal === "Positive") return "rgb(34 211 238)";
  if (signal === "Mixed" || signal === "Cautionary") return "rgb(250 204 21)";

  return "rgb(248 113 113)";
}

function getTinySignalClass(signal: string) {
  const base = "rounded-full border px-2 py-0.5 text-[9px] font-semibold";

  if (signal === "Positive") {
    return `${base} border-cyan-300/30 bg-cyan-300/10 text-cyan-100`;
  }

  if (signal === "Mixed" || signal === "Cautionary") {
    return `${base} border-yellow-300/30 bg-yellow-400/10 text-yellow-100`;
  }

  return `${base} border-red-300/30 bg-red-400/10 text-red-100`;
}

function getEvidenceSignalLabel(signal: string) {
  if (signal === "Positive") return "Support";
  if (signal === "Negative") return "Caution";
  if (signal === "Cautionary") return "Review";
  if (signal === "Mixed") return "Mixed";

  return "Context";
}

function getEvidenceSourceLabel(evidence: RetrievedEvidence) {
  if (evidence.sourceType === "10-K") return "Primary 10-K";
  if (evidence.sourceType === "10-Q") return "Primary 10-Q";
  if (evidence.sourceType === "Earnings Call") return "Call notes";
  if (evidence.sourceType === "Analyst Memo") return "Secondary memo";
  if (evidence.sourceType === "Debt Schedule") return "Internal schedule";

  return `${evidence.credibility} source`;
}

function getEvidenceMapStrength(
  averageRelevance: number,
  evidenceCount: number
): CoverageLevel {
  if (evidenceCount === 0) return "Missing";
  if (averageRelevance >= 80 && evidenceCount >= 2) return "Strong";
  if (averageRelevance >= 60 && evidenceCount >= 2) return "Adequate";
  if (averageRelevance >= 35) return "Weak";

  return "Missing";
}
