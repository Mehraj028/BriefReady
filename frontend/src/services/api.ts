import type {
  ApiErrorPayload,
  AuthResponse,
  BriefAnalysisResponse,
  ChecklistItem,
  ClientQuestion,
  EditableBrief,
  HealthStatus,
  ProjectRecord,
  ProjectStatus,
  UserProfile,
} from "../types/brief";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";
const TOKEN_STORAGE_KEY = "briefready_token";

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments
  }
}

export class ApiRequestError extends Error {
  public readonly code: string;
  public readonly status: number;
  public readonly setupInstructions?: string[];

  constructor(payload: ApiErrorPayload, status: number) {
    super(payload.message);
    this.name = "ApiRequestError";
    this.code = payload.error;
    this.status = status;
    this.setupInstructions = payload.setupInstructions;
  }
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiRequestError(
      {
        error: "NETWORK_ERROR",
        message:
          "Could not connect to the BriefReady backend server. Make sure the backend is running.",
      },
      0
    );
  }

  const data = (await response.json().catch(() => null)) as
    | (T & Partial<ApiErrorPayload>)
    | ApiErrorPayload
    | null;

  if (!response.ok) {
    const errorCode =
      data && "error" in data && typeof data.error === "string"
        ? data.error
        : "REQUEST_FAILED";
    if (
      response.status === 401 &&
      token &&
      (errorCode === "UNAUTHORIZED" ||
        errorCode === "INVALID_SESSION" ||
        errorCode === "USER_NOT_FOUND")
    ) {
      setStoredToken(null);
    }
    const errorPayload: ApiErrorPayload =
      data && "error" in data && "message" in data && data.error && data.message
        ? {
            error: data.error,
            message: data.message,
            setupInstructions: data.setupInstructions,
          }
        : {
            error: errorCode,
            message: `Server returned status ${response.status}. Please try again.`,
          };
    throw new ApiRequestError(errorPayload, response.status);
  }

  if (!data) {
    throw new ApiRequestError(
      {
        error: "EMPTY_RESPONSE",
        message: "Received an empty response from the server.",
      },
      response.status
    );
  }

  return data as T;
}

export async function checkBackendHealth(): Promise<HealthStatus> {
  return apiFetch<HealthStatus>("/api/health");
}

export async function analyzeProjectRequest(
  requestText: string,
  projectName?: string
): Promise<BriefAnalysisResponse> {
  return apiFetch<BriefAnalysisResponse>("/api/brief/analyze", {
    method: "POST",
    body: JSON.stringify({ requestText, projectName }),
  });
}

// Auth endpoints
export async function signupUser(input: {
  name: string;
  email: string;
  password: string;
  role?: string;
}): Promise<AuthResponse> {
  const res = await apiFetch<AuthResponse>("/api/auth/signup", {
    method: "POST",
    body: JSON.stringify(input),
  });
  setStoredToken(res.token);
  return res;
}

export async function loginUser(input: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  const res = await apiFetch<AuthResponse>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify(input),
  });
  setStoredToken(res.token);
  return res;
}

export async function fetchCurrentUser(): Promise<{ user: UserProfile }> {
  return apiFetch<{ user: UserProfile }>("/api/auth/me");
}

export async function updateUserProfile(input: {
  name: string;
  email: string;
  role: string;
}): Promise<{ user: UserProfile }> {
  return apiFetch<{ user: UserProfile }>("/api/auth/profile", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export async function changeUserPassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/api/auth/password", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

// Project endpoints
export async function listProjects(
  query?: string,
  status?: ProjectStatus | "all"
): Promise<ProjectRecord[]> {
  const params = new URLSearchParams();
  if (query?.trim()) params.set("q", query.trim());
  if (status && status !== "all") params.set("status", status);
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await apiFetch<{ projects: ProjectRecord[] }>(`/api/projects${qs}`);
  return res.projects;
}

export async function createAndAnalyzeProject(input: {
  name: string;
  requestText: string;
}): Promise<ProjectRecord> {
  const res = await apiFetch<{ project: ProjectRecord }>("/api/projects", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return res.project;
}

export async function getProjectById(id: string): Promise<ProjectRecord> {
  const res = await apiFetch<{ project: ProjectRecord }>(`/api/projects/${id}`);
  return res.project;
}

export async function updateProjectById(
  id: string,
  updates: {
    name?: string;
    status?: ProjectStatus;
    brief?: EditableBrief;
    checklist?: ChecklistItem[];
    questions?: ClientQuestion[];
  }
): Promise<ProjectRecord> {
  const res = await apiFetch<{ project: ProjectRecord }>(`/api/projects/${id}`, {
    method: "PUT",
    body: JSON.stringify(updates),
  });
  return res.project;
}

export async function deleteProjectById(id: string): Promise<void> {
  await apiFetch<{ message: string }>(`/api/projects/${id}`, {
    method: "DELETE",
  });
}
