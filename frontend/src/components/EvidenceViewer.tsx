import { useEffect, useRef } from "react";
import { Quote, X } from "lucide-react";

interface EvidenceViewerProps {
  originalRequest: string;
  activeEvidence: string | null;
  onClearHighlight?: () => void;
}

export function EvidenceViewer({
  originalRequest,
  activeEvidence,
  onClearHighlight,
}: EvidenceViewerProps) {
  const markRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (activeEvidence && markRef.current) {
      markRef.current.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [activeEvidence]);

  const renderHighlightedText = () => {
    if (!activeEvidence || !activeEvidence.trim()) {
      return <span>{originalRequest}</span>;
    }

    const lowerReq = originalRequest.toLowerCase();
    const lowerEv = activeEvidence.trim().toLowerCase();
    const idx = lowerReq.indexOf(lowerEv);

    if (idx === -1) {
      return <span>{originalRequest}</span>;
    }

    const before = originalRequest.slice(0, idx);
    const match = originalRequest.slice(idx, idx + activeEvidence.trim().length);
    const after = originalRequest.slice(idx + activeEvidence.trim().length);

    return (
      <>
        <span>{before}</span>
        <mark
          ref={markRef}
          className="rounded bg-amber-200 px-1 py-0.5 font-semibold text-navy-950 ring-2 ring-amber-400"
        >
          {match}
        </mark>
        <span>{after}</span>
      </>
    );
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Quote className="h-4 w-4 text-skyaccent-600" />
          <h3 className="text-sm font-bold text-navy-900">
            Original Client Request
          </h3>
        </div>
        {activeEvidence ? (
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
              Highlighting matched evidence
            </span>
            {onClearHighlight && (
              <button
                type="button"
                onClick={onClearHighlight}
                aria-label="Clear highlight"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-50"
              >
                <X className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>
        ) : (
          <span className="text-xs text-slate-500">
            Click any evidence quote below to highlight it here
          </span>
        )}
      </div>
      <div className="mt-3 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-700">
        {renderHighlightedText()}
      </div>
    </div>
  );
}
