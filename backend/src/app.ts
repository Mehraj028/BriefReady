import cors from "cors";
import express, {
  type Express,
  type NextFunction,
  type Request,
  type Response,
} from "express";
import { createRateLimiter } from "./middleware/rateLimit.js";
import authRoutes from "./routes/authRoutes.js";
import { createBriefRouter } from "./routes/briefRoutes.js";
import { createProjectRouter } from "./routes/projectRoutes.js";
import type { AIProvider } from "./services/aiProvider.js";
import { BriefAnalyzerService } from "./services/briefAnalyzer.js";
import { GeminiAIProvider } from "./services/geminiProvider.js";

function getProviderFromEnv(): AIProvider {
  const providerName = (process.env.AI_PROVIDER ?? "gemini").toLowerCase();
  switch (providerName) {
    case "gemini":
    default:
      return new GeminiAIProvider();
  }
}

function parseCorsOrigins(raw: string | undefined): string[] {
  const value = raw?.trim() || "http://localhost:5173";
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export function createApp(customProvider?: AIProvider): Express {
  const app = express();
  app.set("trust proxy", 1);

  const allowedOrigins = parseCorsOrigins(process.env.CORS_ORIGIN);
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error("Not allowed by CORS"));
      },
    })
  );
  app.use(express.json({ limit: "512kb" }));

  const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 100,
    message: "Too many authentication attempts. Please try again shortly.",
  });
  const analyzeLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    maxRequests: 60,
    message: "Too many analysis requests. Please wait a moment and try again.",
  });

  const provider = customProvider ?? getProviderFromEnv();
  const analyzer = new BriefAnalyzerService(provider);

  app.use("/api/auth", authLimiter, authRoutes);
  app.use("/api/projects", createProjectRouter(analyzer));
  app.use("/api/brief/analyze", analyzeLimiter);
  app.use("/api", createBriefRouter(analyzer));

  // Safe error handler that never exposes stack traces
  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      if (err instanceof Error && err.message === "Not allowed by CORS") {
        res.status(403).json({
          error: "CORS_FORBIDDEN",
          message: "Origin not permitted.",
        });
        return;
      }
      res.status(500).json({
        error: "INTERNAL_ERROR",
        message: "An unexpected server error occurred.",
      });
    }
  );

  return app;
}
