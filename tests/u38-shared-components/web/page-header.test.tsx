// U38 PageHeader (BR381.2; AC6.1.1; NFR2.381, NFR3.381): one h1 with its one-line description,
// the actions on the right and an optional counter, in that order; every text is a React child
// (markup stays text, S1); and a full-page list table under it heads with an h2.
import Button from '@cloudscape-design/components/button';
import Header from '@cloudscape-design/components/header';
import Table from '@cloudscape-design/components/table';
import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PageHeader } from '../../../src/web/app-shell/PageHeader.tsx';
import { renderIn } from '../../u10-visual-kit/web/render.tsx';

describe('PageHeader (BR381.2)', () => {
  it('draws one h1 with the title', () => {
    renderIn(<PageHeader title="인텐트 목록" />);
    const headings = screen.getAllByRole('heading', { level: 1 });
    expect(headings).toHaveLength(1);
    expect(headings[0]!.textContent).toBe('인텐트 목록');
  });

  it('puts the one-line description under the title, inside the page head', () => {
    renderIn(<PageHeader title="대시보드" description="조직 전체의 진행을 봅니다." />);
    const head = screen.getByTestId('page-header');
    const h1 = within(head).getByRole('heading', { level: 1 });
    const description = within(head).getByText('조직 전체의 진행을 봅니다.');
    // The description follows the title in document order.
    expect(h1.compareDocumentPosition(description) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('draws the actions and the counter', () => {
    renderIn(
      <PageHeader
        title="프로젝트"
        counter="(3)"
        actions={<Button data-testid="page-action">조직 변경</Button>}
      />,
    );
    const head = screen.getByTestId('page-header');
    expect(within(head).getByTestId('page-action').textContent).toBe('조직 변경');
    expect(within(head).getByRole('heading', { level: 1 }).textContent).toContain('(3)');
  });

  it('keeps "<b>" and "**bold**" in the title and description as text (S1)', () => {
    renderIn(<PageHeader title="<b>굵게</b>" description="**굵게** 설명" />);
    const head = screen.getByTestId('page-header');
    expect(head.querySelector('b')).toBeNull();
    expect(within(head).getByRole('heading', { level: 1 }).textContent).toBe('<b>굵게</b>');
    expect(within(head).getByText('**굵게** 설명')).toBeTruthy();
  });

  it('leaves the description and actions out when none are given', () => {
    renderIn(<PageHeader title="설정" />);
    const head = screen.getByTestId('page-header');
    expect(head.querySelectorAll('button')).toHaveLength(0);
    expect(head.textContent).toBe('설정');
  });

  it('keeps one h1 above a full-page table whose header is an h2', () => {
    renderIn(
      <>
        <PageHeader title="추적" description="설명" />
        <Table
          variant="full-page"
          header={<Header variant="h2">목록</Header>}
          items={[]}
          columnDefinitions={[{ id: 'a', header: 'A', cell: () => '' }]}
        />
      </>,
    );
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('목록');
  });
});
