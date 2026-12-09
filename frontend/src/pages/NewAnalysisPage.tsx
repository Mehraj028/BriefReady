import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  Info,
  Loader2,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AlertBanner } from "../components/ui/AlertBanner";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { useAuth } from "../context/useAuth";
import { SAMPLE_REQUESTS } from "../data/sampleRequests";
import { ApiRequestError, createAndAnalyzeProject } from "../services/api";

const MIN_LENGTH = 10;
const MAX_LENGTH = 10000;

export function NewAnalysisPage() {
  const navigate = useNavigate();
  const { health } = useAuth();
  const [projectName, setProjectName] = useState("");
  const [requestText, setRequestText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false);

  const hasUnsavedInput =
    !isSubmitting &&
    (projectName.trim().length > 0 || requestText.trim().length > 0);

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedInput) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [hasUnsavedInput]);

  const handleBack = () => {
    if (hasUnsavedInput) {
      setConfirmLeaveOpen(true);
      return;
    }
    navigate("/dashboard");
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setError(null);

    if (projectName.trim().length < 2) {
      setError("Please enter a project name (at least 2 characters).");
      return;
    }
    if (requestText.trim().length < MIN_LENGTH) {
      setError(
        `Please enter at least ${MIN_LENGTH} characters describing the client request.`
      );
      return;
    }
    if (requestText.length > MAX_LENGTH) {
      setError(
        `Request exceeds the ${MAX_LENGTH.toLocaleString()} character limit.`
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const project = await createAndAnalyzeProject({
        name: projectName.trim(),
        requestText: requestText.trim(),
      });
      navigate(`/projects/${project.id}`);
    } catch (err) {
      setError(
        err instanceof ApiRequestError || err instanceof Error
          ? err.message
          : "Unable to analyze project request. Please retry."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLive = health?.mode === "live";

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg px-2 py-1 -ml-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Dashboard
        </button>

        {health && (
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              isLive
                ? "border-teal-200 bg-teal-50 text-teal-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {isLive
              ? "LIVE AI MODE"
              : "DEMO MODE — Deterministic Analysis"}
          </span>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Input Card */}
        <div className="card-surface p-6 sm:p-8 lg:col-span-8">
          <h1 className="text-2xl font-bold text-slate-900">New Analysis</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Paste the client&apos;s exact email, message, or rough notes.
            BriefReady separates confirmed facts from ambiguities, conflicts,
            and missing information.
          </p>

          <div className="mt-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Try an example request:
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SAMPLE_REQUESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => {
                    if (!projectName.trim()) setProjectName(sample.label);
                    setRequestText(sample.text);
                    setError(null);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-5">
            <div>
              <label
                htmlFor="project-name-input"
                className="block text-sm font-medium text-slate-700"
              >
                Project Name
              </label>
              <input
                id="project-name-input"
                type="text"
                required
                disabled={isSubmitting}
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g., Acme Clothing Store Website"
                className="input-field mt-1.5"
              />
            </div>

            <div>
              <label
                htmlFor="original-request-input"
                className="block text-sm font-medium text-slate-700"
              >
                Original Client Request
              </label>
              <textarea
                id="original-request-input"
                rows={9}
                required
                disabled={isSubmitting}
                value={requestText}
                onChange={(e) => setRequestText(e.target.value)}
                placeholder="Example: I need a modern website for my clothing business with product pages and online ordering. No online payment functionality is required. Deliver by 20 December."
                className="input-field mt-1.5 p-4 leading-relaxed"
              />
              <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500">
                <span>Minimum {MIN_LENGTH} characters</span>
                <span
                  className={
                    requestText.length > MAX_LENGTH
                      ? "font-semibold text-rose-600"
                      : ""
                  }
                >
                  {requestText.length.toLocaleString()} /{" "}
                  {MAX_LENGTH.toLocaleString()} characters
                </span>
              </div>
            </div>

            {error && <AlertBanner variant="error" message={error} />}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                disabled={isSubmitting || !hasUnsavedInput}
                onClick={() => {
                  setProjectName("");
                  setRequestText("");
                  setError(null);
                }}
                className="btn-secondary"
              >
                <Trash2 className="h-4 w-4" />
                Clear
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="btn-primary px-6 py-3"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing &amp; Saving...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Analyze &amp; Save Project
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Helpful Guide & Mode Explainer */}
        <aside className="space-y-4 lg:col-span-4">
          <div className="card-surface p-5 space-y-3">
            <div className="flex items-center gap-2 text-indigo-700">
              <Info className="h-4 w-4 shrink-0" />
              <h2 className="text-sm font-bold text-slate-900">
                How Analysis Works
              </h2>
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-slate-600">
              <li>
                <strong className="text-teal-700">Confirmed:</strong> Only
                items backed by an exact phrase in the client&apos;s request.
              </li>
              <li>
                <strong className="text-amber-700">Unclear:</strong> Subjective
                terms (e.g., &ldquo;modern&rdquo;, &ldquo;quickly&rdquo;) or
                incomplete details.
              </li>
              <li>
                <strong className="text-rose-700">Missing:</strong> Absent
                decisions like deadlines, responsibilities, or audience—never
                invented.
              </li>
              <li>
                <strong className="text-slate-800">
                  Conflicts &amp; Exclusions:
                </strong>{" "}
                Contradictory statements and explicitly excluded features are
                flagged automatically.
              </li>
            </ul>
          </div>

          <div className="card-surface p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-slate-900">
              <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-600" />
              <h2 className="text-sm font-bold">Demo vs. Live AI Mode</h2>
            </div>
            <p className="text-xs leading-relaxed text-slate-600">
              <strong>Live AI Mode</strong> uses a server-side Gemini API key
              with strict verbatim quote verification.
            </p>
            <p className="text-xs leading-relaxed text-slate-600">
              <strong>Demo Mode</strong> runs deterministically on your server
              without calling external AI when no API key is configured.
            </p>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Discard unsaved project input?"
        description="You have entered text that has not been analyzed yet. Leaving this page will clear your draft."
        confirmLabel="Discard & Leave"
        cancelLabel="Stay Here"
        tone="danger"
        onConfirm={() => {
          setConfirmLeaveOpen(false);
          navigate("/dashboard");
        }}
        onCancel={() => setConfirmLeaveOpen(false)}
      />
    </div>
  );
}
