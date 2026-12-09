import { z } from "zod";
import type {
  AnalysisMode,
  BriefAnalysisResponse,
  BriefSections,
  ClarificationItem,
  ClientQuestion,
  ConfirmedRequirement,
  ConflictItem,
  EvidencedFact,
  ExclusionItem,
  VagueTermItem,
} from "../types/brief.js";

export const MIN_REQUEST_LENGTH = 10;
export const MAX_REQUEST_LENGTH = 10000;

export const AnalyzeRequestSchema = z.object({
  requestText: z
    .string({
      required_error: "Please enter a project request.",
      invalid_type_error: "Project request must be text.",
    })
    .transform((val) => val.trim())
    .refine((val) => val.length >= MIN_REQUEST_LENGTH, {
      message: `Please enter at least ${MIN_REQUEST_LENGTH} characters describing the project request.`,
    })
    .refine((val) => val.length <= MAX_REQUEST_LENGTH, {
      message: `Project request must be ${MAX_REQUEST_LENGTH.toLocaleString()} characters or fewer.`,
    }),
  projectName: z.string().trim().max(120).optional(),
});

const PrioritySchema = z.enum(["high", "medium", "low"]);

const ConfirmedRequirementSchema = z.object({
  requirement: z.string().trim().min(1),
  evidence: z.string().trim().min(1),
  explanation: z.string().trim().optional(),
  category: z.string().trim().optional(),
});

const ClarificationItemSchema = z.object({
  item: z.string().trim().min(1),
  evidence: z.string().trim().min(1),
  reason: z.string().trim().min(1),
});

const MissingInformationSchema = z.object({
  item: z.string().trim().min(1),
  reason: z.string().trim().min(1),
  priority: PrioritySchema,
});

const ClientQuestionSchema = z.object({
  question: z.string().trim().min(1),
  priority: PrioritySchema,
  whyItMatters: z.string().trim().optional(),
  relatedTo: z.string().trim().optional(),
});

const EvidencedFactSchema = z.object({
  text: z.string().trim().min(1),
  evidence: z.string().trim().min(1),
});

const TimelineSchema = z
  .object({
    text: z.string().trim().min(1),
    evidence: z.string().trim().min(1),
  })
  .nullable();

const ConflictSchema = z.object({
  topic: z.string().trim().min(1),
  statementA: z.string().trim().min(1),
  statementB: z.string().trim().min(1),
  explanation: z.string().trim().min(1),
});

const ExclusionSchema = z.object({
  item: z.string().trim().min(1),
  evidence: z.string().trim().min(1),
  reason: z.string().trim().min(1),
});

const VagueTermSchema = z.object({
  term: z.string().trim().min(1),
  evidence: z.string().trim().min(1),
  explanation: z.string().trim().min(1),
  suggestedQuestion: z.string().trim().min(1),
});

const BriefSectionsSchema = z.object({
  confirmedObjectives: z.array(EvidencedFactSchema).default([]),
  confirmedFeatures: z.array(EvidencedFactSchema).default([]),
  constraints: z.array(EvidencedFactSchema).default([]),
  timeline: TimelineSchema.default(null),
  responsibilities: z.array(EvidencedFactSchema).default([]),
  targetAudience: z.string().trim().optional(),
  technicalRequirements: z.array(EvidencedFactSchema).default([]),
  designRequirements: z.array(EvidencedFactSchema).default([]),
  explicitExclusions: z.array(ExclusionSchema).default([]),
  definitionOfDone: z.string().trim().default("To be confirmed"),
});

export const BriefAnalysisSchema = z.object({
  projectTitle: z.string().trim().min(1),
  overview: z.string().trim().min(1),
  confirmedRequirements: z.array(ConfirmedRequirementSchema).default([]),
  needsClarification: z.array(ClarificationItemSchema).default([]),
  missingInformation: z.array(MissingInformationSchema).default([]),
  conflicts: z.array(ConflictSchema).default([]),
  confirmedExclusions: z.array(ExclusionSchema).default([]),
  vagueTerms: z.array(VagueTermSchema).default([]),
  clientQuestions: z.array(ClientQuestionSchema).default([]),
  deliverables: z.array(z.string().trim().min(1)).default([]),
  unresolvedDecisions: z.array(z.string().trim().min(1)).default([]),
  briefSections: BriefSectionsSchema.optional(),
});

