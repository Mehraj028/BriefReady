export class AINotConfiguredError extends Error {
  public readonly code = "AI_NOT_CONFIGURED";
  constructor(message = "Gemini API key is not configured on the server.") {
    super(message);
    this.name = "AINotConfiguredError";
  }
}

export class AIProviderError extends Error {
  public readonly code: string;
  public readonly statusCode: number;

  constructor(
    message: string,
    code = "AI_PROVIDER_ERROR",
    statusCode = 502
  ) {
    super(message);
    this.name = "AIProviderError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

export interface AIGenerationInput {
  systemInstruction: string;
  userPrompt: string;
}

export interface AIProvider {
  readonly name: string;
  isConfigured(): boolean;
  generateStructuredBrief(input: AIGenerationInput): Promise<unknown>;
}
