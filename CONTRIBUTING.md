# Contributing to AgentLens

AgentLens welcomes contributions — especially new **provider plugins** that let
AgentLens parse sessions from AI coding tools not yet in the built-in list.

## Provider Plugin Guide

Adding a new provider is the most common and most valuable contribution. Here's
how.

### 1. Understand the Interface

Every provider implements [`IProvider`](src/providers/base.ts):

```ts
interface IProvider {
  readonly id: string;        // Unique slug: 'my-tool'
  readonly name: string;      // Display name: 'My AI Tool'

  isAvailable(): boolean;     // Does the data directory exist on this machine?
  discoverSessions(dateRange?: DateRange): Promise<string[]>;
  parseSession(identifier: string): Promise<Session>;
  normalizeToolName(rawName: string): string;
}
```

### 2. Create Your Provider File

Create `src/providers/my-tool.ts`:

```ts
import type { IProvider } from './base.js';
import type { Session, DateRange, Message } from '../types/index.js';
import { readFile, readdir } from 'fs/promises';
import { join, dirname } from 'path';
import { existsSync } from 'fs';
import { homedir } from 'os';

export class MyToolProvider implements IProvider {
  readonly id = 'my-tool';
  readonly name = 'My AI Tool';

  private dataDir(): string {
    return join(homedir(), '.my-tool', 'sessions');
  }

  isAvailable(): boolean {
    return existsSync(this.dataDir());
  }

  async discoverSessions(dateRange?: DateRange): Promise<string[]> {
    const dir = this.dataDir();
    const entries = await readdir(dir);
    return entries
      .filter((f) => f.endsWith('.json'))
      .map((f) => join(dir, f));
  }

  async parseSession(filePath: string): Promise<Session> {
    const raw = JSON.parse(await readFile(filePath, 'utf-8'));
    // Transform raw data into the Session shape:
    return {
      id: raw.id ?? filePath,
      provider: this.id,
      project: inferProject(filePath),
      timestamp: new Date(raw.created_at).getTime(),
      messages: raw.messages.map((m: any) => ({
        id: m.id,
        role: m.role === 'ai' ? 'assistant' : m.role,
        content: m.content,
        timestamp: new Date(m.timestamp).getTime(),
        tokens: m.tokens ? {
          input: m.tokens.input ?? 0,
          output: m.tokens.output ?? 0,
          cacheRead: m.tokens.cache_read ?? 0,
          cacheWrite: m.tokens.cache_write ?? 0,
        } : undefined,
        model: m.model,
        tools: m.tools?.map((t: any) => ({
          name: this.normalizeToolName(t.name),
          input: t.input,
          output: t.output,
          outputLength: t.output?.length ?? 0,
        })),
      })),
    };
  }

  normalizeToolName(raw: string): string {
    // Map tool names to AgentLens conventions:
    const map: Record<string, string> = {
      'run_command': 'Bash',
      'write_file': 'Write',
      'edit_file': 'Edit',
      'read_file': 'Read',
      'search_code': 'Grep',
    };
    return map[raw] ?? raw;
  }
}

function inferProject(filePath: string): string {
  // Heuristic: parent directory name
  return dirname(filePath).split('/').pop() ?? 'unknown';
}
```

### 3. Register the Provider

In [`src/providers/index.ts`](src/providers/index.ts), add a `registerPlugin()`
call. The factory uses dynamic `import()` for lazy-loading — the provider module
is only loaded when it's actually needed:

```ts
registerPlugin({
  id: 'my-tool',
  name: 'My AI Tool',
  create: async () => {
    const { MyToolProvider } = await import('./my-tool.js');
    return new MyToolProvider();
  },
});
```

The plugin registration system:

- **`registerPlugin(plugin)`** — registers a `ProviderPlugin` descriptor with an
  id, name, and factory function.
- **`getAllProviders()`** — async; resolves all registered plugin factories
  lazily on first access, caches the instances.
- **`getAvailableProviders(filter?)`** — filters by `isAvailable()` and
  optionally by a single provider id.
