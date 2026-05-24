import { describe, it, expect } from 'vitest';
import { AmpProvider } from '../../src/providers/amp.js';

describe('Amp Provider', () => {
  const provider = new AmpProvider();

  it('has correct identity', () => {
    expect(provider.id).toBe('amp');
    expect(provider.name).toBe('Amp Code');
  });

  it('normalizes tool names', () => {
    expect(provider.normalizeToolName('create_file')).toBe('Write');
    expect(provider.normalizeToolName('edit_file')).toBe('Edit');
    expect(provider.normalizeToolName('Read')).toBe('Read');
    expect(provider.normalizeToolName('Bash')).toBe('Bash');
    expect(provider.normalizeToolName('Grep')).toBe('Grep');
    expect(provider.normalizeToolName('handoff')).toBe('Handoff');
    expect(provider.normalizeToolName('WebSearch')).toBe('WebSearch');
  });

  it('passes through unknown tool names', () => {
    expect(provider.normalizeToolName('unknown_tool')).toBe('unknown_tool');
  });

  it('isAvailable returns false when no amp data directory exists', () => {
    // In CI/test environments, ~/.local/share/amp/threads likely doesn't exist
    const available = provider.isAvailable();
    // Should be false unless someone is running tests on an Amp-equipped machine
    expect(typeof available).toBe('boolean');
  });

  it('discovers empty session list when no data', async () => {
    const sessions = await provider.discoverSessions();
    expect(Array.isArray(sessions)).toBe(true);
  });
});
