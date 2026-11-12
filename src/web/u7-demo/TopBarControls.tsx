// U7 top-bar controls (BR59.1, BR56.4; U19 BR121.5, BR122.1): [시연 시작] - '시연 중' while
// the TOUR runs (running, not the panel's open state) - pressing it moves the focus into the
// guide when it is in front, and reopens the guide panel otherwise. The role select is gone
// (FR14). A native button styled for the dark bar (like U2's controls); the guide provider
// keeps its ref, so the focus comes back to it when the panel closes.
// U37 (BR375.3, Q5 A): the play sign is the caret-right-filled icon (decoration, aria-hidden)
// before the start text, no longer a character in the text; the accessible name is the text.
import Icon from '@cloudscape-design/components/icon';
import { useT } from '../app-shell/messages.ts';
import { useGuide } from './guide-state.tsx';
import './u7.css';

export function U7TopBar() {
  const t = useT();
  const { running, guideFront, start, reopen, focusPanel, setStartButton } = useGuide();
  return (
    <div className="u7-top" data-testid="u7-top-bar">
      <button
        type="button"
        ref={setStartButton}
        className="u7-top__control"
        aria-pressed={running}
        data-testid="u7-demo-start"
        onClick={running ? (guideFront ? focusPanel : reopen) : start}
      >
        {!running && <Icon name="caret-right-filled" />}
        {running ? t('u7.top.running') : t('u7.top.start')}
      </button>
    </div>
  );
}
