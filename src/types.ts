export type PartId = "A" | "B";
export type ConformanceLevel = "A" | "AA" | "AAA" | "A/AA/AAA";

export interface SuccessCriterion {
  id: string;
  title: string;
  level: ConformanceLevel;
  description: string;
  implementationNotes: string;
  url: string;
}

export interface Guideline {
  id: string;
  title: string;
  description: string;
  successCriteria: SuccessCriterion[];
}

export interface Principle {
  id: string;
  title: string;
  description: string;
  guidelines: Guideline[];
}

export interface Part {
  id: PartId;
  title: string;
  description: string;
  principles: Principle[];
}

export interface GlossaryTerm {
  term: string;
  definition: string;
}

export interface AtagData {
  version: string;
  specUrl: string;
  generatedAt: string;
  parts: Part[];
  glossary: GlossaryTerm[];
}

export interface CriteriaFilters {
  part?: PartId;
  principleId?: string;
  guidelineId?: string;
  level?: ConformanceLevel;
}
