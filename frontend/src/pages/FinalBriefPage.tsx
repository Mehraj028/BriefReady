import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Edit3,
  Eye,
  Plus,
  RotateCcw,
  Trash2,
} from "lucide-react";
import { WorkflowStepper } from "../components/WorkflowStepper";
import { CopyButton } from "../components/CopyButton";
import { exportBriefToPdf, formatBriefAsText } from "../services/pdfExport";
import type { EditableBrief } from "../types/brief";

interface FinalBriefPageProps {
  brief: EditableBrief | null;
  onUpdateBrief: (updated: EditableBrief) => void;
  onStartNew: () => void;
}

interface EditableListSectionProps {
  title: string;
  items: string[];
  emptyMessage: string;
  isEditing: boolean;
  onChange: (items: string[]) => void;
}

function EditableListSection({
  title,
  items,
  emptyMessage,
  isEditing,
  onChange,
}: EditableListSectionProps) {
  const [newItem, setNewItem] = useState("");

  const handleAdd = () => {
    const trimmed = newItem.trim();
    if (!trimmed) return;
    onChange([...items, trimmed]);
    setNewItem("");
  };

  const handleUpdate = (index: number, value: string) => {
    const next = [...items];
    next[index] = value;
    onChange(next);
  };

  const handleRemove = (index: number) => {
    onChange(items.filter((_, i) => i !== index));
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="text-base font-bold text-[#0F2C59]">{title}</h2>
      {isEditing ? (
        <div className="mt-3 space-y-2.5">
          {items.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={item}
                onChange={(e) => handleUpdate(idx, e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-[#0F2C59] focus:outline-none focus:ring-2 focus:ring-sky-200"
              />
              <button
                type="button"
                onClick={() => handleRemove(idx)}
                aria-label={`Remove ${title} item`}
                className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAdd();
                }
              }}
              placeholder={`Add ${title.toLowerCase()} item...`}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0F2C59] focus:outline-none focus:ring-2 focus:ring-sky-200"
            />
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </div>
      ) : items.length === 0 ? (
        <p className="mt-2 text-sm italic text-slate-500">{emptyMessage}</p>
      ) : (
        <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-slate-700">
          {items.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function FinalBriefPage({
  brief,
  onUpdateBrief,
  onStartNew,
}: FinalBriefPageProps) {
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);

  if (!brief) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-[#0F2C59]">
          No project brief generated yet
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Create and analyze a client request first to generate your editable
          brief.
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

  const handleStartNewBrief = () => {
    onStartNew();
    navigate("/create");
  };

  return (
    <div className="bg-slate-50/50 py-8 sm:py-12">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <WorkflowStepper hasAnalysis={true} />

        {/* Top Action Bar */}
        <div className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-sky-700">
              Final Project Brief
            </span>
            {isEditing ? (
              <input
                type="text"
                value={brief.projectTitle}
                onChange={(e) =>
                  onUpdateBrief({ ...brief, projectTitle: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xl font-bold text-[#0F2C59] focus:border-[#0F2C59] focus:outline-none focus:ring-2 focus:ring-sky-200"
              />
            ) : (
              <h1 className="mt-0.5 text-2xl font-bold text-[#0F2C59]">
                {brief.projectTitle}
              </h1>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              {isEditing ? (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  Done Editing
                </>
              ) : (
                <>
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Brief
                </>
              )}
            </button>

            <CopyButton
              text={formatBriefAsText(brief)}
              label="Copy Brief"
            />

            <button
              type="button"
              onClick={() => exportBriefToPdf(brief)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2C59] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#163A70]"
            >
              <Download className="h-3.5 w-3.5" />
              Download PDF
            </button>

            <button
              type="button"
              onClick={handleStartNewBrief}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Start New Brief
            </button>
          </div>
        </div>

        {/* Brief Sections */}
        <div className="space-y-4">
          {/* Overview */}
          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h2 className="text-base font-bold text-[#0F2C59]">
              Project Overview
            </h2>
            {isEditing ? (
              <textarea
                rows={3}
                value={brief.overview}
                onChange={(e) =>
                  onUpdateBrief({ ...brief, overview: e.target.value })
                }
                className="mt-2.5 w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-800 focus:border-[#0F2C59] focus:outline-none focus:ring-2 focus:ring-sky-200"
              />
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {brief.overview || "To be confirmed."}
              </p>
            )}
          </section>

          <div className="grid gap-4 md:grid-cols-2">
            <EditableListSection
              title="Confirmed Objectives"
              items={brief.confirmedObjectives}
              emptyMessage="No objectives explicitly stated yet."
              isEditing={isEditing}
              onChange={(confirmedObjectives) =>
                onUpdateBrief({ ...brief, confirmedObjectives })
              }
            />

            <EditableListSection
              title="Confirmed Deliverables"
              items={brief.confirmedDeliverables}
              emptyMessage="No deliverables explicitly confirmed yet."
              isEditing={isEditing}
              onChange={(confirmedDeliverables) =>
                onUpdateBrief({ ...brief, confirmedDeliverables })
              }
            />

            <EditableListSection
              title="Confirmed Features"
              items={brief.confirmedFeatures}
              emptyMessage="No specific features explicitly confirmed yet."
              isEditing={isEditing}
              onChange={(confirmedFeatures) =>
                onUpdateBrief({ ...brief, confirmedFeatures })
              }
            />

            <EditableListSection
              title="Constraints"
              items={brief.constraints}
              emptyMessage="None explicitly provided."
              isEditing={isEditing}
              onChange={(constraints) =>
                onUpdateBrief({ ...brief, constraints })
              }
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Timeline */}
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-[#0F2C59]">Timeline</h2>
              {isEditing ? (
                <input
                  type="text"
                  value={brief.timeline}
                  onChange={(e) =>
                    onUpdateBrief({ ...brief, timeline: e.target.value })
                  }
                  placeholder="Not explicitly provided"
                  className="mt-2.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-[#0F2C59] focus:outline-none focus:ring-2 focus:ring-sky-200"
                />
              ) : (
                <p className="mt-2 text-sm text-slate-700">
                  {brief.timeline || "Not explicitly provided"}
                </p>
              )}
            </section>

            {/* Definition of Done */}
            <section className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-[#0F2C59]">
                Definition of Done
              </h2>
              {isEditing ? (
                <input
                  type="text"
                  value={brief.definitionOfDone}
                  onChange={(e) =>
                    onUpdateBrief({ ...brief, definitionOfDone: e.target.value })
                  }
                  placeholder="To be confirmed"
                  className="mt-2.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-[#0F2C59] focus:outline-none focus:ring-2 focus:ring-sky-200"
                />
              ) : (
                <p className="mt-2 text-sm text-slate-700">
                  {brief.definitionOfDone || "To be confirmed"}
                </p>
              )}
            </section>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <EditableListSection
              title="Responsibilities"
              items={brief.responsibilities}
              emptyMessage="Not explicitly provided."
              isEditing={isEditing}
              onChange={(responsibilities) =>
                onUpdateBrief({ ...brief, responsibilities })
              }
            />

            <EditableListSection
              title="Unresolved Decisions"
              items={brief.unresolvedDecisions}
              emptyMessage="No unresolved decisions."
              isEditing={isEditing}
              onChange={(unresolvedDecisions) =>
                onUpdateBrief({ ...brief, unresolvedDecisions })
              }
            />
          </div>
        </div>

        <div className="mt-8 flex justify-between">
          <Link
            to="/questions"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Client Questions
          </Link>
        </div>
      </div>
    </div>
  );
}
