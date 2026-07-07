# ATAG MCP

An MCP (Model Context Protocol) server that provides guidance on [ATAG 2.0](https://www.w3.org/TR/ATAG20/) — the W3C Authoring Tool Accessibility Guidelines — to help authoring tool developers build more accessible software.

## What is ATAG?

ATAG 2.0 defines how authoring tools (rich-text editors, CMSes, IDEs, website builders, etc.) should:

- **Part A** — Be accessible to authors with disabilities (the tool's own UI)
- **Part B** — Help authors produce accessible web content (alt text prompts, accessibility checkers, accessible templates, etc.)

## Tools

| Tool | Description |
|---|---|
| `get-server-info` | Dataset statistics and attribution |
| `explain-atag` | Overview of ATAG, how it differs from WCAG, and its two-part structure |
| `list-parts` | Part A and Part B summaries |
| `list-principles` | All 8 principles, filterable by part |
| `list-guidelines` | All 24 guidelines, filterable by part or principle |
| `list-success-criteria` | All 63 success criteria, filterable by part, principle, guideline, or level |
| `get-criterion` | Full details for a specific SC (e.g. `B.2.3.1`) |
| `get-guideline` | Full guideline details with all child success criteria |
| `get-criteria-by-level` | All criteria at Level A, AA, or AAA |
| `search-atag` | Keyword search across all ATAG content |
| `list-glossary-terms` | All ATAG glossary terms |
| `get-glossary-term` | Definition of a specific ATAG term |
| `get-guidance` | **Key tool** — describe a feature you're building and get the most relevant ATAG criteria |

## Setup

No local install required — add the config below and your MCP client will fetch the package automatically via npx.

### Claude Desktop

Edit `~/Library/Application Support/Claude/claude_desktop_config.json` (macOS) or `%APPDATA%\Claude\claude_desktop_config.json` (Windows):

```json
{
  "mcpServers": {
    "atag-mcp": {
      "command": "npx",
      "args": ["-y", "atag-mcp"]
    }
  }
}
```

### VS Code (Claude extension)

```json
{
  "mcp": {
    "servers": {
      "atag-mcp": {
        "type": "stdio",
        "command": "npx",
        "args": ["-y", "atag-mcp"]
      }
    }
  }
}
```

### Local development install

```bash
npm install
npm run build
# then point your config to dist/index.js directly
```

## Usage examples

Ask Claude:

- *"What ATAG criteria apply to an image insertion dialog?"* → uses `get-guidance`
- *"Show me all Level A criteria from Part B"* → uses `get-criteria-by-level`
- *"Explain guideline B.3.1"* → uses `get-guideline`
- *"What does 'editing-view' mean in ATAG?"* → uses `get-glossary-term`
- *"Search ATAG for keyboard access"* → uses `search-atag`

## Development

```bash
npm run dev          # Run server directly with tsx (no compile step)
npm test             # Run all tests
npm run test:watch   # Watch mode
npm run validate-data  # Validate data/atag.json structure
npm run check-updates  # Check if W3C spec has changed
```

## Releasing

Versioning uses standard npm version bumps. Pushing a `v*` tag triggers the GitHub Actions publish workflow, which runs tests and publishes to npm automatically.

```bash
npm version patch   # bug fixes:    1.0.0 → 1.0.1
npm version minor   # new features: 1.0.0 → 1.1.0
npm version major   # breaking:     1.0.0 → 2.0.0

git push && git push --tags
```

**One-time setup** (do this before the first release):
1. Create an npm account at https://www.npmjs.com if you don't have one
2. Generate a token: npmjs.com → Profile → Access Tokens → Generate New Token → **Granular Access Token** → set package `atag-mcp` write access
3. Add it to your GitHub repo: Settings → Secrets and variables → Actions → New secret → name it `NPM_TOKEN`

## Keeping data current

The ATAG 2.0 spec is captured in `data/atag.json`. The GitHub Actions workflow (`.github/workflows/update-atag.yml`) runs weekly and opens an issue if the W3C spec content changes.

To update manually:

1. Review changes at https://www.w3.org/TR/ATAG20/
2. Edit `data/atag.json` with the changes
3. Run `npm run validate-data` to check structure
4. Run `npm run check-updates -- --save` to update the stored hash

## Data

- **Version:** ATAG 2.0
- **Specification:** https://www.w3.org/TR/ATAG20/
- **Parts:** 2 (Part A + Part B)
- **Principles:** 8
- **Guidelines:** 24
- **Success Criteria:** 63
- **Glossary Terms:** 18

## License

MIT
