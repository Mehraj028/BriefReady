import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  Ban,
  CheckCircle2,
  HelpCircle,
  Quote,
  Sparkles,
} from "lucide-react";
import { WorkflowStepper } from "../components/WorkflowStepper";
import { PriorityBadge } from "../components/StatusBadge";
import { EvidenceViewer } from "../components/EvidenceViewer";
import type { BriefAnalysisResponse } from "../types/brief";

interface AnalysisResultsPageProps {
  analysis: BriefAnalysisResponse | null;
  originalRequest: string;
}

export function AnalysisResultsPage({
  analysis,
  originalRequest,
}: AnalysisResultsPageProps) {
  const [activeEvidence, setActiveEvidence] = useState<string | null>(null);

  if (!analysis) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-[#0F2C59]">
          No analysis available yet
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Start by pasting a client project request to generate your analysis.
        </p>
        <Link
          to="/create"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#0F2C59] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#163A70]"
        >
          Go to Create Brief
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const isLive = analysis.mode === "live";

  return (
    <div className="bg-slate-50/50 py-8 sm:py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <WorkflowStepper hasAnalysis={true} />

        {/* Header Summary */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-sky-700">
                  Analysis Results
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    isLive
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-800"
                  }`}
                >
                  <Sparkles className="h-3 w-3" />
                  {analysis.modeLabel}
                </span>
              </div>
              <h1 className="mt-1.5 text-2xl font-bold text-[#0F2C59]">
                {analysis.projectTitle}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {analysis.overview}
              </p>
              {analysis.fallbackReason && (
                <p className="mt-2 text-xs text-amber-700">
                  {analysis.fallbackReason}
                </p>
              )}
            </div>
            <Link
              to="/questions"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0F2C59] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#163A70]"
            >
              Next: Client Questions
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        {originalRequest && (
          <div className="mt-6">
            <EvidenceViewer
              originalRequest={originalRequest}
              activeEvidence={activeEvidence}
              onClearHighlight={() => setActiveEvidence(null)}
            />
          </div>
        )}

        {/* 3 Clearly Separated Sections + Conflicts & Exclusions */}
        <div className="mt-6 space-y-6">
          {/* 1. CONFIRMED REQUIREMENTS */}
          <section className="rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <h2 className="text-lg font-bold text-[#0F2C59]">
                1. Confirmed Requirements
              </h2>
              <span className="ml-auto rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                {analysis.confirmedRequirements.length}
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Only requirements explicitly stated in the original request,
              backed by exact quotes. Click any quote to highlight it above.
            </p>

            {analysis.confirmedRequirements.length === 0 ? (
              <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
                No specific requirements were explicitly confirmed in the
                original request.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {analysis.confirmedRequirements.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {item.requirement}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveEvidence(item.evidence)}
                      className="mt-2 inline-flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-left text-xs text-slate-600 hover:border-emerald-300"
                    >
                      <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>
                        <strong className="font-medium text-slate-700">
                          Evidence:
                        </strong>{" "}
                        &ldquo;{item.evidence}&rdquo;
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 2. NEEDS CLARIFICATION */}
          <section className="rounded-2xl border border-amber-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <HelpCircle className="h-5 w-5 text-amber-600" />
              <h2 className="text-lg font-bold text-[#0F2C59]">
                2. Needs Clarification
              </h2>
              <span className="ml-auto rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                {analysis.needsClarification.length}
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Requirements or vague expressions mentioned by the client that are
              ambiguous or incomplete.
            </p>

            {analysis.needsClarification.length === 0 ? (
              <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
                No ambiguous items were detected.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {analysis.needsClarification.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {item.item}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">{item.reason}</p>
                    <button
                      type="button"
                      onClick={() => setActiveEvidence(item.evidence)}
                      className="mt-2 inline-flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-left text-xs text-slate-600 hover:border-amber-300"
                    >
                      <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>
                        <strong className="font-medium text-slate-700">
                          Evidence:
                        </strong>{" "}
                        &ldquo;{item.evidence}&rdquo;
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* CONFLICTS */}
          {analysis.conflicts && analysis.conflicts.length > 0 && (
            <section className="rounded-2xl border border-orange-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
                <h2 className="text-lg font-bold text-[#0F2C59]">
                  Conflicts &amp; Contradictions
                </h2>
              </div>
              <ul className="mt-4 space-y-3">
                {analysis.conflicts.map((c, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-orange-200 bg-orange-50/40 p-4"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {c.topic}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      {c.explanation}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveEvidence(c.statementA)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
                      >
                        &ldquo;{c.statementA}&rdquo;
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveEvidence(c.statementB)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
                      >
                        &ldquo;{c.statementB}&rdquo;
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* EXCLUSIONS */}
          {analysis.confirmedExclusions &&
            analysis.confirmedExclusions.length > 0 && (
              <section className="rounded-2xl border border-slate-300 bg-white p-6 shadow-sm">
                <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
                  <Ban className="h-5 w-5 text-slate-700" />
                  <h2 className="text-lg font-bold text-[#0F2C59]">
                    Confirmed Exclusions
                  </h2>
                </div>
                <ul className="mt-4 space-y-3">
                  {analysis.confirmedExclusions.map((ex, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <p className="text-sm font-semibold text-slate-900">
                        {ex.item}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">{ex.reason}</p>
                      <button
                        type="button"
                        onClick={() => setActiveEvidence(ex.evidence)}
                        className="mt-2 inline-flex items-start gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-left text-xs text-slate-600"
                      >
                        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-600" />
                        &ldquo;{ex.evidence}&rdquo;
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

          {/* 3. MISSING INFORMATION */}
          <section className="rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
              <AlertCircle className="h-5 w-5 text-rose-600" />
              <h2 className="text-lg font-bold text-[#0F2C59]">
                3. Missing Information
              </h2>
              <span className="ml-auto rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                {analysis.missingInformation.length}
              </span>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Important details not provided by the client. Marked &ldquo;To be
              confirmed,&rdquo; never assumed as facts.
            </p>

            {analysis.missingInformation.length === 0 ? (
              <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
                No missing information flagged.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {analysis.missingInformation.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {item.item} —{" "}
                        <span className="italic text-rose-700">
                          To be confirmed.
                        </span>
                      </p>
                      <PriorityBadge priority={item.priority} />
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">
                      {item.reason}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Bottom Navigation */}
        <div className="mt-8 flex flex-col justify-between gap-3 sm:flex-row">
          <Link
            to="/create"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Edit Original Request
          </Link>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to="/questions"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2C59] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#163A70]"
            >
              View Client Questions
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/brief"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#0F2C59] bg-white px-5 py-2.5 text-sm font-semibold text-[#0F2C59] hover:bg-sky-50"
            >
              Go to Final Brief
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
