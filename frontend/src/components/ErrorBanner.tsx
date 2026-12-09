import { AlertTriangle, KeyRound, RefreshCw } from "lucide-react";

interface ErrorBannerProps {
  title?: string;
  message: string;
  code?: string;
  setupInstructions?: string[];
  onRetry?: () => void;
  isRetrying?: boolean;
}

export function ErrorBanner({
  title,
  message,
  code,
  setupInstructions,
  onRetry,
  isRetrying = false,
}: ErrorBannerProps) {
  const isMissingKey = code === "AI_NOT_CONFIGURED";

  return (
    <div
      role="alert"
      className={`rounded-2xl border p-5 ${
        isMissingKey
          ? "border-amber-200 bg-amber-50/70 text-amber-950"
          : "border-rose-200 bg-rose-50/70 text-rose-950"
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
            isMissingKey
              ? "bg-amber-100 text-amber-700"
              : "bg-rose-100 text-rose-700"
          }`}
        >
          {isMissingKey ? (
            <KeyRound className="h-5 w-5" />
          ) : (
            <AlertTriangle className="h-5 w-5" />
          )}
        </div>
        <div className="flex-1 space-y-2">
          <h3 className="font-display text-sm font-semibold">
            {title ??
              (isMissingKey
                ? "Gemini API Key Setup Required"
                : "Could Not Complete Analysis")}
          </h3>
          <p className="text-sm leading-relaxed opacity-90">{message}</p>

          {setupInstructions && setupInstructions.length > 0 && (
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-xs sm:text-sm opacity-90">
              {setupInstructions.map((step, idx) => (
                <li key={idx}>{step}</li>
              ))}
            </ol>
          )}

          {onRetry && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onRetry}
                disabled={isRetrying}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isRetrying ? "animate-spin" : ""}`}
                />
                <span>{isRetrying ? "Retrying..." : "Retry"}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
