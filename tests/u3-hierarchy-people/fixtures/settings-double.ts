// The real U2 AppSettings on a temporary app data folder (unit-test-instructions.md: saving is
// never mocked; write failures come from the U2 WriteOps injection point).
import { mkdirSync } from 'node:fs';
import {
  openAppSettings,
  type AppSettings,
  type WriteOps,
} from '../../../src/server/app-settings/index.ts';
import type { DataMode } from '../../../src/shared/contracts/index.ts';
import { memoryLogger, type MemoryLog } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';

export interface SettingsDouble {
  readonly settings: AppSettings;
  readonly dataDir: string;
  readonly log: MemoryLog;
  readonly tmp: TmpDataDir;
  cleanup(): void;
}

export async function openSettingsDouble(
  options: { ops?: WriteOps; dataMode?: DataMode; level?: string; log?: MemoryLog } = {},
): Promise<SettingsDouble> {
  const tmp = makeTmpDataDir('atlas-u3-');
  mkdirSync(tmp.dataDir, { mode: 0o700 });
  const log = options.log ?? memoryLogger(options.level ?? 'info');
  const settings = await openAppSettings({
    dataDir: tmp.dataDir,
    logger: log.logger,
    ...(options.ops ? { ops: options.ops } : {}),
  });
  if (options.dataMode && options.dataMode !== settings.getSettings().dataMode) {
    await settings.updateSettings({ dataMode: options.dataMode });
  }
  return { settings, dataDir: tmp.dataDir, log, tmp, cleanup: () => tmp.cleanup() };
}
