import { FileText, Menu, X } from "lucide-react";
import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/useAuth";

interface NavbarProps {
  hasAnalysis: boolean;
}

export function Navbar({ hasAnalysis }: NavbarProps) {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? "bg-navy-50 text-navy-900 font-semibold"
        : "text-slate-600 hover:bg-slate-50 hover:text-navy-800"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link
          to="/"
          className="flex items-center gap-2.5 text-navy-900 focus:outline-none focus:ring-2 focus:ring-skyaccent-500 rounded-lg"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
            <FileText className="h-5 w-5" />
          </span>
          <span className="font-display text-xl font-bold tracking-tight text-slate-900">
            Brief<span className="text-indigo-600">Ready</span>
          </span>
        </Link>

        {/* Desktop navigation */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 md:flex"
        >
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/create" className={navLinkClass}>
            Quick Brief
          </NavLink>
          {hasAnalysis && (
            <>
              <NavLink to="/analysis" className={navLinkClass}>
                Analysis
              </NavLink>
              <NavLink to="/questions" className={navLinkClass}>
                Client Questions
              </NavLink>
              <NavLink to="/brief" className={navLinkClass}>
                Final Brief
              </NavLink>
            </>
          )}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          {user ? (
            <Link to="/dashboard" className="btn-primary">
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="btn-secondary">
                Log In
              </Link>
              <Link to="/signup" className="btn-primary">
                Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <nav
            aria-label="Mobile navigation"
            className="flex flex-col space-y-1"
          >
            <NavLink
              to="/"
              end
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              Home
            </NavLink>
            <NavLink
              to="/create"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              Quick Brief
            </NavLink>
            {hasAnalysis && (
              <>
                <NavLink
                  to="/analysis"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  Analysis Results
                </NavLink>
                <NavLink
                  to="/questions"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  Client Questions
                </NavLink>
                <NavLink
                  to="/brief"
                  className={navLinkClass}
                  onClick={() => setMobileOpen(false)}
                >
                  Final Project Brief
                </NavLink>
              </>
            )}
            <div className="flex gap-2 pt-2">
              {user ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary flex-1"
                  >
                    Log In
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="btn-primary flex-1"
                  >
                    Sign Up
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
