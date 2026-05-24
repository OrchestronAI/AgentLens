# AgentLens — Competitive Feature Roadmap

> **References**
> - [AgentLens](https://github.com/rajaraghvendra/AgentLens) — this project
> - [CodeBurn](https://github.com/getagentseal/codeburn) — 2.7k ⭐ competitor
> - [ccusage](https://github.com/ryoppippi/ccusage) — 14.2k ⭐ market leader
> - [LiteLLM pricing](https://github.com/BerriAI/litellm) — shared pricing source
> - [Frankfurter API](https://www.frankfurter.app/) — free exchange rates (ECB data)

---

## Current Unique Strengths (Defend These)

These are features neither CodeBurn nor ccusage has. Every phase below should
reference back to these anchors — they are the moat.

| Feature | Status | Why It Matters |
|---|---|---|
| VS Code extension (live status bar) | ✅ Shipped | Only AI cost tool with IDE presence |
| MCP server health & intelligence | ✅ Shipped | MCP adoption is accelerating; no competitor tracks this |
| Active optimization alerts (all 4 surfaces) | ✅ Shipped | Cross-surface alerting is unique |
| Budget management (`budget:set/status/reset`) | ✅ Shipped | Foundation for team/org billing later |
| Incremental parsing cache | ✅ Shipped | Faster re-runs; no competitor has this |
| Daily/weekly advice digests | ✅ Shipped | Proactive guidance, not just reactive metrics |

---

## Phase 1 — Close Critical Gaps
**Timeline: Weeks 1–3**
**Goal: Match the table-stakes features developers check before trusting a tool.**

These are the reasons someone opens ccusage or CodeBurn instead of AgentLens today.

### 1.1 — 5-Hour Billing Blocks ⚡ Highest Priority

Claude bills in 5-hour rolling windows, not calendar hours. ccusage surfaced this
and it's their most-cited viral feature. Without it, AgentLens's cost figures can
mislead users during an active session.

**What to build:**
- `agentlens blocks` command showing active and recent 5-hour windows
- Current window progress bar (tokens used / window limit)
- Alert when approaching the window ceiling

**References:**
- ccusage implementation: [`packages/ccusage/src/commands/blocks.ts`](https://github.com/ryoppippi/ccusage/tree/main/packages)
- ccusage blocks docs: [ccusage.com](https://ccusage.com/)
- Claude billing docs: [Anthropic pricing](https://www.anthropic.com/pricing)

---

### 1.2 — Statusline / Hooks Integration

A compact one-liner that developers embed in Claude Code's status bar hook. This
is a daily touchpoint — keeps users coming back without opening the full dashboard.

**What to build:**
- `agentlens statusline` command — outputs compact text for shell hooks
- Format: `$0.84 today · 3.2k tokens · ⚡ 72% cache`
- Support `--format json` for custom hook scripts

**References:**
- ccusage statusline: [`packages/ccusage/src/commands/statusline.ts`](https://github.com/ryoppippi/ccusage/tree/main/packages)
- Claude Code hooks docs: [docs.anthropic.com](https://docs.anthropic.com/en/docs/claude-code/hooks)

---

### 1.3 — Date Range Flags (`--from` / `--to` / `--timezone`)

Every report command should support exact date windows and timezone-aware
grouping. Without this, users in non-UTC timezones see wrong daily boundaries.

**What to build:**
- `--from YYYY-MM-DD` and `--to YYYY-MM-DD` on all commands
- `--timezone <tz>` (e.g. `Asia/Kolkata`, `America/New_York`)
- Store timezone preference in config file

**References:**
- CodeBurn date range: [`src/cli.ts#L145`](https://github.com/getagentseal/codeburn/blob/main/src/cli.ts)
- ccusage timezone: [`packages/ccusage/src/options.ts`](https://github.com/ryoppippi/ccusage/tree/main/packages)
- Node.js `Intl.DateTimeFormat` for timezone resolution

---

### 1.4 — Project Filtering (`--project` / `--exclude`)

Developers work across multiple repos. Filtering by project name turns a
wall-of-data report into a per-project cost breakdown.

**What to build:**
- `--project <name>` — case-insensitive substring match (repeatable)
- `--exclude <name>` — inverse filter (repeatable)
- Both flags apply to all commands: `report`, `status`, `optimize`, `tools`, `digest`

**References:**
- CodeBurn implementation: [`src/cli.ts`](https://github.com/getagentseal/codeburn/blob/main/src/cli.ts)
- ccusage `--project` flag: [`packages/ccusage`](https://github.com/ryoppippi/ccusage/tree/main/packages)

---

### 1.5 — Config File + JSON Schema Validation

A `agentlens.json` config file with IDE autocomplete means users set their
preferred provider, timezone, and period once — not on every command.

**What to build:**
- `~/.config/agentlens/config.json` (XDG-compliant path)
- JSON schema published to SchemaStore for IDE autocomplete
- `agentlens config set <key> <value>` command
- Keys: `provider`, `timezone`, `defaultPeriod`, `outputFormat`, `budget`

**References:**
- ccusage config: [`packages/ccusage/src/config.ts`](https://github.com/ryoppippi/ccusage/tree/main/packages)
- ccusage example config: [`ccusage.example.json`](https://github.com/ryoppippi/ccusage/blob/main/ccusage.example.json)
- CodeBurn config: [`src/config.ts`](https://github.com/getagentseal/codeburn/blob/main/src/config.ts)
- SchemaStore submission: [schemastore.org/api](https://www.schemastore.org/api)

---

### 1.6 — Offline Mode (`--offline`)

When LiteLLM pricing endpoint is down or the user is on a flight, the tool should
still work using its last-cached pricing data.

**What to build:**
- `--offline` flag: use cached `~/.cache/agentlens/prices.json` if present
- Cache TTL: 24 hours (same as CodeBurn/ccusage)
- Graceful degradation message if cache is stale

**References:**
- ccusage offline: [`packages/ccusage/src/pricing.ts`](https://github.com/ryoppippi/ccusage/tree/main/packages)
- LiteLLM model prices JSON: [github.com/BerriAI/litellm](https://github.com/BerriAI/litellm/blob/main/model_prices_and_context_window.json)

---

## Phase 2 — Compete Head-to-Head
**Timeline: Weeks 4–8**
**Goal: Reach full parity with CodeBurn's polish and ccusage's ecosystem breadth.**

### 2.1 — A–F Setup Health Grade

Elevate the `optimize` command with a single letter grade that summarises the
user's Claude Code setup quality. Also track findings across runs (new /
improving / resolved) so users see progress over time.

**What to build:**
- Scoring rubric: cache hit %, CLAUDE.md size, unused MCP servers, ghost skills
- Grade A–F with weighted criteria
- `agentlens optimize --history` to show trend across last 5 scans
- Findings tagged: `new` / `improving` / `resolved` / `regressed`

**References:**
- CodeBurn optimize: [`src/optimize.ts`](https://github.com/getagentseal/codeburn) (inspect locally)
- CodeBurn A–F grade logic: same file
- Existing AgentLens optimizer: [`src/core/optimizer`](https://github.com/rajaraghvendra/AgentLens/tree/main/src)

---

### 2.2 — Dashboard Auto-Refresh

Live monitoring during an active coding session. The dashboard should update
without a manual reload.

**What to build:**
- `--refresh <seconds>` flag on `agentlens dashboard` and `agentlens report`
- Default: off. Suggested value shown in help: `--refresh 60`
- FSEvents (macOS) + polling fallback for Linux/Windows

**References:**
- CodeBurn auto-refresh: [`src/dashboard.tsx`](https://github.com/getagentseal/codeburn) — uses FSEvents + 60s poll
- Node.js `fs.watch` for cross-platform file watching

---

### 2.3 — Provider Plugin Architecture

Refactor providers into a clean interface so contributors can add new AI coding
tools without touching core code. This is what let CodeBurn add Pi and OpenCode
quickly.

**What to build:**
- `ProviderPlugin` interface: `discover()`, `parseSessions()`, `normalizeTools()`
- Plugin registry with lazy-loading
- Contribution guide: `CONTRIBUTING.md` with plugin template

**References:**
- CodeBurn plugin system: [`src/providers/types.ts`](https://github.com/getagentseal/codeburn/blob/main/src/providers) + [`src/providers/codex.ts`](https://github.com/getagentseal/codeburn/blob/main/src/providers)
- ccusage companion packages: [`packages/`](https://github.com/ryoppippi/ccusage/tree/main/packages) — separate npm packages per provider

---

### 2.4 — Amp Provider Support

Amp (ampcode.com) is the newest AI coding tool with a growing user base. ccusage
shipped `@ccusage/amp` first — match it and document it prominently.

**What to build:**
- `src/providers/amp.ts` — discover `~/.amp/` sessions, parse JSONL
- `agentlens report --provider amp`
- Add to the supported providers table in README

**References:**
- ccusage Amp package: [`packages/amp`](https://github.com/ryoppippi/ccusage/tree/main/packages)
- Amp CLI: [ampcode.com](https://ampcode.com/)

---

### 2.5 — CSV / JSON Export

Developers want to pipe data into spreadsheets, BI tools, or custom dashboards.

**What to build:**
- `agentlens export` — multi-period CSV (today, 7d, 30d, all)
- `agentlens export -f json` — structured JSON
- `--provider` and `--project` flags apply to export
- Column schema documented in README

**References:**
- CodeBurn export: [`src/export.ts`](https://github.com/getagentseal/codeburn/blob/main/src/export.ts)
- ccusage JSON output: `npx ccusage daily --json`

---

### 2.6 — Publish VS Code Extension to Marketplace

The extension is already built. Install-from-VSIX blocks organic discovery
entirely — the marketplace is where developers find tools.

**What to build:**
- Register as VS Code publisher: [marketplace.visualstudio.com/manage](https://marketplace.visualstudio.com/manage)
- Add `vsce publish` step to the existing CD workflow
- Write extension marketplace listing copy (screenshots, feature bullets)

**References:**
- VS Code publishing docs: [code.visualstudio.com/api/working-extension/publishing-extension](https://code.visualstudio.com/api/working-extension/publishing-extension)
- AgentLens VS Code source: [`src/apps/vscode`](https://github.com/rajaraghvendra/AgentLens/tree/main/src)
- Existing CD workflow: [`.github/workflows/cd.yml`](https://github.com/rajaraghvendra/AgentLens/blob/main/.github)

---

### 2.7 — Companion npm Packages (`@agentlens/codex`, `@agentlens/amp`, …)

Focused single-provider packages for users who only use one AI tool. Much smaller
install footprint, easier to recommend on provider-specific communities.

**What to build:**
- `@agentlens/codex` — Codex-only CLI (mirrors ccusage/codex)
- `@agentlens/amp` — Amp-only CLI
- `@agentlens/opencode` — OpenCode-only CLI
- Shared core as `@agentlens/core` private package in monorepo

**References:**
- ccusage monorepo structure: [`pnpm-workspace.yaml`](https://github.com/ryoppippi/ccusage/blob/main/pnpm-workspace.yaml)
- ccusage companion packages: [`packages/codex`](https://github.com/ryoppippi/ccusage/tree/main/packages), [`packages/amp`](https://github.com/ryoppippi/ccusage/tree/main/packages)

---

### 2.8 — macOS Menubar App

A native menubar widget gives always-visible cost data without opening a terminal.
CodeBurn's menubar is their most-cited "wow" feature in reviews.

**What to build:**
- Swift + SwiftUI menubar app in `mac/`
- Reads from `agentlens report --format json` (same as CodeBurn's approach)
- Shows: today's cost, active session burn rate, budget % used
- Period switcher: Today / 7d / 30d / Month

**References:**
- CodeBurn menubar source: [`mac/`](https://github.com/getagentseal/codeburn/tree/main/mac)
- CodeBurn menubar README: [`mac/README.md`](https://github.com/getagentseal/codeburn/blob/main/mac/README.md)
- SwiftUI MenuBarExtra docs: [developer.apple.com](https://developer.apple.com/documentation/swiftui/menubarextra)

---

## Phase 3 — Widen the Moat (Unique Features)
**Timeline: Months 2–4**
**Goal: Build capabilities that neither competitor can easily replicate.**

### 3.1 — Git-Aware Session Linking 🚀 Strong Differentiator

Correlate AI sessions with git activity. Developers can answer "how much did
building this feature cost?" for the first time.

**What to build:**
- Parse `.git/` in project directory to map session timestamps → commits/branches
- `agentlens report --by-branch` — cost grouped by git branch
- `agentlens report --by-commit` — cost per commit (nearest session timestamp)
- "Cost per PR" metric: sum sessions within a branch's lifespan

**Why it's hard to copy:** Requires understanding the git object model and safely
correlating two independent timestamp streams. Competitors are session-only today.

**References:**
- [simple-git npm package](https://github.com/steveukx/git-js) — Node.js git wrapper
- [isomorphic-git](https://isomorphic-git.org/) — pure JS git library

---

### 3.2 — Agent Efficiency Score per Task 🚀 Strong Differentiator

A single 0–100 score per session/task combining multiple waste signals. Makes
"is my AI usage getting better?" answerable with one number.

**What to build:**
- Score = weighted formula of: one-shot rate, cache hit %, retry depth, token/output ratio, MCP failure rate
- `agentlens score` command — shows trend over last 30 days
- Score breakdown: which sub-metric is dragging the score
- Export score history as JSON for CI integration

**Why it's hard to copy:** Requires the retry-loop detection and MCP intelligence
AgentLens already has. Competitors lack the underlying data.

---

### 3.3 — Budget Webhooks & Slack/Discord Alerts 🚀 Strong Differentiator

Extend the existing budget system with push notifications. Engineering managers
want to know when a developer or project blows the budget — proactively, not after
the invoice.

**What to build:**
- `agentlens budget:webhook set <url>` — register a webhook endpoint
- Fire webhook on: 80% budget used, 100% budget used, unusual spike (>2x daily avg)
- Payload: `{ project, provider, used, limit, percent, timestamp }`
- Pre-built templates: Slack Block Kit, Discord embed format

**References:**
- Slack Incoming Webhooks: [api.slack.com/messaging/webhooks](https://api.slack.com/messaging/webhooks)
- Discord webhooks: [discord.com/developers/docs/resources/webhook](https://discord.com/developers/docs/resources/webhook)
- Existing budget system: [`src/apps/cli/index.ts`](https://github.com/rajaraghvendra/AgentLens/tree/main/src)

---

### 3.4 — Cost Forecasting

Predict end-of-month spend from current burn rate. Show as a trend line in the
dashboard with confidence interval.

**What to build:**
- Linear regression on daily spend → projected month-end total
- "On track for $X this month" in `agentlens status`
- Dashboard: dashed forecast line extending past today
- Webhook trigger when forecast exceeds budget

---

### 3.5 — MCP Server Registry Integration 🚀 Unique to AgentLens

AgentLens already scores MCP servers by failure rate and loop contribution.
The next step: recommend better alternatives from the MCP registry.

**What to build:**
- Cross-reference failing MCP servers with the [MCP registry](https://github.com/modelcontextprotocol/servers)
- Suggest: "mcp-server-fetch is failing 40% — consider switching to mcp-server-playwright"
- `agentlens mcp recommend` command
- Link to MCP server docs directly from optimize output

**References:**
- MCP server registry: [github.com/modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers)
- Existing MCP intelligence: [`src/core/tools`](https://github.com/rajaraghvendra/AgentLens/tree/main/src)

---

### 3.6 — Team / Org Mode 🚀 Strongest Long-Term Differentiator

Neither ccusage nor CodeBurn supports multiple developers. Engineering managers at
companies paying for Claude Code Max have zero visibility into team spend.

**What to build:**
- `agentlens team init` — creates a shared `.agentlens/team.json` (gitignored) with member list
- Each developer runs `agentlens team sync` — posts anonymised session summaries to a shared endpoint
- Team dashboard: spend by developer, by project, by provider
- `agentlens team report --member <name>` for 1:1 reviews

**Why it's a moat:** Requires the local-first trust model and provider coverage
AgentLens already has. A freemium team tier could also become a revenue path.

---

## Phase 4 — Platform Play
**Timeline: Months 4–6**
**Goal: Turn AgentLens from a CLI tool into an ecosystem.**

### 4.1 — agentlens.dev Documentation Site

A dedicated docs site is table-stakes for a tool at this stage. ccusage has
[ccusage.com](https://ccusage.com/) and it's a significant discoverability driver.

**What to build:**
- Docusaurus or VitePress site at `agentlens.dev`
- Sections: Quick Start, CLI Reference, Provider Setup, Configuration, VS Code Extension
- Auto-generated CLI docs from Commander.js definitions
- Search via Algolia DocSearch (free for open source)

**References:**
- [VitePress](https://vitepress.dev/) — recommended (minimal config)
- [Docusaurus](https://docusaurus.io/)
- [Algolia DocSearch](https://docsearch.algolia.com/) — free for OSS

---

### 4.2 — GitHub Action: Cost Report on PRs

`agentlens/cost-report-action` posts a token cost summary as a PR comment every
time a developer merges work. Makes AI cost visible in the code review workflow.

**What to build:**
- GitHub Action that runs `agentlens report --from <pr-open-date> --format json`
- Posts a formatted PR comment: cost, tokens, sessions, efficiency score
- Badge: `[![AI Cost](https://img.shields.io/badge/ai--cost-$0.84-blue)]`
- Optional: fail the check if cost > threshold

**References:**
- GitHub Actions: [docs.github.com/en/actions](https://docs.github.com/en/actions)
- Creating JS actions: [docs.github.com/en/actions/creating-actions/creating-a-javascript-action](https://docs.github.com/en/actions/creating-actions/creating-a-javascript-action)

---

### 4.3 — Local REST API

Expose analytics via a local REST API so Grafana, custom dashboards, and other
tools can consume AgentLens data without shelling out.

**What to build:**
- `agentlens serve` — starts a local HTTP server (default port 7788)
- Endpoints: `GET /api/report`, `GET /api/status`, `GET /api/optimize`, `GET /api/budget`
- OpenAPI spec published for third-party integrations
- Grafana datasource plugin (stretch goal)

---

### 4.4 — Multi-Currency Support

Users outside the US need cost displayed in their local currency. This is a quality-of-life feature — important but not a differentiator.

**What to build:**
- `agentlens currency GBP` — set preferred currency, stored in config
- `agentlens currency` — show current setting
- `agentlens currency --reset` — back to USD
- Exchange rates from [Frankfurter API](https://www.frankfurter.app/) (ECB data, free, no API key)
- Cache rates at `~/.cache/agentlens/fx.json` with 24h TTL
- 162 ISO 4217 currencies supported
- Setting applies everywhere: CLI, TUI, web dashboard, VS Code extension, exports

**References:**
- CodeBurn currency: [`src/currency.ts`](https://github.com/getagentseal/codeburn/blob/main/src/currency.ts) — direct reference implementation
- Frankfurter API docs: [frankfurter.app](https://www.frankfurter.app/)
- ISO 4217 currency list: [iso.org](https://www.iso.org/iso-4217-currency-codes.html)

---

## Summary Table

| Phase | Timeline | Features | Priority |
|---|---|---|---|
| 1 — Critical gaps | Weeks 1–3 | Billing blocks, statusline, date range, project filter, config file, offline mode | 🔴 Do now |
| 2 — Parity | Weeks 4–8 | Health grade, auto-refresh, plugin arch, Amp, CSV export, VS Code marketplace, companion pkgs, menubar | 🟡 Next sprint |
| 3 — Differentiation | Months 2–4 | Git-aware cost, efficiency score, budget webhooks, forecasting, MCP registry, team mode | 🟢 Moat builders |
| 4 — Platform | Months 4–6 | Docs site, GitHub Action, REST API, multi-currency | 🔵 Ecosystem |

---

## Quick Wins for Community Traction

These are low-effort items that accelerate GitHub stars and contributor interest.

- Add `CHANGELOG.md` — ccusage has 109 releases with detailed changelogs; this signals project health to evaluators
- Add GitHub Discussions — where users share usage patterns and ask questions
- Submit to [awesome-claude-code](https://github.com/hesreallyhim/awesome-claude-code) — ccusage is already listed there
- Write a "how it works" blog post — ccusage went viral partly from a YouTube video explaining the 5-hour billing insight
- Add `CONTRIBUTING.md` with provider plugin template — invites contributors to add new providers
- Reduce bundle size — run `npx bundlephobia` on the package; ccusage's tiny size is a frequently cited selling point
