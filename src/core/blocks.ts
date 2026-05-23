// ─────────────────────────────────────────────────────────────
// AgentLens – Billing Blocks Engine
// ─────────────────────────────────────────────────────────────
//
// Groups sessions into rolling N-hour windows (default 5h) to
// track usage against provider billing windows (e.g. Claude
// Code Max's 5-hour rolling windows).
//
// Windows are computed from session activity:
//   1. Sort sessions by timestamp ascending
//   2. Window 1 starts at first session's timestamp
//   3. Each window spans N hours from its start
//   4. Sessions within that range belong to that window
//   5. Next window starts at the first session after previous ends
//   6. Repeat until all sessions assigned

import type { Session } from '../types/index.js';
import { PricingEngine } from './pricing/calculator.js';

// ── Types ─────────────────────────────────────────────────────

export interface BillingWindow {
  /** 1-based window index */
  index: number;
  /** Window start time (Unix epoch ms) */
  startTime: number;
  /** Window end time (Unix epoch ms) */
  endTime: number;
  /** Whether this window is currently active (now < endTime) */
  isActive: boolean;
  /** Number of sessions in this window */
  sessionCount: number;
  /** Total tokens consumed in this window */
  totalTokens: number;
  /** Total cost in USD */
  totalCostUSD: number;
  /** Token limit for this window (null if unknown) */
  tokenLimit: number | null;
  /** Utilization as percentage of token limit (null if no limit) */
  utilizationPercent: number | null;
  /** Breakdown by provider */
  providers: Record<string, { tokens: number; cost: number; sessions: number }>;
}

export interface BlocksResult {
  /** Window size in hours */
  windowHours: number;
  /** Default token limit used */
  defaultTokenLimit: number | null;
  /** All computed windows (newest first) */
  windows: BillingWindow[];
  /** Current active window (null if none active) */
  currentWindow: BillingWindow | null;
  /** Total cost across all windows */
  totalCostUSD: number;
  /** Total tokens across all windows */
  totalTokens: number;
}

// ── Defaults ─────────────────────────────────────────────────

/** Default window size (Claude Code Max standard) */
export const DEFAULT_WINDOW_HOURS = 5;

/** Default token limit per window (200K for Claude Max) */
export const DEFAULT_TOKEN_LIMIT = 200_000;

// ── Window Computation ───────────────────────────────────────

/**
 * Compute billing windows from a list of sessions.
 *
 * @param sessions  - Sessions to group into windows (all providers)
 * @param hours     - Window size in hours (default 5)
 * @param tokenLimit - Token limit per window (null = no limit)
 */
export function computeBlocks(
  sessions: Session[],
  hours: number = DEFAULT_WINDOW_HOURS,
  tokenLimit: number | null = DEFAULT_TOKEN_LIMIT,
): BlocksResult {
  if (sessions.length === 0) {
    return {
      windowHours: hours,
      defaultTokenLimit: tokenLimit,
      windows: [],
      currentWindow: null,
      totalCostUSD: 0,
      totalTokens: 0,
    };
  }

  // Sort by timestamp ascending
  const sorted = [...sessions].sort((a, b) => a.timestamp - b.timestamp);

  const windowDurationMs = hours * 60 * 60 * 1000;
  const windows: BillingWindow[] = [];
  let windowStart = sorted[0].timestamp;

  // Group sessions into windows
  let currentWindowSessions: Session[] = [];

  for (const session of sorted) {
    if (session.timestamp < windowStart + windowDurationMs) {
      // Belongs to current window
      currentWindowSessions.push(session);
    } else {
      // Finalize current window and start a new one
      if (currentWindowSessions.length > 0) {
        windows.push(buildWindow(windows.length + 1, windowStart, windowDurationMs, currentWindowSessions, tokenLimit));
      }
      // New window starts at this session
      windowStart = session.timestamp;
      currentWindowSessions = [session];
    }
  }

  // Finalize last window
  if (currentWindowSessions.length > 0) {
    windows.push(buildWindow(windows.length + 1, windowStart, windowDurationMs, currentWindowSessions, tokenLimit));
  }

  // Compute totals
  let totalCostUSD = 0;
  let totalTokens = 0;
  for (const w of windows) {
    totalCostUSD += w.totalCostUSD;
    totalTokens += w.totalTokens;
  }

  // Find active window (now < endTime)
  const now = Date.now();
  const currentWindow = windows.find((w) => now < w.endTime) || null;

  // Reverse for newest-first display
  windows.reverse();

  return {
    windowHours: hours,
    defaultTokenLimit: tokenLimit,
    windows,
    currentWindow,
    totalCostUSD,
    totalTokens,
  };
}

// ── Helpers ───────────────────────────────────────────────────

function buildWindow(
  index: number,
  startTime: number,
  durationMs: number,
  sessions: Session[],
  tokenLimit: number | null,
): BillingWindow {
  const now = Date.now();
  const endTime = startTime + durationMs;
  const isActive = now < endTime;

  let totalTokens = 0;
  let totalCostUSD = 0;
  const providers: Record<string, { tokens: number; cost: number; sessions: number }> = {};
  const sessionIds = new Set<string>();

  for (const session of sessions) {
    sessionIds.add(session.id);

    // Per-provider tracking
    if (!providers[session.provider]) {
      providers[session.provider] = { tokens: 0, cost: 0, sessions: 0 };
    }
    providers[session.provider].sessions++;

    let sessionTokens = 0;
    let sessionCost = 0;

    for (const msg of session.messages) {
      if (msg.tokens) {
        const msgTokens = msg.tokens.input + msg.tokens.output;
        sessionTokens += msgTokens;

        if (msg.model) {
          const { cost } = PricingEngine.calculateMessageCost(msg.model, msg.tokens);
          sessionCost += cost;
        }
      }
    }

    totalTokens += sessionTokens;
    totalCostUSD += sessionCost;
    providers[session.provider].tokens += sessionTokens;
    providers[session.provider].cost += sessionCost;
  }

  const utilizationPercent = tokenLimit && tokenLimit > 0
    ? Math.min(100, (totalTokens / tokenLimit) * 100)
    : null;

  return {
    index,
    startTime,
    endTime,
    isActive,
    sessionCount: sessionIds.size,
    totalTokens,
    totalCostUSD,
    tokenLimit,
    utilizationPercent,
    providers,
  };
}

// ── Formatting helpers ────────────────────────────────────────

/**
 * Format a progress bar string (e.g. "██████░░░░ 60%").
 */
export function formatProgressBar(percent: number | null, width: number = 10): string {
  if (percent === null) return '── unknown ──';
  const filled = Math.round((percent / 100) * width);
  const empty = width - filled;
  return '█'.repeat(filled) + '░'.repeat(empty) + ` ${Math.round(percent)}%`;
}

/**
 * Format a time range like "12:30-17:30".
 */
export function formatTimeRange(start: number, end: number): string {
  const fmt = (t: number) => {
    const d = new Date(t);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
  };
  return `${fmt(start)}-${fmt(end)}`;
}

/**
 * Format a date + range like "May 23, 12:30-17:30".
 */
export function formatWindowDate(start: number): string {
  return new Date(start).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}
