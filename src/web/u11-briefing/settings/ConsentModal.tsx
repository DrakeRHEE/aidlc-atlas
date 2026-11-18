// U36 consent modal (rules.md BR363.1-BR363.3; interaction-spec ConsentModal; nfr-design
// performance-design.md PD-3, PD-4 with its 2026-11-17 change line, reliability-design.md RD-5;
// logical-components.md LC-21), in the lazy `briefing-controls` chunk with BriefingControls.tsx:
// the entry door (settings/boundary.tsx) passes `loadBriefingControls = () =>
// import('./BriefingControls.tsx')`, which re-exports this modal, and this file imports no other
// settings file except types - the recipient, the model name and the count limit come in as
// properties. The wording keys keep the `u11.briefing-consent.` prefix of the first plan; the
// chunk was renamed later (requester decision A) and the keys did not need to move. A medium modal
// with four rows - what is sent, where it goes (the account is not checked, the Region by the
// model id's routing, the model), what is kept and the cost - and [취소] / [동의하고 켜기]. An empty
// profile name says so and keeps [동의하고 켜기] off. Esc is [취소]. Cloudscape Modal keeps the
// focus inside and gives it back when it closes. Every text is a React text child.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Modal from '@cloudscape-design/components/modal';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { routingOf, routingPrefixOf } from '../../../shared/briefing-routing.ts';
import { useConsentT } from './consent-messages.ts';

const P = 'u11.briefing-consent.';

export interface ConsentRecipient {
  readonly profileName: string;
  readonly region: string;
  readonly modelId: string;
  /** The model's display name (the settings part's name table). */
  readonly modelName: string;
}

export interface ConsentModalProps {
  readonly visible: boolean;
  readonly recipient: ConsentRecipient;
  readonly periodLimit: number;
  readonly saving: boolean;
  readonly failed: boolean;
  onAccept(): void;
  onDismiss(): void;
}

function RegionLine({ recipient }: { recipient: ConsentRecipient }) {
  const t = useConsentT();
  const routing = routingOf(recipient.modelId);
  return (
    <span data-testid="briefing-consent-region" data-routing={routing}>
      {t(`${P}region.${routing}`, {
        region: recipient.region,
        prefix: routingPrefixOf(recipient.modelId),
      })}
    </span>
  );
}

function Rows({ recipient, periodLimit }: Pick<ConsentModalProps, 'recipient' | 'periodLimit'>) {
  const t = useConsentT();
  const empty = recipient.profileName === '';
  return (
    <table data-testid="briefing-consent-rows">
      <tbody>
        <tr>
          <th scope="row">{t(`${P}row.sent`)}</th>
          <td>{t(`${P}sent`, { kinds: t(`${P}kinds`) })}</td>
        </tr>
        <tr>
          <th scope="row">{t(`${P}row.recipient`)}</th>
          <td>
            <SpaceBetween size="xxs">
              <span data-testid="briefing-consent-account">
                {empty
                  ? t(`${P}account.empty`)
                  : t(`${P}account`, { profile: recipient.profileName })}
              </span>
              <RegionLine recipient={recipient} />
              <span>{t(`${P}model`, { name: recipient.modelName, id: recipient.modelId })}</span>
            </SpaceBetween>
          </td>
        </tr>
        <tr>
          <th scope="row">{t(`${P}row.kept`)}</th>
          <td>{t(`${P}kept`)}</td>
        </tr>
        <tr>
          <th scope="row">{t(`${P}row.cost`)}</th>
          <td>{t(`${P}cost`, { limit: periodLimit })}</td>
        </tr>
      </tbody>
    </table>
  );
}

export function ConsentModal(props: ConsentModalProps) {
  const t = useConsentT();
  const footer = (
    <Box float="right">
      <SpaceBetween direction="horizontal" size="xs">
        <Button variant="link" onClick={props.onDismiss} data-testid="briefing-consent-cancel">
          {t(`${P}cancel`)}
        </Button>
        <Button
          variant="primary"
          onClick={props.onAccept}
          loading={props.saving}
          disabled={props.recipient.profileName === ''}
          data-testid="briefing-consent-accept"
        >
          {t(`${P}accept`)}
        </Button>
      </SpaceBetween>
    </Box>
  );
  return (
    <Modal
      visible={props.visible}
      size="medium"
      onDismiss={props.onDismiss}
      header={t(`${P}title`)}
      footer={footer}
      data-testid="briefing-consent"
    >
      <SpaceBetween size="s">
        <Rows recipient={props.recipient} periodLimit={props.periodLimit} />
        {props.failed && <Box data-testid="briefing-consent-failed">{t(`${P}failed`)}</Box>}
      </SpaceBetween>
    </Modal>
  );
}
