// U14 decision kind and person parts of the U4 screens (BR102.1, BR104.1, NFR3.52): the C25
// kind badge (colour, glyph, code letter and the full name - "■ R 변경 요청"; an automatic
// approval "○ 자동 승인"), a finding disposition followed by its count ("◆ D 지적 처리 3건"),
// and the person as the C25 avatar with the name and its evidence ("Kim Minji (매핑표)").
// Pictures and text only - nothing here takes the focus, so the parts can sit inside the feed
// row's expand button. Record text stays React text.
import type { DecisionEvent } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { Avatar, DecisionKindBadge } from '../app-shell/visual/index.ts';
import { personName, personWithBasis } from './format.ts';

type KindEvent = Pick<DecisionEvent, 'letter' | 'subkind' | 'findingDispositions'>;

/** The badge of a decision with a code letter; nothing for an event without one. */
export function DecisionKind({ event }: { event: KindEvent }) {
  const t = useT();
  if (event.letter === null) return null;
  const autonomous = event.letter === 'A' && event.subkind === 'autonomous';
  return (
    <span className="u4-kind" data-testid="u4-kind">
      <DecisionKindBadge letter={event.letter} autonomous={autonomous} />
      {event.letter === 'D' && (
        <>
          {' '}
          <span data-testid="u4-kind-count">
            {t('u4.kind.dispositionCount', { count: event.findingDispositions.length })}
          </span>
        </>
      )}
    </span>
  );
}

type PersonEvent = Pick<DecisionEvent, 'personBasis' | 'displayName' | 'actorKind' | 'isBot'>;

/** The decider: the avatar with the name, then the evidence the earlier text gave. */
export function DecisionPerson({ event }: { event: PersonEvent }) {
  const t = useT();
  const unresolved = event.actorKind === 'human' && event.personBasis === 'unresolved';
  const name = personName(t, event);
  // personWithBasis gives "<name> (<evidence>)"; the avatar shows the name, the rest follows.
  const rest = personWithBasis(t, event).slice(name.length);
  return (
    <span className="u4-person" data-testid="u4-person">
      <Avatar name={unresolved ? null : name} unresolved={unresolved} />
      {rest}
    </span>
  );
}