- **`registerPlugin` can be called by third-party packages** — external code
  can register providers at runtime without modifying the AgentLens codebase:

  ```ts
  import { registerPlugin } from 'agentlens/providers/registry';

  registerPlugin({
    id: 'my-custom-tool',
    name: 'My Custom Tool',
    create: () => new MyCustomProvider(),
  });
  ```

### 4. Handle Edge Cases

| Scenario | Guidance |
|----------|----------|
| **No sessions yet** | `discoverSessions()` returns `[]`. Test with empty data dir. |
| **Corrupt session file** | Wrap `parseSession()` in try/catch; log the error and re-throw a descriptive message. |
| **Partial token data** | Some providers only expose total tokens, not input/output breakdown. Set missing fields to `0`. |
| **Unknown tool names** | Return the raw name from `normalizeToolName()` as a fallback. |
| **Massive files** | Stream-parse if files can exceed 100 MB. AgentLens's incremental cache will help on re-runs. |
| **Windows paths** | Use `path.join` / `path.sep` consistently. Test on Windows if possible. |

### 5. Add Tests

Create `tests/providers/my-tool.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { MyToolProvider } from '../../src/providers/my-tool.js';

describe('MyToolProvider', () => {
  it('has correct metadata', () => {
    const p = new MyToolProvider();
    expect(p.id).toBe('my-tool');
    expect(p.name).toBe('My AI Tool');
  });

  it('normalizes tool names', () => {
    const p = new MyToolProvider();
    expect(p.normalizeToolName('run_command')).toBe('Bash');
    expect(p.normalizeToolName('unknown_tool')).toBe('unknown_tool');
  });

  it('isAvailable returns false when data dir missing', () => {
    const p = new MyToolProvider();
    expect(p.isAvailable()).toBe(false);
  });
});
```

Run tests:

```bash
npx vitest run tests/providers/my-tool.test.ts
```

### 6. Add to the ProviderFilter Type

Update the JSDoc in `src/providers/index.ts` to list your new provider id
alongside the built-in values. This is documentation only — the registry
accepts any string ID at runtime.

### 7. Update the README

Add your provider to:

- The tagline at the top of `README.md`
- The "Supported Providers" table (if one exists)
- Any provider-specific CLI help text

## Development Setup

```bash
git clone https://github.com/rajaraghvendra/AgentLens.git
cd AgentLens
npm install
npm run build
```

### Commands

| Command | Purpose |
|---------|---------|
| `npm run dev` | Run CLI via tsx |
| `npm run build` | TypeScript compile to `dist/` |
| `npm test` | Run all tests (Vitest) |
| `npx vitest run tests/path/to/file.test.ts` | Single test file |
| `npm run lint` | TypeScript type-check (`tsc --noEmit`) |

### Project Structure

```
src/
  providers/         # Provider plugins (one file per tool)
    index.ts         # Plugin registry + lazy registration
    registry.ts      # ProviderPlugin interface + registry engine
    base.ts          # IProvider interface
    claude.ts, cursor.ts, …   # Built-in providers
  core/              # Metrics, pricing, optimization, processing
  apps/
    cli/             # Commander.js CLI
    web/             # Next.js dashboard
    tui/             # Terminal UI (Ink/React)
    vscode/          # VS Code extension
tests/
  providers/         # Tests for each provider
```

### Code Style

- **TypeScript** with strict mode.
- **ESM modules** — use `import`/`export`, not `require`. File extensions in
  import paths (`.js` even for `.ts` source).
- **No barrel exports** for internal modules — import directly from the file.
- **Async functions** for I/O. No callbacks.
- **`const` > `let`**. No `var`.
- **Named exports** only (no default exports).

## Pull Request Process

1. Create a feature branch from `main`.
2. Add tests for new functionality.
3. Ensure `npm test` and `npm run lint` pass.
4. Keep PRs focused — one provider per PR.
5. In the PR description, note:
   - What AI tool the provider supports
   - Where its session data lives on disk
   - Any known quirks in the data format

## Need Help?

Open a [GitHub Discussion](https://github.com/rajaraghvendra/AgentLens/discussions)
or check existing provider implementations for reference — `src/providers/amp.ts`
is a good minimal example.
