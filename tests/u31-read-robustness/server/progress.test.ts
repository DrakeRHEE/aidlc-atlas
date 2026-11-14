// U31 progress clock and counter (BR312.1, BR312.6; performance-design.md section 2) with a
// hand-driven clock: the start is the first progress, a tick moves the stall time, the clock
// stops itself once without progress for the stall time, and after a stop nothing revives it.
// The counter counts each file once and never lets done pass seen.
import { describe, expect, it } from 'vitest';
import { ProgressClock, ProgressCounter } from '../../../src/server/record-reader/index.ts';
import { manualClock } from './helpers/reader-fs.ts';

const STALL = 10_000;

function clockWithStalls() {
  const time = manualClock();
  let stalls = 0;
  const progress = new ProgressClock(time.clock, STALL, () => {
    stalls += 1;
  });
  return { time, progress, stalls: () => stalls };
}

describe('U31 ProgressClock (BR312.1)', () => {
  it('counts the start as the first progress: stalled exactly 10 s later, not before', () => {
    const { time, progress } = clockWithStalls();
    const start = time.now();
    expect(progress.lastProgress).toBe(start);
    expect(progress.isStalled(start + STALL - 1)).toBe(false);
    expect(progress.isStalled(start + STALL)).toBe(true);
  });

  it('moves the stall time with every tick, so a slow source that keeps moving goes on', () => {
    const { time, progress, stalls } = clockWithStalls();
    for (let i = 0; i < 5; i += 1) {
      time.advance(9_000);
      progress.tick();
    }
    expect(time.now() - 1_000).toBe(45_000);
    expect(stalls()).toBe(0);
    expect(progress.isStalled(time.now() + 9_999)).toBe(false);
  });

  it('stops itself and calls onStall once after 10 s without progress', () => {
    const { time, progress, stalls } = clockWithStalls();
    time.advance(9_999);
    expect(stalls()).toBe(0);
    time.advance(1);
    expect(stalls()).toBe(1);
    expect(progress.isStopped).toBe(true);
    expect(progress.isStalled(time.now())).toBe(true);
    time.advance(60_000);
    expect(stalls()).toBe(1);
    expect(time.pending()).toBe(0);
  });

  it('ignores a late tick after the stall (a late file operation never revives it)', () => {
    const { time, progress, stalls } = clockWithStalls();
    time.advance(STALL);
    const last = progress.lastProgress;
    time.advance(500);
    progress.tick();
    expect(progress.lastProgress).toBe(last);
    expect(progress.isStalled(time.now())).toBe(true);
    expect(stalls()).toBe(1);
  });

  it('markStalled ends at once (the on-time decision) and only once', () => {
    const { time, progress, stalls } = clockWithStalls();
    time.advance(STALL);
    expect(stalls()).toBe(1);
    const fresh = clockWithStalls();
    fresh.progress.markStalled();
    fresh.progress.markStalled();
    expect(fresh.stalls()).toBe(1);
    expect(fresh.time.pending()).toBe(0);
    expect(progress.isStopped).toBe(true);
  });

  it('stop() ends without a stall: no callback and not stalled afterwards', () => {
    const { time, progress, stalls } = clockWithStalls();
    progress.stop();
    time.advance(STALL * 3);
    expect(stalls()).toBe(0);
    expect(progress.isStalled(time.now())).toBe(false);
    progress.tick();
    expect(progress.isStopped).toBe(true);
  });

  it('refuses a stall time that is not a positive number', () => {
    const { clock } = manualClock();
    expect(() => new ProgressClock(clock, 0, () => undefined)).toThrow(RangeError);
    expect(() => new ProgressClock(clock, Number.NaN, () => undefined)).toThrow(RangeError);
  });
});

describe('U31 ProgressCounter (BR312.6)', () => {
  it('counts each file once by its key and adds its whole size when done', () => {
    const counter = new ProgressCounter();
    counter.seen('a.md', 100);
    counter.seen('a.md', 999);
    counter.seen('b.md', 50);
    counter.advance('a.md', 40);
    expect(counter.values()).toEqual({ filesSeen: 2, filesDone: 0, bytesSeen: 150, bytesDone: 40 });
    counter.done('a.md');
    counter.done('a.md');
    expect(counter.values()).toEqual({
      filesSeen: 2,
      filesDone: 1,
      bytesSeen: 150,
      bytesDone: 100,
    });
  });

  it('cuts done to seen and ignores bytes after done, zero or negative sizes', () => {
    const counter = new ProgressCounter();
    counter.seen('a.md', 10);
    counter.advance('a.md', 500);
    expect(counter.values().bytesDone).toBe(10);
    counter.done('a.md');
    counter.advance('a.md', 7);
    counter.advance('b.md', -3);
    counter.seen('c.md', Number.NaN);
    counter.done('never-seen.md');
    expect(counter.values()).toEqual({ filesSeen: 2, filesDone: 2, bytesSeen: 10, bytesDone: 10 });
  });
});
