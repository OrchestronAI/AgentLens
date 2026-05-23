// ─────────────────────────────────────────────────────────────
// Tests – Optimizer
// ─────────────────────────────────────────────────────────────

import { describe, it, expect } from 'vitest';
import { analyzeInefficiencies, computeHealthScore, loadHealthHistory, saveHealthReport } from '../../src/core/optimizer/index.js';
import { analyzeAdvice } from '../../src/core/optimizer/advice.js';
import { computeMetrics } from '../../src/core/metrics/index.js';
import type { Session, ToolUsage, Metrics } from '../../src/types/index.js';

describe('Optimizer', () => {
  it('detects high bash output waste', () => {
    const session: Session = {
      id: 's1', provider: 'claude', project: 'test', timestamp: 0,
      messages: []
    };
    
    // Inject 6 messages with >5000 output to trigger the rule
    for (let i = 0; i < 6; i++) {
        session.messages.push({
            id: `m${i}`, role: 'assistant', content: '', timestamp: i,
            tools: [{ name: 'Bash', input: 'cat massive.log', outputLength: 5500 }]
        });
    }

    const findings = analyzeInefficiencies([session]);
    const bashFinding = findings.find(f => f.title === 'Uncapped Bash Output');
    expect(bashFinding).toBeDefined();
    expect(bashFinding!.severity).toBe('Medium');
  });

  it('detects continuous file read blindness', () => {
    const session: Session = {
      id: 's2', provider: 'claude', project: 'test', timestamp: 0,
      messages: []
    };
    
    // Inject 11 reads without an edit
    for (let i = 0; i < 11; i++) {
        session.messages.push({
            id: `m${i}`, role: 'assistant', content: '', timestamp: i,
            tools: [{ name: 'Read', input: { path: `file${i}.ts` } }]
        });
    }

    const findings = analyzeInefficiencies([session]);
    const readFinding = findings.find(f => f.title.includes('Context Blindness'));
    expect(readFinding).toBeDefined();
  });

  it('detects edit retry loops', () => {
    const session: Session = {
      id: 's3', provider: 'claude', project: 'test', timestamp: 0,
      messages: []
    };
    
    // Inject 4 edits to the exact same file
    for (let i = 0; i < 4; i++) {
        session.messages.push({
            id: `m${i}`, role: 'assistant', content: '', timestamp: i,
            tools: [{ name: 'Edit', input: { path: 'src/main.ts' } }]
        });
    }

    const findings = analyzeInefficiencies([session]);
    const editFinding = findings.find(f => f.title === 'Edit Retry Loops Detected');
    expect(editFinding).toBeDefined();
    expect(editFinding!.severity).toBe('High');
  });

  it('detects unused/failing MCP servers', () => {
    const session: Session = {
      id: 's4', provider: 'claude', project: 'test', timestamp: 0,
      messages: []
    };
    
    // Inject 3 failing MCP calls
    for (let i = 0; i < 3; i++) {
        session.messages.push({
            id: `m${i}`, role: 'assistant', content: '', timestamp: i,
            tools: [{ name: 'mcp_fetch', input: { server_name: 'test' }, isError: true }]
        });
    }

    const findings = analyzeInefficiencies([session]);
    const mcpFinding = findings.find(f => f.title === 'Failing MCP Servers');
    expect(mcpFinding).toBeDefined();
    expect(mcpFinding!.severity).toBe('Low');
  });

  it('returns empty array when no issues are found', () => {
     const session: Session = {
      id: 's5', provider: 'claude', project: 'test', timestamp: 0,
      messages: [{
            id: `m1`, role: 'assistant', content: '', timestamp: 1,
            tools: [{ name: 'Edit', input: { path: 'src/main.ts' } }]
      }]
    };
    const findings = analyzeInefficiencies([session]);
    expect(findings.length).toBe(0);
  });

  it('generates MCP advice and events for repeated failures', async () => {
    const session: Session = {
      id: 's6', provider: 'claude', project: 'test', timestamp: 0,
      messages: Array.from({ length: 4 }).map((_, index) => ({
        id: `m${index}`,
        role: 'assistant' as const,
        content: '',
        timestamp: index + 1,
        model: 'claude-sonnet-4-20250514',
        tokens: { input: 50, output: 20, cacheRead: 0, cacheWrite: 0 },
        tools: [{ name: 'mcp_fetch', input: { server_name: 'broken-mcp' }, isError: true }],
      })),
    };

    const metrics = await computeMetrics([session]);
    const findings = analyzeInefficiencies([session], metrics);
    const advice = analyzeAdvice([session], metrics, findings, 7);

    expect(advice.events.some((event) => event.kind === 'mcp-failure-spike')).toBe(true);
    expect(advice.toolAdvice.some((item) => item.title.includes('broken-mcp'))).toBe(true);
  });

  it('computes A grade with no findings and good cache hit rate', () => {
    const result = computeHealthScore([], {
      overview: { cacheHitRate: 30, totalCostUSD: 0 } as any,
    } as Metrics);
    // 100 base + 0 penalty + 5 cache bonus = 105 capped at 100
    expect(result.score).toBe(100);
    expect(result.grade).toBe('A');
    expect(result.cacheHitRate).toBe(30);
    expect(result.cacheBonus).toBe(5);
  });

  it('penalizes very low cache hit rate', () => {
    const findings = [{
      kind: 'bash-output-waste',
      severity: 'Medium',
      title: 'Test',
      description: 'test',
      estimatedTokensWasted: 1000,
      estimatedCostWastedUSD: 0.1,
      triggerValue: 1,
    }];
    const result = computeHealthScore(findings, {
      overview: { cacheHitRate: 3, totalCostUSD: 10 } as any,
    } as Metrics);
    // Medium penalty (7) + heavy cache penalty (-10) = 17 total, score = 83
    expect(result.score).toBe(83);
    expect(result.cacheBonus).toBe(-10);
    expect(result.breakdown['cache-efficiency']).toBe(-10);
  });

  it('saves and loads health history', () => {
    saveHealthReport({ score: 95, grade: 'A', breakdown: {}, cacheHitRate: 30, issueCount: 0 }, 42.50);
    const history = loadHealthHistory();
    expect(history.length).toBeGreaterThanOrEqual(1);
    const last = history[history.length - 1];
    expect(last.score).toBe(95);
    expect(last.grade).toBe('A');
    expect(last.totalCostUSD).toBe(42.50);
  });

  it('grades F with many high-severity issues', () => {
    const findings = Array.from({ length: 10 }).map((_, i) => ({
      kind: `issue-${i}`,
      severity: 'High' as const,
      title: `Issue ${i}`,
      description: 'test',
      estimatedTokensWasted: 5000,
      estimatedCostWastedUSD: 0.5,
      triggerValue: i,
    }));
    const result = computeHealthScore(findings);
    expect(result.score).toBeLessThan(30);
    expect(result.grade).toBe('F');
    expect(result.issueCount).toBe(10);
  });
});
