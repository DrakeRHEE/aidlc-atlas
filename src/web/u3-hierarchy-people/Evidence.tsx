// Who decided, and why we think so (BR18.5, NFR7.7, NFR2.18): "<name> (git)", "<name>
// (mapping table)" or "Unresolved" as text, never by color alone; the full basis opens in a
// Popover from the text (keyboard reachable). Names and e-mails are rendered as text only.
import Popover from '@cloudscape-design/components/popover';
import type { CloneAttribution } from '../../shared/contracts/index.ts';
import { useT, type Translate } from '../app-shell/messages.ts';

/** The localized basis sentence built from the structured fields. */
export function evidenceText(t: Translate, a: CloneAttribution): string {
  if (a.basis === 'mapping') return t('u3.evidence.mapping');
  if (a.basis === 'git') {
    const list = a.gitAuthors
      .map((g) => t('u3.evidence.author', { email: g.email, files: g.files }))
      .join(', ');
    return t('u3.evidence.authors', { list });
  }
  const bot = a.gitAuthors[0];
  if (a.isBot && bot) return t('u3.evidence.bot', { email: bot.email });
  return t('u3.evidence.noHistory', { reason: t(`u3.reason.${a.unknownReason ?? 'no-git'}`) });
}

/** NFR7.7 label text. */
export function attributionLabel(t: Translate, a: CloneAttribution): string {
  if (a.basis === 'unresolved' || a.displayName === null) return t('u3.people.unresolvedLabel');
  const suffix = a.basis === 'mapping' ? t('u3.people.origin.mapping') : t('u3.people.origin.git');
  // U38 (BR385.2): the source words lost their parentheses for the source badge; the label
  // text keeps them ("Ann (git)").
  return `${a.displayName} (${suffix})`;
}

export function AttributionText({ attribution }: { attribution: CloneAttribution }) {
  const t = useT();
  return (
    <span data-testid="u3-attribution">
      <Popover
        triggerType="text"
        dismissButton={false}
        size="large"
        content={<span data-testid="u3-evidence">{evidenceText(t, attribution)}</span>}
      >
        {attributionLabel(t, attribution)}
      </Popover>
    </span>
  );
}
