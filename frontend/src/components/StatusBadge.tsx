import type { Priority, ProjectStatus } from "../types/brief";

const PRIORITY_STYLES: Record<Priority, string> = {
  high: "bg-rose-50 text-rose-700 border-rose-200",
  medium: "bg-amber-50 text-amber-800 border-amber-200",
  low: "bg-indigo-50 text-indigo-700 border-indigo-200",
};

const PRIORITY_LABELS: Record<Priority, string> = {
  high: "High priority",
  medium: "Medium priority",
  low: "Low priority",
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${PRIORITY_STYLES[priority]}`}
    >
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

const PROJECT_STATUS_STYLES: Record<ProjectStatus, string> = {
  needs_clarification: "bg-amber-50 text-amber-800 border-amber-200",
  in_progress: "bg-indigo-50 text-indigo-700 border-indigo-200",
  ready: "bg-teal-50 text-teal-800 border-teal-200",
};

const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  needs_clarification: "Needs Clarification",
  in_progress: "In Progress",
  ready: "Brief Ready",
};

export function ProjectStatusBadge({
  status = "needs_clarification",
}: {
  status?: ProjectStatus;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${PROJECT_STATUS_STYLES[status]}`}
    >
      {PROJECT_STATUS_LABELS[status]}
    </span>
  );
}
