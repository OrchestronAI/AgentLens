// ─────────────────────────────────────────────────────────────
// AgentLens – Amp Code Provider
// ─────────────────────────────────────────────────────────────

import { IProvider } from './base.js';
import type { Session, DateRange, Message, ToolUsage, TokenUsage } from '../types/index.js';
import { readdirSync, readFileSync, statSync, existsSync } from 'fs';
import { join, basename } from 'path';
import { homedir } from 'os';
import { isWithinRange } from '../utils/dates.js';

// ── Tool name normalisation ─────────────────────────────────

const TOOL_NAME_MAP: Record<string, string> = {
  'Read': 'Read',
  'create_file': 'Write',
  'Write': 'Write',
  'edit_file': 'Edit',
  'Edit': 'Edit',
  'Bash': 'Bash',
  'Grep': 'Grep',
  'Glob': 'Glob',
  'Search': 'Grep',
  'search_files': 'Grep',
  'find_files': 'Glob',
  'LS': 'LS',
  'list_directory': 'LS',
  'list_dir': 'LS',
  'WebSearch': 'WebSearch',
  'WebFetch': 'WebFetch',
  'web_search': 'WebSearch',
  'fetch_webpage': 'WebFetch',
  'Delete': 'Delete',
  'delete_file': 'Delete',
  'Memory': 'Memory',
  'handoff': 'Handoff',
  'Ask': 'Ask',
  'ask_user': 'Ask',
  'Review': 'Review',
  'report_intent': 'Report',
  'github_repo': 'GitHub',
};

// ── Paths ────────────────────────────────────────────────────

function getThreadsDir(): string {
  return join(homedir(), '.local', 'share', 'amp', 'threads');
}

function getAmpConfigDir(): string {
  return join(homedir(), '.config', 'amp');
}

// ── Amp thread file types ────────────────────────────────────

interface AmpThreadUsage {
  inputTokens?: number;
  outputTokens?: number;
  cacheCreationInputTokens?: number;
  cacheReadInputTokens?: number;
}

interface AmpTextContent {
  type: 'text';
  text?: string;
}

interface AmpToolUseContent {
  type: 'tool_use';
  name?: string;
  input?: Record<string, unknown>;
}

interface AmpMessage {
  role: 'user' | 'assistant' | 'system';
  content: string | unknown[];
  usage?: AmpThreadUsage;
  meta?: {
    sentAt?: number;
    model?: string;
  };
}

interface AmpThreadTree {
  displayName?: string;
  uri?: string;
}

interface AmpThreadFile {
  title?: string;
  created?: number;
  messages?: AmpMessage[];
  agentMode?: string;
  env?: {
    initial?: {
      trees?: AmpThreadTree[];
    };
  };
}

// ── Amp Provider ─────────────────────────────────────────────

export class AmpProvider implements IProvider {
  readonly id = 'amp';
  readonly name = 'Amp Code';

  isAvailable(): boolean {
    const dirs = [getThreadsDir(), getAmpConfigDir()];
    for (const dir of dirs) {
      try {
        if (existsSync(dir)) return true;
      } catch {
        // Continue
      }
    }
    return false;
  }

  async discoverSessions(dateRange?: DateRange): Promise<string[]> {
    const threadsDir = getThreadsDir();
    if (!existsSync(threadsDir)) return [];

    const discovered: string[] = [];
    try {
      const files = readdirSync(threadsDir);
      for (const file of files) {
        if (!file.startsWith('T-') || !file.endsWith('.json')) continue;
        const filePath = join(threadsDir, file);

        if (dateRange) {
          try {
            // Quick check: use file mtime first
            const stats = statSync(filePath);
            if (isWithinRange(stats.mtimeMs, dateRange)) {
              discovered.push(filePath);
            }
          } catch {
            // Skip unreadable files
          }
        } else {
          discovered.push(filePath);
        }
      }
    } catch {
      // Directory doesn't exist or isn't readable
    }

    return discovered;
  }

  async parseSession(identifier: string): Promise<Session> {
    const messages: Message[] = [];
    let project = basename(identifier, '.json');
    let sessionId = project;
    let sessionStart = Date.now();
    let currentModel = 'amp-auto';

    try {
      const content = readFileSync(identifier, 'utf-8');
      const data = JSON.parse(content) as AmpThreadFile;

      // Extract project name from workspace tree if available
      if (data.env?.initial?.trees?.[0]) {
        const tree = data.env.initial.trees[0];
        if (tree.displayName) {
          project = tree.displayName;
        } else if (tree.uri) {
          project = basename(tree.uri.replace(/^file:\/\//, ''));
        }
      }

      sessionStart = data.created || Date.now();
      let messageIdCounter = 0;

      if (data.messages) {
        for (const ampMsg of data.messages) {
          const ts = ampMsg.meta?.sentAt || sessionStart;

          // Track model from meta
          if (ampMsg.meta?.model) {
            currentModel = ampMsg.meta.model;
          }

          // Extract text content
          let textContent = '';
          const tools: ToolUsage[] = [];

          if (typeof ampMsg.content === 'string') {
            textContent = ampMsg.content;
          } else if (Array.isArray(ampMsg.content)) {
            for (const block of ampMsg.content) {
              const b = block as Record<string, unknown>;
              if (b.type === 'text' && typeof b.text === 'string') {
                textContent += b.text;
              } else if (b.type === 'tool_use') {
                const tu = b as unknown as AmpToolUseContent;
                if (tu.name) {
                  tools.push({
                    name: this.normalizeToolName(tu.name),
                    input: tu.input || {},
                  });
                }
              }
            }
          }

          // Build token usage
          const tokens: TokenUsage = {
            input: ampMsg.usage?.inputTokens || 0,
            output: ampMsg.usage?.outputTokens || 0,
            cacheRead: ampMsg.usage?.cacheReadInputTokens || 0,
            cacheWrite: ampMsg.usage?.cacheCreationInputTokens || 0,
          };

          // Estimate tokens from text if not provided
          if (tokens.input === 0 && tokens.output === 0 && textContent.length > 0) {
            const charCount = textContent.length;
            if (ampMsg.role === 'user') {
              tokens.input = Math.ceil(charCount / 4);
            } else {
              tokens.output = Math.ceil(charCount / 4);
            }
          }

          messages.push({
            id: `amp-${sessionId}-${messageIdCounter++}`,
            role: ampMsg.role,
            content: textContent || `[${ampMsg.role} message]`,
            timestamp: ts,
            model: currentModel,
            tokens,
            tools: tools.length > 0 ? tools : undefined,
          });
        }
      }
    } catch {
      // File read or parse error — return empty session
    }

    messages.sort((a, b) => a.timestamp - b.timestamp);

    const firstTimestamp = messages[0]?.timestamp || sessionStart;
    const lastTimestamp = messages[messages.length - 1]?.timestamp || firstTimestamp;

    return {
      id: identifier,
      provider: this.id,
      project,
      timestamp: firstTimestamp,
      durationMs: lastTimestamp - firstTimestamp,
      messages,
    };
  }

  normalizeToolName(rawName: string): string {
    if (TOOL_NAME_MAP[rawName]) return TOOL_NAME_MAP[rawName];
    const lower = rawName.toLowerCase();
    if (TOOL_NAME_MAP[lower]) return TOOL_NAME_MAP[lower];
    return rawName;
  }
}
