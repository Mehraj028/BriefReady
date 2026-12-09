import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createApp } from "./app.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load backend/.env first, then fallback to root .env without overriding already-set variables
dotenv.config({ path: path.resolve(__dirname, "../.env") });
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const port = Number(process.env.PORT ?? 3001);
const app = createApp();

app.listen(port, () => {
  const hasKey = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY.trim() !== "" &&
      process.env.GEMINI_API_KEY.trim() !== "your_gemini_api_key_here"
  );
  const isProd = process.env.NODE_ENV === "production";
  const hasJwtSecret = Boolean(
    process.env.JWT_SECRET &&
      process.env.JWT_SECRET.trim() !== "" &&
      !process.env.JWT_SECRET.includes("replace_with")
  );
  if (isProd && !hasJwtSecret) {
    console.warn(
      "[BriefReady] WARNING: JWT_SECRET is not set for production. Configure a strong random JWT_SECRET environment variable."
    );
  }
  console.log(`BriefReady backend listening on http://localhost:${port}`);
  if (!hasKey) {
    console.warn(
      "[BriefReady] GEMINI_API_KEY is not configured. Automatic Demo Mode is active until a live API key is configured."
    );
  }
});
