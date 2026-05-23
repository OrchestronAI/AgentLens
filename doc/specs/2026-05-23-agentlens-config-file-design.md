# AgentLens Config File & JSON Schema — Design Spec

> **Phase:** 1.5 — Close Critical Gaps
> **Status:** Approved design
> **Date:** 2026-05-23

---

## 1. Problem Statement

AgentLens has no persistent user configuration. Users must pass `--provider`, `--period`, `--format`, etc. on every command. Environment variables work but are per-session and not discoverable. Competitors (ccusage, CodeBurn) have config files with IDE autocomplete — this is table-stakes for developer trust.

## 2. Goals

- Provide a single, persistent config file at an XDG-compliant path
- Support `agentlens config set/get/reset` CLI commands
- Publish a JSON Schema for IDE autocomplete (SchemaStore)
- Merge config file with existing env var system without breaking changes

## 3. Non-Goals

- Not replacing the budget system (`budget.json` stays separate)
- Not adding project-level config overrides (future Phase 2 possibility)
- Not adding YAML/TOML support (JSON only)

## 4. File Location & Format

### Path
`~/.config/agentlens/config.json`

Resolution per existing `src/utils/paths.ts` `getConfigDir()`:
1. `$XDG_CONFIG_HOME/agentlens/config.json` (if `XDG_CONFIG_HOME` is set)
2. `~/.config/agentlens/config.json` (default)

### Schema

```json
{
  "$schema": "https://schemastore.org/agentlens.json",
  "provider": "all",
  "timezone": "UTC",
  "defaultPeriod": "week",
  "outputFormat": "text",
  "currency": "USD"
}
```

### Key Definitions

| Key | Type | Default | Description |
|---|---|---|---|
| `provider` | `string` | `"all"` | Default provider filter for commands |
| `timezone` | `string` | `"UTC"` | IANA timezone (e.g. `"Asia/Kolkata"`) |
| `defaultPeriod` | `string` | `"week"` | One of: `today`, `week`, `month`, `all` |
| `outputFormat` | `string` | `"text"` | One of: `text`, `json` |
| `currency` | `string` | `"USD"` | ISO 4217 currency code |

### Resolution Order (highest wins)

1. **CLI flag** (`--provider`, `--period`, `--format`, `--currency`)
2. **Environment variable** (`AGENTLENS_PROVIDER`, `AGENTLENS_CURRENCY`, etc.)
3. **Config file** value
4. **Hardcoded default**

This ensures CI/CD and containerized usage still work via env vars, while interactive users benefit from the persistent file.

## 5. CLI Commands: `agentlens config`

### `agentlens config` (no subcommand)
Shows the merged configuration (file + env overrides + defaults). Output is text by default, JSON with `--format json`.

### `agentlens config get [key]`
Shows a specific key's effective value. Without `[key]`, same as bare `agentlens config`.

### `agentlens config set <key> <value>`
Sets a key in the config file. Creates `~/.config/agentlens/` and `config.json` on first use. Validates key is known — rejects unknown keys with an error message listing available keys.

### `agentlens config reset`
Deletes the config file. On next read, all values fall back to env vars or defaults.

## 6. Implementation

### New Files

**`src/config/config-file.ts`**
- `CONFIG_FILE_PATH` — computed XDG path
- `ensureConfigDir()` — creates `~/.config/agentlens/` if needed
- `readConfigFile(): Promise<ConfigFile>` — reads + parses JSON, returns `{}` on any error
- `writeConfigFile(config: ConfigFile): Promise<void>` — writes validated config
- `deleteConfigFile(): Promise<void>` — for `config reset`
- `validateKey(key: string): boolean` — rejects unknown keys
- `KNOWN_KEYS` — list of valid keys with expected types

### Modified Files

**`src/config/env.ts`**
- After computing env-based config, attempt to merge config file values (if a key's env var is not set)
- Add new keys to `AppConfig` interface: `timezone`, `outputFormat`
- The existing `currency`, `defaultPeriodDays` are already there

**`src/apps/cli/index.ts`**
- Add `config` command group with `get`, `set`, `reset` subcommands
- Register in the Commander program

### Files NOT Changed
- `src/core/budget.ts` — budget stays in own `budget.json`
- Provider code — unchanged
- Test fixtures — new tests only

## 7. JSON Schema & SchemaStore

### Schema file
A JSON Schema file at `doc/schemas/agentlens.json` with:
- `$id`: `https://schemastore.org/agentlens.json`
- Property definitions with types, defaults, descriptions
- `additionalProperties: false`

### SchemaStore submission
After the feature ships:
1. Fork [SchemaStore](https://github.com/SchemaStore/schemastore)
2. Add `agentlens.json` to `src/api/json/catalog.json`
3. Add schema file to `src/api/json/schemas/`
4. Submit PR

Users get IDE autocomplete immediately when editing `~/.config/agentlens/config.json`.

## 8. Testing

### Unit tests (`tests/config/config-file.test.ts`)
- `readConfigFile` returns `{}` when file doesn't exist
- `readConfigFile` returns `{}` on invalid JSON
- `writeConfigFile` creates directory if missing
- `writeConfigFile` rejects unknown keys
- `config set` → file written correctly
- `config reset` → file deleted
- Merge order: CLI > env > file > default

### Integration tests (`tests/cli/config.test.ts`)
- `agentlens config set timezone Asia/Kolkata` → `config get timezone` returns it
- `agentlens config reset` → removes file
- `--format json` flag works on `config` command
- Unknown key rejected with error

## 9. Future Considerations

- **Project-level config** (Phase 2): `.agentlens.json` in project root overriding user config
- **Multiple profiles**: `agentlens config --profile work` → different config files
- **Config validation**: Warn on invalid timezone, currency code
