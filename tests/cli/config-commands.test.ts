// ─────────────────────────────────────────────────────────────
// Tests – Config CLI Commands Integration
// ─────────────────────────────────────────────────────────────

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync } from 'fs';
import { CONFIG_FILE_PATH, deleteConfigFile, writeConfigFile } from '../../src/config/config-file.js';
import { getEffectiveConfig } from '../../src/config/config-file.js';

describe('Config CLI integration', () => {
  beforeEach(async () => {
    // Start clean
    await deleteConfigFile();
  });

  afterEach(async () => {
    await deleteConfigFile();
    delete process.env['AGENTLENS_PROVIDER'];
    delete process.env['AGENTLENS_TIMEZONE'];
    delete process.env['AGENTLENS_CURRENCY'];
    delete process.env['AGENTLENS_OUTPUT_FORMAT'];
    delete process.env['AGENTLENS_PERIOD'];
  });

  it('config get returns defaults when no file and no env', async () => {
    const effective = await getEffectiveConfig();
    expect(effective.provider).toBe('all');
    expect(effective.timezone).toBe('UTC');
    expect(effective.defaultPeriod).toBe('week');
    expect(effective.outputFormat).toBe('text');
    expect(effective.currency).toBe('USD');
  });

  it('config set writes to file and config get reads it', async () => {
    await writeConfigFile({ timezone: 'Asia/Kolkata' });
    const effective = await getEffectiveConfig();
    expect(effective.timezone).toBe('Asia/Kolkata');
    expect(effective.provider).toBe('all'); // still default
  });

  it('env var overrides config file', async () => {
    await writeConfigFile({ timezone: 'Europe/Paris' });
    process.env['AGENTLENS_TIMEZONE'] = 'America/Chicago';
    const effective = await getEffectiveConfig();
    expect(effective.timezone).toBe('America/Chicago');
  });

  it('config reset removes the file', async () => {
    await writeConfigFile({ provider: 'cursor' });
    expect(existsSync(CONFIG_FILE_PATH)).toBe(true);
    await deleteConfigFile();
    expect(existsSync(CONFIG_FILE_PATH)).toBe(false);
    const effective = await getEffectiveConfig();
    expect(effective.provider).toBe('all'); // back to default
  });

  it('unknown key is rejected by writeConfigFile', async () => {
    await expect(writeConfigFile({ badKey: 'value' } as any)).rejects.toThrow('Unknown config key');
  });

  it('multiple config values can be set and read', async () => {
    await writeConfigFile({
      provider: 'claude',
      timezone: 'Asia/Kolkata',
      currency: 'INR',
      outputFormat: 'json',
      defaultPeriod: 'month',
    });
    const effective = await getEffectiveConfig();
    expect(effective.provider).toBe('claude');
    expect(effective.timezone).toBe('Asia/Kolkata');
    expect(effective.currency).toBe('INR');
    expect(effective.outputFormat).toBe('json');
    expect(effective.defaultPeriod).toBe('month');
  });
});
