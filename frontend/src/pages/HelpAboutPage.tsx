import { AlertCircle, CheckCircle2, HelpCircle, Sparkles } from "lucide-react";

export function HelpAboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="text-2xl font-bold text-navy-900">
          About BriefReady
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          BriefReady turns vague client project requests into clear, structured
          project briefs. Instead of guessing missing budgets, timelines, or
          features, BriefReady separates verified facts from ambiguities and
          highlights gaps you should confirm with your client before starting
          development.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
          <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          <h2 className="mt-3 text-base font-bold text-navy-900">Confirmed</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Only requirements explicitly stated by the client and backed by an
            exact quote from the original request.
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm">
          <HelpCircle className="h-5 w-5 text-amber-600" />
          <h2 className="mt-3 text-base font-bold text-navy-900">Unclear</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Statements that contain vague terms (like &ldquo;modern&rdquo; or
            &ldquo;quickly&rdquo;), incomplete workflows, or conflicting details.
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm">
          <AlertCircle className="h-5 w-5 text-rose-600" />
          <h2 className="mt-3 text-base font-bold text-navy-900">Missing</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Important decisions absent from the request—such as deadlines,
            target audience, or responsibilities—marked &ldquo;To be
            confirmed.&rdquo;
          </p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-skyaccent-600" />
          <h2 className="text-base font-bold text-navy-900">
            Demo Mode vs. Live AI Mode
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-slate-600">
          <strong>Live AI Mode</strong> uses a server-side Gemini API key to
          perform deeper language analysis and verifies every returned quote
          against the original request.
        </p>
        <p className="text-sm leading-relaxed text-slate-600">
          <strong>Demo Mode</strong> automatically activates when no live API
          key is configured or the AI service is unreachable. It uses
          deterministic rules on your actual input to detect pages, features,
          vague expressions, conflicts, exclusions, and missing fields.
        </p>
        <p className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
          <strong>Human Review Notice:</strong> Both AI-generated and
          deterministic analyses are decision-support tools and should always be
          reviewed and edited by a human before sending to clients.
        </p>
      </div>
    </div>
  );
}
