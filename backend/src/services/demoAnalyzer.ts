import type {
  BriefAnalysisResponse,
  ClarificationItem,
  ClientQuestion,
  ConfirmedRequirement,
  ConflictItem,
  EvidencedFact,
  ExclusionItem,
  MissingInformationItem,
  VagueTermItem,
} from "../types/brief.js";
import {
  findVerbatimSlice,
  validateAndSanitizeBrief,
} from "../validators/briefValidator.js";

interface VaguePattern {
  regex: RegExp;
  term: string;
  explanation: string;
  question: string;
  relatedTo: string;
  whyItMatters: string;
}

const VAGUE_PATTERNS: VaguePattern[] = [
  {
    regex: /\bmodern\b/i,
    term: "modern",
    explanation:
      'The word "modern" is subjective and does not define a specific visual style, layout, or reference.',
    question:
      "Can you share 2–3 example websites whose style matches what you mean by a modern look?",
    relatedTo: "Design direction",
    whyItMatters:
      "Helps align on visual design direction before creating mockups.",
  },
  {
    regex: /\bsimple\b/i,
    term: "simple",
    explanation:
      '"Simple" could refer to minimal visual design, fewer pages, or limited features.',
    question:
      "When you say simple, do you mean a minimal design, fewer pages, or a streamlined workflow?",
    relatedTo: "Scope & design",
    whyItMatters:
      "Clarifies whether complexity should be reduced in features or in visual layout.",
  },
  {
    regex: /\buser[- ]friendly\b/i,
    term: "user-friendly",
    explanation:
      '"User-friendly" does not specify the target audience, accessibility needs, or key user journeys.',
    question:
      "Who are your primary users, and what are the top 2–3 tasks they must be able to complete easily?",
    relatedTo: "Target audience & UX",
    whyItMatters:
      "Ensures navigation and flows are designed for the actual end users.",
  },
  {
    regex: /\beasy to use\b/i,
    term: "easy to use",
    explanation:
      '"Easy to use" is subjective without knowing who will use the product or manage its content.',
    question:
      "Who will manage updates after launch, and how comfortable are they with editing content?",
    relatedTo: "Usability & management",
    whyItMatters:
      "Determines whether an admin dashboard or CMS is required.",
  },
  {
    regex: /\bprofessional\b/i,
    term: "professional",
    explanation:
      '"Professional" varies by industry and does not define branding, tone, or layout expectations.',
    question:
      "Do you already have brand guidelines (logo, colors, fonts), or should those be created?",
    relatedTo: "Branding & design",
    whyItMatters:
      "Determines whether visual branding is part of the project scope.",
  },
  {
    regex: /\battractive\b/i,
    term: "attractive",
    explanation:
      '"Attractive" is subjective and gives no concrete visual or branding criteria.',
    question:
      "What visual style, color palette, or competitor sites appeal most to your brand?",
    relatedTo: "Design preferences",
    whyItMatters: "Prevents subjective design revisions later.",
  },
  {
    regex: /\b(quickly|quick|fast|asap|soon|urgent|urgently|rapidly)\b/i,
    term: "urgent / vague timeframe",
    explanation:
      "Speed-related words do not provide an actionable target date or launch deadline.",
    question:
      "What is your exact target launch date or hard deadline for this project?",
    relatedTo: "Project timeline",
    whyItMatters:
      "Blocks accurate project scheduling, milestone planning, and capacity checks.",
  },
  {
    regex: /\bfully functional\b/i,
    term: "fully functional",
    explanation:
      '"Fully functional" does not list the specific workflows, edge cases, or integrations needed.',
    question:
      "Which exact features and user actions must work on day one for launch?",
    relatedTo: "Core scope",
    whyItMatters: "Defines the minimum viable scope for accurate estimation.",
  },
];

