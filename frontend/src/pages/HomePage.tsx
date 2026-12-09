import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  HelpCircle,
  SearchCheck,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const SAMPLE_EXAMPLE =
  "I need a modern website for my clothing business with product pages and online ordering.";

export function HomePage() {
  const navigate = useNavigate();

  const handleTryExample = () => {
    navigate("/create", { state: { prefill: SAMPLE_EXAMPLE } });
  };

  return (
    <div className="saas-canvas">
      {/* Hero Section */}
      <section className="border-b border-slate-200/80">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-700">
              <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
              AI-Powered Project Brief Generator
            </div>
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
              Turn unclear requests into{" "}
              <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 bg-clip-text text-transparent">
                clear project plans.
              </span>
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-600">
              Paste any vague client message or idea. BriefReady separates what
              is confirmed from what is ambiguous or missing, generates
              client-ready questions, and builds an editable project brief you
              can export as a PDF.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                to="/create"
                className="btn-primary w-full px-6 py-3.5 sm:w-auto"
              >
                Create Your Brief
                <ArrowRight className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={handleTryExample}
                className="btn-secondary w-full px-6 py-3.5 sm:w-auto"
              >
                Try an Example Request
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Simple Steps */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            How BriefReady works
          </h2>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            Three simple steps from a messy message to a structured project
            plan.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          <div className="card-surface p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
              1
            </div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">
              Paste the client request
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Drop in an email, chat message, or rough project notes—no
              formatting or technical terms needed.
            </p>
          </div>

          <div className="card-surface p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-sm font-bold text-violet-700">
              2
            </div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">
              Review facts vs. gaps
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              See what is explicitly confirmed with clickable quotes, what needs
              clarification, and what critical details are missing.
            </p>
          </div>

          <div className="card-surface p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-sm font-bold text-teal-700">
              3
            </div>
            <h3 className="mt-4 text-lg font-semibold text-slate-900">
              Ask, edit &amp; export PDF
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Copy prioritized client questions, fine-tune the final brief,
              manage deliverables, and download a clean PDF.
            </p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="border-y border-slate-200/80 bg-white/80">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">
              Built for clarity, not guesswork
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Designed for freelancers, agencies, small businesses, and project
              managers.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div className="card-surface p-6">
              <ShieldCheck className="h-6 w-6 text-indigo-600" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                Zero invented details
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                BriefReady never invents budgets, deadlines, or features. Every
                confirmed item is backed by a verbatim quote.
              </p>
            </div>

            <div className="card-surface p-6">
              <SearchCheck className="h-6 w-6 text-teal-600" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                Interactive evidence highlighting
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Click any supporting quote to highlight the exact original
                phrase inside the client&apos;s request.
              </p>
            </div>

            <div className="card-surface p-6">
              <HelpCircle className="h-6 w-6 text-amber-500" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                Smart client questions
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Short, jargon-free questions ranked by impact—with explanations
                of why each question matters.
              </p>
            </div>

            <div className="card-surface p-6">
              <FileText className="h-6 w-6 text-violet-600" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                Fully editable brief &amp; checklist
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Edit any section, track deliverables, and save projects to your
                account across sessions.
              </p>
            </div>

            <div className="card-surface p-6">
              <Download className="h-6 w-6 text-blue-600" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                Instant PDF export
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Download a multi-page formatted PDF or copy the entire brief in
                one click.
              </p>
            </div>

            <div className="card-surface p-6">
              <CheckCircle2 className="h-6 w-6 text-teal-600" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                Automatic Demo &amp; Live AI Mode
              </h3>
              <p className="mt-1.5 text-sm text-slate-600">
                Works out of the box with deterministic Demo Mode or connects to
                Gemini when configured on the server.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Example Project Request */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="card-surface p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Example Client Request
              </span>
              <blockquote className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-base italic text-slate-700">
                &ldquo;{SAMPLE_EXAMPLE}&rdquo;
              </blockquote>
              <p className="mt-3 text-sm text-slate-600">
                BriefReady confirms the clothing business website, product
                pages, and online ordering—while flagging &ldquo;modern
                website&rdquo; for clarification and noting missing details like
                payment methods, budget, and launch date.
              </p>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={handleTryExample}
                className="btn-primary px-5 py-3"
              >
                Analyze This Example
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
