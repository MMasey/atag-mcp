import { describe, it, expect } from "vitest";
import {
  loadData,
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
} from "../src/data-helpers.js";

describe("loadData", () => {
  it("loads without error", () => {
    const data = loadData();
    expect(data).toBeDefined();
    expect(data.version).toBe("2.0");
  });

  it("returns cached instance on second call", () => {
    expect(loadData()).toBe(loadData());
  });
});

describe("getParts", () => {
  it("returns exactly 2 parts", () => {
    expect(getParts()).toHaveLength(2);
  });

  it("returns Part A and Part B", () => {
    const ids = getParts().map((p) => p.id);
    expect(ids).toContain("A");
    expect(ids).toContain("B");
  });
});

describe("getPart", () => {
  it("finds Part A", () => {
    const part = getPart("A");
    expect(part).toBeDefined();
    expect(part!.id).toBe("A");
  });

  it("finds Part B", () => {
    const part = getPart("B");
    expect(part).toBeDefined();
    expect(part!.id).toBe("B");
  });
});

describe("getAllPrinciples", () => {
  it("returns 8 principles total", () => {
    expect(getAllPrinciples()).toHaveLength(8);
  });

  it("returns 4 Part A principles", () => {
    expect(getAllPrinciples("A")).toHaveLength(4);
  });

  it("returns 4 Part B principles", () => {
    expect(getAllPrinciples("B")).toHaveLength(4);
  });

  it("Part A principles have ids starting with A", () => {
    for (const p of getAllPrinciples("A")) {
      expect(p.id).toMatch(/^A\.\d+$/);
    }
  });
});

describe("findPrinciple", () => {
  it("finds A.1", () => {
    const p = findPrinciple("A.1");
    expect(p).toBeDefined();
    expect(p!.id).toBe("A.1");
  });

  it("finds B.2", () => {
    const p = findPrinciple("B.2");
    expect(p).toBeDefined();
  });

  it("returns undefined for unknown id", () => {
    expect(findPrinciple("X.9")).toBeUndefined();
  });
});

describe("getAllGuidelines", () => {
  it("returns guidelines for Part A only", () => {
    const guidelines = getAllGuidelines("A");
    for (const g of guidelines) {
      expect(g.id).toMatch(/^A\./);
    }
  });

  it("returns guidelines for a specific principle", () => {
    const guidelines = getAllGuidelines(undefined, "A.3");
    expect(guidelines.length).toBeGreaterThan(0);
    for (const g of guidelines) {
      expect(g.id).toMatch(/^A\.3\./);
    }
  });
});

describe("findGuideline", () => {
  it("finds A.3.1", () => {
    const g = findGuideline("A.3.1");
    expect(g).toBeDefined();
    expect(g!.id).toBe("A.3.1");
  });

  it("finds B.2.3", () => {
    const g = findGuideline("B.2.3");
    expect(g).toBeDefined();
    expect(g!.successCriteria.length).toBeGreaterThan(0);
  });

  it("returns undefined for unknown id", () => {
    expect(findGuideline("Z.9.9")).toBeUndefined();
  });
});

describe("getAllCriteria", () => {
  it("returns 50+ total criteria", () => {
    expect(getAllCriteria().length).toBeGreaterThanOrEqual(50);
  });

  it("filters by Part B", () => {
    const criteria = getAllCriteria({ part: "B" });
    expect(criteria.length).toBeGreaterThan(0);
    for (const sc of criteria) {
      expect(sc.id).toMatch(/^B\./);
    }
  });

  it("filters by Level AA (excluding A/AA/AAA)", () => {
    const criteria = getAllCriteria({ level: "AA" });
    expect(criteria.length).toBeGreaterThan(0);
    for (const sc of criteria) {
      expect(["AA", "A/AA/AAA"]).toContain(sc.level);
    }
  });

  it("filters by guideline id", () => {
    const criteria = getAllCriteria({ guidelineId: "B.2.3" });
    expect(criteria.length).toBeGreaterThan(0);
    for (const sc of criteria) {
      expect(sc.id).toMatch(/^B\.2\.3\./);
    }
  });
});

