// U7 top-bar controls (BR59.1, BR56.4): [▶ 시연 시작] - '시연 중' while the panel is open, and
// then pressing it moves the focus into the panel - and the role select. A native button styled
// for the dark bar (like U2's controls); the guide provider keeps its ref, so the focus comes
// back to it when the panel closes.
import { useT } from '../app-shell/messages.ts';
import { useGuide } from './guide-state.tsx';
import { RoleSelect } from './RoleSelect.tsx';
import './u7.css';

export function U7TopBar() {
  const t = useT();
  const { isOpen, start, focusPanel, setStartButton } = useGuide();
  return (
    <div className="u7-top" data-testid="u7-top-bar">
      <button
        type="button"
        ref={setStartButton}
        className="u7-top__control"
        aria-pressed={isOpen}
        data-testid="u7-demo-start"
        onClick={isOpen ? focusPanel : start}
      >
        {isOpen ? t('u7.top.running') : t('u7.top.start')}
      </button>
      <RoleSelect />
    </div>
  );
}
