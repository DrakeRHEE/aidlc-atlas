// One pino logger shared by the start-up code and Fastify (observability-design.md).
// - Interactive terminal: readable one-line text via pino-pretty as a same-thread stream.
// - Otherwise: pino JSON lines through a synchronous destination.
// No worker-thread transport is used, so the last line before an abnormal exit is never lost.
// ATLAS_LOG_LEVEL (error|warn|info|debug, default info), ATLAS_LOG_FORMAT (json|pretty).
import { pino, type DestinationStream, type Logger } from 'pino';
import pretty from 'pino-pretty';

export const LOG_LEVELS = ['error', 'warn', 'info', 'debug'] as const;
export type LogLevel = (typeof LOG_LEVELS)[number];
export type LogFormat = 'json' | 'pretty';

export interface LoggerOptions {
  readonly level?: string | undefined;
  readonly format?: string | undefined;
  /** Whether stdout is an interactive terminal (process.stdout.isTTY). */
  readonly isTTY: boolean;
  /** Where lines go; defaults to stdout. Tests pass an in-memory stream. */
  readonly destination?: DestinationStream;
}

/**
 * Headers that must never reach a log line (NFR2.4, NFR6.5). U3 (NFR2.17) adds people fields
 * as a second line of defence; pino redacts only these exact depths, so U3 log lines still
 * carry counts only.
 */
export const REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'headers.authorization',
  'headers.cookie',
  '*.email',
  '*.emails',
  '*.displayName',
  '*.cloneId',
];

const isLevel = (value: string): value is LogLevel =>
  (LOG_LEVELS as readonly string[]).includes(value);

export function resolveFormat(format: string | undefined, isTTY: boolean): LogFormat {
  if (format === 'json' || format === 'pretty') return format;
  return isTTY ? 'pretty' : 'json';
}

export function createLogger(options: LoggerOptions): Logger {
  const requested = options.level?.trim().toLowerCase();
  const level: LogLevel = requested && isLevel(requested) ? requested : 'info';
  const format = resolveFormat(options.format?.trim().toLowerCase(), options.isTTY);
  const base = { level, redact: { paths: REDACT_PATHS, censor: '[redacted]' }, base: undefined };
  const stream: DestinationStream =
    format === 'pretty'
      ? pretty({
          colorize: options.isTTY && !options.destination,
          translateTime: 'SYS:HH:MM:ss',
          // Start-up summary fields are already spelled out in the message text; error and
          // debug fields (route, err, statusCode) stay visible.
          ignore: 'pid,hostname,sourceId,status,ms,workspaces,spaces,intents,issues',
          sync: true,
          ...(options.destination ? { destination: options.destination } : {}),
        })
      : (options.destination ?? pino.destination({ dest: 1, sync: true }));
  const logger = pino(base, stream);
  if (requested && !isLevel(requested)) {
    logger.warn(`ATLAS_LOG_LEVEL=${requested} is not one of ${LOG_LEVELS.join(', ')}; using info`);
  }
  return logger;
}
