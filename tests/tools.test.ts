import { describe, it, expect } from "vitest";
import { tools } from "../src/tools.js";

function findTool(name: string) {
  const tool = tools.find((t) => t.name === name);
  if (!tool) throw new Error(`Tool not found: ${name}`);
  return tool;
}

describe("Tool registry", () => {
  it("exports 13 tools", () => {
    expect(tools).toHaveLength(13);
  });

  it("all tools have name, description, inputSchema, and handler", () => {
    for (const tool of tools) {
      expect(tool.name).toBeTruthy();
      expect(tool.description).toBeTruthy();
      expect(tool.inputSchema).toBeDefined();
      expect(typeof tool.handler).toBe("function");
    }
  });

  it("all tool names are unique", () => {
    const names = tools.map((t) => t.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("get-server-info", () => {
  it("returns stats text", async () => {
    const tool = findTool("get-server-info");
    const result = await tool.handler({});
    const text = result.content[0].text;
    expect(text).toContain("ATAG");
    expect(text).toContain("Success Criteria");
  });
});

describe("explain-atag", () => {
  it("explains the two-part structure", async () => {
    const tool = findTool("explain-atag");
    const result = await tool.handler({});
    const text = result.content[0].text;
    expect(text).toContain("Part A");
    expect(text).toContain("Part B");
    expect(text).toContain("WCAG");
  });
});

describe("list-parts", () => {
  it("lists both parts", async () => {
    const tool = findTool("list-parts");
    const result = await tool.handler({});
    const text = result.content[0].text;
    expect(text).toContain("Part A");
    expect(text).toContain("Part B");
  });
});

describe("list-principles", () => {
  it("lists all 8 principles when no filter", async () => {
    const tool = findTool("list-principles");
    const result = await tool.handler({});
    const text = result.content[0].text;
    expect(text).toContain("A.1");
    expect(text).toContain("B.4");
  });

  it("filters by Part A", async () => {
    const tool = findTool("list-principles");
    const result = await tool.handler({ part: "A" });
    const text = result.content[0].text;
    expect(text).toContain("A.1");
    expect(text).not.toContain("B.1");
  });

  it("filters by Part B", async () => {
    const tool = findTool("list-principles");
    const result = await tool.handler({ part: "B" });
    const text = result.content[0].text;
    expect(text).toContain("B.1");
    expect(text).not.toContain("A.1");
  });
});

describe("list-guidelines", () => {
  it("returns guidelines for Part A", async () => {
    const tool = findTool("list-guidelines");
    const result = await tool.handler({ part: "A" });
    const text = result.content[0].text;
    expect(text).toContain("A.1.1");
    expect(text).not.toContain("B.1.1");
  });

  it("returns guidelines for a specific principle", async () => {
    const tool = findTool("list-guidelines");
    const result = await tool.handler({ principleId: "B.2" });
    const text = result.content[0].text;
    expect(text).toContain("B.2.1");
    expect(text).toContain("B.2.3");
    expect(text).not.toContain("B.1.");
  });
});

describe("list-success-criteria", () => {
  it("returns all criteria with no filter", async () => {
    const tool = findTool("list-success-criteria");
    const result = await tool.handler({});
    const text = result.content[0].text;
    expect(text).toContain("A.1.1.1");
    expect(text).toContain("B.4.2.4");
  });

  it("filters by Level AA", async () => {
    const tool = findTool("list-success-criteria");
    const result = await tool.handler({ level: "AA" });
    const text = result.content[0].text;
    expect(text).toContain("AA");
    expect(text).not.toContain("Level AAA");
  });

  it("filters by Part B guideline", async () => {
    const tool = findTool("list-success-criteria");
    const result = await tool.handler({ guidelineId: "B.2.3" });
    const text = result.content[0].text;
    expect(text).toContain("B.2.3.1");
    expect(text).not.toContain("A.");
  });
});

describe("get-criterion", () => {
  it("returns details for A.1.1.1", async () => {
    const tool = findTool("get-criterion");
    const result = await tool.handler({ id: "A.1.1.1" });
    const text = result.content[0].text;
    expect(text).toContain("A.1.1.1");
    expect(text).toContain("WCAG");
  });

  it("returns details for B.2.3.1", async () => {
    const tool = findTool("get-criterion");
    const result = await tool.handler({ id: "B.2.3.1" });
    const text = result.content[0].text;
    expect(text).toContain("B.2.3.1");
    expect(text).toContain("Level");
  });

  it("returns not-found message for unknown id", async () => {
    const tool = findTool("get-criterion");
    const result = await tool.handler({ id: "Z.9.9.9" });
    expect(result.content[0].text).toContain("No success criterion found");
  });
});

describe("get-guideline", () => {
  it("returns guideline B.2.3 with child SCs", async () => {
    const tool = findTool("get-guideline");
    const result = await tool.handler({ id: "B.2.3" });
    const text = result.content[0].text;
    expect(text).toContain("B.2.3");
    expect(text).toContain("B.2.3.1");
  });

  it("returns not-found message for unknown id", async () => {
    const tool = findTool("get-guideline");
    const result = await tool.handler({ id: "Z.9.9" });
    expect(result.content[0].text).toContain("No guideline found");
  });
});

describe("get-criteria-by-level", () => {
  it("returns Level A criteria", async () => {
    const tool = findTool("get-criteria-by-level");
    const result = await tool.handler({ level: "A" });
    const text = result.content[0].text;
    expect(text).toContain("Level A");
  });

  it("filters by part when combined", async () => {
    const tool = findTool("get-criteria-by-level");
    const result = await tool.handler({ level: "AA", part: "B" });
    const text = result.content[0].text;
    expect(text).toContain("Part B");
    expect(text).not.toMatch(/\bA\.\d+\.\d+\.\d+/);
  });
});

describe("search-atag", () => {
  it("returns results for 'keyboard'", async () => {
    const tool = findTool("search-atag");
    const result = await tool.handler({ query: "keyboard" });
    const text = result.content[0].text;
    expect(text).toContain("keyboard");
    expect(text).not.toContain("No results found");
  });

  it("returns no-results message for nonsense query", async () => {
    const tool = findTool("search-atag");
    const result = await tool.handler({ query: "xyzzy frobnicator wumbo" });
    expect(result.content[0].text).toContain("No results found");
  });
});

describe("list-glossary-terms", () => {
  it("lists terms", async () => {
    const tool = findTool("list-glossary-terms");
    const result = await tool.handler({});
    expect(result.content[0].text).toContain("authoring tool");
  });
});

describe("get-glossary-term", () => {
  it("returns definition for 'authoring tool'", async () => {
    const tool = findTool("get-glossary-term");
    const result = await tool.handler({ term: "authoring tool" });
    const text = result.content[0].text;
    expect(text).toContain("authoring tool");
    expect(text).toContain("web content");
  });

  it("returns not-found message for unknown term", async () => {
    const tool = findTool("get-glossary-term");
    const result = await tool.handler({ term: "flibbertigibbet" });
    expect(result.content[0].text).toContain("not found");
  });
});

describe("get-guidance", () => {
  it("returns criteria for image alt text scenario", async () => {
    const tool = findTool("get-guidance");
    const result = await tool.handler({
      description: "We are building a dialog for inserting images with alt text fields",
    });
    const text = result.content[0].text;
    expect(text).toContain("B.2.3");
  });

  it("returns criteria for keyboard scenario", async () => {
    const tool = findTool("get-guidance");
    const result = await tool.handler({
      description: "Adding keyboard shortcuts and navigation to the authoring interface",
    });
    const text = result.content[0].text;
    expect(text).toContain("A.3.1");
  });

  it("includes spec URLs in output", async () => {
    const tool = findTool("get-guidance");
    const result = await tool.handler({ description: "accessibility checker for content" });
    expect(result.content[0].text).toContain("w3.org");
  });
});
