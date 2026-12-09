import { Check } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

interface WorkflowStepperProps {
  hasAnalysis: boolean;
}

const STEPS = [
  { path: "/create", number: 1, label: "Paste Request" },
  { path: "/analysis", number: 2, label: "Review Analysis" },
  { path: "/questions", number: 3, label: "Client Questions" },
  { path: "/brief", number: 4, label: "Final Brief" },
];

export function WorkflowStepper({ hasAnalysis }: WorkflowStepperProps) {
  const { pathname } = useLocation();
  const currentIdx = STEPS.findIndex((s) => s.path === pathname);

  return (
    <nav
      aria-label="Brief workflow progress"
      className="mb-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-2 sm:p-3"
    >
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {STEPS.map((step, index) => {
          const isCurrent = step.path === pathname;
          const isCompleted = currentIdx > index;
          const isAccessible = step.path === "/create" || hasAnalysis;

          const content = (
            <div
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs sm:text-sm transition ${
                isCurrent
                  ? "bg-white font-semibold text-navy-900 shadow-sm ring-1 ring-navy-200"
                  : isAccessible
                    ? "text-slate-600 hover:bg-white/70 hover:text-navy-800"
                    : "cursor-not-allowed text-slate-400"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  isCurrent
                    ? "bg-navy-800 text-white"
                    : isCompleted && hasAnalysis
                      ? "bg-skyaccent-100 text-navy-800"
                      : "bg-slate-200/80 text-slate-600"
                }`}
              >
                {isCompleted && hasAnalysis ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  step.number
                )}
              </span>
              <span className="truncate">{step.label}</span>
            </div>
          );

          return (
            <li key={step.path}>
              {isAccessible ? (
                <Link to={step.path} className="block">
                  {content}
                </Link>
              ) : (
                <div aria-disabled="true">{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
