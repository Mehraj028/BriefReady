import { ShieldCheck } from "lucide-react";
import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-slate-50/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-display text-sm font-semibold text-navy-900">
            BriefReady
          </p>
          <p className="text-xs text-slate-500">
            Turn unclear requests into clear project plans.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <ShieldCheck className="h-4 w-4 text-skyaccent-600" />
            Client requests are not stored on our servers.
          </span>
          <Link to="/create" className="font-medium text-navy-700 hover:underline">
            Create Brief
          </Link>
        </div>
      </div>
    </footer>
  );
}
