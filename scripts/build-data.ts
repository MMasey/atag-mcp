/**
 * Validates the existing data/atag.json for structural integrity.
 * Run after manually editing the data to catch mistakes early.
 *
 * To update the data when the W3C spec changes, edit data/atag.json directly
 * after reviewing the diff produced by scripts/check-updates.ts.
 */

import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import type { AtagData } from "../src/types.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_FILE = join(__dirname, "..", "data", "atag.json");

function validateData(data: AtagData): string[] {
  const errors: string[] = [];

  if (!data.version) errors.push("Missing version");
  if (!data.specUrl) errors.push("Missing specUrl");
  if (!Array.isArray(data.parts) || data.parts.length !== 2) {
    errors.push(`Expected 2 parts, got ${data.parts?.length}`);
  }

  const seenIds = new Set<string>();
  let scCount = 0;

  for (const part of data.parts ?? []) {
    if (!["A", "B"].includes(part.id)) errors.push(`Invalid part id: ${part.id}`);
    if (!part.title) errors.push(`Part ${part.id} missing title`);

    for (const principle of part.principles ?? []) {
      const expectedPrincPrefix = `${part.id}.`;
      if (!principle.id.startsWith(expectedPrincPrefix)) {
        errors.push(`Principle ${principle.id} does not belong to Part ${part.id}`);
      }

      for (const guideline of principle.guidelines ?? []) {
        if (!guideline.id.startsWith(principle.id + ".")) {
          errors.push(`Guideline ${guideline.id} does not belong to Principle ${principle.id}`);
        }

        for (const sc of guideline.successCriteria ?? []) {
          scCount++;
          if (!sc.id.startsWith(guideline.id + ".")) {
            errors.push(`SC ${sc.id} does not belong to Guideline ${guideline.id}`);
          }
          if (seenIds.has(sc.id)) errors.push(`Duplicate SC id: ${sc.id}`);
          seenIds.add(sc.id);
          if (!sc.title) errors.push(`SC ${sc.id} missing title`);
          if (!sc.level) errors.push(`SC ${sc.id} missing level`);
          if (!sc.description) errors.push(`SC ${sc.id} missing description`);
          if (!sc.url) errors.push(`SC ${sc.id} missing url`);
          if (!["A", "AA", "AAA", "A/AA/AAA"].includes(sc.level)) {
            errors.push(`SC ${sc.id} has invalid level: ${sc.level}`);
          }
        }
      }
    }
  }

  if (scCount < 50) {
    errors.push(`Only ${scCount} success criteria found — expected 57+`);
  }

  if (!Array.isArray(data.glossary) || data.glossary.length < 10) {
    errors.push(`Too few glossary terms: ${data.glossary?.length}`);
  }

  return errors;
}

const raw = readFileSync(DATA_FILE, "utf-8");
const data: AtagData = JSON.parse(raw);

const errors = validateData(data);

let scCount = 0;
for (const part of data.parts) {
  for (const p of part.principles) {
    for (const g of p.guidelines) {
      scCount += g.successCriteria.length;
    }
  }
}

console.log("data/atag.json validation");
console.log(`  Version:          ATAG ${data.version}`);
console.log(`  Parts:            ${data.parts.length}`);
console.log(`  Principles:       ${data.parts.reduce((n, p) => n + p.principles.length, 0)}`);
console.log(`  Guidelines:       ${data.parts.reduce((n, p) => p.principles.reduce((m, pr) => m + pr.guidelines.length, n), 0)}`);
console.log(`  Success criteria: ${scCount}`);
console.log(`  Glossary terms:   ${data.glossary.length}`);
console.log(`  Generated:        ${data.generatedAt}`);

if (errors.length > 0) {
  console.error(`\n${errors.length} validation error(s):`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
} else {
  console.log("\n✓ All checks passed");
}
