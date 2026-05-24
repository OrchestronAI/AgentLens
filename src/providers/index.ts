// ─────────────────────────────────────────────────────────────
// AgentLens – Provider Registry & Factory
// ─────────────────────────────────────────────────────────────
//
// Each built-in provider registers itself via `registerPlugin()`.
// The factory function uses `await import(...)` so that provider
// modules are only loaded on first access (true lazy-loading).
//
// Third-party packages can add providers at runtime:
//
//   import { registerPlugin } from 'agentlens/providers/registry';
//   registerPlugin({ id: 'my-tool', name: 'My Tool', create: ... });
//
// ─────────────────────────────────────────────────────────────

import {
  registerPlugin,
  getAllProviders,
  getAvailableProviders,
  getAllSessions,
  _resetProviders,
} from './registry.js';

// ── Provider ID type ─────────────────────────────────────────
/**
 * A provider identifier string.
 *
 * Built-in values include: `'claude'`, `'cursor'`, `'codex'`,
 * `'opencode'`, `'pi'`, `'omp'`, `'copilot'`, `'kiro'`,
 * `'kiro-vscode'`, `'gemini'`, `'openclaw'`, `'roo-code'`,
 * `'kilocode'`, `'amp'`.
 *
 * Third-party plugins may register any string ID.
 */
export type ProviderFilter = string;

// ── Lazy registration of built-in providers ──────────────────
// Each factory uses dynamic `import()` so provider modules are
// only loaded when first accessed (reduces startup time when
// only Claude or Cursor is needed).

registerPlugin({
  id: 'claude',
  name: 'Claude Code',
  create: async () => {
    const { ClaudeProvider } = await import('./claude.js');
    return new ClaudeProvider();
  },
});

registerPlugin({
  id: 'cursor',
  name: 'Cursor',
  create: async () => {
    const { CursorProvider } = await import('./cursor.js');
    return new CursorProvider();
  },
});

registerPlugin({
  id: 'codex',
  name: 'Codex CLI',
  create: async () => {
    const { CodexProvider } = await import('./codex.js');
    return new CodexProvider();
  },
});

registerPlugin({
  id: 'opencode',
  name: 'OpenCode',
  create: async () => {
    const { OpencodeProvider } = await import('./opencode.js');
    return new OpencodeProvider();
  },
});

registerPlugin({
  id: 'pi',
  name: 'Pi',
  create: async () => {
    const { PiProvider } = await import('./pi.js');
    return new PiProvider();
  },
});

registerPlugin({
  id: 'omp',
  name: 'OMP',
  create: async () => {
    const { OmpProvider } = await import('./pi.js');
    return new OmpProvider();
  },
});

registerPlugin({
  id: 'copilot',
  name: 'GitHub Copilot',
  create: async () => {
    const { CopilotProvider } = await import('./copilot.js');
    return new CopilotProvider();
  },
});

registerPlugin({
  id: 'kiro',
  name: 'Kiro',
  create: async () => {
    const { KiroProvider } = await import('./kiro.js');
    return new KiroProvider();
  },
});

registerPlugin({
  id: 'kiro-vscode',
  name: 'Kiro VS Code',
  create: async () => {
    const { KiroVSCodeProvider } = await import('./kiro-vscode.js');
    return new KiroVSCodeProvider();
  },
});

registerPlugin({
  id: 'gemini',
  name: 'Gemini CLI',
  create: async () => {
    const { GeminiProvider } = await import('./gemini.js');
    return new GeminiProvider();
  },
});

registerPlugin({
  id: 'openclaw',
  name: 'OpenClaw',
  create: async () => {
    const { OpenClawProvider } = await import('./openclaw.js');
    return new OpenClawProvider();
  },
});

registerPlugin({
  id: 'roo-code',
  name: 'Roo Code',
  create: async () => {
    const { RooCodeProvider } = await import('./roo-code.js');
    return new RooCodeProvider();
  },
});

registerPlugin({
  id: 'kilocode',
  name: 'KiloCode',
  create: async () => {
    const { KiloCodeProvider } = await import('./kilocode.js');
    return new KiloCodeProvider();
  },
});

registerPlugin({
  id: 'amp',
  name: 'Amp',
  create: async () => {
    const { AmpProvider } = await import('./amp.js');
    return new AmpProvider();
  },
});

// ── Re-exports ───────────────────────────────────────────────
export {
  getAllProviders,
  getAvailableProviders,
  getAllSessions,
  _resetProviders,
};
