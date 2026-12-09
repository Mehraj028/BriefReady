import type { BriefAnalysisResponse } from "../types/brief.js";
import {
  validateAndSanitizeBrief,
  type ValidatedBriefResult,
} from "../validators/briefValidator.js";
import {
  AINotConfiguredError,
  AIProviderError,
  type AIProvider,
} from "./aiProvider.js";
import { analyzeInDemoMode } from "./demoAnalyzer.js";

const SYSTEM_INSTRUCTION = `You are BriefReady, a careful project requirements analyst helping freelancers, small businesses, and non-technical clients turn vague requests into clear, accurate project briefs.

STRICT CLASSIFICATION RULES (NEVER VIOLATE THESE):
1. CONFIRMED (confirmedRequirements & confirmed briefSections):
   - Include ONLY facts explicitly stated in the client's original request.
   - Every item MUST include an exact, verbatim "evidence" substring copied directly from the client's text.
   - NEVER assume, expand, or invent details.

2. NEEDS CLARIFICATION & VAGUE LANGUAGE (needsClarification & vagueTerms):
   - Include aspects mentioned in the request that are vague, ambiguous, subjective, or incomplete (for example: "modern", "simple", "user-friendly", "professional", "attractive", "fast", "ASAP", "quickly", "easy to use", "fully functional", "online ordering", "haven't decided which payment methods to use").
   - Every item MUST include an exact, verbatim "evidence" substring copied directly from the client's text, and a plain-English "reason" or "explanation".
   - If the client says "modern website", do NOT define what "modern" means.
   - If the client says "quickly" or "ASAP", do NOT invent a deadline or number of weeks.

3. CONFLICTS & CONTRADICTIONS (conflicts):
   - Flag contradictory statements in the request (such as conflicting deadlines, conflicting page counts for the same deliverable, or requesting a feature while also excluding it).
   - Provide BOTH verbatim phrases ("statementA" and "statementB") and an "explanation". Never silently pick one.

4. EXPLICIT EXCLUSIONS (confirmedExclusions):
   - Identify items the client explicitly excludes (e.g., "no online payment", "without blog", "not required").
   - Do NOT treat explicitly excluded items as missing features or deliverables.

5. MISSING INFORMATION (missingInformation):
   - Include important project details NOT mentioned at all (and NOT explicitly excluded), such as budget, exact deadline, target audience, page/feature scope, payment methods, content responsibilities, hosting/domain, or definition of done.
   - Explain clearly why each missing detail matters, and assign priority ("high", "medium", or "low").
   - NEVER present missing items as confirmed facts.

6. NEVER INVENT:
   - Deadlines or dates (if only "quickly" or nothing is said, briefSections.timeline MUST be null).
   - Budgets or pricing.
   - Number of pages not explicitly listed.
   - Features, integrations, or payment methods not explicitly mentioned.
   - Client or developer responsibilities not explicitly mentioned.
   - Technical stack requirements not explicitly mentioned.

7. CLIENT QUESTIONS (clientQuestions):
   - Write 5-7 short, polite, jargon-free questions that a non-technical client can easily answer.
   - Every question must directly resolve an item in needsClarification, conflicts, or missingInformation, and include "whyItMatters" and "relatedTo".

8. FINAL BRIEF FIELDS:
   - overview: 1-2 factual sentences summarizing only what was explicitly stated, noting if key scope/timeline details are still missing.
   - deliverables: ONLY deliverables explicitly stated in the request (never include excluded items).
   - unresolvedDecisions: Open scope choices, conflicts, or explicitly undecided items.
   - briefSections.definitionOfDone: Set to "To be confirmed" unless explicit acceptance or completion criteria were stated in the request.`;

export function buildUserPrompt(requestText: string): string {
  return `Analyze the following client project request strictly according to the classification rules. Remember: every "evidence", "statementA", and "statementB" string MUST be an exact verbatim substring copied from inside the triple quotes below.

Client Request:
"""
${requestText}
"""`;
}

export class BriefAnalyzerService {
  constructor(private readonly provider: AIProvider) {}

  public getProviderName(): string {
    return this.provider.name;
  }

  public isConfigured(): boolean {
    return this.provider.isConfigured();
  }

  public async analyze(
    requestText: string,
    projectName?: string
  ): Promise<BriefAnalysisResponse> {
    if (!this.provider.isConfigured()) {
      const demoResult = analyzeInDemoMode(requestText, projectName);
      return {
        ...demoResult,
        fallbackReason:
          "GEMINI_API_KEY is not configured on the server; using automatic Demo Mode.",
      };
    }

    const userPrompt = buildUserPrompt(requestText);
    let rawResult: unknown;
    try {
      rawResult = await this.provider.generateStructuredBrief({
        systemInstruction: SYSTEM_INSTRUCTION,
        userPrompt,
      });
    } catch (err) {
      if (
        err instanceof AINotConfiguredError ||
        err instanceof AIProviderError
      ) {
        const demoResult = analyzeInDemoMode(requestText, projectName);
        return {
          ...demoResult,
          fallbackReason: `Live AI unavailable (${err.message}); automatically switched to Demo Mode.`,
        };
      }
      throw err;
    }

    let validated: ValidatedBriefResult;
    try {
      validated = validateAndSanitizeBrief(rawResult, requestText, "live");
    } catch {
      const demoResult = analyzeInDemoMode(requestText, projectName);
      return {
        ...demoResult,
        fallbackReason:
          "Live AI response did not match required brief schema; automatically switched to Demo Mode.",
      };
    }

    // If any evidence quotes failed verbatim verification, run one targeted repair pass
    if (validated.rejectedEvidenceCount > 0) {
      try {
        const repairPrompt = `${userPrompt}

IMPORTANT CORRECTION:
In your previous response, ${validated.rejectedEvidenceCount} evidence quote(s) did not match the exact wording of the Client Request.
Re-generate the JSON response using ONLY exact verbatim substrings copied character-for-character from the Client Request above, and remove any claim that lacks verbatim evidence.`;

        const repairedRaw = await this.provider.generateStructuredBrief({
          systemInstruction: SYSTEM_INSTRUCTION,
          userPrompt: repairPrompt,
        });

        const revalidated = validateAndSanitizeBrief(
          repairedRaw,
          requestText,
          "live"
        );
        if (revalidated.rejectedEvidenceCount <= validated.rejectedEvidenceCount) {
          validated = revalidated;
        }
      } catch {
        // Keep the already-sanitized deterministic result from the first pass
      }
    }

    if (projectName && projectName.trim()) {
      validated.analysis.projectTitle = projectName.trim();
    }

    return validated.analysis;
  }
}
