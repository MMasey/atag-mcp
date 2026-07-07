import { readFileSync } from "fs";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import type {
  AtagData,
  Part,
  Principle,
  Guideline,
  SuccessCriterion,
  GlossaryTerm,
  CriteriaFilters,
  PartId,
  ConformanceLevel,
} from "./types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

let _cache: AtagData | null = null;

export function loadData(): AtagData {
  if (_cache) return _cache;
  const dataPath = join(__dirname, "..", "data", "atag.json");
  _cache = JSON.parse(readFileSync(dataPath, "utf-8")) as AtagData;
  return _cache;
}

export function getParts(): Part[] {
  return loadData().parts;
}

export function getPart(id: PartId): Part | undefined {
  return loadData().parts.find((p) => p.id === id);
}

export function getAllPrinciples(partId?: PartId): Principle[] {
  const parts = partId ? loadData().parts.filter((p) => p.id === partId) : loadData().parts;
  return parts.flatMap((p) => p.principles);
}

export function findPrinciple(id: string): Principle | undefined {
  for (const part of loadData().parts) {
    const found = part.principles.find((p) => p.id === id);
    if (found) return found;
  }
}

export function getAllGuidelines(partId?: PartId, principleId?: string): Guideline[] {
  let principles = getAllPrinciples(partId);
  if (principleId) {
    principles = principles.filter((p) => p.id === principleId);
  }
  return principles.flatMap((p) => p.guidelines);
}

export function findGuideline(id: string): Guideline | undefined {
  for (const part of loadData().parts) {
    for (const principle of part.principles) {
      const found = principle.guidelines.find((g) => g.id === id);
      if (found) return found;
    }
  }
}

export function getAllCriteria(filters?: CriteriaFilters): SuccessCriterion[] {
  let guidelines = getAllGuidelines(filters?.part, filters?.principleId);
  if (filters?.guidelineId) {
    guidelines = guidelines.filter((g) => g.id === filters.guidelineId);
  }
  const criteria = guidelines.flatMap((g) => g.successCriteria);
  if (!filters?.level) return criteria;

  return criteria.filter((sc) => {
    if (sc.level === "A/AA/AAA") return true;
    if (filters.level === "A") return sc.level === "A";
    if (filters.level === "AA") return sc.level === "AA";
    if (filters.level === "AAA") return sc.level === "AAA";
    return true;
  });
}

export function findCriterion(id: string): SuccessCriterion | undefined {
  const normalized = id.toUpperCase();
  for (const part of loadData().parts) {
    for (const principle of part.principles) {
      for (const guideline of principle.guidelines) {
        const found = guideline.successCriteria.find((sc) => sc.id === normalized);
        if (found) return found;
      }
    }
  }
}

export function getGlossary(): GlossaryTerm[] {
  return loadData().glossary;
}

export function findGlossaryTerm(term: string): GlossaryTerm | undefined {
  const lower = term.toLowerCase();
  return loadData().glossary.find((t) => t.term.toLowerCase() === lower);
}

export function search(query: string): Array<{
  type: "criterion" | "guideline" | "principle" | "glossary";
  id?: string;
  title?: string;
  term?: string;
  snippet: string;
  score: number;
}> {
  const terms = query
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 4);

  if (terms.length === 0) return [];

  const results: ReturnType<typeof search> = [];

  function matchScore(text: string): number {
    const lower = text.toLowerCase();
    return terms.filter((t) => lower.includes(t)).length;
  }

  for (const part of loadData().parts) {
    for (const principle of part.principles) {
      const princScore = matchScore(principle.title + " " + principle.description);
      if (princScore > 0) {
        results.push({
          type: "principle",
          id: principle.id,
          title: principle.title,
          snippet: principle.description.slice(0, 150),
          score: princScore,
        });
      }

      for (const guideline of principle.guidelines) {
        const glScore = matchScore(guideline.title + " " + guideline.description);
        if (glScore > 0) {
          results.push({
            type: "guideline",
            id: guideline.id,
            title: guideline.title,
            snippet: guideline.description.slice(0, 150),
            score: glScore,
          });
        }

        for (const sc of guideline.successCriteria) {
          const scScore = matchScore(
            sc.title + " " + sc.description + " " + sc.implementationNotes
          );
          if (scScore > 0) {
            results.push({
              type: "criterion",
              id: sc.id,
              title: sc.title,
              snippet: sc.description.slice(0, 150),
              score: scScore,
            });
          }
        }
      }
    }
  }

  for (const term of loadData().glossary) {
    const termScore = matchScore(term.term + " " + term.definition);
    if (termScore > 0) {
      results.push({
        type: "glossary",
        term: term.term,
        snippet: term.definition.slice(0, 150),
        score: termScore,
      });
    }
  }

  return results.sort((a, b) => b.score - a.score);
}

export function getGuidance(description: string): SuccessCriterion[] {
  const terms = description
    .toLowerCase()
    .split(/[\s,;:.!?]+/)
    .filter((t) => t.length > 3);

  if (terms.length === 0) return [];

  const scored: Array<{ sc: SuccessCriterion; score: number }> = [];

  for (const part of loadData().parts) {
    for (const principle of part.principles) {
      for (const guideline of principle.guidelines) {
        for (const sc of guideline.successCriteria) {
          const text = (sc.title + " " + sc.description + " " + sc.implementationNotes).toLowerCase();
          const score = terms.filter((t) => text.includes(t)).length;
          if (score > 0) scored.push({ sc, score });
        }
      }
    }
  }

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 10)
    .map((s) => s.sc);
}

export function getStats() {
  const data = loadData();
  let guidelines = 0;
  let criteria = 0;
  for (const part of data.parts) {
    for (const principle of part.principles) {
      guidelines += principle.guidelines.length;
      for (const guideline of principle.guidelines) {
        criteria += guideline.successCriteria.length;
      }
    }
  }
  return {
    version: data.version,
    specUrl: data.specUrl,
    generatedAt: data.generatedAt,
    parts: data.parts.length,
    principles: data.parts.reduce((n, p) => n + p.principles.length, 0),
    guidelines,
    criteria,
    glossaryTerms: data.glossary.length,
  };
}

export function textResponse(text: string) {
  return { content: [{ type: "text" as const, text }] };
}

export function formatCriterion(sc: SuccessCriterion): string {
  const lines = [
    `## ${sc.id}: ${sc.title}`,
    `**Level:** ${sc.level}`,
    `**Spec:** ${sc.url}`,
    "",
    sc.description,
  ];
  if (sc.implementationNotes) {
    lines.push("", "### Implementation Notes", sc.implementationNotes);
  }
  return lines.join("\n");
}

export function formatGuideline(guideline: Guideline): string {
  const lines = [
    `## Guideline ${guideline.id}: ${guideline.title}`,
    "",
    guideline.description,
    "",
    "### Success Criteria",
  ];
  for (const sc of guideline.successCriteria) {
    lines.push(`- **${sc.id}** (Level ${sc.level}): ${sc.title}`);
  }
  return lines.join("\n");
}
