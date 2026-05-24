# AgentLens

**Local-first AI developer analytics for Claude Code, Cursor, Codex, OpenCode, Pi, GitHub Copilot, Gemini CLI, Kiro, OpenClaw, Roo Code, KiloCode, and Amp.**

AgentLens parses your local AI coding session history, computes cost and token usage, detects retry loops and waste patterns, scores your setup health, and delivers actionable advice across CLI, TUI, web dashboard, and VS Code.

[![GitHub](https://img.shields.io/badge/GitHub-rajaraghvendra%2FAgentLens-blue.svg)](https://github.com/rajaraghvendra/AgentLens)
[![npm](https://img.shields.io/badge/npm-@rajaraghvendra%2Fagentlens-orange.svg)](https://www.npmjs.com/~rajaraghvendra)

---

## What It Does

- **Cross-provider analytics** for 15+ AI coding tools.
- **Exact token accounting** — input, output, cache read, cache write, estimated where absent.
- **Cost tracking** with live pricing lookup, multi-currency conversion, and per-model breakdowns.
- **Incremental session processing** — unchanged files skip re-parsing via local index.
- **Activity classification** — coding, debugging, git ops, testing, planning, delegation, and more.
- **One-shot and retry-loop detection** — know when agents got it right the first time.
- **Setup health grade (A–F)** — single-letter score based on cache hit rate, CLAUDE.md quality, MCP configuration, and waste signals. Track trends with `agentlens optimize --history`.
- **Optimizer findings** — edit loops, excessive reads, cache inefficiency, MCP failures, tool loops, and high-cost low-yield sessions.
- **Tool & MCP intelligence** — instability rankings, repeated loops, waste contribution, command-pattern inefficiency.
- **Actionable digests** — model right-sizing, session reset guidance, MCP stabilization, savings opportunities.
- **Offline mode** — `--offline` flag uses cached pricing and exchange rates when the network is unavailable.
- **Date range flags** — `--from YYYY-MM-DD`, `--to YYYY-MM-DD`, `--timezone IANA` on every time-aware command.
- **Project filtering** — `--project` and `--exclude` flags to scope reports to specific repos.
- **Config file** — `~/.config/agentlens/config.json` (XDG-compliant) with `agentlens config set/get/reset` commands and JSON Schema autocomplete.
- **Multiple interfaces**:
  - CLI: `report`, `status`, `statusline`, `blocks`, `compare`, `optimize`, `advise`, `anomalies`, `tools`, `digest`, `export`
  - `agentlens tui` — terminal UI
  - `agentlens dashboard` — web dashboard with auto-refresh
  - VS Code extension with status-bar cost visibility
- **Plugin architecture** — third-party providers register via `registerPlugin()`. Extensible by design. See `CONTRIBUTING.md`.
- **Local-first** — all parsing runs against provider data on your machine. Zero data leaves your system.

---

## Screenshots

### Web Dashboard

![AgentLens Web Dashboard](assets/screenshots/dashboard.svg)

*Dashboard with active alert banner, cost overview, top savings digest, and auto-refresh support (`--refresh 60`).*

### Terminal UI

![AgentLens Terminal UI](assets/screenshots/tui.svg)

*Full TUI with daily breakdown, project/model compare views, tool-advice findings, and keyboard navigation.*

### VS Code Extension

![AgentLens VS Code Extension](assets/screenshots/vscode.svg)

*Status-bar cost tracking with budget warnings and active optimization alerts.*

---

## Recent Highlights

- **A–F Setup Health Grade** — `agentlens optimize` now scores your configuration from A (excellent) to F (critical issues). Track history across runs with `--history`.
- **Dashboard & Report Auto-Refresh** — `agentlens dashboard --refresh 60` and `agentlens report --refresh 30` for live monitoring during active sessions.
- **Offline Mode** — `--offline` on every command. Uses cached pricing and exchange rates.
- **Amp Provider** — parse sessions from Amp (ampcode.com). Instantly available after install.
- **Provider Plugin Registry** — lazy-loaded dynamic imports. Third-party tools register via `registerPlugin()` without modifying AgentLens source. See `CONTRIBUTING.md`.
- **Date Range Flags** — `--from`, `--to`, `--timezone` on all 11 time-aware commands.
- **Project Filtering** — `--project` and `--exclude` flags on every report command.
- **Config File** — `~/.config/agentlens/config.json` with `agentlens config set/get/reset`. JSON Schema published for IDE autocomplete.
- **Incremental Processing Cache** — unchanged session files skip re-parsing. Cache status and rebuild commands.
- **Tool & MCP Intelligence** — instability rankings, failure loops, waste contribution.
- **Active Optimization Alerts** — surfaced in CLI, TUI, dashboard, and VS Code.

---

## Installation

### Global Install

```bash
npm install -g @rajaraghvendra/agentlens
```

This installs the `agentlens` CLI and the packaged dashboard runtime.

If `agentlens` is not found after global install, your npm global bin directory may not be on `PATH`:

```bash
npm prefix -g
# Then add to your shell profile, e.g. for zsh:
echo 'export PATH="$HOME/.npm-global/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
```

Verify:

```bash
which agentlens
agentlens --help
```

### Run Without Installing

```bash
npx @rajaraghvendra/agentlens <command>
```

### From Source

```bash
git clone https://github.com/rajaraghvendra/AgentLens.git
cd AgentLens
npm install
npm run build
```

---

## Quick Start

```bash
agentlens report                         # Detailed usage report (last 7 days)
agentlens report -p today                # Today only
agentlens report --from 2026-05-01       # Custom date range
agentlens report --timezone Asia/Kolkata # Timezone-aware grouping
agentlens report --project my-repo       # Filter by project
agentlens report --exclude test-repo     # Exclude a project
agentlens report --provider codex        # Single provider
agentlens report --refresh 60            # Auto-refresh every 60s

agentlens status                         # Quick budget/cost snapshot
agentlens statusline                     # Compact one-liner for shell hooks
agentlens blocks                         # 5-hour billing window breakdown

agentlens optimize                       # A–F health grade + findings
agentlens optimize --history             # Score trend across last 10 scans

agentlens advise                         # Active issues + recommendations
agentlens anomalies                      # Current optimization alerts
agentlens tools                          # Tool/MCP efficiency rankings
agentlens digest --daily                 # Daily optimization digest
agentlens export -f csv                  # Export to CSV
agentlens export -f json -o data.json    # Export to JSON

agentlens cache status                   # Incremental processing cache status
agentlens cache rebuild                  # Rebuild local processing index

agentlens dashboard                      # Web dashboard on localhost:3000
agentlens dashboard --port 3128
agentlens dashboard --refresh 60         # Auto-refresh dashboard

agentlens tui                            # Terminal UI

agentlens config set timezone Asia/Kolkata  # Persist preference
agentlens config get timezone               # Read preference
```

---

## Supported Providers

| Provider | Local Source | Tokens | Notes |
|----------|--------------|--------|-------|
| Claude Code | `~/.claude/projects`, Claude Desktop local-agent-mode sessions | Exact when present | `CLAUDE_CONFIG_DIRS` merges multiple config roots. |
| Cursor | Local SQLite (`state.vscdb`, `store.db` chats) | Exact when stored, else estimated | Auto-model (`cursor-auto`) priced at Sonnet fallback. |
| Codex | `~/.codex/sessions` | Exact when present | macOS, Linux, Windows. |
| OpenCode | OpenCode session store | Exact when present | macOS, Linux, Windows. |
| Pi / OMP | Local agent session directories | Exact when present | macOS, Linux, Windows. |
| GitHub Copilot | `~/.copilot/session-state/` + VS Code `workspaceStorage/*/GitHub.copilot-chat/transcripts/` | Estimated for transcripts | Models inferred from tool-call ID prefixes. |
| Gemini CLI | `~/.gemini/tmp/*/chats/` | Exact | Cached input separated before pricing. |
| Kiro | Local `.jsonl` session store | Estimated | Auto-model labeled `kiro-auto`, Sonnet fallback. |
| Kiro (VS Code) | `.chat` files from Kiro VS Code storage | Estimated | Generic model labeling when model is hidden. |
| OpenClaw | `~/.openclaw/agents/` plus legacy `.clawdbot`, `.moltbot`, `.moldbot` | Estimated | JSONL agent logs with normalized tool usage. |
| Roo Code | VS Code-family `ui_messages.json` task logs | Exact when `api_req_started` present, else estimated | Provider ID: `roo-code`. |
| KiloCode | VS Code-family `ui_messages.json` task logs | Exact when `api_req_started` present, else estimated | Provider ID: `kilocode`. |
| **Amp** | `~/.local/share/amp/threads/T-*.json` | Exact | Parses thread JSON with token usage and tool-call blocks. |

AgentLens uses platform-specific local data directories internally — the same commands work on macOS, Linux, and Windows without changing flags.

---

## Provider Notes

- **Claude multi-profile:** set `CLAUDE_CONFIG_DIRS=~/.claude-work:~/.claude-personal agentlens report` (macOS/Linux) or `;` on Windows. Missing roots are skipped.
- **Cursor:** When Cursor reports `default`/`Auto`, AgentLens keeps the internal ID as `cursor-auto` and displays `Auto (Sonnet est.)`.
- **Gemini CLI:** Full token counts per message including cached and thoughts tokens. Cached input is subtracted before pricing.
- **GitHub Copilot:** Both legacy CLI format and VS Code transcript format supported. Transcripts lack token counts — estimated from content length.
- **Kiro VS Code:** Uses `.chat` files with estimated tokens. Auto-model label when backing model is hidden.
- **Amp:** Reads local thread cache files (`T-*.json`). Each file contains messages with token usage and tool-call blocks. Tool names are normalized to AgentLens conventions (`create_file` → `Write`, `edit_file` → `Edit`, `read_file` → `Read`, `search_code` → `Grep`, `run_command` → `Bash`).
- **OpenClaw / Cursor:** If native SQLite is unavailable on Windows, install `better-sqlite3` prerequisites.

---

## CLI Reference

### General Flags

| Flag | Description |
|------|-------------|
| `--provider <name>` | Filter to a single provider (e.g. `claude`, `codex`, `amp`). |
| `--from YYYY-MM-DD` | Start date (overrides `--period`). |
| `--to YYYY-MM-DD` | End date (defaults to today). |
| `--timezone <IANA>` | Timezone for daily boundaries (e.g. `Asia/Kolkata`). |
| `--project <name>` | Include only matching projects (repeatable, case-insensitive substring). |
| `--exclude <name>` | Exclude matching projects (repeatable, case-insensitive substring). |
| `--offline` | Skip network fetches; use cached pricing and exchange rates. |
| `--full-reparse` | Bypass incremental cache and reparse all source sessions. |
| `--format json` | Machine-readable JSON output. |

### Commands

| Command | Description |
|---------|-------------|
| `agentlens report` | Detailed usage report with cost, tokens, activities, inefficiencies, insights, budget alerts. |
| `agentlens status` | Quick one-line budget/cost snapshot. |
| `agentlens statusline` | Compact one-liner for shell hooks (e.g. `$0.84 today · 3.2k tokens · ⚡ 72% cache`). |
| `agentlens blocks` | 5-hour billing window breakdown with progress bars. |
| `agentlens optimize` | A–F health grade with findings and recommendations. `--history` for trend. |
| `agentlens advise` | Active issues and tailored recommendations. |
| `agentlens anomalies` | Current optimization alerts. |
| `agentlens tools` | Tool and MCP efficiency rankings. |
| `agentlens digest` | Daily or weekly optimization digest. |
| `agentlens compare` | Model-vs-model comparison with cost, tokens, waste. |
| `agentlens export` | Export data to CSV or JSON. |
| `agentlens config` | Manage persistent config (`get`, `set`, `reset`). |
| `agentlens cache` | Processing cache status and rebuild. |
| `agentlens providers` | List all supported providers with availability status. |
| `agentlens budget:set`\|`status`\|`reset` | Budget management (daily/monthly limits, alerts). |
| `agentlens dashboard` | Launch web dashboard (alias: `web`). `--refresh <seconds>` for auto-reload. |
| `agentlens tui` | Launch terminal UI. |

---

## Web Dashboard

```bash
agentlens dashboard                    # Default port 3000
agentlens dashboard --port 8080        # Custom port
agentlens dashboard --dev              # Next.js dev server
agentlens dashboard --no-open          # Suppress browser launch
agentlens dashboard --refresh 60       # Auto-refresh (sets AGENTLENS_REFRESH_SECONDS)
```

The dashboard includes:
- Active alert banner
- Cost overview with period selector
- Top savings digest
- Recommendations feed
- Tool efficiency rankings
- MCP server health
- Processing and cache statistics
- Auto-refresh via `--refresh` flag

---

## Terminal UI

```bash
agentlens tui
```

Keyboard-driven TUI with:
- Daily breakdown with drill-down to project/model
- Project and model comparison views
- Optimization findings and tool-advice summaries
- Period and provider switcher in footer

---

## VS Code Extension

Install from the packaged `.vsix` attached to GitHub Releases:

1. Download the latest `.vsix` from the [Releases](https://github.com/rajaraghvendra/AgentLens/releases) page.
2. Open VS Code → Extensions → `...` → **Install from VSIX...**
3. Select the downloaded file.

The extension surfaces:
- Live status-bar cost tracking
- Budget warnings
- Active optimization alert notifications
- Top recommendation context in the tooltip
- Dashboard launch integration

---

## Config File

AgentLens reads `~/.config/agentlens/config.json` (XDG-compliant) on every command.

```bash
agentlens config set timezone Asia/Kolkata
agentlens config set defaultPeriod week
agentlens config set outputFormat json
agentlens config get timezone
agentlens config reset
```

Persisted settings are automatically merged with CLI flags (flags take precedence). A JSON Schema is available for IDE autocomplete.

---

## Public API Boundaries

The package exposes stable subpath entrypoints for programmatic use:

```ts
import type { Session, TeamSyncBatch } from "@rajaraghvendra/agentlens/core-types";
import { CoreEngine, computeMetrics } from "@rajaraghvendra/agentlens/core-engine";
import { getAllSessions, registerPlugin } from "@rajaraghvendra/agentlens/providers";
```

These boundaries support:
- Shared analytics in private enterprise repos
- Custom provider plugins via `registerPlugin()`
- Type-safe team aggregate sync contracts

---

## Development

```bash
npm install
npm run build          # tsc → dist/
npm test               # Vitest (156+ tests, 26 files)
npm run lint           # TypeScript type check (tsc --noEmit)
npm run dev            # CLI via tsx
npm run dashboard:dev  # Next.js dev server for web dashboard
npm run tui            # TUI via tsx
```

Key project entry points:

- [CLI](src/apps/cli/index.ts)
- [TUI](src/apps/tui/index.ts)
- [Web dashboard](src/apps/web/app/page.tsx)
- [VS Code extension](src/apps/vscode/src/extension.ts)
- [Provider registry](src/providers/registry.ts)

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) — includes a full provider plugin guide with step-by-step template, interface reference, testing guidance, and edge case handling.

---

## License

MIT
