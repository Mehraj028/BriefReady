import { GoogleGenAI, Type, type Schema } from "@google/genai";
import {
  AINotConfiguredError,
  AIProviderError,
  type AIGenerationInput,
  type AIProvider,
} from "./aiProvider.js";

const BRIEF_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    projectTitle: {
      type: Type.STRING,
      description: "Short, factual project title based only on the request.",
    },
    overview: {
      type: Type.STRING,
      description:
        "1-2 neutral sentences summarizing only what the client explicitly requested, noting if key details are missing.",
    },
    confirmedRequirements: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          requirement: { type: Type.STRING },
          evidence: {
            type: Type.STRING,
            description: "Exact verbatim substring from the original request.",
          },
          explanation: { type: Type.STRING },
          category: { type: Type.STRING },
        },
        required: ["requirement", "evidence"],
      },
    },
    needsClarification: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          item: { type: Type.STRING },
          evidence: {
            type: Type.STRING,
            description: "Exact verbatim substring from the original request.",
          },
          reason: { type: Type.STRING },
        },
        required: ["item", "evidence", "reason"],
      },
    },
    missingInformation: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          item: { type: Type.STRING },
          reason: { type: Type.STRING },
          priority: {
            type: Type.STRING,
            enum: ["high", "medium", "low"],
          },
        },
        required: ["item", "reason", "priority"],
      },
    },
    conflicts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING },
          statementA: { type: Type.STRING },
          statementB: { type: Type.STRING },
          explanation: { type: Type.STRING },
        },
        required: ["topic", "statementA", "statementB", "explanation"],
      },
    },
    confirmedExclusions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          item: { type: Type.STRING },
          evidence: { type: Type.STRING },
          reason: { type: Type.STRING },
        },
        required: ["item", "evidence", "reason"],
      },
    },
    vagueTerms: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          term: { type: Type.STRING },
          evidence: { type: Type.STRING },
          explanation: { type: Type.STRING },
          suggestedQuestion: { type: Type.STRING },
        },
        required: ["term", "evidence", "explanation", "suggestedQuestion"],
      },
    },
    clientQuestions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          question: { type: Type.STRING },
          priority: {
            type: Type.STRING,
            enum: ["high", "medium", "low"],
          },
          whyItMatters: { type: Type.STRING },
          relatedTo: { type: Type.STRING },
        },
        required: ["question", "priority"],
      },
    },
    deliverables: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Only deliverables explicitly stated in the original request.",
    },
    unresolvedDecisions: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
    briefSections: {
      type: Type.OBJECT,
      properties: {
        confirmedObjectives: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              evidence: { type: Type.STRING },
            },
            required: ["text", "evidence"],
          },
        },
        confirmedFeatures: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              evidence: { type: Type.STRING },
            },
            required: ["text", "evidence"],
          },
        },
        constraints: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              evidence: { type: Type.STRING },
            },
            required: ["text", "evidence"],
          },
        },
        timeline: {
          type: Type.OBJECT,
          nullable: true,
          properties: {
            text: { type: Type.STRING },
            evidence: { type: Type.STRING },
          },
          required: ["text", "evidence"],
        },
        responsibilities: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              evidence: { type: Type.STRING },
            },
            required: ["text", "evidence"],
          },
        },
        targetAudience: { type: Type.STRING },
        technicalRequirements: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              evidence: { type: Type.STRING },
            },
            required: ["text", "evidence"],
          },
        },
        designRequirements: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              evidence: { type: Type.STRING },
            },
            required: ["text", "evidence"],
          },
        },
        definitionOfDone: {
          type: Type.STRING,
          description:
            'Must be "To be confirmed" unless explicit acceptance/completion criteria were given.',
        },
      },
      required: [
        "confirmedObjectives",
        "confirmedFeatures",
        "constraints",
        "timeline",
        "responsibilities",
        "definitionOfDone",
      ],
    },
  },
  required: [
    "projectTitle",
    "overview",
    "confirmedRequirements",
    "needsClarification",
    "missingInformation",
    "conflicts",
    "confirmedExclusions",
    "vagueTerms",
    "clientQuestions",
    "deliverables",
    "unresolvedDecisions",
    "briefSections",
  ],
};

function isPlaceholderKey(key: string): boolean {
  const normalized = key.trim().toLowerCase();
  return (
    !normalized ||
    normalized === "your_gemini_api_key_here" ||
    normalized.startsWith("replace_") ||
    normalized.includes("placeholder")
  );
}

export class GeminiAIProvider implements AIProvider {
  public readonly name = "gemini";

  private getApiKey(): string | null {
    const key = process.env.GEMINI_API_KEY?.trim() ?? "";
    if (!key || isPlaceholderKey(key)) {
      return null;
    }
    return key;
  }

  public isConfigured(): boolean {
    return this.getApiKey() !== null;
  }

  public async generateStructuredBrief(
    input: AIGenerationInput
  ): Promise<unknown> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      throw new AINotConfiguredError(
        "Gemini API key is missing. Add GEMINI_API_KEY to your server environment to analyze requests."
      );
    }

    const model = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
    const client = new GoogleGenAI({ apiKey });

    try {
      const response = await client.models.generateContent({
        model,
        contents: input.userPrompt,
        config: {
          systemInstruction: input.systemInstruction,
          responseMimeType: "application/json",
          responseSchema: BRIEF_RESPONSE_SCHEMA,
          temperature: 0.1,
        },
      });

      const rawText = response.text;
      if (!rawText || !rawText.trim()) {
        throw new AIProviderError(
          "The AI model returned an empty response. Please try again.",
          "AI_EMPTY_RESPONSE",
          502
        );
      }

      try {
        return JSON.parse(rawText);
      } catch {
        throw new AIProviderError(
          "The AI response was not valid JSON. Please retry.",
          "AI_INVALID_JSON",
          502
        );
      }
    } catch (err) {
      if (
        err instanceof AINotConfiguredError ||
        err instanceof AIProviderError
      ) {
        throw err;
      }

      const message =
        err instanceof Error ? err.message : "Unknown Gemini API error";
      const lower = message.toLowerCase();

      if (
        lower.includes("api key") ||
        lower.includes("api_key_invalid") ||
        lower.includes("permission_denied") ||
        lower.includes("401") ||
        lower.includes("403")
      ) {
        throw new AIProviderError(
          "Gemini rejected the configured API key. Verify GEMINI_API_KEY on the server.",
          "AI_AUTH_ERROR",
          502
        );
      }

      if (
        lower.includes("429") ||
        lower.includes("quota") ||
        lower.includes("rate")
      ) {
        throw new AIProviderError(
          "Gemini API rate limit or quota reached. Please wait a moment and retry.",
          "AI_RATE_LIMIT",
          429
        );
      }

      throw new AIProviderError(
        `Unable to analyze request with Gemini: ${message}`,
        "AI_PROVIDER_ERROR",
        502
      );
    }
  }
}
