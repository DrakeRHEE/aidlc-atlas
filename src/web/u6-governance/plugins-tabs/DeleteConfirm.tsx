// A confirm dialog (BR44.4, NFR7.14): Cloudscape Modal keeps the focus inside while open;
// [Cancel], Esc and the close button change nothing and put the focus back on the button that
// opened it. Only [Confirm] calls onConfirm. Used for deleting an entry and the demo reset.
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Modal from '@cloudscape-design/components/modal';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useState } from 'react';
import { useT } from '../../app-shell/messages.ts';

export interface ConfirmProps {
  readonly visible: boolean;
  readonly title: string;
  readonly body: string;
  readonly confirmLabel: string;
  readonly onConfirm: () => Promise<void>;
  /** Called after a cancel (button, Esc, close); the caller puts the focus back. */
  readonly onCancel: () => void;
  readonly testId: string;
}

export function DeleteConfirm(props: ConfirmProps) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const confirm = async (): Promise<void> => {
    setBusy(true);
    try {
      await props.onConfirm();
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      visible={props.visible}
      onDismiss={props.onCancel}
      header={props.title}
      footer={
        <Box float="right">
          <SpaceBetween direction="horizontal" size="xs">
            <Button variant="link" onClick={props.onCancel} data-testid={`${props.testId}-cancel`}>
              {t('u6.delete.cancel')}
            </Button>
            <Button
              variant="primary"
              loading={busy}
              onClick={() => void confirm()}
              data-testid={`${props.testId}-confirm`}
            >
              {props.confirmLabel}
            </Button>
          </SpaceBetween>
        </Box>
      }
    >
      <div data-testid={props.testId}>{props.body}</div>
    </Modal>
  );
}
