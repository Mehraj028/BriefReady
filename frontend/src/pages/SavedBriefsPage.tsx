import { useEffect, useState } from "react";
import { ArrowRight, Download, FileText, Files } from "lucide-react";
import { Link } from "react-router-dom";
import { CopyButton } from "../components/CopyButton";
import { ProjectStatusBadge } from "../components/StatusBadge";
import { AlertBanner } from "../components/ui/AlertBanner";
import { ProjectListSkeleton } from "../components/ui/Skeleton";
import { listProjects } from "../services/api";
import { exportBriefToPdf, formatBriefAsText } from "../services/pdfExport";
import type { ProjectRecord } from "../types/brief";

export function SavedBriefsPage() {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listProjects()
      .then(setProjects)
      .catch((err) =>
        setError(
          err instanceof Error ? err.message : "Failed to load saved briefs."
        )
      )
      .finally(() => setIsLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Saved Briefs</h1>
        <p className="mt-1 text-sm text-slate-600">
          Reopen, copy, or export any generated project brief as a formatted
          PDF.
        </p>
      </div>

      {error && <AlertBanner variant="error" message={error} />}

      {isLoading ? (
        <ProjectListSkeleton />
      ) : projects.length === 0 ? (
        <div className="card-surface border-dashed p-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <Files className="h-6 w-6" />
          </span>
          <p className="mt-3 text-base font-bold text-slate-900">
            No saved briefs yet
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Analyze a client request to generate your first editable project
            brief.
          </p>
          <Link to="/new-analysis" className="btn-primary mt-4">
            Create New Analysis
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {projects.map((project) => (
            <div
              key={project.id}
              className="card-surface flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center hover:border-indigo-200"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <FileText className="h-4 w-4 shrink-0 text-indigo-600" />
                  <h2 className="truncate text-base font-bold text-slate-900">
                    {project.brief?.projectTitle || project.name}
                  </h2>
                  <ProjectStatusBadge status={project.status} />
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                  {project.brief?.overview}
                </p>
                <p className="mt-2 text-[11px] text-slate-400">
                  Project: {project.name} • Updated{" "}
                  {new Date(project.updatedAt).toLocaleDateString()}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <CopyButton
                  text={formatBriefAsText(project.brief)}
                  label="Copy"
                />
                <button
                  type="button"
                  onClick={() => exportBriefToPdf(project.brief)}
                  className="btn-secondary px-3 py-2 text-xs"
                >
                  <Download className="h-3.5 w-3.5" />
                  PDF
                </button>
                <Link
                  to={`/projects/${project.id}`}
                  className="btn-primary px-3.5 py-2 text-xs"
                >
                  Reopen
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
