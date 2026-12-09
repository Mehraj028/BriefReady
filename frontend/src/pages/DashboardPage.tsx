import { useEffect, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FolderKanban,
  HelpCircle,
  PlusCircle,
  Search,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { ProjectStatusBadge } from "../components/StatusBadge";
import { AlertBanner } from "../components/ui/AlertBanner";
import { DashboardSkeleton } from "../components/ui/Skeleton";
import { useAuth } from "../context/useAuth";
import { listProjects } from "../services/api";
import type { ProjectRecord, ProjectStatus } from "../types/brief";

export function DashboardPage() {
  const { user, health } = useAuth();
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">(
    "all"
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listProjects()
      .then((list) => {
        if (active) setProjects(list);
      })
      .catch((err) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard."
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

  const readyCount = projects.filter((p) => p.status === "ready").length;
  const needsClarificationCount = projects.filter(
    (p) => (p.status ?? "needs_clarification") === "needs_clarification"
  ).length;
  const totalCompletedDeliverables = projects.reduce(
    (sum, p) => sum + p.checklist.filter((c) => c.completed).length,
    0
  );
  const totalDeliverables = projects.reduce(
    (sum, p) => sum + p.checklist.length,
    0
  );

  const filteredProjects = projects.filter((p) => {
    const matchesStatus =
      statusFilter === "all" ||
      (p.status ?? "needs_clarification") === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.requestText.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Welcome Banner */}
      <div className="card-surface overflow-hidden bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-700 p-6 text-white sm:p-7">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-indigo-50 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" />
              {health?.mode === "live"
                ? "LIVE AI MODE"
                : "DEMO MODE — Deterministic Analysis"}
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Welcome back, {user?.name ?? "there"}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-indigo-100">
              Convert vague client messages into evidence-backed briefs,
              spot hidden conflicts early, and export client-ready plans.
            </p>
          </div>
          <Link
            to="/new-analysis"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-700"
          >
            <PlusCircle className="h-4 w-4" />
            New Analysis
          </Link>
        </div>
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : error ? (
        <AlertBanner variant="error" message={error} />
      ) : (
        <>
          {/* Real Stats Row */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="card-surface p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Projects
                </span>
                <FolderKanban className="h-4 w-4 text-indigo-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {projects.length}
              </p>
              <Link
                to="/projects"
                className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
              >
                Manage projects <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="card-surface p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Completed / Ready
                </span>
                <CheckCircle2 className="h-4 w-4 text-teal-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {readyCount}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Briefs marked ready
              </p>
            </div>

            <div className="card-surface p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Needs Clarification
                </span>
                <HelpCircle className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {needsClarificationCount}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Open client questions
              </p>
            </div>

            <div className="card-surface p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Deliverables Done
                </span>
                <Clock className="h-4 w-4 text-blue-600" />
              </div>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {totalCompletedDeliverables} / {totalDeliverables}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Across all saved briefs
              </p>
            </div>
          </div>

          {projects.length === 0 ? (
            <div className="card-surface border-dashed p-10 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                <PlusCircle className="h-6 w-6" />
              </span>
              <h2 className="mt-4 text-lg font-bold text-slate-900">
                No projects analyzed yet
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
                Paste your first client request to extract confirmed
                requirements, detect vague terms and conflicts, and export a
                structured project brief.
              </p>
              <Link to="/new-analysis" className="btn-primary mt-5">
                <PlusCircle className="h-4 w-4" />
                Start Your First Analysis
              </Link>
            </div>
          ) : (
            <>
              {/* Search & Filter */}
              <div className="card-surface flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter dashboard projects by name or request..."
                    className="input-field py-2 pl-9"
                  />
                </div>
                <select
                  aria-label="Filter by project status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as ProjectStatus | "all")
                  }
                  className="input-field sm:w-52 py-2"
                >
                  <option value="all">All statuses</option>
                  <option value="needs_clarification">
                    Needs Clarification
                  </option>
                  <option value="in_progress">In Progress</option>
                  <option value="ready">Brief Ready</option>
                </select>
              </div>

              <div className="grid gap-6 lg:grid-cols-2">
                {/* Recently Updated Projects */}
                <section className="card-surface p-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-base font-bold text-slate-900">
                      Recently Updated Projects
                    </h2>
                    <Link
                      to="/projects"
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      View all
                    </Link>
                  </div>
                  {filteredProjects.length === 0 ? (
                    <p className="mt-4 text-sm text-slate-500">
                      No projects match your current filter.
                    </p>
                  ) : (
                    <ul className="mt-4 divide-y divide-slate-100">
                      {filteredProjects.slice(0, 5).map((project) => (
                        <li
                          key={project.id}
                          className="py-3 first:pt-0 last:pb-0"
                        >
                          <Link
                            to={`/projects/${project.id}`}
                            className="group flex items-start justify-between gap-3 rounded-lg p-1 -m-1 transition hover:bg-slate-50"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-indigo-600">
                                {project.name}
                              </p>
                              <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                                {project.requestText}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1.5">
                              <ProjectStatusBadge status={project.status} />
                            </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Real Recent Activity */}
                <section className="card-surface p-6">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <h2 className="text-base font-bold text-slate-900">
                      Recent Activity
                    </h2>
                    <Link
                      to="/saved-briefs"
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Saved briefs
                    </Link>
                  </div>
                  <ul className="mt-4 space-y-2.5">
                    {projects.slice(0, 5).map((project) => (
                      <li
                        key={project.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <span className="truncate block font-medium text-slate-700">
                            Updated{" "}
                            <Link
                              to={`/projects/${project.id}`}
                              className="font-semibold text-indigo-700 hover:underline"
                            >
                              {project.name}
                            </Link>
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {project.mode === "live"
                              ? "Live AI Mode"
                              : "Demo Mode"}{" "}
                            •{" "}
                            {project.checklist.filter((c) => c.completed).length}
                            /{project.checklist.length} deliverables done
                          </span>
                        </div>
                        <span className="shrink-0 text-slate-500">
                          {new Date(project.updatedAt).toLocaleDateString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
