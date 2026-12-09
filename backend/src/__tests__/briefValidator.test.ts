import assert from "node:assert/strict";
import http from "node:http";
import test from "node:test";
import { createApp } from "../app.js";
import {
  AINotConfiguredError,
  type AIGenerationInput,
  type AIProvider,
} from "../services/aiProvider.js";
import { BriefAnalyzerService } from "../services/briefAnalyzer.js";
import {
  AnalyzeRequestSchema,
  findVerbatimSlice,
  validateAndSanitizeBrief,
} from "../validators/briefValidator.js";

test("AnalyzeRequestSchema validates minimum and maximum length", () => {
  assert.equal(AnalyzeRequestSchema.safeParse({ requestText: "" }).success, false);
  assert.equal(
    AnalyzeRequestSchema.safeParse({ requestText: "   short   " }).success,
    false
  );
  const valid = AnalyzeRequestSchema.safeParse({
    requestText: "  Build a website quickly.  ",
  });
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.requestText, "Build a website quickly.");
  }
});

test("findVerbatimSlice returns exact substring and rejects invented quotes", () => {
  const original =
    "Create a portfolio website with Home, About, Projects and Contact pages. Deliver it by 20 December.";
  assert.equal(
    findVerbatimSlice(original, "Home, About, Projects and Contact pages"),
    "Home, About, Projects and Contact pages"
  );
  assert.equal(
    findVerbatimSlice(original, "deliver it by 20 december"),
    "Deliver it by 20 December"
  );
  assert.equal(findVerbatimSlice(original, "Stripe integration"), null);
});

test("validateAndSanitizeBrief strips hallucinated confirmed items and invented timelines (TEST 2)", () => {
  const original = "Build a website quickly.";
  const aiOutput = {
    projectTitle: "Website Build",
    overview: "Client requested a website built quickly.",
    confirmedRequirements: [
      { requirement: "Build a website", evidence: "Build a website" },
      { requirement: "Include 5 pages", evidence: "five pages" }, // hallucinated!
    ],
    needsClarification: [
      {
        item: "Target delivery speed",
        evidence: "quickly",
        reason: '"Quickly" does not specify an actual date or timeframe.',
      },
    ],
    missingInformation: [
      {
        item: "Website purpose and pages",
        reason: "Needed to determine scope and effort.",
        priority: "high",
      },
    ],
    clientQuestions: [
      {
        question: "What is the main goal of your website?",
        priority: "high",
      },
    ],
    deliverables: ["Website"],
    unresolvedDecisions: ["Target deadline", "Website pages and features"],
    briefSections: {
      confirmedObjectives: [],
      confirmedFeatures: [],
      constraints: [],
      timeline: {
        text: "Within 2 weeks",
        evidence: "quickly", // vague speed word must NOT become a timeline
      },
      responsibilities: [],
      definitionOfDone: "Launched after QA",
    },
  };

  const result = validateAndSanitizeBrief(aiOutput, original);
  assert.equal(result.analysis.confirmedRequirements.length, 1);
  assert.equal(
    result.analysis.confirmedRequirements[0].evidence,
    "Build a website"
  );
  assert.equal(result.analysis.briefSections.timeline, null);
  assert.equal(result.analysis.briefSections.definitionOfDone, "To be confirmed");
  assert.ok(result.rejectedEvidenceCount >= 2);
});

