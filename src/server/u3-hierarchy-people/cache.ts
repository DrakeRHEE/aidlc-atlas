// Result cache of the hierarchy and the people resolution (NFR6.23, NFR1.23-NFR1.27,
// NFR1.31). Two slots, keyed (snapshotId, assignment version) and (snapshotId, mapping
// version). Every request follows the same order:
//   1. await the first read of the current mode's mirror (only on first use);
//   2. synchronously take the snapshot and the mirror (value + version);
//   3. look the key up in its slot;
//   4. on a miss, run the synchronous pure builder on the values taken in step 2 and store the
//      result under that same key.
// There is no await between steps 2 and 4, so a save finishing meanwhile can never put an
// old value under its new version. A mode change swaps the snapshot, so its id changes too.
import type { DataMode } from '../../shared/contracts/index.ts';
import { RETRY, withStableSnapshot, type Snapshot, type SnapshotStore } from '../snapshot/index.ts';
import type { AssignmentMirror, AssignmentStore } from './directory/assignments.ts';
import { buildDirectory, type DirectoryIndex } from './directory/build.ts';
import type { MappingMirror, MappingStore } from './people/mapping-store.ts';
import { resolvePeople, type PeopleIndex } from './people/resolve.ts';
import type { U3Logger } from './settings-port.ts';

export interface DirectoryView {
  readonly snapshot: Snapshot;
  readonly dir: DirectoryIndex;
  readonly assignments: AssignmentMirror;
}

export interface PeopleState {
  readonly snapshot: Snapshot;
  readonly people: PeopleIndex;
  readonly mapping: MappingMirror;
}

export interface FullView extends DirectoryView, PeopleState {}

export interface U3CacheOptions {
  readonly store: SnapshotStore;
  readonly assignments: AssignmentStore;
  readonly mapping: MappingStore;
  readonly logger: U3Logger;
  /** Time zone for local start dates (tests); default this computer's. */
  readonly timeZone?: string;
}

interface Slot<T> {
  readonly snapshotId: string;
  readonly version: number;
  readonly value: T;
}

export class U3Cache {
  private dirSlot: Slot<DirectoryIndex> | null = null;
  private peopleSlot: Slot<PeopleIndex> | null = null;
  /** How many times each builder ran (performance and cache tests). */
  readonly builds = { directory: 0, people: 0 };
  readonly options: U3CacheOptions;

  constructor(options: U3CacheOptions) {
    this.options = options;
  }

  private currentMode(): DataMode {
    return this.options.store.get().dataMode;
  }

  private dirFor(snapshot: Snapshot, mirror: AssignmentMirror): DirectoryIndex {
    const slot = this.dirSlot;
    if (slot && slot.snapshotId === snapshot.snapshotId && slot.version === mirror.version) {
      return slot.value;
    }
    const value = buildDirectory(snapshot, mirror.assignments, {
      logger: this.options.logger,
      ...(this.options.timeZone ? { timeZone: this.options.timeZone } : {}),
    });
    this.builds.directory += 1;
    this.dirSlot = { snapshotId: snapshot.snapshotId, version: mirror.version, value };
    return value;
  }

  private peopleFor(snapshot: Snapshot, mirror: MappingMirror): PeopleIndex {
    const slot = this.peopleSlot;
    if (slot && slot.snapshotId === snapshot.snapshotId && slot.version === mirror.version) {
      return slot.value;
    }
    const value = resolvePeople(snapshot, mirror.mapping);
    this.builds.people += 1;
    this.peopleSlot = { snapshotId: snapshot.snapshotId, version: mirror.version, value };
    return value;
  }

  async directory(): Promise<DirectoryView> {
    return withStableSnapshot(
      async () => {
        await this.options.assignments.ensure(this.currentMode());
        // From here to the return there is no await (step 2 to step 4).
        const snapshot = this.options.store.get();
        const mirror = this.options.assignments.peek(snapshot.dataMode);
        if (mirror) return { snapshot, dir: this.dirFor(snapshot, mirror), assignments: mirror };
        return RETRY;
      },
      {
        exhausted: () =>
          new Error('the data mode kept changing while the hierarchy was being built'),
      },
    );
  }

  async people(): Promise<PeopleState> {
    return withStableSnapshot(
      async () => {
        await this.options.mapping.ensure(this.currentMode());
        const snapshot = this.options.store.get();
        const mirror = this.options.mapping.peek(snapshot.dataMode);
        if (mirror) return { snapshot, people: this.peopleFor(snapshot, mirror), mapping: mirror };
        return RETRY;
      },
      {
        exhausted: () => new Error('the data mode kept changing while people were being resolved'),
      },
    );
  }

  /** Hierarchy and people of one and the same snapshot (search, C11). */
  async full(): Promise<FullView> {
    return withStableSnapshot(
      async () => {
        const mode = this.currentMode();
        await Promise.all([
          this.options.assignments.ensure(mode),
          this.options.mapping.ensure(mode),
        ]);
        const snapshot = this.options.store.get();
        const assignments = this.options.assignments.peek(snapshot.dataMode);
        const mapping = this.options.mapping.peek(snapshot.dataMode);
        if (assignments && mapping) {
          return {
            snapshot,
            dir: this.dirFor(snapshot, assignments),
            assignments,
            people: this.peopleFor(snapshot, mapping),
            mapping,
          };
        }
        return RETRY;
      },
      {
        exhausted: () =>
          new Error('the data mode kept changing while the directory was being built'),
      },
    );
  }
}
