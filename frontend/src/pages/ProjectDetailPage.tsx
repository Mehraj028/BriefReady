import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  CheckSquare,
  Download,
  Edit3,
  Eye,
  FileText,
  HelpCircle,
  Loader2,
  MessageSquare,
  Plus,
  Printer,
  Quote,
  Save,
  SearchCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CopyButton } from "../components/CopyButton";
import { EvidenceViewer } from "../components/EvidenceViewer";
import { PriorityBadge, ProjectStatusBadge } from "../components/StatusBadge";
import { AlertBanner } from "../components/ui/AlertBanner";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ProjectDetailSkeleton } from "../components/ui/Skeleton";
import {
  deleteProjectById,
  getProjectById,
  updateProjectById,
} from "../services/api";
import { exportBriefToPdf, formatBriefAsText } from "../services/pdfExport";
import type {
  ChecklistItem,
  ClientQuestion,
  EditableBrief,
  Priority,
  ProjectRecord,
  ProjectStatus,
} from "../types/brief";

type TabId = "analysis" | "brief" | "checklist" | "questions";

function EditableBriefList({
  title,
  items,
  emptyLabel,
  isEditing,
  onChange,
}: {
  title: string;
  items: string[];
  emptyLabel: string;
  isEditing: boolean;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const add = () => {
    const t = draft.trim();
    if (!t) return;
    onChange([...items, t]);
    setDraft("");
  };

  return (
    <div className="card-surface p-4">
      <h3 className="text-sm font-bold text-slate-900">{title}</h3>
      {isEditing ? (
        <div className="mt-2.5 space-y-2">
          {items.map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                value={item}
                onChange={(e) => {
                  const next = [...items];
                  next[i] = e.target.value;
                  onChange(next);
                }}
                className="input-field py-1.5"
              />
              <button
                type="button"
                onClick={() => onChange(items.filter((_, idx) => idx !== i))}
                aria-label={`Remove ${title} item`}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  add();
                }
              }}
              placeholder={`Add ${title.toLowerCase()}...`}
              className="input-field py-1.5"
            />
            <button
              type="button"
              onClick={add}
              className="btn-secondary shrink-0 px-3 py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>
      ) : items.length === 0 ? (
        <p className="mt-2 text-sm italic text-slate-500">{emptyLabel}</p>
      ) : (
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">
          {items.map((item, i) => (
            <li key={i}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [project, setProject] = useState<ProjectRecord | null>(null);
  const [brief, setBrief] = useState<EditableBrief | null>(null);
  const [checklist, setChecklist] = useState<ChecklistItem[]>([]);
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [status, setStatus] = useState<ProjectStatus>("needs_clarification");

  const [activeTab, setActiveTab] = useState<TabId>("analysis");
  const [activeEvidence, setActiveEvidence] = useState<string | null>(null);
  const [isEditingBrief, setIsEditingBrief] = useState(false);
  const [hasUnsavedEdits, setHasUnsavedEdits] = useState(false);

  const [newChecklistText, setNewChecklistText] = useState("");
  const [editingChecklistId, setEditingChecklistId] = useState<string | null>(
    null
  );
  const [editingChecklistText, setEditingChecklistText] = useState("");
  const [confirmDeleteChecklistId, setConfirmDeleteChecklistId] = useState<
    string | null
  >(null);

  const [editingQuestionIdx, setEditingQuestionIdx] = useState<number | null>(
    null
  );

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmDeleteProject, setConfirmDeleteProject] = useState(false);

  useEffect(() => {
    if (!id) return;
    let active = true;
    setIsLoading(true);
    setError(null);

    getProjectById(id)
      .then((proj) => {
        if (!active) return;
        setProject(proj);
        setBrief(proj.brief);
        setChecklist(proj.checklist ?? []);
        setQuestions(proj.questions ?? []);
        setStatus(proj.status ?? "needs_clarification");
        setHasUnsavedEdits(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Could not load project."
        );
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (hasUnsavedEdits) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [hasUnsavedEdits]);

  const persistUpdates = async (updates: {
    status?: ProjectStatus;
    brief?: EditableBrief;
    checklist?: ChecklistItem[];
    questions?: ClientQuestion[];
  }) => {
    if (!project) return;
    setIsSaving(true);
    setSaveMessage(null);
    try {
      const updated = await updateProjectById(project.id, updates);
      setProject(updated);
      if (updated.status) setStatus(updated.status);
      setHasUnsavedEdits(false);
      setSaveMessage("Saved changes");
      setTimeout(() => setSaveMessage(null), 2500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save changes."
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = async (nextStatus: ProjectStatus) => {
    setStatus(nextStatus);
    await persistUpdates({ status: nextStatus });
  };

  const handleBriefChange = (next: EditableBrief) => {
    setBrief(next);
    setHasUnsavedEdits(true);
  };

  const handleToggleChecklist = async (itemId: string) => {
    const next = checklist.map((item) =>
      item.id === itemId ? { ...item, completed: !item.completed } : item
    );
    setChecklist(next);
    await persistUpdates({ checklist: next });
  };

  const handleAddChecklistItem = async () => {
    const text = newChecklistText.trim();
    if (!text) return;
    const next = [
      ...checklist,
      { id: crypto.randomUUID(), text, completed: false },
    ];
    setChecklist(next);
    setNewChecklistText("");
    await persistUpdates({ checklist: next });
  };

  const handleSaveChecklistEdit = async (itemId: string) => {
    const trimmed = editingChecklistText.trim();
    if (!trimmed) return;
    const next = checklist.map((c) =>
      c.id === itemId ? { ...c, text: trimmed } : c
    );
    setChecklist(next);
    setEditingChecklistId(null);
    await persistUpdates({ checklist: next });
  };

  const handleDeleteChecklistItem = async (itemId: string) => {
    const next = checklist.filter((c) => c.id !== itemId);
    setChecklist(next);
    setConfirmDeleteChecklistId(null);
    await persistUpdates({ checklist: next });
  };

  const handleDeleteProject = async () => {
    if (!project) return;
    try {
      await deleteProjectById(project.id);
      navigate("/projects", { replace: true });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete project."
      );
      setConfirmDeleteProject(false);
    }
  };

  if (isLoading) {
    return <ProjectDetailSkeleton />;
  }

  if (error || !project || !brief) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <AlertBanner variant="error" message={error ?? "Project not found."} />
        <Link to="/projects" className="btn-secondary">
          Back to Projects
        </Link>
      </div>
    );
  }

  const analysis = project.analysis;
  const isLive = analysis.mode === "live";

  const EvidenceButton = ({
    quote,
    tone = "teal",
  }: {
    quote: string;
    tone?: "teal" | "amber" | "rose" | "slate";
  }) => {
    const active = activeEvidence === quote;
    const colors = {
      teal: active
        ? "border-teal-500 bg-teal-50 text-teal-900"
        : "border-slate-200 bg-white text-slate-600 hover:border-teal-300",
      amber: active
        ? "border-amber-500 bg-amber-50 text-amber-900"
        : "border-slate-200 bg-white text-slate-600 hover:border-amber-300",
      rose: active
        ? "border-rose-500 bg-rose-50 text-rose-900"
        : "border-slate-200 bg-white text-slate-600 hover:border-rose-300",
      slate: active
        ? "border-indigo-500 bg-indigo-50 text-indigo-900"
        : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300",
    }[tone];

    return (
      <button
        type="button"
        onClick={() => setActiveEvidence(quote)}
        title="Click to highlight this quote in the original request"
        className={`mt-2 inline-flex items-start gap-1.5 rounded-lg border px-2.5 py-1.5 text-left text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${colors}`}
      >
        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0" />
        <span>
          <strong>Evidence:</strong> &ldquo;{quote}&rdquo;{" "}
          <span className="ml-1 font-semibold underline opacity-80">
            Highlight
          </span>
        </span>
      </button>
    );
  };

  const questionGroups: { priority: Priority; label: string; desc: string }[] = [
    {
      priority: "high",
      label: "High Priority — Blocks Estimation & Planning",
      desc: "Clarifies core scope, pages, features, conflicts, and deadlines.",
    },
    {
      priority: "medium",
      label: "Medium Priority — Blocks Start & Implementation",
      desc: "Clarifies content responsibilities, budget, and technical setup.",
    },
    {
      priority: "low",
      label: "Low Priority — Affects Design & Polish",
      desc: "Clarifies visual style, branding, and audience preferences.",
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Header Card */}
      <div className="card-surface p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Projects
            </Link>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-slate-900">
                {project.name}
              </h1>
              <ProjectStatusBadge status={status} />
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  isLive
                    ? "border-teal-200 bg-teal-50 text-teal-800"
                    : "border-amber-200 bg-amber-50 text-amber-800"
                }`}
              >
                <Sparkles className="h-3 w-3" />
                {isLive ? "LIVE AI MODE" : "DEMO MODE"}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {analysis.modeLabel} • Last updated{" "}
              {new Date(project.updatedAt).toLocaleString()}
            </p>
            {analysis.fallbackReason && (
              <p className="mt-1 text-xs text-amber-700">
                Note: {analysis.fallbackReason}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {saveMessage && (
              <span
                role="status"
                className="rounded-lg bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800"
              >
                {saveMessage}
              </span>
            )}
            <select
              aria-label="Project status"
              value={status}
              onChange={(e) =>
                void handleStatusChange(e.target.value as ProjectStatus)
              }
              className="input-field w-auto py-2 text-xs font-medium"
            >
              <option value="needs_clarification">Needs Clarification</option>
              <option value="in_progress">In Progress</option>
              <option value="ready">Brief Ready</option>
            </select>
            <button
              type="button"
              onClick={() => exportBriefToPdf(brief)}
              className="btn-primary px-4 py-2 text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              Export PDF
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteProject(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete
            </button>
          </div>
        </div>
      </div>

      {/* Original Request Viewer */}
      <EvidenceViewer
        originalRequest={project.requestText}
        activeEvidence={activeEvidence}
        onClearHighlight={() => setActiveEvidence(null)}
      />

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Project workspace sections"
        className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm print:hidden"
      >
        {(
          [
            {
              id: "analysis",
              label: "Analysis & Evidence",
              icon: SearchCheck,
            },
            { id: "brief", label: "Project Brief", icon: FileText },
            {
              id: "checklist",
              label: `Deliverables (${checklist.length})`,
              icon: CheckSquare,
            },
            {
              id: "questions",
              label: `Client Questions (${questions.length})`,
              icon: MessageSquare,
            },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                active
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-50 hover:text-indigo-900"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: ANALYSIS & EVIDENCE */}
      {activeTab === "analysis" && (
        <div className="space-y-6">
          {/* Scope Summary Card */}
          <section className="card-surface p-6">
            <h2 className="text-base font-bold text-slate-900">
              Scope Summary
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              {analysis.overview}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Deliverables Identified
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {analysis.deliverables.length > 0
                    ? analysis.deliverables.join(", ")
                    : "To be confirmed"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Timeline &amp; Constraints
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {analysis.briefSections.timeline?.text ?? "To be confirmed"}
                  {analysis.briefSections.constraints.length > 0
                    ? ` • ${analysis.briefSections.constraints.map((c) => c.text).join(", ")}`
                    : ""}
                </p>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Responsibilities
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {analysis.briefSections.responsibilities.length > 0
                    ? analysis.briefSections.responsibilities
                        .map((r) => r.text)
                        .join(", ")
                    : "To be confirmed"}
                </p>
              </div>
            </div>
          </section>

          {/* CONFIRMED REQUIREMENTS */}
          <section className="card-surface border-teal-200 p-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <CheckCircle2 className="h-5 w-5 text-teal-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Confirmed Requirements
              </h2>
              <span className="ml-auto rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700">
                {analysis.confirmedRequirements.length}
              </span>
            </div>
            <p className="mt-2.5 text-xs text-slate-500">
              Explicitly stated in the original client request and backed by
              verbatim evidence.
            </p>
            {analysis.confirmedRequirements.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">
                No requirements could be explicitly confirmed from the original
                text.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {analysis.confirmedRequirements.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-900">
                            {item.requirement}
                          </p>
                          {item.category && (
                            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                              {item.category}
                            </span>
                          )}
                        </div>
                        {item.explanation && (
                          <p className="mt-1 text-xs text-slate-600">
                            {item.explanation}
                          </p>
                        )}
                      </div>
                      <CopyButton text={item.requirement} label="Copy" />
                    </div>
                    <EvidenceButton quote={item.evidence} tone="teal" />
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* UNCLEAR REQUIREMENTS */}
          <section className="card-surface border-amber-200 p-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <HelpCircle className="h-5 w-5 text-amber-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Unclear Requirements &amp; Vague Language
              </h2>
              <span className="ml-auto rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                {analysis.needsClarification.length}
              </span>
            </div>
            {analysis.needsClarification.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">
                No ambiguous or vague expressions detected.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {analysis.needsClarification.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      {item.item}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">{item.reason}</p>
                    <EvidenceButton quote={item.evidence} tone="amber" />
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* CONFLICTS & CONTRADICTIONS */}
          {analysis.conflicts && analysis.conflicts.length > 0 && (
            <section className="card-surface border-orange-200 p-6">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <AlertTriangle className="h-5 w-5 text-orange-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  Conflicts &amp; Contradictions
                </h2>
                <span className="ml-auto rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                  {analysis.conflicts.length}
                </span>
              </div>
              <ul className="mt-4 space-y-3">
                {analysis.conflicts.map((c, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-orange-200 bg-orange-50/40 p-4"
                  >
                    <p className="text-sm font-bold text-slate-900">
                      {c.topic}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">
                      {c.explanation}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <EvidenceButton quote={c.statementA} tone="amber" />
                      <EvidenceButton quote={c.statementB} tone="rose" />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* EXPLICIT EXCLUSIONS */}
          {analysis.confirmedExclusions &&
            analysis.confirmedExclusions.length > 0 && (
              <section className="card-surface border-slate-300 p-6">
                <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                  <Ban className="h-5 w-5 text-slate-700" />
                  <h2 className="text-lg font-bold text-slate-900">
                    Confirmed Exclusions
                  </h2>
                  <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                    {analysis.confirmedExclusions.length}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Explicitly excluded by the client. Never treated as missing
                  features or deliverables.
                </p>
                <ul className="mt-3 space-y-3">
                  {analysis.confirmedExclusions.map((ex, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                    >
                      <p className="text-sm font-semibold text-slate-900">
                        {ex.item}
                      </p>
                      <p className="mt-1 text-sm text-slate-600">{ex.reason}</p>
                      <EvidenceButton quote={ex.evidence} tone="slate" />
                    </li>
                  ))}
                </ul>
              </section>
            )}

          {/* MISSING INFORMATION */}
          <section className="card-surface border-rose-200 p-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <AlertCircle className="h-5 w-5 text-rose-600" />
              <h2 className="text-lg font-bold text-slate-900">
                Missing Information (To be confirmed)
              </h2>
              <span className="ml-auto rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                {analysis.missingInformation.length}
              </span>
            </div>
            {analysis.missingInformation.length === 0 ? (
              <p className="mt-3 text-sm text-slate-600">
                No major gaps detected.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {analysis.missingInformation.map((item, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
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
                    <p className="mt-1 text-sm text-slate-600">{item.reason}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* ASSUMPTIONS REQUIRING CONFIRMATION */}
          {analysis.unresolvedDecisions.length > 0 && (
            <section className="card-surface p-6">
              <h2 className="text-base font-bold text-slate-900">
                Assumptions &amp; Decisions Requiring Confirmation
              </h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
                {analysis.unresolvedDecisions.map((d, idx) => (
                  <li key={idx}>{d}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: PROJECT BRIEF */}
      {activeTab === "brief" && (
        <div className="space-y-4">
          <div className="card-surface flex flex-wrap items-center justify-between gap-3 p-4 print:hidden">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditingBrief((p) => !p)}
                className="btn-secondary text-xs"
              >
                {isEditingBrief ? (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    Preview Mode
                  </>
                ) : (
                  <>
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Brief
                  </>
                )}
              </button>
              {hasUnsavedEdits && (
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  Unsaved edits
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => persistUpdates({ brief })}
                className="btn-primary text-xs"
              >
                {isSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Save className="h-3.5 w-3.5" />
                )}
                Save Edits
              </button>
              <CopyButton text={formatBriefAsText(brief)} label="Copy Brief" />
              <button
                type="button"
                onClick={() => exportBriefToPdf(brief)}
                className="btn-secondary text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                PDF
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-secondary text-xs"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="card-surface p-4 md:col-span-2">
              <h3 className="text-sm font-bold text-slate-900">
                1. Project Overview
              </h3>
              {isEditingBrief ? (
                <textarea
                  rows={3}
                  value={brief.overview}
                  onChange={(e) =>
                    handleBriefChange({ ...brief, overview: e.target.value })
                  }
                  className="input-field mt-2"
                />
              ) : (
                <p className="mt-2 text-sm text-slate-700">
                  {brief.overview || "To be confirmed"}
                </p>
              )}
            </div>

            <EditableBriefList
              title="2. Project Objectives"
              items={brief.confirmedObjectives}
              emptyLabel="To be confirmed"
              isEditing={isEditingBrief}
              onChange={(confirmedObjectives) =>
                handleBriefChange({ ...brief, confirmedObjectives })
              }
            />

            <div className="card-surface p-4">
              <h3 className="text-sm font-bold text-slate-900">
                3. Target Audience
              </h3>
              {isEditingBrief ? (
                <input
                  type="text"
                  value={brief.targetAudience ?? "To be confirmed"}
                  onChange={(e) =>
                    handleBriefChange({
                      ...brief,
                      targetAudience: e.target.value,
                    })
                  }
                  className="input-field mt-2 py-1.5"
                />
              ) : (
                <p className="mt-2 text-sm text-slate-700">
                  {brief.targetAudience || "To be confirmed"}
                </p>
              )}
            </div>

            <EditableBriefList
              title="4. Confirmed Scope & Features"
              items={brief.confirmedFeatures}
              emptyLabel="To be confirmed"
              isEditing={isEditingBrief}
              onChange={(confirmedFeatures) =>
                handleBriefChange({ ...brief, confirmedFeatures })
              }
            />

            <EditableBriefList
              title="5. Deliverables"
              items={brief.confirmedDeliverables}
              emptyLabel="To be confirmed"
              isEditing={isEditingBrief}
              onChange={(confirmedDeliverables) =>
                handleBriefChange({ ...brief, confirmedDeliverables })
              }
            />

            <EditableBriefList
              title="6. Technical Requirements"
              items={brief.technicalRequirements ?? []}
              emptyLabel="To be confirmed"
              isEditing={isEditingBrief}
              onChange={(technicalRequirements) =>
                handleBriefChange({ ...brief, technicalRequirements })
              }
            />

            <EditableBriefList
              title="7. Design Requirements"
              items={brief.designRequirements ?? []}
              emptyLabel="To be confirmed"
              isEditing={isEditingBrief}
              onChange={(designRequirements) =>
                handleBriefChange({ ...brief, designRequirements })
              }
            />

            <div className="card-surface p-4">
              <h3 className="text-sm font-bold text-slate-900">8. Timeline</h3>
              {isEditingBrief ? (
                <input
                  type="text"
                  value={brief.timeline}
                  onChange={(e) =>
                    handleBriefChange({ ...brief, timeline: e.target.value })
                  }
                  className="input-field mt-2 py-1.5"
                />
              ) : (
                <p className="mt-2 text-sm text-slate-700">
                  {brief.timeline || "To be confirmed"}
                </p>
              )}
            </div>

            <EditableBriefList
              title="9. Responsibilities"
              items={brief.responsibilities}
              emptyLabel="To be confirmed"
              isEditing={isEditingBrief}
              onChange={(responsibilities) =>
                handleBriefChange({ ...brief, responsibilities })
              }
            />

            <EditableBriefList
              title="10. Constraints"
              items={brief.constraints}
              emptyLabel="None explicitly provided"
              isEditing={isEditingBrief}
              onChange={(constraints) =>
                handleBriefChange({ ...brief, constraints })
              }
            />

            <EditableBriefList
              title="11. Explicit Exclusions"
              items={brief.explicitExclusions ?? []}
              emptyLabel="None specified"
              isEditing={isEditingBrief}
              onChange={(explicitExclusions) =>
                handleBriefChange({ ...brief, explicitExclusions })
              }
            />

            <EditableBriefList
              title="12. Unresolved Decisions"
              items={brief.unresolvedDecisions}
              emptyLabel="None identified"
              isEditing={isEditingBrief}
              onChange={(unresolvedDecisions) =>
                handleBriefChange({ ...brief, unresolvedDecisions })
              }
            />

            <div className="card-surface p-4">
              <h3 className="text-sm font-bold text-slate-900">
                13. Definition of Done
              </h3>
              {isEditingBrief ? (
                <input
                  type="text"
                  value={brief.definitionOfDone}
                  onChange={(e) =>
                    handleBriefChange({
                      ...brief,
                      definitionOfDone: e.target.value,
                    })
                  }
                  className="input-field mt-2 py-1.5"
                />
              ) : (
                <p className="mt-2 text-sm text-slate-700">
                  {brief.definitionOfDone || "To be confirmed"}
                </p>
              )}
            </div>

            {/* Client Approval Checklist */}
            <div className="card-surface p-4 md:col-span-2">
              <h3 className="text-sm font-bold text-slate-900">
                Client Approval Checklist
              </h3>
              <ul className="mt-2.5 grid gap-2 text-xs text-slate-600 sm:grid-cols-2">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                  Confirmed scope &amp; exclusions reviewed
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                  Missing &ldquo;To be confirmed&rdquo; items clarified
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                  Deliverables and timeline agreed in writing
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-teal-600 shrink-0" />
                  Content, branding &amp; acceptance criteria signed off
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DELIVERABLES CHECKLIST */}
      {activeTab === "checklist" && (
        <div className="card-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Deliverables Checklist
              </h2>
              <p className="text-xs text-slate-500">
                Track confirmed deliverables. Add, edit, check off, or delete
                items—changes save automatically.
              </p>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {checklist.filter((c) => c.completed).length} / {checklist.length}{" "}
              done
            </span>
          </div>

          <div className="mt-4 flex gap-2">
            <input
              type="text"
              value={newChecklistText}
              onChange={(e) => setNewChecklistText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  void handleAddChecklistItem();
                }
              }}
              placeholder="Add custom deliverable item..."
              className="input-field py-2"
            />
            <button
              type="button"
              onClick={() => void handleAddChecklistItem()}
              className="btn-primary shrink-0 text-xs"
            >
              <Plus className="h-4 w-4" />
              Add Item
            </button>
          </div>

          {checklist.length === 0 ? (
            <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
              No confirmed deliverables were extracted automatically. Add items
              above once scope is confirmed.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-slate-100">
              {checklist.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  {editingChecklistId === item.id ? (
                    <div className="flex flex-1 items-center gap-2">
                      <input
                        type="text"
                        value={editingChecklistText}
                        onChange={(e) =>
                          setEditingChecklistText(e.target.value)
                        }
                        className="input-field py-1.5"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveChecklistEdit(item.id)}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingChecklistId(null)}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <label className="flex flex-1 cursor-pointer items-center gap-3">
                        <input
                          type="checkbox"
                          checked={item.completed}
                          onChange={() => void handleToggleChecklist(item.id)}
                          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span
                          className={`text-sm ${
                            item.completed
                              ? "text-slate-400 line-through"
                              : "font-medium text-slate-800"
                          }`}
                        >
                          {item.text}
                        </span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingChecklistId(item.id);
                            setEditingChecklistText(item.text);
                          }}
                          aria-label="Edit checklist item"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-indigo-700"
                        >
                          <Edit3 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteChecklistId(item.id)}
                          aria-label="Delete checklist item"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* TAB 4: SMART CLIENT QUESTIONS (GROUPED BY PRIORITY) */}
      {activeTab === "questions" && (
        <div className="card-surface p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Smart Client Questions
              </h2>
              <p className="text-xs text-slate-500">
                Prioritized by project impact (Scope → Deadline → Content →
                Technical → Design). BriefReady never sends messages
                automatically.
              </p>
            </div>
            {questions.length > 0 && (
              <CopyButton
                text={questions
                  .map(
                    (q, i) =>
                      `${i + 1}. [${q.priority.toUpperCase()}] ${q.question}`
                  )
                  .join("\n")}
                label="Copy All Questions"
              />
            )}
          </div>

          {questions.length === 0 ? (
            <p className="text-sm text-slate-600">
              No client questions generated.
            </p>
          ) : (
            <div className="space-y-6">
              {questionGroups.map((group) => {
                const grouped = questions
                  .map((q, idx) => ({ q, idx }))
                  .filter(({ q }) => q.priority === group.priority);
                if (grouped.length === 0) return null;

                return (
                  <section key={group.priority} className="space-y-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">
                        {group.label}
                      </h3>
                      <p className="text-xs text-slate-500">{group.desc}</p>
                    </div>
                    <ul className="space-y-3">
                      {grouped.map(({ q, idx }) => (
                        <li
                          key={idx}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                        >
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                            <div className="flex-1 space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold text-slate-400">
                                  #{idx + 1}
                                </span>
                                <PriorityBadge priority={q.priority} />
                                {q.relatedTo && (
                                  <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                    {q.relatedTo}
                                  </span>
                                )}
                              </div>

                              {editingQuestionIdx === idx ? (
                                <div className="flex items-center gap-2 pt-1">
                                  <input
                                    type="text"
                                    value={q.question}
                                    onChange={(e) => {
                                      const next = [...questions];
                                      next[idx] = {
                                        ...q,
                                        question: e.target.value,
                                      };
                                      setQuestions(next);
                                    }}
                                    className="input-field py-1.5"
                                  />
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      setEditingQuestionIdx(null);
                                      await persistUpdates({ questions });
                                    }}
                                    className="btn-primary px-3 py-1.5 text-xs"
                                  >
                                    Save
                                  </button>
                                </div>
                              ) : (
                                <p className="text-sm font-semibold text-slate-900">
                                  {q.question}
                                </p>
                              )}

                              {q.whyItMatters && (
                                <p className="text-xs text-slate-600">
                                  <strong>Why it matters:</strong>{" "}
                                  {q.whyItMatters}
                                </p>
                              )}
                            </div>

                            <div className="flex shrink-0 items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingQuestionIdx(
                                    editingQuestionIdx === idx ? null : idx
                                  )
                                }
                                className="btn-secondary px-2.5 py-1.5 text-xs"
                              >
                                Edit
                              </button>
                              <CopyButton text={q.question} label="Copy" />
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={confirmDeleteChecklistId !== null}
        title="Delete deliverable item?"
        description="Are you sure you want to remove this item from the deliverables checklist?"
        confirmLabel="Delete Item"
        tone="danger"
        onConfirm={() => {
          if (confirmDeleteChecklistId) {
            void handleDeleteChecklistItem(confirmDeleteChecklistId);
          }
        }}
        onCancel={() => setConfirmDeleteChecklistId(null)}
      />

      <ConfirmDialog
        open={confirmDeleteProject}
        title={`Delete "${project.name}"?`}
        description="This will permanently delete the project, its analysis, brief, and checklist. This action cannot be undone."
        confirmLabel="Delete Project"
        tone="danger"
        onConfirm={() => void handleDeleteProject()}
        onCancel={() => setConfirmDeleteProject(false)}
      />
    </div>
  );
}
