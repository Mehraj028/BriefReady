import { Router, type Request, type Response } from "express";
import { AIProviderError } from "../services/aiProvider.js";
import type { BriefAnalyzerService } from "../services/briefAnalyzer.js";
import {
  AnalyzeRequestSchema,
  DEMO_MODE_LABEL,
  LIVE_MODE_LABEL,
} from "../validators/briefValidator.js";

export function createBriefRouter(analyzer: BriefAnalyzerService): Router {
  const router = Router();

  router.get("/health", (_req: Request, res: Response) => {
    const aiConfigured = analyzer.isConfigured();
    res.json({
      status: "ok",
      aiConfigured,
      mode: aiConfigured ? "live" : "demo",
      modeLabel: aiConfigured ? LIVE_MODE_LABEL : DEMO_MODE_LABEL,
      provider: analyzer.getProviderName(),
    });
  });

  router.post("/brief/analyze", async (req: Request, res: Response) => {
    const parsedInput = AnalyzeRequestSchema.safeParse(req.body);
    if (!parsedInput.success) {
      const firstIssue = parsedInput.error.issues[0];
      res.status(400).json({
        error: "VALIDATION_ERROR",
        message: firstIssue?.message ?? "Invalid project request input.",
      });
      return;
    }

    try {
      const result = await analyzer.analyze(
        parsedInput.data.requestText,
        parsedInput.data.projectName
      );
      res.json(result);
    } catch (err) {
      if (err instanceof AIProviderError) {
        res.status(err.statusCode).json({
          error: err.code,
          message: err.message,
        });
        return;
      }

      res.status(500).json({
        error: "INTERNAL_ERROR",
        message: "An unexpected error occurred while analyzing your request.",
      });
    }
  });

  return router;
}
