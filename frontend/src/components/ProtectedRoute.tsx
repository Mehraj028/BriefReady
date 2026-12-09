import { Loader2 } from "lucide-react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import type { ReactNode } from "react";

export function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, isAuthLoading, justLoggedOut } = useAuth();
  const location = useLocation();

  if (isAuthLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-navy-700" />
          Restoring your session...
        </div>
      </div>
    );
  }

  if (!user) {
    let manualLogout = justLoggedOut;
    try {
      if (sessionStorage.getItem("briefready_manual_logout") === "1") {
        manualLogout = true;
      }
    } catch {}
    return (
      <Navigate
        to="/login"
        state={manualLogout ? null : { from: location.pathname }}
        replace
      />
    );
  }

  return <>{children}</>;
}
