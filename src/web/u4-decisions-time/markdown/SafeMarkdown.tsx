// The output viewer's markdown (BR31.2, NFR2.23, NFR7.10). The one module that imports the
// markdown packages (ESLint); loaded with a dynamic import() only, so it is a separate
// `markdown` chunk outside the first screen (NFR9.11).
//   - react-markdown + remark-gfm (tables, lists, code); no rehype-raw and no skipHtml: raw
//     HTML in the text (blocks, inline, table cells) becomes text, never elements
//   - every link goes through makeSafeUrl: http(s) opens in a new tab with
//     rel="noopener noreferrer", other outputs of the intent open in the app, '#' moves inside
//     the panel, everything else is plain text
//   - images are never loaded: their alternative text is shown instead
//   - headings move down below the panel title (h1 -> h3 ... h4+ -> h6)
import Markdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { createElement, useMemo, useRef, type ReactNode } from 'react';
import { useT } from '../../app-shell/messages.ts';
import { followHandler } from '../../app-shell/router.ts';
import { isExternal, makeSafeUrl } from './safe-url.ts';

export interface SafeMarkdownProps {
  readonly text: string;
  /** Workspace-relative path of the opened output (base of relative links). */
  readonly currentPath: string;
  /** Every output path of the intent (relative links open only these). */
  readonly outputPaths: readonly string[];
  /** The in-app address that opens another output. */
  readonly outputHref: (path: string) => string;
}

interface HastLike {
  readonly type?: string;
  readonly value?: string;
  readonly children?: readonly HastLike[];
}

function textOf(node: HastLike | undefined): string {
  if (!node) return '';
  if (node.type === 'text') return node.value ?? '';
  return (node.children ?? []).map(textOf).join('');
}

/** Heading anchor ids, prefixed like remark-gfm's footnote ids (no clash with the app). */
export function headingId(text: string): string {
  const slug = text
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^\p{L}\p{N}_-]/gu, '');
  return `user-content-${slug}`;
}

const PLUGINS = [remarkGfm];

const LOWER: Readonly<Record<string, string>> = {
  h1: 'h3',
  h2: 'h4',
  h3: 'h5',
  h4: 'h6',
  h5: 'h6',
  h6: 'h6',
};

export function SafeMarkdown(props: SafeMarkdownProps) {
  const t = useT();
  const root = useRef<HTMLDivElement>(null);
  const safeUrl = useMemo(
    () => makeSafeUrl(props.currentPath, new Set(props.outputPaths), props.outputHref),
    [props.currentPath, props.outputPaths, props.outputHref],
  );
  const components = useMemo<Components>(() => {
    const heading = (tag: string) =>
      function MarkdownHeading({ node, children }: { node?: HastLike; children?: ReactNode }) {
        return createElement(LOWER[tag] ?? 'h6', { id: headingId(textOf(node)) }, children);
      };
    return {
      a: ({ href, children }) => {
        const target = typeof href === 'string' ? href : '';
        if (target === '') return <span data-testid="u4-md-plain-link">{children}</span>;
        if (isExternal(target)) {
          return (
            <a href={target} target="_blank" rel="noopener noreferrer">
              {children}
            </a>
          );
        }
        if (target.startsWith('#')) {
          return (
            <a
              href={target}
              onClick={(event) => {
                event.preventDefault();
                let id = target.slice(1);
                try {
                  id = decodeURIComponent(id);
                } catch {
                  // keep the raw id
                }
                const found =
                  document.getElementById(
                    id.startsWith('user-content-') ? id : `user-content-${id}`,
                  ) ?? document.getElementById(id);
                if (found && root.current?.contains(found))
                  found.scrollIntoView?.({ block: 'start' });
              }}
            >
              {children}
            </a>
          );
        }
        return (
          <a href={target} onClick={followHandler(target)} data-testid="u4-md-app-link">
            {children}
          </a>
        );
      },
      img: ({ alt }) => (
        <span data-testid="u4-md-image">
          {t('u4.panel.image', { alt: typeof alt === 'string' ? alt : '' })}
        </span>
      ),
      h1: heading('h1'),
      h2: heading('h2'),
      h3: heading('h3'),
      h4: heading('h4'),
      h5: heading('h5'),
      h6: heading('h6'),
    };
  }, [t]);
  // Parsed and drawn once per text (NFR1.40): the page around it re-renders without redoing it.
  const rendered = useMemo(
    () => (
      <Markdown
        remarkPlugins={PLUGINS}
        urlTransform={(url) => safeUrl(url)}
        components={components}
      >
        {props.text}
      </Markdown>
    ),
    [props.text, safeUrl, components],
  );
  return (
    <div ref={root} className="u4-markdown" data-testid="u4-markdown">
      {rendered}
    </div>
  );
}

export default SafeMarkdown;
