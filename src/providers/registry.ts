// ─────────────────────────────────────────────────────────────
// AgentLens – Provider Plugin Registry
//
// Third-party packages can register providers at runtime:
//
//   import { registerPlugin } from 'agentlens/providers/registry';
//   registerPlugin({
//     id: 'my-custom-tool',
//     name: 'My Custom AI Tool',
//     description: 'Optional description',
//     create: async () => {
//       const { MyProvider } = await import('./my-provider.js');
//       return new MyProvider();
//     },
//   });
// ─────────────────────────────────────────────────────────────

import type { IProvider } from './base.js';
import type { Session, DateRange } from '../types/index.js';
import { deduplicateSessions } from '../core/parser/dedup.js';
import { loadSessionsIncrementally, type ProcessingOptions } from '../core/processing/index.js';

// ── Plugin contract ──────────────────────────────────────────

/**
 * Descriptor + factory for a provider plugin.
 *
 * - `create()` is called **once**, on first access.
 * - Use `await import(...)` inside `create()` for true lazy-loading
 *   (the provider module is only loaded if the provider is actually
 *    needed by the current command).
 * - Sync factories (`() => IProvider`) are also supported.
 */
export interface ProviderPlugin {
  /** Unique slug: 'claude', 'cursor', 'amp', 'my-tool', … */
  readonly id: string;
  /** Human-readable name shown in CLI / dashboard output. */
  readonly name: string;
  /** Optional longer description for `agentlens providers --list`. */
  readonly description?: string;
  /**
   * Factory that returns a fully constructed IProvider instance.
   * May be sync or async (Promise).
   */
  create: () => IProvider | Promise<IProvider>;
}

// ── Registry state ───────────────────────────────────────────

const plugins = new Map<string, ProviderPlugin>();
const instances = new Map<string, IProvider>();
let initialized = false;

// ── Public API ───────────────────────────────────────────────

/**
 * Register a provider plugin.
 *
 * Plugins registered **before** `getAllProviders()` is first called
 * will participate in auto-discovery. Late registrations (after
 * the first call) will be picked up on the **next** call.
 *
 * @example
 * ```ts
 * registerPlugin({
 *   id: 'my-tool',
 *   name: 'My Tool',
 *   create: () => new MyProvider(),
 * });
 * ```
 */
export function registerPlugin(plugin: ProviderPlugin): void {
  if (plugins.has(plugin.id)) {
    // Silently skip duplicate registration (idempotent)
    return;
  }
  plugins.set(plugin.id, plugin);
  // Invalidate cached instance so the new plugin is picked up
  instances.delete(plugin.id);
}

/**
 * Return **all** registered providers (both built-in and external).
 *
 * Providers are lazily instantiated: `create()` is called once per
 * plugin ID and the resulting `IProvider` instance is cached.
 *
 * This function is **async** so that `create()` factories can use
 * dynamic `import()` for true lazy module loading.
 */
export async function getAllProviders(): Promise<IProvider[]> {
  const result: IProvider[] = [];
  for (const [id, plugin] of plugins) {
    if (!instances.has(id)) {
      const instance = await plugin.create();
      instances.set(id, instance);
    }
    result.push(instances.get(id)!);
  }
  initialized = true;
  return result;
}

/**
 * Return only the providers whose `isAvailable()` returns `true`,
 * optionally filtered to a single provider by id.
 *
 * @param filter - `'all'` or a specific provider id (e.g. `'claude'`).
 *                 When `undefined`, defaults to `'all'`.
 */
export async function getAvailableProviders(
  filter?: string,
): Promise<IProvider[]> {
  const providers = await getAllProviders();
  if (!filter || filter === 'all') {
    return providers.filter((p) => p.isAvailable());
  }
  const specific = providers.find((p) => p.id === filter);
  return specific && specific.isAvailable() ? [specific] : [];
}

/**
 * Return the list of all registered plugin IDs.
 */
export function getRegisteredIds(): string[] {
  return Array.from(plugins.keys());
}

/**
 * Load sessions from all available (or filtered) providers.
 *
 * Convenience wrapper used by the engine.
 */
export async function getAllSessions(
  dateRange?: DateRange,
  providerFilter?: string,
  processingOptions?: ProcessingOptions,
): Promise<{
  sessions: Session[];
  processing: Awaited<ReturnType<typeof loadSessionsIncrementally>>['stats'];
}> {
  const providers = await getAvailableProviders(providerFilter);
  const loaded = await loadSessionsIncrementally(
    providers,
    dateRange,
    processingOptions,
  );
  return {
    sessions: deduplicateSessions(loaded.sessions),
    processing: loaded.stats,
  };
}

/**
 * Reset the registry – **for testing only**.
 * Clears all plugins and cached instances.
 */
export function _resetProviders(): void {
  plugins.clear();
  instances.clear();
  initialized = false;
}
