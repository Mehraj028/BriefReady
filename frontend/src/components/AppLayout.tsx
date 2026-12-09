import {
  ChevronRight,
  FileText,
  Files,
  FolderKanban,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  Settings,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";

const PRIMARY_NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/new-analysis", label: "New Analysis", icon: PlusCircle },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/saved-briefs", label: "Saved Briefs", icon: Files },
  { to: "/help", label: "Help", icon: HelpCircle },
];

const ACCOUNT_NAV = [
  { to: "/profile", label: "Profile", icon: User },
  { to: "/settings", label: "Settings", icon: Settings },
];

function getPageMeta(pathname: string): { title: string; parent?: { label: string; to: string } } {
  if (pathname === "/dashboard") return { title: "Dashboard" };
  if (pathname === "/new-analysis")
    return { title: "New Analysis", parent: { label: "Dashboard", to: "/dashboard" } };
  if (pathname === "/projects")
    return { title: "Projects", parent: { label: "Dashboard", to: "/dashboard" } };
  if (pathname.startsWith("/projects/"))
    return { title: "Project Workspace", parent: { label: "Projects", to: "/projects" } };
  if (pathname === "/saved-briefs")
    return { title: "Saved Briefs", parent: { label: "Dashboard", to: "/dashboard" } };
  if (pathname === "/profile")
    return { title: "Profile", parent: { label: "Dashboard", to: "/dashboard" } };
  if (pathname === "/settings")
    return { title: "Settings", parent: { label: "Dashboard", to: "/dashboard" } };
  if (pathname === "/help")
    return { title: "Help & Guide", parent: { label: "Dashboard", to: "/dashboard" } };
  return { title: "BriefReady" };
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout, health } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true, state: null });
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
      isActive
        ? "bg-indigo-600 text-white shadow-sm"
        : "text-slate-600 hover:bg-indigo-50/70 hover:text-indigo-900"
    }`;

  const isLive = health?.mode === "live";
  const pageMeta = getPageMeta(location.pathname);

  const renderSidebarContent = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <nav aria-label="Main navigation" className="space-y-1">
          <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Workspace
          </p>
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={navLinkClass}
                onClick={onNavigate}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="space-y-1 border-t border-slate-200 pt-4">
        <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Account
        </p>
        {ACCOUNT_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={navLinkClass}
              onClick={onNavigate}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {item.label}
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={() => {
            onNavigate?.();
            handleLogout();
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="saas-canvas flex min-h-screen flex-col">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur">
        <div className="flex items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((p) => !p)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle sidebar navigation"
              className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>

            <Link
              to="/dashboard"
              className="flex items-center gap-2.5 text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg shrink-0"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
                <FileText className="h-4 w-4" />
              </span>
              <span className="font-display text-lg font-bold tracking-tight">
                Brief<span className="text-indigo-600">Ready</span>
              </span>
            </Link>

            {/* Breadcrumbs on sm+ */}
            <div className="hidden items-center gap-1.5 border-l border-slate-200 pl-3 text-xs text-slate-500 md:flex">
              {pageMeta.parent && (
                <>
                  <Link
                    to={pageMeta.parent.to}
                    className="font-medium text-slate-500 hover:text-indigo-600"
                  >
                    {pageMeta.parent.label}
                  </Link>
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                </>
              )}
              <span className="font-semibold text-slate-800">
                {pageMeta.title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span
              title={health?.modeLabel ?? "Checking analysis engine mode..."}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
                isLive
                  ? "border-teal-200 bg-teal-50 text-teal-800"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {isLive ? "LIVE AI MODE" : "DEMO MODE"}
              </span>
              <span className="sm:hidden">{isLive ? "LIVE" : "DEMO"}</span>
            </span>

            {user && (
              <Link
                to="/profile"
                className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/50 sm:inline-flex"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">
                  {user.name.charAt(0).toUpperCase()}
                </span>
                {user.name}
              </Link>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:block">
          {renderSidebarContent()}
        </aside>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-50 flex w-72 max-w-[82vw] flex-col bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <span className="font-display text-base font-bold text-slate-900">
                  Brief<span className="text-indigo-600">Ready</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation drawer"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                <nav
                  aria-label="Mobile navigation"
                  className="flex h-full flex-col justify-between p-4"
                >
                  <div className="space-y-1">
                    {PRIMARY_NAV.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          className={navLinkClass}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          {item.label}
                        </NavLink>
                      );
                    })}
                  </div>
                  <div className="mt-6 space-y-1 border-t border-slate-200 pt-4">
                    {ACCOUNT_NAV.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          className={navLinkClass}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          <Icon className="h-4 w-4 shrink-0" />
                          {item.label}
                        </NavLink>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        handleLogout();
                      }}
                      className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4 shrink-0" />
                      Logout
                    </button>
                  </div>
                </nav>
              </div>
            </aside>
          </div>
        )}

        {/* Main Content */}
        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
