// U32 enable link (BR326.2): one line that tells where briefings are turned on. The target
// section (#briefing) is made by U35; until then the link opens the settings screen at the top.
import Link from '@cloudscape-design/components/link';
import { followHandler } from '../app-shell/router.ts';
import { usePartT } from './part-messages.ts';

export const ENABLE_HREF = '/settings#briefing';

export function EnableLink() {
  const t = usePartT();
  return (
    <Link
      href={ENABLE_HREF}
      onFollow={followHandler(ENABLE_HREF)}
      data-testid="anomaly-enable-link"
    >
      {t('u11.anomalies.enable')}
    </Link>
  );
}