function splitClauses(text: string): string[] {
  return text
    .split(/(?<=[.!?\n;])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function extractExclusionPhrases(requestText: string): ExclusionItem[] {
  const exclusions: ExclusionItem[] = [];
  const seen = new Set<string>();

  const exclusionRegexes = [
    /\b(?:no|without|exclude|excluding|skip|omit)\s+([^.,;\n]+?)(?=\s+(?:is|are|will|should|for|at|by)\b|[.,;\n]|$)/gi,
    /\b(?:do not|don't|does not|doesn't)\s+(?:need|want|require|include)\s+([^.,;\n]+)/gi,
    /\b([^.,;\n]+?)\s+(?:is|are)\s+not\s+(?:required|needed|included)\b/gi,
  ];

  for (const regex of exclusionRegexes) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(requestText)) !== null) {
      const fullPhrase = findVerbatimSlice(requestText, match[0]);
      const subject = match[1]?.trim();
      if (!fullPhrase || !subject || subject.length < 2) continue;

      const key = subject.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);

      exclusions.push({
        item: `Exclude ${subject}`,
        evidence: fullPhrase,
        reason: `Client explicitly stated that "${subject}" is not required or excluded from scope.`,
      });
    }
  }

  return exclusions;
}

function isNegatedClause(clause: string, keyword: string): boolean {
  const lower = clause.toLowerCase();
  const idx = lower.indexOf(keyword.toLowerCase());
  if (idx === -1) return false;
  const prefix = lower.slice(Math.max(0, idx - 35), idx);
  const suffix = lower.slice(idx, Math.min(lower.length, idx + keyword.length + 30));
  return (
    /\b(no|not|without|don't|do not|exclude|excluding|skip|haven't decided)\b/.test(
      prefix
    ) || /\bnot (required|needed|included)\b/.test(suffix)
  );
}

function extractExplicitDates(text: string): { label: string; evidence: string }[] {
  const results: { label: string; evidence: string }[] = [];
  const datePatterns = [
    /\b(?:(?:by|before|until|on|deadline(?:\s+is)?)\s+)?(?:\d{1,2}\s+(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)(?:\s+\d{4})?|(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s+\d{1,2}(?:st|nd|rd|th)?(?:,?\s+\d{4})?|\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4})\b/gi,
    /\b(?:within|in)\s+\d+\s+(?:days?|weeks?|months?)\b/gi,
  ];

  for (const regex of datePatterns) {
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const slice = findVerbatimSlice(text, match[0]);
      if (slice && !results.some((r) => r.evidence === slice)) {
        results.push({ label: slice, evidence: slice });
      }
    }
  }
  return results;
}

function detectConflicts(
  requestText: string,
  dates: { label: string; evidence: string }[],
  exclusions: ExclusionItem[]
): ConflictItem[] {
  const conflicts: ConflictItem[] = [];

  // 1. Conflicting deadlines
  if (dates.length >= 2) {
    conflicts.push({
      topic: "Conflicting Timeline / Deadline",
      statementA: dates[0].evidence,
      statementB: dates[1].evidence,
      explanation:
        "Multiple different dates or timeframes were mentioned in the same request. Confirm which deadline applies.",
    });
  }

  // 2. Conflicting page counts for the same deliverable ("5 pages" vs "10 pages")
  const pageMatches: { count: string; evidence: string }[] = [];
  const pageRegex = /\b(\d+)\s+pages?\b/gi;
  let pm: RegExpExecArray | null;
  while ((pm = pageRegex.exec(requestText)) !== null) {
    const slice = findVerbatimSlice(requestText, pm[0]);
    if (slice) {
      pageMatches.push({ count: pm[1], evidence: slice });
    }
  }
  if (pageMatches.length >= 2 && pageMatches[0].count !== pageMatches[1].count) {
    conflicts.push({
      topic: "Conflicting Page Count",
      statementA: pageMatches[0].evidence,
      statementB: pageMatches[1].evidence,
      explanation: `The request mentions two different page counts (${pageMatches[0].count} vs ${pageMatches[1].count} pages).`,
    });
  }

  // 3. Payment / e-commerce requested AND explicitly excluded
  const exclText = exclusions.map((e) => e.item.toLowerCase()).join(" ");
  if (
    /\b(online ordering|checkout|ecommerce|e-commerce|online store|accept payment)\b/i.test(
      requestText
    ) &&
    /\bpayment\b/.test(exclText)
  ) {
    const reqMatch = requestText.match(
      /\b[^.,;\n]*(?:online ordering|checkout|ecommerce|e-commerce|online store|accept payment)[^.,;\n]*/i
    );
    const exclObj = exclusions.find((e) =>
      e.item.toLowerCase().includes("payment")
    );
    if (reqMatch && exclObj) {
      const sliceA = findVerbatimSlice(requestText, reqMatch[0]);
      if (sliceA) {
        conflicts.push({
          topic: "Online Ordering vs. Excluded Payment",
          statementA: sliceA,
          statementB: exclObj.evidence,
          explanation:
            "The request asks for online ordering/store functionality while also excluding online payments. Clarify whether orders are paid offline or via invoice.",
        });
      }
    }
  }

  return conflicts;
}

