import { useState, type FormEvent } from "react";
import { KeyRound, Loader2, LogOut, ShieldCheck, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { ApiRequestError, changeUserPassword } from "../services/api";

export function SettingsPage() {
  const { health, logout } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handlePasswordChange = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);

    if (newPassword.length < 6) {
      setError("New password must be at least 6 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New passwords do not match.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await changeUserPassword({ currentPassword, newPassword });
      setMessage(res.message);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setError(
        err instanceof ApiRequestError || err instanceof Error
          ? err.message
          : "Unable to change password."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-2xl font-bold text-navy-900">Settings</h1>

      {/* AI Mode & Privacy */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-skyaccent-600" />
          <h2 className="text-base font-bold text-navy-900">
            Application Mode &amp; Privacy
          </h2>
        </div>
        <p className="mt-2 text-sm text-slate-700">
          Current Analysis Mode:{" "}
          <strong>{health?.modeLabel ?? "Checking..."}</strong>
        </p>
        <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy-700" />
          <p>
            In <strong>Live AI Mode</strong>, submitted project requests are
            sent from the backend to the configured external Gemini API for
            analysis. In <strong>Demo Mode</strong>, requests are analyzed
            deterministically on your local server without calling external AI
            providers. Saved projects are stored locally in the server&apos;s
            persistent database and scoped to your account.
          </p>
        </div>
      </section>

      {/* Change Password */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <KeyRound className="h-5 w-5 text-navy-700" />
          <h2 className="text-base font-bold text-navy-900">Change Password</h2>
        </div>

        <form onSubmit={handlePasswordChange} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="curr-pass"
              className="block text-sm font-medium text-slate-700"
            >
              Current Password
            </label>
            <input
              id="curr-pass"
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="new-pass"
              className="block text-sm font-medium text-slate-700"
            >
              New Password
            </label>
            <input
              id="new-pass"
              type="password"
              required
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label
              htmlFor="conf-pass"
              className="block text-sm font-medium text-slate-700"
            >
              Confirm New Password
            </label>
            <input
              id="conf-pass"
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>

          {message && (
            <div
              role="status"
              className="rounded-xl border border-teal-200 bg-teal-50 px-3.5 py-2.5 text-sm text-teal-800"
            >
              {message}
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <button type="submit" disabled={isSaving} className="btn-primary">
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            Update Password
          </button>
        </form>
      </section>

      {/* Session */}
      <section className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div>
          <h2 className="text-base font-bold text-navy-900">Session</h2>
          <p className="text-xs text-slate-500">
            Sign out of your BriefReady session on this browser.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            logout();
            navigate("/login", { replace: true, state: null });
          }}
          className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </section>
    </div>
  );
}
