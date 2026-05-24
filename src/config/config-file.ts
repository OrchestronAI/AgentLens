// ─────────────────────────────────────────────────────────────
// AgentLens – Config File Read/Write
// ─────────────────────────────────────────────────────────────

import { promises as fs } from 'fs';
import { existsSync } from 'fs';
import { join } from 'path';
import { getDataDir } from '../utils/paths.js';

// ── Types ─────────────────────────────────────────────────────

export interface ConfigFile {
  /** Default provider filter: "all" or a provider id */
  provider?: string;
  /** IANA timezone string, e.g. "Asia/Kolkata" */
  timezone?: string;
  /** Default period: "today", "week", "month", "all" */
  defaultPeriod?: string;
  /** Default output format: "text" or "json" */
  outputFormat?: string;
  /** Default currency code: "USD", "EUR", "GBP", etc. */
  currency?: string;
}

export const KNOWN_KEYS: Record<keyof ConfigFile, 'string'> = {
  provider: 'string',
  timezone: 'string',
  defaultPeriod: 'string',
  outputFormat: 'string',
  currency: 'string',
};

export const DEFAULTS: ConfigFile = {
  provider: 'all',
  timezone: 'UTC',
  defaultPeriod: 'week',
  outputFormat: 'text',
  currency: 'USD',
};

export const CONFIG_DIR = join(getDataDir('agentlens'));
export const CONFIG_FILE_PATH = join(CONFIG_DIR, 'config.json');

// ── Read ──────────────────────────────────────────────────────

export async function readConfigFile(): Promise<ConfigFile> {
  try {
    if (!existsSync(CONFIG_FILE_PATH)) {
      return {};
    }
    const raw = await fs.readFile(CONFIG_FILE_PATH, 'utf-8');
    const parsed = JSON.parse(raw);

    // Strip unknown keys silently
    const cleaned: ConfigFile = {};
    for (const key of Object.keys(KNOWN_KEYS)) {
      if (parsed[key] !== undefined) {
        (cleaned as any)[key] = parsed[key];
      }
    }
    return cleaned;
  } catch {
    // File doesn't exist, invalid JSON, permission error → return empty
    return {};
  }
}

// ── Write ─────────────────────────────────────────────────────

export async function writeConfigFile(config: ConfigFile): Promise<void> {
  // Validate: reject unknown keys
  for (const key of Object.keys(config)) {
    if (!(key in KNOWN_KEYS)) {
      throw new Error(`Unknown config key "${key}". Allowed keys: ${Object.keys(KNOWN_KEYS).join(', ')}`);
    }
  }

  await fs.mkdir(CONFIG_DIR, { recursive: true });
  await fs.writeFile(CONFIG_FILE_PATH, JSON.stringify(config, null, 2) + '\n', 'utf-8');
}

// ── Delete / Reset ────────────────────────────────────────────

export async function deleteConfigFile(): Promise<void> {
  try {
    await fs.unlink(CONFIG_FILE_PATH);
  } catch {
    // File doesn't exist — no-op
  }
}

// ── Merge helper ──────────────────────────────────────────────

export function mergeConfigWithEnv(file: ConfigFile, envConfig: Record<string, string | undefined>): ConfigFile {
  const merged: ConfigFile = { ...DEFAULTS, ...file };

  // Env vars override config file
  for (const [key, envVar] of Object.entries(ENV_MAP)) {
    const val = envConfig[envVar];
    if (val !== undefined && val !== '') {
      (merged as any)[key] = val;
    }
  }

  return merged;
}

// Mapping from config key → environment variable name
const ENV_MAP: Record<string, string> = {
  provider: 'AGENTLENS_PROVIDER',
  timezone: 'AGENTLENS_TIMEZONE',
  defaultPeriod: 'AGENTLENS_PERIOD',
  outputFormat: 'AGENTLENS_OUTPUT_FORMAT',
  currency: 'AGENTLENS_CURRENCY',
};

// ── Get effective config (file + env + defaults) ──────────────

export async function getEffectiveConfig(): Promise<ConfigFile> {
  const file = await readConfigFile();
  return mergeConfigWithEnv(file, process.env as Record<string, string | undefined>);
}
