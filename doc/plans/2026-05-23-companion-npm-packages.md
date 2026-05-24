# Companion npm Packages (Phase 2.7)

**Date:** 2026-05-23
**Status:** Planned — Next Release
**Dependency:** Phase 2.3 (Provider Plugin Registry) is already shipped, making this significantly easier.

## Goal

Publish lightweight single-provider CLI packages alongside the full `@rajaraghvendra/agentlens` package, matching ccusage's companion package pattern (`@ccusage/codex`, `@ccusage/amp`).

## Why

1. **Install footprint** — `@agentlens/claude` ~1MB vs `@agentlens` ~15MB
2. **Community targeting** — share `npx @agentlens/amp` in Amp forums, not the full toolbox
3. **ccusage parity** — companion packages are a cited reason people try their tool
4. **CI/CD speed** — faster installs in GitHub Actions workflows

## Architecture

```
@agentlens/core (private workspace package)
  ├── engine, metrics, optimizer, pricing, CLI framework
  ├── IProvider interface (no provider implementations)
  └── Plugin registry (already shipped in Phase 2.3)

@agentlens/claude          @agentlens/amp
  ├── depends on core        ├── depends on core
  └── registers claude.ts    └── registers amp.ts

@agentlens/codex            @agentlens/opencode
  ├── depends on core        ├── depends on core
  └── registers codex.ts     └── registers opencode.ts

@agentlens/cursor           @agentlens/pi
  ├── depends on core        ├── depends on core
  └── registers cursor.ts    └── registers pi.ts

@rajaraghvendra/agentlens (the "full" package)
  └── depends on ALL companion packages
```

## Implementation Steps

### Phase A — Core Extraction

1. **Create `packages/core/` workspace**
   - `packages/core/package.json` → `"name": "@agentlens/core"`
   - Move shared code: `src/core/`, `src/types/`, `src/providers/registry.ts`, `src/providers/base.ts`, CLI framework
   - No provider implementations — only `IProvider` interface + registry
   - Export public API: `CoreEngine`, `registerPlugin`, `getAllProviders`, etc.

2. **Create `packages/core/tsconfig.json`**
   - Path aliases pointing to `packages/core/src/`
   - Build output to `packages/core/dist/`

3. **Update root `package.json` workspaces**
   - Add `"packages/*"` to workspaces array

### Phase B — Companion Package Scaffolds

For each companion (claude, cursor, codex, opencode, pi, omp, copilot, kiro, kiro-vscode, gemini, openclaw, roo-code, kilocode, amp):

4. **Create `packages/<name>/` structure**
   ```
   packages/<name>/
     package.json     → name: "@agentlens/<name>"
     tsconfig.json    → extends root, references core
     src/
       index.ts       → import core + registerPlugin + dynamic import of provider
       provider.ts    → re-export the provider class
   ```

5. **Each `src/index.ts`** follows this pattern:
   ```ts
   import { CoreEngine, registerPlugin } from '@agentlens/core';
   
   registerPlugin({
     id: '<name>',
     name: '<Display Name>',
     create: async () => {
       const { ProviderClass } = await import('./provider.js');
       return new ProviderClass();
     },
   });
   
   // Re-export everything from core so CLI works identically
   export * from '@agentlens/core';
   export { CoreEngine };
   ```

### Phase C — Full Package as Meta-Package

6. **Update root `package.json`**
   - `"name": "@rajaraghvendra/agentlens"`
   - Depend on all `@agentlens/*` companion packages
   - `src/index.ts` just re-exports all companions

### Phase D — Build & Publish

7. **Build scripts**
   - `npm run build:core` → build `packages/core`
   - `npm run build:companions` → build all companion packages (depends on core)
   - `npm run build:full` → build root meta-package

8. **Publish scripts**
   - `npm run publish:core` → `npm publish packages/core`
   - `npm run publish:companions` → npm publish each companion
   - `npm run publish:full` → npm publish root

## Key Decisions

- **Provider files stay in `packages/<name>/provider.ts`** — NOT moved from `src/providers/`. Each companion owns its provider file.
- **`@agentlens/core` is private** — not published to npm, used only as workspace dependency.
- **Versioning**: all packages share same version from `VERSION` file (sync via existing `sync-versions.mjs`).
- **The `registerPlugin()` API (Phase 2.3)** is the foundation — external callers already use it, companion packages use the exact same pattern.

## Open Questions

1. Do we publish `@agentlens/core` to npm or keep it private in the monorepo?
   - Private = simpler, but external plugin authors can't depend on it
   - Public = more flexible ecosystem, but more maintenance surface
2. Which companions ship first? Start with top 3 (Claude, Cursor, Codex) or all at once?

## References

- ccusage monorepo: `pnpm-workspace.yaml` + `packages/{codex,amp,...}`
- AgentLens Phase 2.3 (registry): `src/providers/registry.ts` — already supports `registerPlugin()`
- Existing root workspaces: check `package.json` for workspace config
