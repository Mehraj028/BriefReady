import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, MessageSquare } from "lucide-react";
import { WorkflowStepper } from "../components/WorkflowStepper";
import { PriorityBadge } from "../components/StatusBadge";
import { CopyButton } from "../components/CopyButton";
import type { BriefAnalysisResponse } from "../types/brief";

interface ClientQuestionsPageProps {
  analysis: BriefAnalysisResponse | null;
}

export function ClientQuestionsPage({ analysis }: ClientQuestionsPageProps) {
  if (!analysis) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-[#0F2C59]">
          No client questions yet
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Analyze a project request first to generate tailored client questions.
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

  const allQuestionsText = analysis.clientQuestions
    .map((q, i) => `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`)
    .join("\n");

  return (
    <div className="bg-slate-50/50 py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <WorkflowStepper hasAnalysis={true} />

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-sky-600" />
                <h1 className="text-2xl font-bold text-[#0F2C59]">
                  Client Questions
                </h1>
              </div>
              <p className="mt-1 text-sm text-slate-600">
                Short, jargon-free questions prioritized by impact. Copy any
                question to send to your client.
              </p>
            </div>
            {analysis.clientQuestions.length > 0 && (
              <CopyButton text={allQuestionsText} label="Copy All Questions" />
            )}
          </div>

          {analysis.clientQuestions.length === 0 ? (
            <p className="mt-6 rounded-lg bg-slate-50 p-4 text-sm text-slate-600">
              No follow-up questions were needed for this request.
            </p>
          ) : (
            <ul className="mt-6 space-y-3">
              {analysis.clientQuestions.map((item, idx) => (
                <li
                  key={idx}
                  className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-400">
                        #{idx + 1}
                      </span>
                      <PriorityBadge priority={item.priority} />
                    </div>
                    <p className="text-sm font-medium text-slate-900">
                      {item.question}
                    </p>
                  </div>
                  <div className="shrink-0">
                    <CopyButton text={item.question} label="Copy" />
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-8 flex flex-col justify-between gap-3 border-t border-slate-100 pt-6 sm:flex-row">
            <Link
              to="/analysis"
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Analysis
            </Link>
            <Link
              to="/brief"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2C59] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#163A70]"
            >
              Next: Final Project Brief
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
