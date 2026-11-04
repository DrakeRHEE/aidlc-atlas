// Safe markdown viewer (BR31.2, NFR2.23): the hostile inputs of security-requirements.md are
// rendered with the real react-markdown + remark-gfm. Nothing runs, HTML shows as text, only
// http(s) links are links (new tab, rel), relative links open listed outputs only, images are
// never loaded.
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { SafeMarkdown } from '../../../src/web/u4-decisions-time/markdown/SafeMarkdown.tsx';
import { renderApp, renderWithCatalog } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { CLONE_KIM, fixture, makeU4Fake, timelineOf, u4Handlers } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const FOLDER = 'aidlc/spaces/default/intents/260501-sample/inception/requirements-analysis';
const CURRENT = `${FOLDER}/requirements.md`;
const OTHER = `${FOLDER}/questions.md`;
const outputHref = (path: string) => `/intents/k?output=${encodeURIComponent(path)}`;

function show(text: string) {
  return renderWithCatalog(
    <SafeMarkdown
      text={text}
      currentPath={CURRENT}
      outputPaths={[CURRENT, OTHER]}
      outputHref={outputHref}
    />,
  );
}

const view = () => screen.getByTestId('u4-markdown');
const anchors = () => [...view().querySelectorAll('a')];

beforeEach(() => {
  (window as unknown as { __u4xss?: number }).__u4xss = undefined;
});
afterEach(() => {
  vi.restoreAllMocks();
});

describe('safe markdown (NFR2.23)', () => {
  it('shows raw HTML blocks and inline HTML as text and runs nothing', () => {
    show(
      [
        '<script>window.__u4xss = 1</script>',
        '',
        'before <img src="x" onerror="window.__u4xss = 2"> after',
        '',
        '<div onclick="window.__u4xss = 3">block</div>',
      ].join('\n'),
    );
    expect(view().querySelector('script, img, div[onclick]')).toBeNull();
    expect(view().textContent).toContain('<script>window.__u4xss = 1</script>');
    expect(view().textContent).toContain('<img src="x" onerror="window.__u4xss = 2">');
    expect((window as unknown as { __u4xss?: number }).__u4xss).toBeUndefined();
  });

  it('turns javascript: links in every spelling into plain text', () => {
    show(
      [
        '[a](javascript:alert(1))',
        '[b](JaVaScRiPt:alert(1))',
        '[c]( javascript:alert(1))',
        '[d](java&#09;script:alert(1))',
        '[e](&#106;avascript:alert(1))',
        '[f](vbscript:msgbox(1))',
      ].join('\n\n'),
    );
    expect(anchors()).toEqual([]);
    expect(screen.getAllByTestId('u4-md-plain-link').map((s) => s.textContent)).toEqual([
      'a',
      'b',
      'c',
      'd',
      'e',
      'f',
    ]);
  });

  it('turns data:, protocol-relative and file: links into text', () => {
    show(
      '[a](data:text/html,<b>x</b>)\n\n[b](//evil.example/x)\n\n[c](file:///etc/passwd)\n\n[d](\\\\evil.example\\share)',
    );
    expect(anchors()).toEqual([]);
  });

  it('opens a relative link only when it names a listed output, after decoding', () => {
    show(
      [
        '[questions](questions.md#q1)',
        '[up](%2e%2e/%2e%2e/%2e%2e/etc/passwd)',
        '[back](..\\..\\x.md)',
        '[missing](./not-listed.md)',
        '[absolute](/etc/hosts)',
      ].join('\n\n'),
    );
    const links = anchors();
    expect(links).toHaveLength(1);
    expect(links[0]!.getAttribute('href')).toBe(outputHref(OTHER));
    expect(links[0]!.getAttribute('target')).toBeNull();
    expect(screen.getAllByTestId('u4-md-plain-link').map((s) => s.textContent)).toEqual([
      'up',
      'back',
      'missing',
      'absolute',
    ]);
  });

  it('never loads an image: the alternative text shows instead', () => {
    show('![diagram of the flow](http://evil.example/p.png)\n\n![local](./x.png)');
    expect(view().querySelector('img')).toBeNull();
    expect(screen.getAllByTestId('u4-md-image').map((s) => s.textContent)).toEqual([
      '[이미지: diagram of the flow]',
      '[이미지: local]',
    ]);
  });

  it('keeps HTML inside table cells as text', () => {
    show('| a | b |\n|---|---|\n| <b>bold</b> | <a href="javascript:x">y</a> |');
    const cells = [...view().querySelectorAll('td')].map((td) => td.textContent);
    expect(cells).toEqual(['<b>bold</b>', '<a href="javascript:x">y</a>']);
    expect(view().querySelector('td b, td a')).toBeNull();
  });

  it('opens http(s) links in a new tab with rel=noopener noreferrer, and moves to # headings in the panel', () => {
    const scroll = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scroll;
    onTestFinished(() => {
      Element.prototype.scrollIntoView = original;
    });
    show('# Title\n\n## Next part\n\n[site](https://example.com/docs) [jump](#next-part)');
    const [site, jump] = anchors();
    expect(site!.getAttribute('target')).toBe('_blank');
    expect(site!.getAttribute('rel')).toBe('noopener noreferrer');
    expect(view().querySelector('h3')?.textContent).toBe('Title');
    expect(view().querySelector('h4')?.id).toBe('user-content-next-part');
    fireEvent.click(jump!);
    expect(scroll).toHaveBeenCalledTimes(1);
  });

  it('shows a file that is not .md as its raw text, never rendered', async () => {
    const t = await timelineOf({
      audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') },
      stageOutputs: [
        {
          stage: 'requirements-analysis',
          unit: null,
          path: `${FOLDER}/page.html`,
          name: 'page.html',
        },
      ],
    });
    const fake = makeU4Fake([t]);
    fake.contents.set(`${FOLDER}/page.html`, {
      path: `${FOLDER}/page.html`,
      text: '<h1>Title</h1><script>window.__u4xss = 4</script>',
      truncated: false,
      size: 50,
    });
    const handlers = u4Handlers(fake);
    vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
    vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
    renderApp(
      `/intents/${encodeURIComponent(t.intentKey)}?output=${encodeURIComponent(`${FOLDER}/page.html`)}`,
    );
    const raw = await screen.findByTestId('u4-output-panel-raw');
    expect(raw.textContent).toBe('<h1>Title</h1><script>window.__u4xss = 4</script>');
    expect(within(screen.getByTestId('u4-output-panel')).queryByTestId('u4-markdown')).toBeNull();
    expect(raw.querySelector('h1, script')).toBeNull();
  });
});
