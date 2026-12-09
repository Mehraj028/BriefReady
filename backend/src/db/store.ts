import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  completed: boolean;
}

export type ProjectStatus = "needs_clarification" | "in_progress" | "ready";

export interface ProjectRecord {
  id: string;
  userId: string;
  name: string;
  requestText: string;
  mode: "live" | "demo";
  status?: ProjectStatus;
  analysis: unknown;
  brief: unknown;
  checklist: ChecklistItem[];
  questions: unknown[];
  createdAt: string;
  updatedAt: string;
}

interface DatabaseSchema {
  users: UserRecord[];
  projects: ProjectRecord[];
}

function resolveDbFile(): string {
  if (process.env.DATABASE_PATH?.trim()) {
    return path.resolve(process.env.DATABASE_PATH.trim());
  }
  const dir = process.env.DATA_DIR?.trim()
    ? path.resolve(process.env.DATA_DIR.trim())
    : path.resolve(process.cwd(), "data");
  return path.join(dir, "briefready-db.json");
}

function ensureDbFile(): string {
  const dbFile = resolveDbFile();
  const dbDir = path.dirname(dbFile);
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  if (!fs.existsSync(dbFile)) {
    const initial: DatabaseSchema = { users: [], projects: [] };
    fs.writeFileSync(dbFile, JSON.stringify(initial, null, 2), "utf8");
  }
  return dbFile;
}

function readDb(): DatabaseSchema {
  const dbFile = ensureDbFile();
  try {
    const raw = fs.readFileSync(dbFile, "utf8");
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
    };
  } catch {
    return { users: [], projects: [] };
  }
}

function writeDb(data: DatabaseSchema): void {
  const dbFile = ensureDbFile();
  const tempFile = `${dbFile}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tempFile, dbFile);
}

export const db = {
  findUserByEmail(email: string): UserRecord | undefined {
    const normalized = email.trim().toLowerCase();
    return readDb().users.find((u) => u.email.toLowerCase() === normalized);
  },

  findUserById(id: string): UserRecord | undefined {
    return readDb().users.find((u) => u.id === id);
  },

  createUser(input: {
    name: string;
    email: string;
    role?: string;
    passwordHash: string;
  }): UserRecord {
    const data = readDb();
    const now = new Date().toISOString();
    const user: UserRecord = {
      id: crypto.randomUUID(),
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      role: input.role?.trim() || "Freelancer",
      passwordHash: input.passwordHash,
      createdAt: now,
      updatedAt: now,
    };
    data.users.push(user);
    writeDb(data);
    return user;
  },

  updateUser(
    id: string,
    updates: Partial<Pick<UserRecord, "name" | "email" | "role" | "passwordHash">>
  ): UserRecord | undefined {
    const data = readDb();
    const idx = data.users.findIndex((u) => u.id === id);
    if (idx === -1) return undefined;
    const current = data.users[idx];
    const updated: UserRecord = {
      ...current,
      ...updates,
      email: updates.email ? updates.email.trim().toLowerCase() : current.email,
      name: updates.name ? updates.name.trim() : current.name,
      role: updates.role ? updates.role.trim() : current.role,
      updatedAt: new Date().toISOString(),
    };
    data.users[idx] = updated;
    writeDb(data);
    return updated;
  },

  listProjectsByUser(userId: string): ProjectRecord[] {
    return readDb()
      .projects.filter((p) => p.userId === userId)
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  },

  findProjectById(id: string, userId: string): ProjectRecord | undefined {
    return readDb().projects.find((p) => p.id === id && p.userId === userId);
  },

  createProject(
    input: Omit<ProjectRecord, "id" | "createdAt" | "updatedAt">
  ): ProjectRecord {
    const data = readDb();
    const now = new Date().toISOString();
    const project: ProjectRecord = {
      ...input,
      id: crypto.randomUUID(),
      createdAt: now,
      updatedAt: now,
    };
    data.projects.push(project);
    writeDb(data);
    return project;
  },

  updateProject(
    id: string,
    userId: string,
    updates: Partial<
      Pick<
        ProjectRecord,
        "name" | "status" | "brief" | "checklist" | "questions" | "analysis" | "mode"
      >
    >
  ): ProjectRecord | undefined {
    const data = readDb();
    const idx = data.projects.findIndex(
      (p) => p.id === id && p.userId === userId
    );
    if (idx === -1) return undefined;
    const updated: ProjectRecord = {
      ...data.projects[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    data.projects[idx] = updated;
    writeDb(data);
    return updated;
  },

  deleteProject(id: string, userId: string): boolean {
    const data = readDb();
    const before = data.projects.length;
    data.projects = data.projects.filter(
      (p) => !(p.id === id && p.userId === userId)
    );
    if (data.projects.length === before) return false;
    writeDb(data);
    return true;
  },
};
