import { useState, type FormEvent } from "react";
import { Loader2, Save, User } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { ApiRequestError, updateUserProfile } from "../services/api";

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [role, setRole] = useState(user?.role ?? "Freelancer");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setError(null);
    setIsSaving(true);
    try {
      const res = await updateUserProfile({
        name: name.trim(),
        email: email.trim(),
        role,
      });
      setUser(res.user);
      setMessage("Profile updated successfully.");
    } catch (err) {
      setError(
        err instanceof ApiRequestError || err instanceof Error
          ? err.message
          : "Failed to update profile."
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-50 text-navy-800">
            <User className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-navy-900">User Profile</h1>
            <p className="text-xs text-slate-500">
              Account created{" "}
              {user ? new Date(user.createdAt).toLocaleDateString() : ""}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="profile-name"
              className="block text-sm font-medium text-slate-700"
            >
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-navy-700 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-email"
              className="block text-sm font-medium text-slate-700"
            >
              Email Address
            </label>
            <input
              id="profile-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-navy-700 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-role"
              className="block text-sm font-medium text-slate-700"
            >
              Role
            </label>
            <select
              id="profile-role"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-navy-700 focus:outline-none"
            >
              <option value="Freelancer">Freelancer</option>
              <option value="Project Manager">Project Manager</option>
              <option value="Small Business Owner">Small Business Owner</option>
              <option value="Student">Student</option>
              <option value="Developer">Developer</option>
            </select>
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
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Profile
          </button>
        </form>
      </div>
    </div>
  );
}
