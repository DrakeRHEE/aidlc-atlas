// U39 sample notice info button (BR392.2, SC-4, A-3, A-5; top-bar item 16, right after the data
// mode text): under the sample notice condition (BR392.1) a plain button on the dark bar - the
// bar text colour, the bar focus ring, a Cloudscape status-info icon in the button's own colour
// (currentColor) - opens the notice text in a Cloudscape Popover drawn inside the top bar (no
// portal: it stays in the header landmark). No close button (Escape or a click outside closes
// it, the focus returns to the button); the name is "샘플 안내 보기".
// Review Minor 6: the button says it opens a dialog (aria-haspopup) and whether it is open
// (aria-expanded). Cloudscape Popover exposes no open state, but it draws its content only while
// open, so the content's mount and unmount keep aria-expanded in step.
import Icon from '@cloudscape-design/components/icon';
import Popover from '@cloudscape-design/components/popover';
import { useEffect, useState } from 'react';
import { useT } from '../app-shell/messages.ts';
import { useSampleNoticeShown } from './SampleNotice.tsx';
import './u7.css';

/** The popover text; tells the button it is open while it is drawn. */
function InfoText(props: { readonly text: string; readonly onOpen: (open: boolean) => void }) {
  const { onOpen } = props;
  useEffect(() => {
    onOpen(true);
    return () => onOpen(false);
  }, [onOpen]);
  return <span data-testid="u7-sample-info-text">{props.text}</span>;
}

export function SampleInfoButton() {
  const t = useT();
  const [open, setOpen] = useState(false);
  if (!useSampleNoticeShown()) return null;
  return (
    <div data-testid="u7-sample-info">
      <Popover
        triggerType="custom"
        position="bottom"
        size="medium"
        dismissButton={false}
        content={<InfoText text={t('u7.notice.self')} onOpen={setOpen} />}
      >
        <button
          type="button"
          className="u7-info__button"
          aria-label={t('u7.notice.open')}
          aria-haspopup="dialog"
          aria-expanded={open}
          data-testid="u7-sample-info-button"
        >
          <Icon name="status-info" />
        </button>
      </Popover>
    </div>
  );
}
