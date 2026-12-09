import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Loader2, Sparkles, Trash2 } from "lucide-react";
import { WorkflowStepper } from "../components/WorkflowStepper";
import { ErrorBanner } from "../components/ErrorBanner";
import { SAMPLE_REQUESTS } from "../data/sampleRequests";
import { analyzeProjectRequest, ApiRequestError } from "../services/api";

const MIN_LENGTH = 10;
const MAX_LENGTH = 8000;

interface CreateBriefPageProps {
  requestText: string;
  onRequestTextChange: (text: string) => void;
  onAnalysisComplete: (
    requestText: string,
    result: Awaited<ReturnType<typeof analyzeProjectRequest>>
  ) => void;
}

export function CreateBriefPage({
  requestText,
  onRequestTextChange,
  onAnalysisComplete,
}: CreateBriefPageProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<{
    message: string;
    setupInstructions?: string[];
  } | null>(null);

  useEffect(() => {
    const state = location.state as { prefill?: string } | null;
    if (state?.prefill) {
      onRequestTextChange(state.prefill);
      setValidationError(null);
      setApiError(null);
    }
  }, [location.state, onRequestTextChange]);

  const trimmedLength = requestText.trim().length;

  const handleClear = () => {
    onRequestTextChange("");
    setValidationError(null);
    setApiError(null);
  };

  const handleGenerate = async () => {
    setValidationError(null);
    setApiError(null);

    if (trimmedLength < MIN_LENGTH) {
      setValidationError(
        `Please enter at least ${MIN_LENGTH} characters describing the project request.`
      );
      return;
    }

    if (requestText.length > MAX_LENGTH) {
      setValidationError(
        `Request is too long (${requestText.length} characters). Maximum allowed is ${MAX_LENGTH}.`
      );
      return;
    }

    setIsLoading(true);
    try {
      const result = await analyzeProjectRequest(requestText.trim());
      onAnalysisComplete(requestText.trim(), result);
      navigate("/analysis");
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setApiError({
          message: err.message,
          setupInstructions: err.setupInstructions,
        });
      } else {
        setApiError({
          message:
            err instanceof Error
              ? err.message
              : "An unexpected error occurred while analyzing the request.",
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-slate-50/50 py-8 sm:py-12">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <WorkflowStepper hasAnalysis={false} />

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-2xl font-bold text-[#0F2C59] sm:text-3xl">
            Create Your Project Brief
          </h1>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Paste the client&apos;s email, message, or rough idea below.
            BriefReady will separate confirmed facts from ambiguities and
            missing details.
          </p>

          {/* Quick Sample Buttons */}
          <div className="mt-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Try a sample request:
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SAMPLE_REQUESTS.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => {
                    onRequestTextChange(sample.text);
                    setValidationError(null);
                    setApiError(null);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-[#0F2C59] disabled:opacity-50"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          {/* Textarea */}
          <div className="mt-5">
            <label
              htmlFor="client-request-input"
              className="block text-sm font-medium text-slate-700"
            >
              Client Project Request
            </label>
            <textarea
              id="client-request-input"
              rows={8}
              value={requestText}
              disabled={isLoading}
              onChange={(e) => {
                onRequestTextChange(e.target.value);
                if (validationError) setValidationError(null);
              }}
              placeholder="Example: I need a modern website for my clothing business with product pages and online ordering. We want it to look clean and work well on mobile."
              className="mt-2 w-full rounded-xl border border-slate-300 bg-white p-4 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-[#0F2C59] focus:outline-none focus:ring-2 focus:ring-sky-200 disabled:bg-slate-50"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                Minimum {MIN_LENGTH} characters • Nothing is stored on our
                servers
              </span>
              <span
                className={
                  requestText.length > MAX_LENGTH
                    ? "font-semibold text-red-600"
                    : ""
                }
              >
                {requestText.length} / {MAX_LENGTH} characters
              </span>
            </div>
          </div>

          {validationError && (
            <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {validationError}
            </div>
          )}

          {apiError && (
            <div className="mt-4">
              <ErrorBanner
                message={apiError.message}
                setupInstructions={apiError.setupInstructions}
                onRetry={handleGenerate}
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={handleClear}
              disabled={isLoading || requestText.length === 0}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              Clear
            </button>

            <button
              type="button"
              onClick={handleGenerate}
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F2C59] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#163A70] disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analyzing Request...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Generate Brief
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