function buildProjectTitle(requestText: string, projectName?: string): string {
  if (projectName && projectName.trim().length > 0) {
    return projectName.trim();
  }
  const lower = requestText.toLowerCase();
  if (lower.includes("clothing") || lower.includes("fashion")) {
    return "Clothing Business Website & Ordering";
  }
  if (lower.includes("portfolio")) {
    return "Portfolio Website Project";
  }
  if (lower.includes("online store") || lower.includes("e-commerce") || lower.includes("ecommerce")) {
    return "Online Store Project";
  }
  if (lower.includes("mobile app") || lower.includes("android") || lower.includes("ios")) {
    return "Mobile Application Project";
  }
  if (lower.includes("dashboard") || lower.includes("portal")) {
    return "Web Portal & Dashboard Project";
  }
  if (lower.includes("website") || lower.includes("web app")) {
    return "Website Development Project";
  }
  const words = requestText
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .trim()
    .split(/\s+/)
    .slice(0, 5)
    .join(" ");
  return words ? `${words} Project` : "Client Project Brief";
}

export function analyzeInDemoMode(
  requestText: string,
  projectName?: string
): BriefAnalysisResponse {
  const clauses = splitClauses(requestText);
  const exclusions = extractExclusionPhrases(requestText);
  const explicitDates = extractExplicitDates(requestText);
  const conflicts = detectConflicts(requestText, explicitDates, exclusions);

  const confirmedRequirements: ConfirmedRequirement[] = [];
  const needsClarification: ClarificationItem[] = [];
  const vagueTerms: VagueTermItem[] = [];
  const confirmedObjectives: EvidencedFact[] = [];
  const confirmedFeatures: EvidencedFact[] = [];
  const constraints: EvidencedFact[] = [];
  const responsibilities: EvidencedFact[] = [];
  const technicalRequirements: EvidencedFact[] = [];
  const designRequirements: EvidencedFact[] = [];
  const deliverables: string[] = [];
  const unresolvedDecisions: string[] = [];

  const seenReq = new Set<string>();
  const addConfirmed = (
    requirement: string,
    rawEvidence: string,
    explanation: string,
    category: string
  ) => {
    const evidence = findVerbatimSlice(requestText, rawEvidence);
    if (!evidence) return;
    const key = requirement.toLowerCase();
    if (seenReq.has(key)) return;
    seenReq.add(key);
    confirmedRequirements.push({
      requirement,
      evidence,
      explanation,
      category,
    });
  };

  // Detect explicit named pages (e.g., "Home, About, Projects and Contact pages")
  const namedPageKeywords = [
    "Home",
    "About",
    "Projects",
    "Contact",
    "Services",
    "Pricing",
    "Blog",
    "FAQ",
    "Shop",
    "Checkout",
    "Cart",
  ];
  const foundPages: string[] = [];
  for (const page of namedPageKeywords) {
    const regex = new RegExp(`\\b${page}\\b`, "i");
    if (regex.test(requestText) && !isNegatedClause(requestText, page)) {
      foundPages.push(page);
    }
  }
  const pagesPhraseMatch = requestText.match(
    /[^.!?\n]*\b(?:pages?|sections?)\b[^.!?\n]*/i
  );
  if (foundPages.length >= 2 && pagesPhraseMatch) {
    const slice = findVerbatimSlice(requestText, pagesPhraseMatch[0]);
    if (slice) {
      addConfirmed(
        `Specific pages requested: ${foundPages.join(", ")}`,
        slice,
        "Client explicitly listed these pages in the request.",
        "Scope & Pages"
      );
      for (const p of foundPages) {
        deliverables.push(`${p} page`);
      }
      confirmedFeatures.push({
        text: `Pages: ${foundPages.join(", ")}`,
        evidence: slice,
      });
    }
  } else if (/\bproduct pages?\b/i.test(requestText) && !isNegatedClause(requestText, "product page")) {
    const m = requestText.match(/\bproduct pages?\b/i);
    if (m) {
      addConfirmed(
        "Product pages for catalog items",
        m[0],
        "Client explicitly requested product pages.",
        "Features"
      );
      deliverables.push("Product pages");
      confirmedFeatures.push({ text: "Product pages", evidence: m[0] });
    }
  }

  // Detect domain / product type
  const productMatches: { pattern: RegExp; label: string; deliverable: string; category: string }[] = [
    {
      pattern: /\bclothing\s+business\b/i,
      label: "Website for a clothing business",
      deliverable: "Clothing business website",
      category: "Business Context",
    },
    {
      pattern: /\bportfolio\s+website\b/i,
      label: "Portfolio website",
      deliverable: "Portfolio website",
      category: "Project Type",
    },
    {
      pattern: /\bonline\s+store\b/i,
      label: "Online store",
      deliverable: "Online store",
      category: "Project Type",
    },
    {
      pattern: /\bonline\s+ordering\b/i,
      label: "Online ordering capability",
      deliverable: "Online ordering flow",
      category: "Features",
    },
    {
      pattern: /\bcontact\s+form\b/i,
      label: "Contact form",
      deliverable: "Contact form",
      category: "Features",
    },
    {
      pattern: /\b(?:user\s+)?(?:login|authentication|sign\s*up|accounts?)\b/i,
      label: "User authentication / accounts",
      deliverable: "User authentication",
      category: "Features",
    },
    {
      pattern: /\badmin\s+(?:panel|dashboard)\b/i,
      label: "Admin dashboard",
      deliverable: "Admin dashboard",
      category: "Features",
    },
    {
      pattern: /\bmobile\s+app\b/i,
      label: "Mobile application",
      deliverable: "Mobile application",
      category: "Project Type",
    },
    {
      pattern: /\bwebsite\b/i,
      label: "Website build",
      deliverable: "Website",
      category: "Project Type",
    },
  ];

  for (const pm of productMatches) {
    const match = requestText.match(pm.pattern);
    if (match && !isNegatedClause(requestText, match[0])) {
      addConfirmed(
        pm.label,
        match[0],
        "Explicitly stated in the client's project request.",
        pm.category
      );
      if (
        !deliverables.some((d) =>
          d.toLowerCase().includes(pm.deliverable.toLowerCase())
        )
      ) {
        if (pm.deliverable !== "Website" || deliverables.length === 0) {
          deliverables.push(pm.deliverable);
        }
      }
      if (pm.category === "Features") {
        const slice = findVerbatimSlice(requestText, match[0]);
        if (slice) confirmedFeatures.push({ text: pm.label, evidence: slice });
      } else if (pm.category === "Project Type" || pm.category === "Business Context") {
        const slice = findVerbatimSlice(requestText, match[0]);
        if (slice) confirmedObjectives.push({ text: pm.label, evidence: slice });
      }
    }
  }

  // Detect payment mention vs undecided payment method
  if (
    /\bpayment\b/i.test(requestText) &&
    !exclusions.some((e) => e.item.toLowerCase().includes("payment"))
  ) {
    if (
      /\b(?:haven't|have not|not|undecided|unsure)\s+decided\b[^.!?\n]*\bpayment/i.test(
        requestText
      )
    ) {
      const clause =
        clauses.find((c) => /payment/i.test(c)) ?? "payment functionality";
      const slice = findVerbatimSlice(requestText, clause);
      if (slice) {
        needsClarification.push({
          item: "Payment method selection is undecided",
          evidence: slice,
          reason:
            "Payment functionality is requested, but the client explicitly stated they have not decided which payment methods or gateway to use.",
        });
        unresolvedDecisions.push("Payment methods and gateway provider");
      }
      const payFunc = requestText.match(/\bpayment functionality\b/i);
      if (payFunc) {
        addConfirmed(
          "Payment functionality required (methods pending decision)",
          payFunc[0],
          "Client confirmed payment functionality is needed, though methods are undecided.",
          "Features"
        );
        confirmedFeatures.push({
          text: "Payment functionality (methods to be confirmed)",
          evidence: payFunc[0],
        });
      }
    } else if (!isNegatedClause(requestText, "payment")) {
      const m = requestText.match(/\bpayments?\b/i);
      if (m) {
        addConfirmed(
          "Payment integration",
          m[0],
          "Client mentioned payment support.",
          "Features"
        );
        needsClarification.push({
          item: "Specific payment providers and currencies",
          evidence: m[0],
          reason:
            "Payment support is mentioned without specifying Stripe, PayPal, UPI, cards, or supported currencies.",
        });
      }
    }
  }

  // Detect explicit budget
  const budgetMatch = requestText.match(
    /(?:\$|€|£|₹|USD|EUR|INR)\s*\d[\d,]*(?:\.\d+)?(?:\s*[kK])?|\b\d[\d,]+\s*(?:dollars|usd|eur|inr)\b/i
  );
  if (budgetMatch) {
    const slice = findVerbatimSlice(requestText, budgetMatch[0]);
    if (slice) {
      addConfirmed(
        `Stated budget: ${slice}`,
        slice,
        "Client explicitly stated a budget figure.",
        "Constraints"
      );
      constraints.push({ text: `Budget: ${slice}`, evidence: slice });
    }
  }

  // Detect explicit tech stack
  const techMatches = requestText.match(
    /\b(React|Next\.js|Vue|Angular|WordPress|Shopify|WooCommerce|Webflow|Node\.js|Express|Python|Django|PostgreSQL|MySQL|MongoDB|SQLite|Stripe|PayPal|Tailwind)\b/gi
  );
  if (techMatches) {
    for (const tech of new Set(techMatches)) {
      if (!isNegatedClause(requestText, tech)) {
        const slice = findVerbatimSlice(requestText, tech);
        if (slice) {
          addConfirmed(
            `Technical preference: ${slice}`,
            slice,
            "Explicitly mentioned technology or platform.",
            "Technical"
          );
          technicalRequirements.push({ text: slice, evidence: slice });
        }
      }
    }
  }

  // Detect explicit responsibilities
  const respMatch = requestText.match(
    /\b(?:client|we|i)\s+will\s+(?:provide|supply|handle|send|manage)\s+([^.!?\n]+)/i
  );
  if (respMatch) {
    const slice = findVerbatimSlice(requestText, respMatch[0]);
    if (slice) {
      responsibilities.push({ text: slice, evidence: slice });
      addConfirmed(
        `Client responsibility: ${slice}`,
        slice,
        "Client explicitly stated what they will provide or manage.",
        "Responsibilities"
      );
    }
  }

  // Detect explicit single timeline
  let timeline: { text: string; evidence: string } | null = null;
  if (explicitDates.length === 1) {
    timeline = {
      text: explicitDates[0].label,
      evidence: explicitDates[0].evidence,
    };
    addConfirmed(
      `Target timeline: ${explicitDates[0].label}`,
      explicitDates[0].evidence,
      "Client provided an explicit date or timeframe.",
      "Timeline"
    );
  }

  // Vague language detection
  for (const vp of VAGUE_PATTERNS) {
    const match = requestText.match(vp.regex);
    if (match) {
      const clause =
        clauses.find((c) => vp.regex.test(c)) ?? match[0];
      const evidence = findVerbatimSlice(requestText, clause) ?? findVerbatimSlice(requestText, match[0]);
      if (evidence) {
        vagueTerms.push({
          term: vp.term,
          evidence,
          explanation: vp.explanation,
          suggestedQuestion: vp.question,
        });
        needsClarification.push({
          item: `Clarify "${vp.term}" requirement`,
          evidence,
          reason: vp.explanation,
        });
        unresolvedDecisions.push(`Clarify meaning of "${vp.term}"`);
      }
    }
  }

  // Ambiguous online ordering without fulfillment/inventory details
  if (/\bonline ordering\b/i.test(requestText)) {
    const slice = findVerbatimSlice(requestText, "online ordering");
    if (slice) {
      needsClarification.push({
        item: "Online ordering workflow details",
        evidence: slice,
        reason:
          '"Online ordering" does not specify product variants (sizes/colors), shipping vs. pickup, cart behavior, or order notifications.',
      });
    }
  }

  // Target audience check
  const audienceMatch = requestText.match(
    /\b(?:for|targeting|aimed at)\s+(customers|students|freelancers|businesses|b2b|b2c|shoppers|patients|clients|teams)\b/i
  );
  const targetAudience = audienceMatch
    ? findVerbatimSlice(requestText, audienceMatch[0]) ?? "To be confirmed"
    : "To be confirmed";

  // Missing Information checks (never flag explicitly excluded items!)
  const missingInformation: MissingInformationItem[] = [];
  const questions: ClientQuestion[] = [];
  const lower = requestText.toLowerCase();

  const isExcluded = (topic: string) =>
    exclusions.some((e) => e.item.toLowerCase().includes(topic.toLowerCase()));

  if (foundPages.length === 0 && !/\bpage|screen|section\b/i.test(lower)) {
    missingInformation.push({
      item: "Required pages and full feature scope",
      reason:
        "The exact list of pages and core features is not specified, which blocks accurate effort estimation.",
      priority: "high",
    });
    questions.push({
      question:
        "Which exact pages and core features need to be included in the initial launch?",
      priority: "high",
      whyItMatters: "Defines project scope and prevents missed deliverables.",
      relatedTo: "Scope & pages",
    });
  }

  if (explicitDates.length === 0) {
    missingInformation.push({
      item: "Target deadline or launch date",
      reason:
        "No concrete date or timeframe was provided, making milestone scheduling impossible without guessing.",
      priority: "high",
    });
    if (!vagueTerms.some((v) => v.term === "urgent / vague timeframe")) {
      questions.push({
        question:
          "Do you have a target launch date or preferred timeline for delivery?",
        priority: "high",
        whyItMatters: "Required to plan milestones and verify availability.",
        relatedTo: "Deadline",
      });
    }
  }

  if (responsibilities.length === 0) {
    missingInformation.push({
      item: "Content, images, and branding responsibilities",
      reason:
        "It is unclear who will provide written copy, product photos, logo, and domain/hosting.",
      priority: "medium",
    });
    questions.push({
      question:
        "Will you provide the written content, images, and branding assets, or do you need help creating them?",
      priority: "medium",
      whyItMatters: "Content delays are one of the most common launch blockers.",
      relatedTo: "Responsibilities",
    });
  }

  if (!budgetMatch) {
    missingInformation.push({
      item: "Budget range",
      reason:
        "Knowing the budget range helps recommend realistic technical and design options.",
      priority: "medium",
    });
    questions.push({
      question: "Do you have an approximate budget range in mind for this project?",
      priority: "medium",
      whyItMatters: "Aligns technical approach and scope with budget expectations.",
      relatedTo: "Budget & constraints",
    });
  }

  if (
    !isExcluded("payment") &&
    /\b(store|ordering|shop|ecommerce|e-commerce|payment)\b/i.test(lower) &&
    !/\b(stripe|paypal|razorpay|upi|cod|cash on delivery|card)\b/i.test(lower)
  ) {
    missingInformation.push({
      item: "Accepted payment methods and checkout requirements",
      reason:
        "Payment gateway choices, taxes, and shipping rules directly affect implementation complexity.",
      priority: "high",
    });
    questions.push({
      question:
        "Which payment methods (cards, PayPal, UPI, cash on delivery) and shipping options do you want to support?",
      priority: "medium",
      whyItMatters: "Determines payment gateway integration and checkout flow.",
      relatedTo: "Technical & payment decisions",
    });
  }

  if (technicalRequirements.length === 0) {
    missingInformation.push({
      item: "Hosting, domain, and technical preferences",
      reason:
        "No platform, CMS, or hosting preferences were stated.",
      priority: "medium",
    });
    questions.push({
      question:
        "Do you already have a domain name, hosting provider, or preferred platform (e.g., custom site, Shopify, WordPress)?",
      priority: "medium",
      whyItMatters: "Clarifies deployment environment and ongoing maintenance needs.",
      relatedTo: "Technical decisions",
    });
  }

  if (targetAudience === "To be confirmed") {
    missingInformation.push({
      item: "Target audience",
      reason:
        "Target user demographics and needs were not described.",
      priority: "low",
    });
  }

  // Add questions derived from detected vague terms and conflicts
  for (const vt of vagueTerms) {
    if (!questions.some((q) => q.question === vt.suggestedQuestion)) {
      const pattern = VAGUE_PATTERNS.find((p) => p.term === vt.term);
      questions.push({
        question: vt.suggestedQuestion,
        priority: vt.term.includes("timeframe") ? "high" : "low",
        whyItMatters: pattern?.whyItMatters ?? vt.explanation,
        relatedTo: pattern?.relatedTo ?? vt.term,
      });
    }
  }

  for (const conflict of conflicts) {
    questions.push({
      question: `The request mentions both "${conflict.statementA}" and "${conflict.statementB}". Which one should we follow?`,
      priority: "high",
      whyItMatters: conflict.explanation,
      relatedTo: conflict.topic,
    });
    unresolvedDecisions.push(conflict.topic);
  }

  // Add fallback note if very sparse input
  if (confirmedRequirements.length === 0) {
    needsClarification.push({
      item: "Insufficient explicit scope in request",
      evidence: requestText.slice(0, Math.min(80, requestText.length)),
      reason:
        "The request contains too little concrete detail to confirm specific deliverables without guessing.",
    });
  }

  // Cap questions cleanly to ~5-7 highest impact questions
  const trimmedQuestions = questions.slice(0, 7);

  const projectTitle = buildProjectTitle(requestText, projectName);
  const overviewParts: string[] = [];
  if (confirmedRequirements.length > 0) {
    overviewParts.push(
      `Client requested ${confirmedRequirements
        .slice(0, 3)
        .map((c) => c.requirement.toLowerCase())
        .join(", ")}.`
    );
  } else {
    overviewParts.push(
      "Client submitted a brief, high-level request with minimal concrete specifications."
    );
  }
  if (missingInformation.length > 0 || needsClarification.length > 0) {
    overviewParts.push(
      "Several key scope, timeline, and responsibility details remain to be confirmed before development starts."
    );
  }

  const rawAnalysis = {
    projectTitle,
    overview: overviewParts.join(" "),
    confirmedRequirements,
    needsClarification,
    missingInformation,
    conflicts,
    confirmedExclusions: exclusions,
    vagueTerms,
    clientQuestions: trimmedQuestions,
    deliverables,
    unresolvedDecisions: Array.from(new Set(unresolvedDecisions)),
    briefSections: {
      confirmedObjectives,
      confirmedFeatures,
      constraints,
      timeline,
      responsibilities,
      targetAudience,
      technicalRequirements,
      designRequirements,
      explicitExclusions: exclusions,
      definitionOfDone: "To be confirmed",
    },
  };

  return validateAndSanitizeBrief(rawAnalysis, requestText, "demo").analysis;
}