function normalizeChar(ch: string): string {
  switch (ch) {
    case "\u2018":
    case "\u2019":
      return "'";
    case "\u201C":
    case "\u201D":
      return '"';
    case "\u2013":
    case "\u2014":
      return "-";
    default:
      return ch;
  }
}

/**
 * Finds a verbatim substring in `originalRequest` matching `candidateQuote`.
 * Handles minor whitespace normalization, smart quotes, and case differences
 * while returning the exact slice from `originalRequest`.
 */
export function findVerbatimSlice(
  originalRequest: string,
  candidateQuote: string
): string | null {
  if (!originalRequest || !candidateQuote) return null;

  const cleaned = candidateQuote
    .trim()
    .replace(/^["'\u201C\u201D]+|["'\u201C\u201D]+$/g, "")
    .trim();

  if (cleaned.length < 2) return null;

  // 1. Direct exact substring match
  if (originalRequest.includes(cleaned)) {
    return cleaned;
  }

  // 2. Normalized whitespace & case-insensitive match with index mapping back to originalRequest
  const normChars: string[] = [];
  const origIndices: number[] = [];
  let prevWasSpace = false;

  for (let i = 0; i < originalRequest.length; i++) {
    const ch = normalizeChar(originalRequest[i]);
    if (/\s/.test(ch)) {
      if (!prevWasSpace && normChars.length > 0) {
        normChars.push(" ");
        origIndices.push(i);
        prevWasSpace = true;
      }
    } else {
      normChars.push(ch.toLowerCase());
      origIndices.push(i);
      prevWasSpace = false;
    }
  }

  const normOriginal = normChars.join("");
  const normCandidate = cleaned
    .split("")
    .map(normalizeChar)
    .join("")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();

  if (normCandidate.length < 2) return null;

  const matchIndex = normOriginal.indexOf(normCandidate);
  if (matchIndex === -1) {
    return null;
  }

  const startOrig = origIndices[matchIndex];
  const lastNormIdx = matchIndex + normCandidate.length - 1;
  const endOrig = origIndices[lastNormIdx] + 1;

  const slice = originalRequest.slice(startOrig, endOrig).trim();
  return slice.length >= 2 ? slice : null;
}

const VAGUE_SPEED_TERMS =
  /\b(quickly|quick|fast|asap|soon|urgent|urgently|rapidly|right away)\b/i;
const SPECIFIC_TIME_SIGNALS =
  /(\d+|jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec|monday|tuesday|wednesday|thursday|friday|saturday|sunday|week|month|year|quarter|q[1-4]|tomorrow|today|tonight|deadline|by\s+\w+\s+\d)/i;

function isValidExplicitTimeline(evidence: string): boolean {
  if (
    VAGUE_SPEED_TERMS.test(evidence) &&
    !SPECIFIC_TIME_SIGNALS.test(evidence)
  ) {
    return false;
  }
  return SPECIFIC_TIME_SIGNALS.test(evidence);
}

const COMPLETION_CRITERIA_SIGNALS =
  /\b(definition of done|acceptance criteria|done when|completed when|sign[- ]?off|launch checklist|success criteria)\b/i;

/**
 * Deterministic backend priority ordering for client questions:
 * 1. Scope, pages and features (Blocks estimation) -> high
 * 2. Deadline / timeline (Blocks planning) -> high
 * 3. Content, assets and responsibilities (Blocks project start) -> medium
 * 4. Technical decisions & integrations (Affects implementation) -> medium
 * 5. Design, audience and preferences (Affects polish) -> low
 */
export function sortQuestionsDeterministically(
  questions: ClientQuestion[]
): ClientQuestion[] {
  const rankQuestion = (q: ClientQuestion): number => {
    const text = `${q.question} ${q.relatedTo ?? ""} ${q.whyItMatters ?? ""}`.toLowerCase();
    if (/\b(page|scope|feature|deliverable|functionality|order|cart|checkout|workflow)\b/.test(text)) {
      return 1;
    }
    if (/\b(deadline|date|timeline|launch|schedule|when|delivery)\b/.test(text)) {
      return 2;
    }
    if (/\b(content|copy|photo|image|logo|responsib|provide|asset|budget|pricing|cost)\b/.test(text)) {
      return 3;
    }
    if (/\b(payment|gateway|tech|hosting|domain|stack|platform|database|integration|auth|login)\b/.test(text)) {
      return 4;
    }
    if (/\b(design|modern|style|brand|color|audience|look|feel|aesthetic|user-friendly)\b/.test(text)) {
      return 5;
    }
    if (q.priority === "high") return 2;
    if (q.priority === "medium") return 3;
    return 5;
  };

  const seenQuestions = new Set<string>();
  return [...questions]
    .filter((q) => {
      const normalized = q.question.trim().toLowerCase().replace(/[^a-z0-9\s]/g, "");
      if (!normalized || seenQuestions.has(normalized)) return false;
      seenQuestions.add(normalized);
      return true;
    })
    .map((q) => {
      const rank = rankQuestion(q);
      const priority: "high" | "medium" | "low" =
        rank <= 2 ? "high" : rank <= 4 ? "medium" : "low";
      return { ...q, priority, _rank: rank };
    })
    .sort((a, b) => a._rank - b._rank)
    .map(({ _rank: _unused, ...q }) => q);
}

export interface ValidatedBriefResult {
  analysis: BriefAnalysisResponse;
  rejectedEvidenceCount: number;
  validationNotes: string[];
}

export const DEMO_MODE_LABEL =
  "DEMO MODE — Sample/deterministic analysis, not generated by a live AI model.";
export const LIVE_MODE_LABEL = "LIVE AI MODE";

/**
 * Validates raw AI output against the strict JSON schema and verifies every
 * evidence quote against the original user request. Unsupported items are
 * removed and flagged so assumptions are never presented as confirmed facts.
 */
export function validateAndSanitizeBrief(
  rawJson: unknown,
  originalRequest: string,
  mode: AnalysisMode = "live"
): ValidatedBriefResult {
  const parsed = BriefAnalysisSchema.parse(rawJson);
  const validationNotes: string[] = [];
  let rejectedEvidenceCount = 0;

  const verifiedConfirmed: ConfirmedRequirement[] = [];
  for (const item of parsed.confirmedRequirements) {
    const exact = findVerbatimSlice(originalRequest, item.evidence);
    if (exact) {
      verifiedConfirmed.push({
        requirement: item.requirement,
        evidence: exact,
        ...(item.explanation ? { explanation: item.explanation } : {}),
        ...(item.category ? { category: item.category } : {}),
      });
    } else {
      rejectedEvidenceCount++;
      validationNotes.push(
        `Removed unverified confirmed requirement ("${item.requirement}") because its quote could not be matched in the original request.`
      );
    }
  }

  const verifiedClarifications: ClarificationItem[] = [];
  for (const item of parsed.needsClarification) {
    const exact = findVerbatimSlice(originalRequest, item.evidence);
    if (exact) {
      verifiedClarifications.push({
        item: item.item,
        evidence: exact,
        reason: item.reason,
      });
    } else {
      rejectedEvidenceCount++;
      validationNotes.push(
        `Removed unverified clarification item ("${item.item}") because its quote could not be matched in the original request.`
      );
    }
  }

  const verifiedConflicts: ConflictItem[] = [];
  for (const conflict of parsed.conflicts) {
    const sliceA = findVerbatimSlice(originalRequest, conflict.statementA);
    const sliceB = findVerbatimSlice(originalRequest, conflict.statementB);
    if (sliceA && sliceB) {
      verifiedConflicts.push({
        topic: conflict.topic,
        statementA: sliceA,
        statementB: sliceB,
        explanation: conflict.explanation,
      });
    } else {
      rejectedEvidenceCount++;
      validationNotes.push(
        `Removed unverified conflict ("${conflict.topic}") because one or both statements could not be matched verbatim.`
      );
    }
  }

  const verifiedExclusions: ExclusionItem[] = [];
  for (const excl of parsed.confirmedExclusions) {
    const exact = findVerbatimSlice(originalRequest, excl.evidence);
    if (exact) {
      verifiedExclusions.push({
        item: excl.item,
        evidence: exact,
        reason: excl.reason,
      });
    } else {
      rejectedEvidenceCount++;
      validationNotes.push(
        `Removed unverified exclusion ("${excl.item}") because its quote was not found verbatim.`
      );
    }
  }

  const verifiedVagueTerms: VagueTermItem[] = [];
  for (const vt of parsed.vagueTerms) {
    const exact = findVerbatimSlice(originalRequest, vt.evidence);
    if (exact) {
      verifiedVagueTerms.push({
        term: vt.term,
        evidence: exact,
        explanation: vt.explanation,
        suggestedQuestion: vt.suggestedQuestion,
      });
    }
  }

  const filterEvidencedFacts = (
    facts: EvidencedFact[],
    label: string
  ): EvidencedFact[] => {
    const valid: EvidencedFact[] = [];
    for (const fact of facts) {
      const exact = findVerbatimSlice(originalRequest, fact.evidence);
      if (exact) {
        valid.push({ text: fact.text, evidence: exact });
      } else {
        rejectedEvidenceCount++;
        validationNotes.push(
          `Removed unverified ${label} ("${fact.text}") because its quote was not found verbatim.`
        );
      }
    }
    return valid;
  };

  const rawSections = parsed.briefSections;
  let verifiedTimeline = null;
  if (rawSections?.timeline) {
    const exactTimelineQuote = findVerbatimSlice(
      originalRequest,
      rawSections.timeline.evidence
    );
    if (exactTimelineQuote && isValidExplicitTimeline(exactTimelineQuote)) {
      verifiedTimeline = {
        text: rawSections.timeline.text,
        evidence: exactTimelineQuote,
      };
    } else {
      rejectedEvidenceCount++;
      validationNotes.push(
        "Excluded timeline from confirmed brief because no specific explicit date or timeframe was found in the original request."
      );
    }
  }

  const hasExplicitDoD = COMPLETION_CRITERIA_SIGNALS.test(originalRequest);
  const definitionOfDone =
    hasExplicitDoD && rawSections?.definitionOfDone
      ? rawSections.definitionOfDone
      : "To be confirmed";

  const briefSections: BriefSections = {
    confirmedObjectives: filterEvidencedFacts(
      rawSections?.confirmedObjectives ?? [],
      "objective"
    ),
    confirmedFeatures: filterEvidencedFacts(
      rawSections?.confirmedFeatures ?? [],
      "feature"
    ),
    constraints: filterEvidencedFacts(
      rawSections?.constraints ?? [],
      "constraint"
    ),
    timeline: verifiedTimeline,
    responsibilities: filterEvidencedFacts(
      rawSections?.responsibilities ?? [],
      "responsibility"
    ),
    targetAudience: rawSections?.targetAudience || "To be confirmed",
    technicalRequirements: filterEvidencedFacts(
      rawSections?.technicalRequirements ?? [],
      "technical requirement"
    ),
    designRequirements: filterEvidencedFacts(
      rawSections?.designRequirements ?? [],
      "design requirement"
    ),
    explicitExclusions: verifiedExclusions,
    definitionOfDone,
  };

  // Sort missingInformation & clientQuestions deterministically by impact
  const priorityWeight = { high: 0, medium: 1, low: 2 } as const;
  const sortedMissing = [...parsed.missingInformation].sort(
    (a, b) => priorityWeight[a.priority] - priorityWeight[b.priority]
  );
  const sortedQuestions = sortQuestionsDeterministically(parsed.clientQuestions);

  const analysis: BriefAnalysisResponse = {
    mode,
    modeLabel: mode === "live" ? LIVE_MODE_LABEL : DEMO_MODE_LABEL,
    projectTitle: parsed.projectTitle,
    overview: parsed.overview,
    confirmedRequirements: verifiedConfirmed,
    needsClarification: verifiedClarifications,
    missingInformation: sortedMissing,
    conflicts: verifiedConflicts,
    confirmedExclusions: verifiedExclusions,
    vagueTerms: verifiedVagueTerms,
    clientQuestions: sortedQuestions,
    deliverables: parsed.deliverables,
    unresolvedDecisions: parsed.unresolvedDecisions,
    briefSections,
    ...(validationNotes.length > 0 ? { validationNotes } : {}),
  };

  return {
    analysis,
    rejectedEvidenceCount,
    validationNotes,
  };
}