describe("findCriterion", () => {
  it("finds A.1.1.1", () => {
    const sc = findCriterion("A.1.1.1");
    expect(sc).toBeDefined();
    expect(sc!.id).toBe("A.1.1.1");
  });

  it("finds B.2.3.1", () => {
    const sc = findCriterion("B.2.3.1");
    expect(sc).toBeDefined();
    expect(sc!.level).toBeDefined();
    expect(sc!.description.length).toBeGreaterThan(10);
  });

  it("is case-insensitive", () => {
    expect(findCriterion("b.2.3.1")).toBeDefined();
    expect(findCriterion("B.2.3.1")).toBeDefined();
  });

  it("returns undefined for unknown id", () => {
    expect(findCriterion("Z.9.9.9")).toBeUndefined();
  });
});

describe("getGlossary", () => {
  it("returns 10+ terms", () => {
    expect(getGlossary().length).toBeGreaterThanOrEqual(10);
  });
});

describe("findGlossaryTerm", () => {
  it("finds 'authoring tool'", () => {
    const entry = findGlossaryTerm("authoring tool");
    expect(entry).toBeDefined();
    expect(entry!.definition.length).toBeGreaterThan(10);
  });

  it("is case-insensitive", () => {
    expect(findGlossaryTerm("Authoring Tool")).toBeDefined();
  });

  it("returns undefined for unknown term", () => {
    expect(findGlossaryTerm("totally not a term xyz")).toBeUndefined();
  });
});

describe("search", () => {
  it("returns results for 'keyboard'", () => {
    const results = search("keyboard");
    expect(results.length).toBeGreaterThan(0);
  });

  it("returns criteria type results", () => {
    const results = search("keyboard access");
    const types = results.map((r) => r.type);
    expect(types).toContain("criterion");
  });

  it("returns empty array for very short query", () => {
    const results = search("ab");
    expect(results).toHaveLength(0);
  });

  it("results are ordered by score descending", () => {
    const results = search("keyboard");
    for (let i = 1; i < results.length; i++) {
      expect(results[i].score).toBeLessThanOrEqual(results[i - 1].score);
    }
  });

  it("finds alternative content criteria", () => {
    const results = search("alternative content non-text");
    const ids = results.filter((r) => r.type === "criterion").map((r) => r.id);
    expect(ids.some((id) => id?.startsWith("B.2.3"))).toBe(true);
  });
});

describe("getGuidance", () => {
  it("returns results for image insertion scenario", () => {
    const criteria = getGuidance("image upload dialog for inserting images with alt text");
    expect(criteria.length).toBeGreaterThan(0);
  });

  it("returns B.2.3 criteria for alternative content scenario", () => {
    const criteria = getGuidance("adding alternative text for images and non-text content");
    const ids = criteria.map((sc) => sc.id);
    expect(ids.some((id) => id.startsWith("B.2.3"))).toBe(true);
  });

  it("returns results for keyboard accessibility scenario", () => {
    const criteria = getGuidance("keyboard navigation and shortcut keys in the editor");
    const ids = criteria.map((sc) => sc.id);
    expect(ids.some((id) => id.startsWith("A.3.1"))).toBe(true);
  });

  it("returns at most 10 results", () => {
    expect(getGuidance("accessibility content author tool").length).toBeLessThanOrEqual(10);
  });
});

describe("getStats", () => {
  it("returns valid stats", () => {
    const stats = getStats();
    expect(stats.version).toBe("2.0");
    expect(stats.parts).toBe(2);
    expect(stats.principles).toBe(8);
    expect(stats.guidelines).toBeGreaterThan(20);
    expect(stats.criteria).toBeGreaterThanOrEqual(50);
    expect(stats.glossaryTerms).toBeGreaterThanOrEqual(10);
  });
});
