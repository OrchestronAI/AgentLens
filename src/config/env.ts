// ─────────────────────────────────────────────────────────────
// AgentLens – Configuration & Environment
// ─────────────────────────────────────────────────────────────

import {
  getCacheDir,
  getClaudeProjectsDir,
  getCodexDataDir,
  getGeminiDataDir,
  getKiroDataDir,
  getKiroVSCodeAgentDir,
} from '../utils/paths.js';
import { readConfigFile } from './config-file.js';

export interface AppConfig {
  cacheDir: string;
  defaultPeriodDays: number;
  currency: string;
  budgetUSD: number;
  maxBashOutput: number;
  cacheMaxAgeMs: number;
  claudeProjectsDir: string;
  codexDir: string;
  kiroDir: string;
  kiroVSCodeDir: string;
  geminiDir: string;
  pricingOverridePath?: string;
  /** IANA timezone string, e.g. "Asia/Kolkata" */
  timezone: string;
  /** Default output format: "text" or "json" */
  outputFormat: string;
  /** Default provider filter: "all" or a provider id */
  provider: string;
  /** Default period string: "today", "week", "month", "all" */
  defaultPeriod: string;
}

function env(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}

function envInt(key: string, fallback: number): number {
  const val = process.env[key];
  if (val === undefined) return fallback;
  const parsed = parseInt(val, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function envFloat(key: string, fallback: number): number {
  const val = process.env[key];
  if (val === undefined) return fallback;
  const parsed = parseFloat(val);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function buildBaseConfig(): AppConfig {
  return {
    cacheDir: env('AGENTLENS_CACHE_DIR', getCacheDir('agentlens')),
    defaultPeriodDays: envInt('AGENTLENS_PERIOD_DAYS', 7),
    currency: env('AGENTLENS_CURRENCY', 'USD'),
    maxBashOutput: envInt('AGENTLENS_MAX_BASH_OUTPUT', 5000),
    cacheMaxAgeMs: envInt('AGENTLENS_CACHE_MAX_AGE_MS', 24 * 60 * 60 * 1000),
    claudeProjectsDir: env('AGENTLENS_CLAUDE_DIR', getClaudeProjectsDir()),
    codexDir: env('AGENTLENS_CODEX_DIR', getCodexDataDir()),
    kiroDir: env('AGENTLENS_KIRO_DIR', getKiroDataDir()),
    kiroVSCodeDir: env('AGENTLENS_KIRO_VSCODE_DIR', getKiroVSCodeAgentDir()),
    geminiDir: env('AGENTLENS_GEMINI_DIR', getGeminiDataDir()),
    budgetUSD: envFloat('AGENTLENS_BUDGET_USD', 0),
    pricingOverridePath: env('AGENTLENS_PRICING_OVERRIDE', ''),
    // New fields with env var → default fallback
    timezone: env('AGENTLENS_TIMEZONE', 'UTC'),
    outputFormat: env('AGENTLENS_OUTPUT_FORMAT', 'text'),
    provider: env('AGENTLENS_PROVIDER', 'all'),
    defaultPeriod: env('AGENTLENS_PERIOD', 'week'),
  };
}

function parsePeriodStr(period: string): number {
  switch (period) {
    case 'today': return 1;
    case 'week': return 7;
    case 'month': return 30;
    case 'all': return 180;
    default: return 7;
  }
}

const baseConfig = buildBaseConfig();

/**
 * Merge config file values into the base config.
 * Config file values only apply if the corresponding env var was NOT set.
 * Call this once at app startup (e.g. in the CLI entry point).
 */
export async function mergeConfigFile(): Promise<void> {
  const fileConfig = await readConfigFile();

  if (!process.env['AGENTLENS_TIMEZONE'] && fileConfig.timezone) {
    baseConfig.timezone = fileConfig.timezone;
  }
  if (!process.env['AGENTLENS_OUTPUT_FORMAT'] && fileConfig.outputFormat) {
    baseConfig.outputFormat = fileConfig.outputFormat;
  }
  if (!process.env['AGENTLENS_PROVIDER'] && fileConfig.provider) {
    baseConfig.provider = fileConfig.provider;
  }
  if (!process.env['AGENTLENS_PERIOD'] && fileConfig.defaultPeriod) {
    baseConfig.defaultPeriod = fileConfig.defaultPeriod;
    baseConfig.defaultPeriodDays = parsePeriodStr(fileConfig.defaultPeriod);
  }
  if (!process.env['AGENTLENS_CURRENCY'] && fileConfig.currency) {
    baseConfig.currency = fileConfig.currency;
  }
}

export const config: AppConfig = baseConfig;
export default config;
