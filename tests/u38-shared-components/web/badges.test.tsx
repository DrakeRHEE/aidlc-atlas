// U38 badge weights (BR385.1, BR385.2; AC6.3.1, AC6.3.3; C61 Badge.weight; NFR2.381, NFR6.381):
// R and D are filled, every other kind and every status badge is tinted (tint behind its tint text
// colour, no border); trace.cannot-judge alone keeps a dotted border; weight="filled" falls back
// to tinted for a meaning without a fill text colour; TintedBadge is the neutral name tag the
// people screen's two source badges share; markup stays text. Colours are var() references only.
import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  DecisionKindBadge,
  StatusBadge,
  TintedBadge,
} from '../../../src/web/app-shell/visual/index.ts';
import { MARKUP, nonVarStyles, renderIn } from '../../u10-visual-kit/web/render.tsx';

const styleOf = (el: HTMLElement) => ({
  background: el.style.backgroundColor,
  color: el.style.color,
  border: el.style.borderColor,
});

describe('DecisionKindBadge weights (BR385.1)', () => {
  it('fills R and D with the kind colour behind the fill text colour', () => {
    renderIn(
      <>
        <DecisionKindBadge letter="R" autonomous={false} />
        <DecisionKindBadge letter="D" autonomous={false} />
      </>,
    );
    const [r, d] = screen.getAllByTestId('decision-kind-badge');
    expect([r!.dataset.weight, d!.dataset.weight]).toEqual(['filled', 'filled']);
    expect(styleOf(r!)).toEqual({
      background: 'var(--atlas-g-kind-R)',
      color: 'var(--atlas-t-kind-R)',
      border: '',
    });
    expect(r!.className).toBe('atlas-badge atlas-badge--filled');
  });

  it('tints A, a, RV and the automatic approval with their tint text colour', () => {
    renderIn(
      <>
        <DecisionKindBadge letter="A" autonomous={false} />
        <DecisionKindBadge letter="a" autonomous={false} />
        <DecisionKindBadge letter="RV" autonomous={false} />
        <DecisionKindBadge letter="A" autonomous />
      </>,
    );
    const badges = screen.getAllByTestId('decision-kind-badge');
    expect(badges.map((b) => b.dataset.weight)).toEqual(['tinted', 'tinted', 'tinted', 'tinted']);
    expect(badges.map((b) => styleOf(b))).toEqual([
      {
        background: 'var(--atlas-tint-kind-A)',
        color: 'var(--atlas-tint-text-kind-A)',
        border: '',
      },
      {
        background: 'var(--atlas-tint-kind-a)',
        color: 'var(--atlas-tint-text-kind-a)',
        border: '',
      },
      {
        background: 'var(--atlas-tint-kind-RV)',
        color: 'var(--atlas-tint-text-kind-RV)',
        border: '',
      },
      {
        background: 'var(--atlas-tint-kind-autonomous)',
        color: 'var(--atlas-t-kind-autonomous)',
        border: '',
      },
    ]);
    expect(badges[3]!.textContent).toBe('○ 자동 승인');
  });
});

describe('StatusBadge weights (BR385.1, C61)', () => {
  it('is tinted by default with no border, and only cannot-judge has its dotted border', () => {
    renderIn(
      <>
        <StatusBadge meaning="trace.broken" text="" />
        <StatusBadge meaning="trace.cannot-judge" text="" />
      </>,
    );
    const [broken, judge] = screen.getAllByTestId('status-badge');
    expect(styleOf(broken!)).toEqual({
      background: 'var(--atlas-tint-trace-broken)',
      color: 'var(--atlas-tint-text-trace-broken)',
      border: '',
    });
    expect(broken!.className).toBe('atlas-badge atlas-badge--tinted');
    expect(judge!.className).toBe('atlas-badge atlas-badge--tinted atlas-badge--dotted');
    expect(judge!.style.borderColor).toBe('var(--atlas-g-trace-cannot-judge)');
  });

  it('falls back to tinted when weight="filled" has no fill text colour for the meaning', () => {
    renderIn(<StatusBadge meaning="verdict.not-met" text="" weight="filled" />);
    const badge = screen.getByTestId('status-badge');
    expect(badge.dataset.weight).toBe('tinted');
    expect(badge.style.backgroundColor).toBe('var(--atlas-tint-verdict-not-met)');
  });

  it('draws filled when the meaning has a fill text colour, with the colour words kept', () => {
    renderIn(<StatusBadge meaning="kind.R" text="변경 요청 2" weight="filled" />);
    const badge = screen.getByTestId('status-badge');
    expect(badge.dataset.weight).toBe('filled');
    expect(styleOf(badge)).toEqual({
      background: 'var(--atlas-g-kind-R)',
      color: 'var(--atlas-t-kind-R)',
      border: '',
    });
    expect(screen.getByTestId('status-badge-text').textContent).toBe('변경 요청 2');
  });
});

describe('TintedBadge (BR385.2, AC6.3.3, NFR2.381)', () => {
  it('draws the neutral tint and keeps markup as text, var() colours only', () => {
    const { container } = renderIn(<TintedBadge text={MARKUP} />);
    const badge = screen.getByTestId('tinted-badge');
    expect(badge.textContent).toBe(MARKUP);
    expect(container.querySelector('img')).toBeNull();
    expect(badge.dataset.meaning).toBe('neutral');
    expect(nonVarStyles(container)).toEqual([]);
  });

  it('gives the two people-screen source badges the same look (mapping, git)', () => {
    renderIn(
      <>
        <TintedBadge text="매핑표" testId="people-origin-badge" />
        <TintedBadge text="git" testId="people-origin-badge" />
      </>,
    );
    const [mapping, git] = screen.getAllByTestId('people-origin-badge');
    expect(mapping!.className).toBe(git!.className);
    expect(mapping!.getAttribute('style')).toBe(git!.getAttribute('style'));
    expect([mapping!.textContent, git!.textContent]).toEqual(['매핑표', 'git']);
  });

  it('keeps "<b>" in a status badge text as text, no element (S1)', () => {
    renderIn(<StatusBadge meaning="trace.linked" text="<b>굵게</b>" />);
    expect(screen.getByTestId('status-badge-text').textContent).toBe('<b>굵게</b>');
    expect(screen.getByTestId('status-badge').querySelector('b')).toBeNull();
  });
});
