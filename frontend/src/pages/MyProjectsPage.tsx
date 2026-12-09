import { useEffect, useState } from "react";
import {
  ArrowRight,
  FolderKanban,
  PlusCircle,
  Search,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ProjectStatusBadge } from "../components/StatusBadge";
import { AlertBanner } from "../components/ui/AlertBanner";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { ProjectListSkeleton } from "../components/ui/Skeleton";
import { deleteProjectById, listProjects } from "../services/api";
import type { ProjectRecord, ProjectStatus } from "../types/brief";

export function MyProjectsPage() {
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">(
    "all"
  );
  const [sortBy, setSortBy] = useState<"recent" | "name" | "status">("recent");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProjectRecord | null>(null);

  useEffect(() => {
    let active = true;
    listProjects()
      .then((list) => {
        if (active) setProjects(list);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load projects."
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = projects
    .filter((p) => {
      const matchesStatus =
        statusFilter === "all" ||
        (p.status ?? "needs_clarification") === statusFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.requestText.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    })
    .sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "status") {
        return (a.status ?? "needs_clarification").localeCompare(
          b.status ?? "needs_clarification"
        );
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProjectById(deleteTarget.id);
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete project."
      );
      setDeleteTarget(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Projects</h1>
          <p className="mt-1 text-sm text-slate-600">
            Search, filter by status, reopen, edit, or delete your saved client
            analyses.
          </p>
        </div>
        <Link to="/new-analysis" className="btn-primary shrink-0">
          <PlusCircle className="h-4 w-4" />
          New Analysis
        </Link>
      </div>

      {/* Search, Filter & Sort Controls */}
      <div className="card-surface flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects by name or request text..."
            className="input-field py-2 pl-9"
          />
        </div>
        <select
          aria-label="Filter projects by status"
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as ProjectStatus | "all")
          }
          className="input-field md:w-48 py-2"
        >
          <option value="all">All statuses</option>
          <option value="needs_clarification">Needs Clarification</option>
          <option value="in_progress">In Progress</option>
          <option value="ready">Brief Ready</option>
        </select>
        <select
          aria-label="Sort projects"
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as "recent" | "name" | "status")
          }
          className="input-field md:w-48 py-2"
        >
          <option value="recent">Sort by recently updated</option>
          <option value="name">Sort by name (A-Z)</option>
          <option value="status">Sort by status</option>
        </select>
      </div>

      {error && <AlertBanner variant="error" message={error} />}

      {isLoading ? (
        <ProjectListSkeleton />
      ) : filtered.length === 0 ? (
        <div className="card-surface border-dashed p-10 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <FolderKanban className="h-6 w-6" />
          </span>
          <p className="mt-3 text-base font-bold text-slate-900">
            {projects.length === 0
              ? "No saved projects yet"
              : "No projects match your filters"}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {projects.length === 0
              ? "Analyze a client request to save your first structured brief."
              : "Try clearing your search or selecting All statuses."}
          </p>
          {projects.length === 0 && (
            <Link to="/new-analysis" className="btn-primary mt-4">
              Create Your First Analysis
            </Link>
          )}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((project) => (
            <div
              key={project.id}
              className="card-surface flex flex-col justify-between p-5 hover:border-indigo-200"
            >
              <div>
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="text-base font-bold text-slate-900">
                    {project.name}
                  </h2>
                  <div className="flex items-center gap-1.5">
                    <ProjectStatusBadge status={project.status} />
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        project.mode === "live"
                          ? "bg-teal-50 text-teal-800"
                          : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {project.mode === "live" ? "LIVE AI" : "DEMO"}
                    </span>
                  </div>
                </div>
                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-600">
                  {project.requestText}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                  <span>
                    Updated {new Date(project.updatedAt).toLocaleString()}
                  </span>
                  <span>•</span>
                  <span>
                    {project.checklist.filter((c) => c.completed).length}/
                    {project.checklist.length} deliverables
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <Link
                  to={`/projects/${project.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  Open &amp; Edit
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(project)}
                  aria-label={`Delete ${project.name}`}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title={deleteTarget ? `Delete "${deleteTarget.name}"?` : "Delete project?"}
        description="This will permanently remove the project, its analysis, saved brief, and deliverables checklist."
        confirmLabel="Delete Project"
        tone="danger"
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
