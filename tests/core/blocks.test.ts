// ─────────────────────────────────────────────────────────────
// Tests – Billing Blocks Engine
// ─────────────────────────────────────────────────────────────

import { describe, it, expect } from 'vitest';
import { computeBlocks, formatProgressBar, formatTimeRange, DEFAULT_WINDOW_HOURS, type BillingWindow } from '../../src/core/blocks.js';
import type { Session, Message } from '../../src/types/index.js';

function makeSession(id: string, timestamp: number, tokens: number, provider: string = 'claude', model: string = 'claude-sonnet-4-20250514'): Session {
  const msgTokens = { input: Math.round(tokens * 0.7), output: Math.round(tokens * 0.3), cacheRead: 0, cacheWrite: 0 };
  const msg: Message = {
    id: `${id}-msg`,
    role: 'assistant',
    content: 'test',
    timestamp,
    model,
    tokens: msgTokens,
  };
  return {
    id,
    provider,
    project: 'test-project',
    timestamp,
    messages: [msg],
  };
}

describe('computeBlocks', () => {
  it('returns empty result for no sessions', () => {
    const result = computeBlocks([], 5, 200_000);
    expect(result.windows).toHaveLength(0);
    expect(result.currentWindow).toBeNull();
    expect(result.totalTokens).toBe(0);
  });

  it('groups sessions into single window within time range', () => {
    const now = Date.now();
    const sessions = [
      makeSession('s1', now, 1000),
      makeSession('s2', now + 60_000, 2000),  // 1 min later
      makeSession('s3', now + 300_000, 500),   // 5 min later
    ];
    const result = computeBlocks(sessions, 5, 200_000);
    expect(result.windows).toHaveLength(1);
    expect(result.windows[0].sessionCount).toBe(3);
    expect(result.windows[0].totalTokens).toBe(3500);
  });

  it('creates separate windows for sessions far apart', () => {
    const now = Date.now();
    const sessions = [
      makeSession('s1', now, 1000),
      makeSession('s2', now + 6 * 60 * 60 * 1000, 2000),  // 6 hours later → new window
      makeSession('s3', now + 6.5 * 60 * 60 * 1000, 500),  // 30 min after s2 → same window
    ];
    const result = computeBlocks(sessions, 5, 200_000);
    expect(result.windows).toHaveLength(2);
    // Window 1: s1 only (1000 tokens)
    // Window 2: s2 + s3 (2500 tokens)
    const w1 = result.windows[1]; // reversed, so index 1 is oldest
    const w2 = result.windows[0]; // reversed, so index 0 is newest
    const oldest = w1.index < w2.index ? w1 : w2;
    const newest = w1.index < w2.index ? w2 : w1;
    expect(oldest.totalTokens).toBe(1000);
    expect(newest.totalTokens).toBe(2500);
  });

  it('computes utilization percentage correctly', () => {
    const now = Date.now();
    const sessions = [makeSession('s1', now, 50_000)];
    const result = computeBlocks(sessions, 5, 100_000);
    expect(result.windows[0].utilizationPercent).toBeCloseTo(50, 0);
  });

  it('returns null utilization when no limit', () => {
    const now = Date.now();
    const sessions = [makeSession('s1', now, 1000)];
    const result = computeBlocks(sessions, 5, null);
    expect(result.windows[0].utilizationPercent).toBeNull();
  });

  it('tracks providers breakdown', () => {
    const now = Date.now();
    const sessions = [
      makeSession('s1', now, 1000, 'claude'),
      makeSession('s2', now + 60_000, 2000, 'codex'),
    ];
    const result = computeBlocks(sessions, 5, null);
    expect(Object.keys(result.windows[0].providers)).toHaveLength(2);
    expect(result.windows[0].providers['claude'].tokens).toBe(1000);
    expect(result.windows[0].providers['codex'].tokens).toBe(2000);
  });

  it('identifies active window correctly', () => {
    const now = Date.now();
    // Window started 1 hour ago, ends 4 hours from now → active
    const sessions = [makeSession('s1', now - 60 * 60 * 1000, 1000)];
    const result = computeBlocks(sessions, 5, null);
    expect(result.currentWindow).not.toBeNull();
    expect(result.currentWindow!.isActive).toBe(true);
  });

  it('identifies completed window correctly', () => {
    const past = Date.now() - 10 * 60 * 60 * 1000; // 10 hours ago
    const sessions = [makeSession('s1', past, 1000)];
    const result = computeBlocks(sessions, 5, null);
    // Window ended 5 hours ago → not active
    expect(result.currentWindow).toBeNull();
    expect(result.windows[0].isActive).toBe(false);
  });
});

describe('formatProgressBar', () => {
  it('renders empty bar at 0%', () => {
    expect(formatProgressBar(0, 10)).toContain('0%');
  });

  it('renders full bar at 100%', () => {
    expect(formatProgressBar(100, 10)).toContain('100%');
  });

  it('renders half bar at 50%', () => {
    const bar = formatProgressBar(50, 10);
    expect(bar).toContain('50%');
    expect(bar).toContain('█');
    expect(bar).toContain('░');
  });

  it('returns unknown for null', () => {
    expect(formatProgressBar(null)).toBe('── unknown ──');
  });
});

describe('formatTimeRange', () => {
  it('formats time range correctly', () => {
    const start = new Date('2026-05-23T10:00:00').getTime();
    const end = new Date('2026-05-23T15:00:00').getTime();
    const result = formatTimeRange(start, end);
    expect(result).toContain('10');
    expect(result).toContain('15');
    expect(result).toContain('-');
  });
});
