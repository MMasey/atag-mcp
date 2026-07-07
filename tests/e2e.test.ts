import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

/**
 * End-to-end tests: spawn the actual server as a child process over stdio
 * (exactly how an MCP client like Claude Desktop launches it) and drive it
 * through the MCP protocol via the official client SDK.
 */

let client: Client;

function getText(result: Awaited<ReturnType<Client["callTool"]>>): string {
  const content = result.content as Array<{ type: string; text?: string }>;
  expect(content.length).toBeGreaterThan(0);
  expect(content[0].type).toBe("text");
  return content[0].text ?? "";
}

beforeAll(async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    // Run the TypeScript source directly via the tsx loader so the E2E
    // suite works without a prior `npm run build`.
    args: ["--import", "tsx", join(projectRoot, "src", "index.ts")],
    cwd: projectRoot,
  });
  client = new Client({ name: "e2e-test-client", version: "1.0.0" });
  await client.connect(transport);
}, 30_000);

afterAll(async () => {
  await client?.close();
});

describe("MCP protocol handshake", () => {
  it("lists all 13 tools with valid schemas", async () => {
    const { tools } = await client.listTools();
    expect(tools).toHaveLength(13);
    for (const tool of tools) {
      expect(tool.name).toBeTruthy();
      expect(tool.description).toBeTruthy();
      expect(tool.inputSchema.type).toBe("object");
    }
    const names = tools.map((t) => t.name);
    expect(names).toContain("get-guidance");
    expect(names).toContain("search-atag");
    expect(names).toContain("get-criterion");
  });

  it("rejects calls to unknown tools", async () => {
    await expect(
      client.callTool({ name: "not-a-real-tool", arguments: {} })
    ).rejects.toThrow(/Unknown tool/);
  });
});

describe("Scenario: developer adds an image-upload dialog to a CMS", () => {
  // Simulates the tool-call sequence an AI assistant would make when asked:
  // "I'm building an image upload dialog for our CMS. What does ATAG 2.0
  //  require, and give me a Level A conformance checklist."

  it("step 1 — get-guidance surfaces the alternative-content criteria", async () => {
    const result = await client.callTool({
      name: "get-guidance",
      arguments: {
        description:
          "We are building an image upload dialog that lets authors insert images into page content, including a field for alternative text",
      },
    });
    const text = getText(result);
    // The core requirement for image insertion: editable text alternatives
    expect(text).toContain("B.2.3.1");
    expect(text).toMatch(/Level A/);
    expect(text).toContain("w3.org");
  });

  it("step 2 — get-criterion drills into B.2.3.1 for implementation detail", async () => {
    const result = await client.callTool({
      name: "get-criterion",
      arguments: { id: "B.2.3.1" },
    });
    const text = getText(result);
    expect(text).toContain("Alternative Content is Editable");
    expect(text).toContain("A/AA/AAA");
    expect(text).toContain("programmatically associated text alternatives");
    expect(text).toContain("https://www.w3.org/TR/ATAG20/#b231");
  });

  it("step 3 — get-guideline shows the sibling criteria the feature must also consider", async () => {
    const result = await client.callTool({
      name: "get-guideline",
      arguments: { id: "B.2.3" },
    });
    const text = getText(result);
    // Auto-repair restrictions and save-for-reuse live in the same guideline
    expect(text).toContain("B.2.3.2");
    expect(text).toContain("B.2.3.3");
  });

  it("step 4 — get-criteria-by-level builds a Part B Level A conformance checklist", async () => {
    const result = await client.callTool({
      name: "get-criteria-by-level",
      arguments: { level: "A", part: "B" },
    });
    const text = getText(result);
    expect(text).toContain("Part B");
    expect(text).toContain("B.2.3.2"); // auto-repair restriction is Level A
    expect(text).not.toMatch(/\bA\.\d+\.\d+\.\d+/); // no Part A criteria leak in
  });

  it("step 5 — get-glossary-term clarifies 'alternative content'", async () => {
    const result = await client.callTool({
      name: "get-glossary-term",
      arguments: { term: "alternative content" },
    });
    const text = getText(result);
    expect(text.toLowerCase()).toContain("alternative content");
    expect(text.length).toBeGreaterThan(50);
  });
});

describe("Scenario: making the editor toolbar keyboard-accessible", () => {
  it("get-guidance routes Part A UI questions to keyboard criteria", async () => {
    const result = await client.callTool({
      name: "get-guidance",
      arguments: {
        description:
          "Adding keyboard shortcuts and keyboard navigation to the editing toolbar of our authoring interface",
      },
    });
    const text = getText(result);
    expect(text).toMatch(/A\.3\.1/);
  });

  it("search-atag finds keyboard content across the spec", async () => {
    const result = await client.callTool({
      name: "search-atag",
      arguments: { query: "keyboard access" },
    });
    const text = getText(result);
    expect(text).not.toContain("No results found");
    expect(text.toLowerCase()).toContain("keyboard");
  });
});
