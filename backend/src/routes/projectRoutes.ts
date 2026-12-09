import crypto from "node:crypto";
import { Router, type Response } from "express";
import { z } from "zod";
import { db, type ChecklistItem } from "../db/store.js";
import {
  requireAuth,
  type AuthenticatedRequest,
} from "../middleware/auth.js";
import type { BriefAnalyzerService } from "../services/briefAnalyzer.js";
import type { BriefAnalysisResponse } from "../types/brief.js";
import {
  MAX_REQUEST_LENGTH,
  MIN_REQUEST_LENGTH,
} from "../validators/briefValidator.js";

const ChecklistItemSchema = z.object({
  id: z.string().min(1),
  text: z.string().trim().min(1).max(300),
  completed: z.boolean(),
});

const CreateProjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Project name must be at least 2 characters.")
    .max(120),
  requestText: z
    .string()
    .transform((v) => v.trim())
    .refine((v) => v.length >= MIN_REQUEST_LENGTH, {
      message: `Please enter at least ${MIN_REQUEST_LENGTH} characters describing the project request.`,
    })
    .refine((v) => v.length <= MAX_REQUEST_LENGTH, {
      message: `Project request must be ${MAX_REQUEST_LENGTH.toLocaleString()} characters or fewer.`,
    }),
});

const UpdateProjectSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  status: z.enum(["needs_clarification", "in_progress", "ready"]).optional(),
  brief: z.record(z.unknown()).optional(),
  checklist: z.array(ChecklistItemSchema).optional(),
  questions: z.array(z.record(z.unknown())).optional(),
});

export function buildInitialBriefFromAnalysis(analysis: BriefAnalysisResponse) {
  return {
    projectTitle: analysis.projectTitle,
    overview: analysis.overview,
    projectObjective: analysis.briefSections.confirmedObjectives.map(
      (i) => i.text
    ),
    targetAudience: analysis.briefSections.targetAudience || "To be confirmed",
    confirmedScope: analysis.confirmedRequirements.map((r) => r.requirement),
    requiredFeatures: analysis.briefSections.confirmedFeatures.map(
      (i) => i.text
    ),
    confirmedObjectives: analysis.briefSections.confirmedObjectives.map(
      (i) => i.text
    ),
    confirmedDeliverables: analysis.deliverables,
    confirmedFeatures: analysis.briefSections.confirmedFeatures.map(
      (i) => i.text
    ),
    technicalRequirements:
      analysis.briefSections.technicalRequirements?.map((i) => i.text) ?? [],
    designRequirements:
      analysis.briefSections.designRequirements?.map((i) => i.text) ?? [],
    constraints: analysis.briefSections.constraints.map((i) => i.text),
    timeline: analysis.briefSections.timeline?.text ?? "To be confirmed",
    responsibilities: analysis.briefSections.responsibilities.map(
      (i) => i.text
    ),
    explicitExclusions: analysis.confirmedExclusions.map((e) => e.item),
    unresolvedDecisions: analysis.unresolvedDecisions,
    definitionOfDone:
      analysis.briefSections.definitionOfDone || "To be confirmed",
  };
}

export function buildInitialChecklist(
  deliverables: string[]
): ChecklistItem[] {
  return deliverables.map((text) => ({
    id: crypto.randomUUID(),
    text,
    completed: false,
  }));
}

export function createProjectRouter(analyzer: BriefAnalyzerService): Router {
  const router = Router();

  router.use(requireAuth);

  router.get("/", (req: AuthenticatedRequest, res: Response) => {
    const query =
      typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
    const statusFilter =
      typeof req.query.status === "string" ? req.query.status.trim() : "";
    let projects = db.listProjectsByUser(req.user!.id);

    if (query) {
      projects = projects.filter(
        (p) =>
          p.name.toLowerCase().includes(query) ||
          p.requestText.toLowerCase().includes(query)
      );
    }

    if (
      statusFilter === "needs_clarification" ||
      statusFilter === "in_progress" ||
      statusFilter === "ready"
    ) {
      projects = projects.filter(
        (p) => (p.status ?? "needs_clarification") === statusFilter
      );
    }

    res.json({ projects });
  });

  router.post("/", async (req: AuthenticatedRequest, res: Response) => {
    const parsed = CreateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message || "Invalid project input.",
      });
      return;
    }

    try {
      const analysis = await analyzer.analyze(
        parsed.data.requestText,
        parsed.data.name
      );
      const brief = buildInitialBriefFromAnalysis(analysis);
      const checklist = buildInitialChecklist(analysis.deliverables);
      const derivedStatus =
        analysis.missingInformation.length === 0 &&
        analysis.needsClarification.length === 0 &&
        analysis.conflicts.length === 0
          ? "ready"
          : "needs_clarification";

      const project = db.createProject({
        userId: req.user!.id,
        name: parsed.data.name,
        requestText: parsed.data.requestText,
        mode: analysis.mode,
        status: derivedStatus,
        analysis,
        brief,
        checklist,
        questions: analysis.clientQuestions,
      });

      res.status(201).json({ project });
    } catch {
      res.status(500).json({
        error: "ANALYSIS_FAILED",
        message: "Could not analyze and save project. Please try again.",
      });
    }
  });

  router.get("/:id", (req: AuthenticatedRequest, res: Response) => {
    const project = db.findProjectById(String(req.params.id), req.user!.id);
    if (!project) {
      res.status(404).json({
        error: "PROJECT_NOT_FOUND",
        message: "Project not found.",
      });
      return;
    }
    res.json({ project });
  });

  router.put("/:id", (req: AuthenticatedRequest, res: Response) => {
    const parsed = UpdateProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        message: parsed.error.issues[0]?.message || "Invalid project updates.",
      });
      return;
    }

    const updated = db.updateProject(
      String(req.params.id),
      req.user!.id,
      parsed.data
    );
    if (!updated) {
      res.status(404).json({
        error: "PROJECT_NOT_FOUND",
        message: "Project not found.",
      });
      return;
    }

    res.json({ project: updated });
  });

  router.delete("/:id", (req: AuthenticatedRequest, res: Response) => {
    const deleted = db.deleteProject(String(req.params.id), req.user!.id);
    if (!deleted) {
      res.status(404).json({
        error: "PROJECT_NOT_FOUND",
        message: "Project not found.",
      });
      return;
    }
    res.json({ message: "Project deleted successfully." });
  });

  return router;
}
