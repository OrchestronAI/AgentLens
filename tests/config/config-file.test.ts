// ─────────────────────────────────────────────────────────────
// Tests – Config File Module
// ─────────────────────────────────────────────────────────────

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { existsSync, rmSync } from 'fs';
import { promises as fs } from 'fs';

describe('ConfigFile - read/write', () => {
  beforeEach(async () => {
    // Ensure cleaned state before each test
    const mod = await import('../../src/config/config-file.js');
    await mod.deleteConfigFile();
  });

  afterEach(async () => {
    const mod = await import('../../src/config/config-file.js');
    await mod.deleteConfigFile();
    delete process.env['AGENTLENS_PROVIDER'];
    delete process.env['AGENTLENS_TIMEZONE'];
    delete process.env['AGENTLENS_CURRENCY'];
    delete process.env['AGENTLENS_OUTPUT_FORMAT'];
    delete process.env['AGENTLENS_PERIOD'];
  });

  it('returns empty object when file does not exist', async () => {
    const mod = await import('../../src/config/config-file.js');
    const result = await mod.readConfigFile();
    expect(result).toBeDefined();
    expect(Object.keys(result).length).toBe(0);
  });

  it('reads valid config from file after write', async () => {
    const mod = await import('../../src/config/config-file.js');
    await mod.writeConfigFile({ provider: 'claude', timezone: 'Asia/Kolkata' });
    const read = await mod.readConfigFile();
    expect(read.provider).toBe('claude');
    expect(read.timezone).toBe('Asia/Kolkata');
  });

  it('returns empty object on invalid JSON', async () => {
    const mod = await import('../../src/config/config-file.js');
    // Write valid then corrupt
    await mod.writeConfigFile({ provider: 'test' });
    await fs.writeFile(mod.CONFIG_FILE_PATH, '{ invalid json }');
    const result = await mod.readConfigFile();
    expect(result).toEqual({});
  });

  it('writes config file creating directory', async () => {
    const mod = await import('../../src/config/config-file.js');
    // Ensure directory doesn't exist
    rmSync(mod.CONFIG_DIR, { recursive: true, force: true });
    await mod.writeConfigFile({ timezone: 'America/New_York' });
    expect(existsSync(mod.CONFIG_FILE_PATH)).toBe(true);
    const content = await fs.readFile(mod.CONFIG_FILE_PATH, 'utf-8');
    expect(JSON.parse(content).timezone).toBe('America/New_York');
  });

  it('rejects unknown keys on write', async () => {
    const mod = await import('../../src/config/config-file.js');
    await expect(mod.writeConfigFile({ nonexistentKey: true } as any)).rejects.toThrow('Unknown config key');
  });

  it('deleteConfigFile removes the file', async () => {
    const mod = await import('../../src/config/config-file.js');
    await mod.writeConfigFile({ provider: 'cursor' });
    expect(existsSync(mod.CONFIG_FILE_PATH)).toBe(true);
    await mod.deleteConfigFile();
    expect(existsSync(mod.CONFIG_FILE_PATH)).toBe(false);
  });

  it('deleteConfigFile does not throw when file missing', async () => {
    const mod = await import('../../src/config/config-file.js');
    await mod.deleteConfigFile();
    // Second call should not throw
    await mod.deleteConfigFile();
  });

  it('getEffectiveConfig merges file + env + defaults', async () => {
    const mod = await import('../../src/config/config-file.js');
    // Write some config to file
    await mod.writeConfigFile({ timezone: 'Europe/London', currency: 'GBP' });
    // Set env var
    process.env['AGENTLENS_PROVIDER'] = 'codex';
    const effective = await mod.getEffectiveConfig();
    expect(effective.timezone).toBe('Europe/London');  // from file
    expect(effective.provider).toBe('codex');           // from env (overrides file)
    expect(effective.outputFormat).toBe('text');        // from defaults
    delete process.env['AGENTLENS_PROVIDER'];
  });
});
