// U31 (BR312.1, BR312.6, performance-design.md section 2): the per-source progress clock and the
// progress counter. Pure: the caller passes the clock and the timer functions, so tests drive
// time by hand; no file system, no network and no clock of its own (ESLint B2).
//   - The clock starts at the read's start, which counts as the first progress.
//   - tick() marks progress (one file operation settled) and re-arms the stall timer.
//   - When stallMs pass without a tick the clock stops itself and calls onStall once; after a
//     stop (stalled or asked) tick() does nothing, so late operations never revive a source.
//   - isStalled(at) answers the same question for a given instant without waiting for the
//     timer, so the re-read manager can decide the on-time point in one synchronous step.

/** The clock and timers the progress clock uses (milliseconds). */
export interface ClockPort {
  now(): number;
  setTimer(run: () => void, ms: number): unknown;
  clearTimer(handle: unknown): void;
}

export class ProgressClock {
  private readonly clock: ClockPort;
  private readonly stallMs: number;
  private readonly onStall: () => void;
  private lastProgressAt: number;
  private timer: unknown = null;
  private stopped = false;
  private stalled = false;

  constructor(clock: ClockPort, stallMs: number, onStall: () => void) {
    if (!Number.isFinite(stallMs) || stallMs <= 0) {
      throw new RangeError(`stallMs must be a positive number, got ${stallMs}`);
    }
    this.clock = clock;
    this.stallMs = stallMs;
    this.onStall = onStall;
    this.lastProgressAt = clock.now();
    this.arm();
  }

  /** The instant of the last progress (the start counts as the first one). */
  get lastProgress(): number {
    return this.lastProgressAt;
  }

  /** True once the clock has stopped, for a stall or because stop() was called. */
  get isStopped(): boolean {
    return this.stopped;
  }

  /** One file operation settled: progress, unless the clock already stopped. */
  tick(): void {
    if (this.stopped) return;
    this.lastProgressAt = this.clock.now();
    this.arm();
  }

  /** True when the source stalled, or when stallMs passed since the last progress at `at`. */
  isStalled(at: number): boolean {
    if (this.stalled) return true;
    if (this.stopped) return false;
    return at - this.lastProgressAt >= this.stallMs;
  }

  /** Stops the clock without a stall (the read ended or was cancelled). */
  stop(): void {
    this.halt();
  }

  /** Stops the clock as stalled (the manager's on-time decision) and calls onStall once. */
  markStalled(): void {
    if (this.stopped) return;
    this.stalled = true;
    this.halt();
    this.onStall();
  }

  private halt(): void {
    this.stopped = true;
    if (this.timer !== null) this.clock.clearTimer(this.timer);
    this.timer = null;
  }

  private arm(): void {
    if (this.timer !== null) this.clock.clearTimer(this.timer);
    this.timer = this.clock.setTimer(() => {
      this.timer = null;
      this.markStalled();
    }, this.stallMs);
  }
}

/** The four progress numbers of one source (C57 ReadProgress without its id and phase). */
export interface ProgressValues {
  readonly filesSeen: number;
  readonly filesDone: number;
  readonly bytesSeen: number;
  readonly bytesDone: number;
}

/**
 * BR312.6: the files found (with their stat sizes) and finished, and the bytes read of the files
 * still being read. A file is counted once by its key however often it is seen. The values are
 * cut so that done never exceeds seen.
 */
export class ProgressCounter {
  private readonly seenSizes = new Map<string, number>();
  private readonly partial = new Map<string, number>();
  private readonly finished = new Set<string>();
  private bytesSeen = 0;
  private bytesFinished = 0;

  /** A record file was found with its stat size. */
  seen(key: string, size: number): void {
    if (this.seenSizes.has(key)) return;
    const bytes = Number.isFinite(size) && size > 0 ? size : 0;
    this.seenSizes.set(key, bytes);
    this.bytesSeen += bytes;
  }

  /** `bytes` more of a file being read were read. */
  advance(key: string, bytes: number): void {
    if (this.finished.has(key) || !(bytes > 0)) return;
    this.partial.set(key, (this.partial.get(key) ?? 0) + bytes);
  }

  /** A file was finished (read, reused or left out); its whole size counts as done. */
  done(key: string): void {
    if (this.finished.has(key)) return;
    this.finished.add(key);
    this.partial.delete(key);
    this.bytesFinished += this.seenSizes.get(key) ?? 0;
  }

  values(): ProgressValues {
    let partialBytes = 0;
    for (const bytes of this.partial.values()) partialBytes += bytes;
    const filesSeen = this.seenSizes.size;
    return {
      filesSeen,
      filesDone: Math.min(this.finished.size, filesSeen),
      bytesSeen: this.bytesSeen,
      bytesDone: Math.min(this.bytesFinished + partialBytes, this.bytesSeen),
    };
  }
}
