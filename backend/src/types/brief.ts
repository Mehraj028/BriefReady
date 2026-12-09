export type Priority = "high" | "medium" | "low";
export type AnalysisMode = "live" | "demo";

export interface ConfirmedRequirement {
  requirement: string;
  evidence: string;
  explanation?: string;
  category?: string;
}

export interface ClarificationItem {
  item: string;
  evidence: string;
  reason: string;
}

export interface MissingInformationItem {
  item: string;
  reason: string;
  priority: Priority;
}

export interface ClientQuestion {
  question: string;
  priority: Priority;
  whyItMatters?: string;
  relatedTo?: string;
}

export interface EvidencedFact {
  text: string;
  evidence: string;
}

export interface TimelineInfo {
  text: string;
  evidence: string;
}

export interface ConflictItem {
  topic: string;
  statementA: string;
  statementB: string;
  explanation: string;
}

export interface ExclusionItem {
  item: string;
  evidence: string;
  reason: string;
}

export interface VagueTermItem {
  term: string;
  evidence: string;
  explanation: string;
  suggestedQuestion: string;
}

export interface BriefSections {
  confirmedObjectives: EvidencedFact[];
  confirmedFeatures: EvidencedFact[];
  constraints: EvidencedFact[];
  timeline: TimelineInfo | null;
  responsibilities: EvidencedFact[];
  targetAudience?: string;
  technicalRequirements?: EvidencedFact[];
  designRequirements?: EvidencedFact[];
  explicitExclusions?: ExclusionItem[];
  definitionOfDone: string;
}

export interface BriefAnalysisResponse {
  mode: AnalysisMode;
  modeLabel: string;
  fallbackReason?: string;
  projectTitle: string;
  overview: string;
  confirmedRequirements: ConfirmedRequirement[];
  needsClarification: ClarificationItem[];
  missingInformation: MissingInformationItem[];
  conflicts: ConflictItem[];
  confirmedExclusions: ExclusionItem[];
  vagueTerms: VagueTermItem[];
  clientQuestions: ClientQuestion[];
  deliverables: string[];
  unresolvedDecisions: string[];
  briefSections: BriefSections;
  validationNotes?: string[];
}

export interface AnalyzeBriefRequest {
  requestText: string;
  projectName?: string;
}
