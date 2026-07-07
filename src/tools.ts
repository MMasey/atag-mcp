import { z } from "zod";
import type { PartId, ConformanceLevel } from "./types.js";
import {
  getParts,
  getPart,
  getAllPrinciples,
  findPrinciple,
  getAllGuidelines,
  findGuideline,
  getAllCriteria,
  findCriterion,
  getGlossary,
  findGlossaryTerm,
  search,
  getGuidance,
  getStats,
  textResponse,
  formatCriterion,
  formatGuideline,
} from "./data-helpers.js";

const partIdSchema = z.enum(["A", "B"]).describe("Part A (tool UI accessibility) or Part B (supporting accessible content production)");
const levelSchema = z.enum(["A", "AA", "AAA"]).describe("ATAG conformance level");

export interface Tool {
  name: string;
  description: string;
  inputSchema: z.ZodTypeAny;
  handler: (args: unknown) => Promise<ReturnType<typeof textResponse>>;
}

export const tools: Tool[] = [
  {
    name: "get-server-info",
    description:
      "Get information about this ATAG MCP server including the total number of principles, guidelines, success criteria, and glossary terms available.",
    inputSchema: z.object({}),
    async handler() {
      const stats = getStats();
      const text = [
        "# ATAG MCP Server",
        "",
        "Provides guidance on ATAG 2.0 (Authoring Tool Accessibility Guidelines) — the W3C standard for making authoring tools both accessible and supportive of accessible content production.",
        "",
        "## Dataset",
        `- **ATAG Version:** ${stats.version}`,
        `- **Specification:** ${stats.specUrl}`,
        `- **Parts:** ${stats.parts} (Part A: tool UI accessibility, Part B: supporting accessible content)`,
        `- **Principles:** ${stats.principles}`,
        `- **Guidelines:** ${stats.guidelines}`,
        `- **Success Criteria:** ${stats.criteria}`,
        `- **Glossary Terms:** ${stats.glossaryTerms}`,
        `- **Data Generated:** ${stats.generatedAt}`,
      ].join("\n");
      return textResponse(text);
    },
  },

  {
    name: "explain-atag",
    description:
      "Get an overview of ATAG 2.0 — what it is, who it applies to, how it differs from WCAG, and its two-part structure.",
    inputSchema: z.object({}),
    async handler() {
      const text = [
        "# ATAG 2.0 — Authoring Tool Accessibility Guidelines",
        "",
        "ATAG 2.0 is a W3C Recommendation that defines how **authoring tools** should be built to both be accessible themselves and to help authors produce accessible web content.",
        "",
        "## Who it applies to",
        "Any software used to create or modify web content: rich-text editors (TinyMCE, CKEditor), CMSes (WordPress, Drupal), IDEs, website builders, social media posting tools, email authoring tools, and more.",
        "",
        "## How it differs from WCAG",
        "- **WCAG** applies to the *output* — the web content that end users consume.",
        "- **ATAG** applies to the *tool* — the software that authors use to create that content.",
        "- ATAG Part B explicitly connects back to WCAG: tools must help authors meet WCAG in their output.",
        "",
        "## Two-Part Structure",
        "### Part A — Make the authoring tool UI accessible",
        "Ensures that authors with disabilities can use the tool itself. Follows the same principles as WCAG (Perceivable, Operable, Understandable, Robust) but applied to the editing interface.",
        "",
        "### Part B — Support the production of accessible content",
        "Ensures the tool actively helps authors create accessible output — through accessible templates, alt text prompts, accessibility checking, repair suggestions, and more.",
        "",
        "## Conformance Levels",
        "- **Level A** — Minimum conformance. Basic accessibility requirements.",
        "- **Level AA** — Standard target. Recommended for most tools.",
        "- **Level AAA** — Enhanced. Highest level of support.",
        "- **Level A/AA/AAA** — Some criteria scale with the WCAG level the tool targets.",
        "",
        "## Key principle for tool developers",
        "A conformant tool does not just avoid accessibility barriers — it actively guides authors toward creating accessible content and makes the accessible path the easiest path.",
      ].join("\n");
      return textResponse(text);
    },
  },

  {
    name: "list-parts",
    description: "List both parts of ATAG 2.0 with their descriptions and principle counts.",
    inputSchema: z.object({}),
    async handler() {
      const parts = getParts();
      const lines = ["# ATAG 2.0 Parts", ""];
      for (const part of parts) {
        const principleCount = part.principles.length;
        const guidelineCount = part.principles.reduce((n, p) => n + p.guidelines.length, 0);
        const scCount = part.principles.reduce(
          (n, p) => p.guidelines.reduce((m, g) => m + g.successCriteria.length, n),
          0
        );
        lines.push(`## Part ${part.id}: ${part.title}`);
        lines.push(part.description);
        lines.push(`- ${principleCount} principles, ${guidelineCount} guidelines, ${scCount} success criteria`);
        lines.push("");
      }
      return textResponse(lines.join("\n"));
    },
  },

  {
    name: "list-principles",
    description: "List ATAG 2.0 principles. Optionally filter by part (A or B).",
    inputSchema: z.object({
      part: partIdSchema.optional(),
    }),
    async handler(args) {
      const { part } = z.object({ part: partIdSchema.optional() }).parse(args);
      const principles = getAllPrinciples(part as PartId | undefined);
      const header = part ? `# Part ${part} Principles` : "# All ATAG 2.0 Principles";
      const lines = [header, ""];
      for (const p of principles) {
        const glCount = p.guidelines.length;
        lines.push(`## ${p.id}: ${p.title}`);
        lines.push(p.description);
        lines.push(`- ${glCount} guideline(s)`);
        lines.push("");
      }
      return textResponse(lines.join("\n"));
    },
  },

  {
    name: "list-guidelines",
    description:
      "List ATAG 2.0 guidelines. Optionally filter by part (A or B) and/or principle ID (e.g. 'A.3').",
    inputSchema: z.object({
      part: partIdSchema.optional(),
      principleId: z.string().optional().describe("Principle ID, e.g. 'A.3' or 'B.2'"),
    }),
    async handler(args) {
      const { part, principleId } = z
        .object({ part: partIdSchema.optional(), principleId: z.string().optional() })
        .parse(args);
      const guidelines = getAllGuidelines(part as PartId | undefined, principleId);
      if (guidelines.length === 0) {
        return textResponse("No guidelines found for the specified filters.");
      }
      const label = principleId ? `Principle ${principleId}` : part ? `Part ${part}` : "ATAG 2.0";
      const lines = [`# Guidelines — ${label}`, ""];
      for (const g of guidelines) {
        const scCount = g.successCriteria.length;
        lines.push(`## ${g.id}: ${g.title}`);
        lines.push(g.description);
        lines.push(
          `- ${scCount} success criteri${scCount === 1 ? "on" : "a"}: ` +
            g.successCriteria.map((sc) => `${sc.id} (${sc.level})`).join(", ")
        );
        lines.push("");
      }
      return textResponse(lines.join("\n"));
    },
  },

  {
    name: "list-success-criteria",
    description:
      "List ATAG 2.0 success criteria. Filter by part, principle ID, guideline ID, and/or conformance level.",
    inputSchema: z.object({
      part: partIdSchema.optional(),
      principleId: z.string().optional().describe("e.g. 'B.2'"),
      guidelineId: z.string().optional().describe("e.g. 'B.2.3'"),
      level: levelSchema.optional(),
    }),
    async handler(args) {
      const schema = z.object({
        part: partIdSchema.optional(),
        principleId: z.string().optional(),
        guidelineId: z.string().optional(),
        level: levelSchema.optional(),
      });
      const filters = schema.parse(args);
      const criteria = getAllCriteria(filters as { part?: PartId; principleId?: string; guidelineId?: string; level?: ConformanceLevel });
      if (criteria.length === 0) {
        return textResponse("No success criteria found for the specified filters.");
      }
      const lines = [`# Success Criteria (${criteria.length})`, ""];
      for (const sc of criteria) {
        lines.push(`- **${sc.id}** (Level ${sc.level}): ${sc.title}`);
      }
      return textResponse(lines.join("\n"));
    },
  },

  {
    name: "get-criterion",
    description:
      "Get full details for a specific ATAG 2.0 success criterion by ID (e.g. 'B.2.3.1' or 'A.3.1.2'), including description, conformance level, and implementation notes.",
    inputSchema: z.object({
      id: z.string().describe("Success criterion ID, e.g. 'B.2.3.1'"),
    }),
    async handler(args) {
      const { id } = z.object({ id: z.string() }).parse(args);
      const sc = findCriterion(id);
      if (!sc) {
        return textResponse(
          `No success criterion found with id '${id}'. Use list-success-criteria to browse all criteria.`
        );
      }
      return textResponse(formatCriterion(sc));
    },
  },

  {
    name: "get-guideline",
    description:
      "Get full details for a specific ATAG 2.0 guideline by ID (e.g. 'B.2.3'), including its description and all child success criteria.",
    inputSchema: z.object({
      id: z.string().describe("Guideline ID, e.g. 'B.2.3'"),
    }),
    async handler(args) {
      const { id } = z.object({ id: z.string() }).parse(args);
      const guideline = findGuideline(id);
      if (!guideline) {
        return textResponse(
          `No guideline found with id '${id}'. Use list-guidelines to browse all guidelines.`
        );
      }
      const lines = [formatGuideline(guideline), ""];
      for (const sc of guideline.successCriteria) {
        lines.push(formatCriterion(sc));
        lines.push("");
      }
      return textResponse(lines.join("\n"));
    },
  },

  {
    name: "get-criteria-by-level",
    description:
      "Get all ATAG 2.0 success criteria at a specific conformance level (A, AA, or AAA). Optionally filter by part.",
    inputSchema: z.object({
      level: levelSchema,
      part: partIdSchema.optional(),
    }),
    async handler(args) {
      const { level, part } = z
        .object({ level: levelSchema, part: partIdSchema.optional() })
        .parse(args);
      const criteria = getAllCriteria({ level: level as ConformanceLevel, part: part as PartId | undefined });
      const note =
        level === "A"
          ? "Note: Criteria marked 'A/AA/AAA' also apply at Level A when the tool targets WCAG Level A."
          : level === "AA"
          ? "Note: Criteria marked 'A/AA/AAA' also apply at Level AA."
          : "Note: Criteria marked 'A/AA/AAA' also apply at Level AAA.";
      const header = part
        ? `# Level ${level} Criteria — Part ${part} (${criteria.length})`
        : `# Level ${level} Criteria (${criteria.length})`;
      const lines = [header, "", note, ""];
      for (const sc of criteria) {
        lines.push(`- **${sc.id}** (${sc.level}): ${sc.title}`);
      }
      return textResponse(lines.join("\n"));
    },
  },

  {
    name: "search-atag",
    description:
      "Search across all ATAG 2.0 content (principles, guidelines, success criteria, glossary) using keywords.",
    inputSchema: z.object({
      query: z.string().describe("Search query, e.g. 'keyboard access' or 'alternative text'"),
    }),
    async handler(args) {
      const { query } = z.object({ query: z.string() }).parse(args);
      const results = search(query);
      if (results.length === 0) {
        return textResponse(`No results found for '${query}'.`);
      }
      const lines = [`# Search results for '${query}' (${results.length})`, ""];
      for (const r of results.slice(0, 20)) {
        if (r.type === "glossary") {
          lines.push(`- **[Glossary]** ${r.term}: ${r.snippet}`);
        } else {
          lines.push(`- **[${r.type}]** ${r.id} — ${r.title ?? r.term}: ${r.snippet}`);
        }
      }
      if (results.length > 20) {
        lines.push(`\n…and ${results.length - 20} more results. Refine your query for more specific results.`);
      }
      return textResponse(lines.join("\n"));
    },
  },

  {
    name: "list-glossary-terms",
    description: "List all ATAG 2.0 glossary terms.",
    inputSchema: z.object({}),
    async handler() {
      const terms = getGlossary();
      const lines = ["# ATAG 2.0 Glossary Terms", ""];
      for (const t of terms) {
        lines.push(`- **${t.term}**`);
      }
      return textResponse(lines.join("\n"));
    },
  },

  {
    name: "get-glossary-term",
    description: "Get the definition of a specific ATAG 2.0 term.",
    inputSchema: z.object({
      term: z.string().describe("The term to look up, e.g. 'authoring tool' or 'editing-view'"),
    }),
    async handler(args) {
      const { term } = z.object({ term: z.string() }).parse(args);
      const entry = findGlossaryTerm(term);
      if (!entry) {
        const all = getGlossary().map((t) => `'${t.term}'`).join(", ");
        return textResponse(
          `Term '${term}' not found. Available terms: ${all}`
        );
      }
      return textResponse(`## ${entry.term}\n\n${entry.definition}`);
    },
  },

  {
    name: "get-guidance",
    description:
      "Given a description of an authoring tool feature or scenario, return the most relevant ATAG 2.0 success criteria. Use this to find which criteria apply when building a specific feature.",
    inputSchema: z.object({
      description: z
        .string()
        .describe(
          "Describe the authoring tool feature or scenario, e.g. 'We are building an image upload dialog that lets authors insert images into content' or 'Our tool automatically generates HTML from a visual layout'"
        ),
    }),
    async handler(args) {
      const { description } = z.object({ description: z.string() }).parse(args);
      const criteria = getGuidance(description);
      if (criteria.length === 0) {
        return textResponse(
          "No specific criteria matched. Try describe-atag or list-success-criteria to browse all criteria."
        );
      }
      const lines = [
        `# Relevant ATAG criteria for: "${description}"`,
        "",
        "The following success criteria are most likely to apply based on your description. Review each to confirm applicability.",
        "",
      ];
      for (const sc of criteria) {
        lines.push(`## ${sc.id} (Level ${sc.level}): ${sc.title}`);
        lines.push(sc.description);
        if (sc.implementationNotes) {
          lines.push("", `*Notes:* ${sc.implementationNotes}`);
        }
        lines.push(`*Spec:* ${sc.url}`);
        lines.push("");
      }
      return textResponse(lines.join("\n"));
    },
  },
];

export function getToolDefinitions() {
  return tools.map((t) => ({
    name: t.name,
    description: t.description,
    inputSchema: zodToJsonSchema(t.inputSchema),
  }));
}

function zodToJsonSchema(schema: z.ZodTypeAny): object {
  if (schema instanceof z.ZodObject) {
    const shape = schema.shape as Record<string, z.ZodTypeAny>;
    const properties: Record<string, object> = {};
    const required: string[] = [];
    for (const [key, value] of Object.entries(shape)) {
      properties[key] = zodTypeToJsonSchema(value);
      if (!(value instanceof z.ZodOptional)) required.push(key);
    }
    return { type: "object", properties, required: required.length ? required : undefined };
  }
  return { type: "object", properties: {} };
}

function zodTypeToJsonSchema(schema: z.ZodTypeAny): object {
  if (schema instanceof z.ZodOptional) return zodTypeToJsonSchema(schema.unwrap());
  if (schema instanceof z.ZodEnum) {
    return { type: "string", enum: schema.options, description: schema.description };
  }
  if (schema instanceof z.ZodString) {
    return { type: "string", description: schema.description };
  }
  return { type: "string" };
}
