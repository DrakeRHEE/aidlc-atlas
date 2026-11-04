// Captures pino JSON output in memory so tests can check line format, level and content.
import { createServer } from 'node:net';
import type { Logger } from 'pino';
import { createLogger } from '../../../../src/server/log.ts';

export interface MemoryLog {
  readonly logger: Logger;
  readonly text: () => string;
  readonly lines: () => Array<Record<string, unknown>>;
  readonly messages: () => string[];
}

export function memoryLogger(level = 'info'): MemoryLog {
  const chunks: string[] = [];
  const logger = createLogger({
    level,
    format: 'json',
    isTTY: false,
    destination: { write: (chunk: string) => chunks.push(chunk) },
  });
  const lines = () =>
    chunks
      .join('')
      .split('\n')
      .filter((l) => l.trim() !== '')
      .map((l) => JSON.parse(l) as Record<string, unknown>);
  return {
    logger,
    text: () => chunks.join(''),
    lines,
    messages: () => lines().map((l) => String(l.msg)),
  };
}

/** A port that was free a moment ago (bound on 127.0.0.1, then released). */
export async function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      const port = typeof address === 'object' && address ? address.port : 0;
      server.close(() => resolve(port));
    });
  });
}