test("TEST 1, 3, 4 pass strict validation with grounded quotes", async () => {
  const testCases = [
    {
      name: "TEST 1 - Clothing business",
      request:
        "I need a modern website for my clothing business with product pages and online ordering.",
      mockResponse: {
        projectTitle: "Clothing Business Website",
        overview:
          "Website for a clothing business featuring product pages and online ordering.",
        confirmedRequirements: [
          {
            requirement: "Website for a clothing business",
            evidence: "website for my clothing business",
          },
          { requirement: "Product pages", evidence: "product pages" },
          { requirement: "Online ordering", evidence: "online ordering" },
        ],
        needsClarification: [
          {
            item: "Meaning of 'modern website'",
            evidence: "modern website",
            reason: "Design style and brand preferences are subjective.",
          },
        ],
        missingInformation: [
          {
            item: "Payment methods",
            reason: "Required to configure checkout.",
            priority: "high",
          },
        ],
        clientQuestions: [
          {
            question: "How would you like customers to pay for orders?",
            priority: "high",
          },
        ],
        deliverables: ["Clothing business website with product pages and online ordering"],
        unresolvedDecisions: ["Visual style ('modern')"],
        briefSections: {
          confirmedObjectives: [
            {
              text: "Launch a website for the clothing business",
              evidence: "website for my clothing business",
            },
          ],
          confirmedFeatures: [
            { text: "Product pages", evidence: "product pages" },
            { text: "Online ordering", evidence: "online ordering" },
          ],
          constraints: [],
          timeline: null,
          responsibilities: [],
          definitionOfDone: "To be confirmed",
        },
      },
    },
    {
      name: "TEST 3 - Portfolio with explicit deadline",
      request:
        "Create a portfolio website with Home, About, Projects and Contact pages. Deliver it by 20 December.",
      mockResponse: {
        projectTitle: "Portfolio Website",
        overview:
          "Portfolio website with four named pages and a target delivery date of 20 December.",
        confirmedRequirements: [
          { requirement: "Portfolio website", evidence: "portfolio website" },
          {
            requirement: "Include Home, About, Projects and Contact pages",
            evidence: "Home, About, Projects and Contact pages",
          },
          {
            requirement: "Deliver by 20 December",
            evidence: "Deliver it by 20 December",
          },
        ],
        needsClarification: [],
        missingInformation: [
          {
            item: "Content provider",
            reason: "Clarifies who supplies text and project images.",
            priority: "medium",
          },
        ],
        clientQuestions: [
          {
            question: "Will you provide the text and project photos for each page?",
            priority: "medium",
          },
        ],
        deliverables: ["Portfolio website (Home, About, Projects, Contact)"],
        unresolvedDecisions: ["Contact page functionality (form vs email link)"],
        briefSections: {
          confirmedObjectives: [
            { text: "Create a portfolio website", evidence: "Create a portfolio website" },
          ],
          confirmedFeatures: [
            {
              text: "Home, About, Projects and Contact pages",
              evidence: "Home, About, Projects and Contact pages",
            },
          ],
          constraints: [],
          timeline: {
            text: "Deliver by 20 December",
            evidence: "Deliver it by 20 December",
          },
          responsibilities: [],
          definitionOfDone: "To be confirmed",
        },
      },
    },
    {
      name: "TEST 4 - Undecided payment methods",
      request:
        "I need an online store with payment functionality, but I haven't decided which payment methods to use.",
      mockResponse: {
        projectTitle: "Online Store with Payments",
        overview:
          "Online store with payment functionality; specific payment methods are still undecided.",
        confirmedRequirements: [
          { requirement: "Online store", evidence: "online store" },
          {
            requirement: "Payment functionality",
            evidence: "payment functionality",
          },
        ],
        needsClarification: [
          {
            item: "Payment methods to support",
            evidence: "haven't decided which payment methods to use",
            reason: "Supported payment options affect checkout setup and fees.",
          },
        ],
        missingInformation: [
          {
            item: "Target launch date",
            reason: "Needed to plan schedule.",
            priority: "high",
          },
        ],
        clientQuestions: [
          {
            question:
              "Which payment options do your customers expect (for example, credit cards, PayPal, or bank transfer)?",
            priority: "high",
          },
        ],
        deliverables: ["Online store with payment functionality"],
        unresolvedDecisions: ["Which payment methods to support"],
        briefSections: {
          confirmedObjectives: [
            { text: "Build an online store", evidence: "online store" },
          ],
          confirmedFeatures: [
            { text: "Payment functionality", evidence: "payment functionality" },
          ],
          constraints: [],
          timeline: null,
          responsibilities: [],
          definitionOfDone: "To be confirmed",
        },
      },
    },
  ];

  for (const tc of testCases) {
    const provider: AIProvider = {
      name: "mock",
      isConfigured: () => true,
      generateStructuredBrief: async () => tc.mockResponse,
    };
    const service = new BriefAnalyzerService(provider);
    const analysis = await service.analyze(tc.request);
    assert.ok(analysis.confirmedRequirements.length > 0, tc.name);
    for (const req of analysis.confirmedRequirements) {
      assert.ok(tc.request.includes(req.evidence), `${tc.name} quote check`);
    }
    if (tc.name.includes("TEST 3")) {
      assert.equal(analysis.briefSections.timeline?.text, "Deliver by 20 December");
    } else {
      assert.equal(analysis.briefSections.timeline, null);
    }
  }
});

test("HTTP API automatically falls back to Demo Mode when API key is missing", async () => {
  const unconfiguredProvider: AIProvider = {
    name: "gemini",
    isConfigured: () => false,
    generateStructuredBrief: async (_input: AIGenerationInput) => {
      throw new AINotConfiguredError();
    },
  };

  const app = createApp(unconfiguredProvider);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));

  try {
    const address = server.address();
    assert.ok(address && typeof address === "object");
    const baseUrl = `http://127.0.0.1:${address.port}`;

    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as {
      aiConfigured: boolean;
      mode: string;
    };
    assert.equal(healthJson.aiConfigured, false);
    assert.equal(healthJson.mode, "demo");

    const analyzeRes = await fetch(`${baseUrl}/api/brief/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestText: "Build a website quickly." }),
    });
    assert.equal(analyzeRes.status, 200);
    const resultJson = (await analyzeRes.json()) as {
      mode: string;
      modeLabel: string;
      vagueTerms: { term: string }[];
      briefSections: { timeline: null | { text: string } };
    };
    assert.equal(resultJson.mode, "demo");
    assert.match(resultJson.modeLabel, /DEMO MODE/);
    assert.equal(resultJson.briefSections.timeline, null);
    assert.ok(resultJson.vagueTerms.length >= 1);

    const badRes = await fetch(`${baseUrl}/api/brief/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestText: "hi" }),
    });
    assert.equal(badRes.status, 400);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
