/**
 * Fetches the live W3C ATAG 2.0 spec and compares a content hash against the
 * stored baseline. Exits non-zero when a change is detected so CI can open an
 * issue prompting a human to review and update data/atag.json.
 *
 * Usage:
 *   npm run check-updates          — check for changes, print report
 *   npm run check-updates -- --save — update the stored hash to the current spec
 */

import { createHash } from "crypto";
import { readFileSync, writeFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const HASH_FILE = join(__dirname, "..", "data", "spec-hash.txt");

const SPEC_URL = "https://www.w3.org/TR/ATAG20/";
const IMPL_URL = "https://www.w3.org/TR/IMPLEMENTING-ATAG20/";

async function fetchText(url: string): Promise<string> {
  console.log(`Fetching ${url}…`);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.text();
}

/** Extract stable content from the HTML (strip dates/timestamps to avoid false positives). */
function extractStableContent(html: string): string {
  return html
    .replace(/<!--.*?-->/gs, "")           // strip HTML comments (may contain dates)
    .replace(/<meta[^>]*>/gi, "")          // strip meta tags
    .replace(/\s+/g, " ")
    .trim();
}

function hashContent(content: string): string {
  return createHash("sha256").update(content).digest("hex");
}

async function main() {
  const saveMode = process.argv.includes("--save");

  const [specHtml, implHtml] = await Promise.all([
    fetchText(SPEC_URL),
    fetchText(IMPL_URL),
  ]);

  const combined = extractStableContent(specHtml) + extractStableContent(implHtml);
  const currentHash = hashContent(combined);

  if (saveMode) {
    writeFileSync(HASH_FILE, currentHash, "utf-8");
    console.log(`Saved new hash: ${currentHash}`);
    return;
  }

  if (!existsSync(HASH_FILE)) {
    console.log("No baseline hash found. Run with --save to create one.");
    writeFileSync(HASH_FILE, currentHash, "utf-8");
    console.log(`Saved initial hash: ${currentHash}`);
    return;
  }

  const storedHash = readFileSync(HASH_FILE, "utf-8").trim();

  if (currentHash === storedHash) {
    console.log("✓ No changes detected in the W3C ATAG spec.");
  } else {
    console.error("⚠ W3C ATAG spec content has changed!");
    console.error(`  Stored hash:  ${storedHash}`);
    console.error(`  Current hash: ${currentHash}`);
    console.error("");
    console.error("Action required:");
    console.error("  1. Review the changes at " + SPEC_URL);
    console.error("  2. Update data/atag.json to reflect any new or modified criteria");
    console.error("  3. Run: npm run check-updates -- --save");
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
