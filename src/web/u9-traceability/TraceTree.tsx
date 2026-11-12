// U9 TraceTree (BR93.2; interaction-spec TraceTree; NFR3.31; AC1.2.1-AC1.2.5): role tree with
// treeitems carrying aria-level, aria-expanded, aria-setsize and aria-posinset, one Tab stop
// (roving tabindex), arrow keys / Home / End through tree-model.ts, Enter / Space / click to
// open and close. A row opens with the children C15 brought (first level) or asks C16; more
// than 200 children come 100 at a time through the [더 보기] row; a failed C16 shows under that
// row only. When the roots change (a new snapshot) the open rows open again in the order they
// were opened; a row the new chain no longer has (404) closes with everything below it. Every
// record text is React text only (NFR2.34).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import type { TraceNodeView, TraceNodesData } from '../../shared/contracts/index.ts';
import { ApiClientError } from '../api/client.ts';
import { useT, type Translate } from '../app-shell/messages.ts';
import { StatusBadge } from '../app-shell/visual/index.ts';
import { isKnownKind, isMarker, statusMeaning, statusText } from './status-meaning.ts';
import {
  nextFocus,
  TREE_KEYS,
  visibleRows,
  type ChildState,
  type TreeKey,
  type TreeRow,
} from './tree-model.ts';

export interface TraceTreeProps {
  readonly roots: readonly TraceNodeView[];
  readonly loadChildren: (path: string, offset: number) => Promise<TraceNodesData>;
}

function rootChildren(roots: readonly TraceNodeView[]): Map<string, ChildState> {
  const map = new Map<string, ChildState>();
  for (const root of roots) {
    if (root.children) {
      map.set(root.nodePath, {
        items: root.children,
        nextOffset: root.nextOffset,
        total: root.childCount,
      });
    }
  }
  return map;
}

const fromPage = (page: TraceNodesData): ChildState => ({
  items: page.children,
  nextOffset: page.nextOffset,
  total: page.total,
});

const isNotFound = (err: unknown): boolean => err instanceof ApiClientError && err.status === 404;

const without = <T,>(set: ReadonlySet<T>, ...values: T[]): Set<T> => {
  const next = new Set(set);
  for (const v of values) next.delete(v);
  return next;
};

function kindText(t: Translate, node: TraceNodeView): string {
  if (node.kind === 'file') return t(`u9.file.${node.fileKind ?? 'other'}`);
  return isKnownKind(node.kind) ? t(`u9.kind.${node.kind}`) : t('u9.kind.unknown');
}

function mainText(t: Translate, node: TraceNodeView): string {
  if (isMarker(node)) return '';
  if (node.kind === 'group') {
    const known = ['team-targets', 'orphan-nfr-detail', 'unknown-story-ac'].includes(node.label);
    return known ? t(`u9.group.${node.label}`) : node.label;
  }
  if (node.kind === 'unit' && node.upstreamId && node.upstreamId !== node.label) {
    return t('u9.unitShort', { short: node.upstreamId, folder: node.label });
  }
  return node.label;
}

function rollupText(t: Translate, node: TraceNodeView): string {
  if (!node.rollup) return '';
  const params = { n: node.rollup.numerator, m: node.rollup.denominator };
  const nfrSide = node.kind === 'nfr' || node.kind === 'nfr-detail' || node.kind === 'group';
  return t(nfrSide ? 'u9.rollup.nfr' : 'u9.rollup.fr', params);
}

function RowContent({ row }: { row: TreeRow }) {
  const t = useT();
  const node = row.node!;
  const main = mainText(t, node);
  const roll = rollupText(t, node);
  const showUnit = node.unitName !== null && node.kind !== 'unit' && !isMarker(node);
  return (
    <>
      <span aria-hidden="true" style={{ display: 'inline-block', width: '1.2em' }}>
        {row.expandable ? (row.expanded ? '▾' : '▸') : ''}
      </span>
      <Box variant="span" color="text-body-secondary" fontSize="body-s">
        {kindText(t, node)}
      </Box>{' '}
      {main && <span data-testid="u9-trace-row-label">{main}</span>}{' '}
      <StatusBadge meaning={statusMeaning(node)} text={statusText(t, node)} />
      {roll && (
        <Box variant="span" fontSize="body-s">
          {' '}
          {roll}
        </Box>
      )}
      {showUnit && (
        <Box variant="span" color="text-body-secondary" fontSize="body-s">
          {' · '}
          {t('u9.unitOf', { unit: node.unitName ?? '' })}
        </Box>
      )}
    </>
  );
}

export function TraceTree({ roots, loadChildren }: TraceTreeProps) {
  const t = useT();
  const [expanded, setExpanded] = useState<ReadonlySet<string>>(() => new Set());
  const [children, setChildren] = useState<ReadonlyMap<string, ChildState>>(() =>
    rootChildren(roots),
  );
  const [errors, setErrors] = useState<ReadonlySet<string>>(() => new Set());
  const [loading, setLoading] = useState<ReadonlySet<string>>(() => new Set());
  const [moreFailed, setMoreFailed] = useState<ReadonlySet<string>>(() => new Set());
  const [focused, setFocused] = useState<string | null>(null);
  const items = useRef(new Map<string, HTMLLIElement>());
  const moveFocus = useRef(false);
  const collapseButton = useRef<HTMLDivElement>(null);
  const latest = useRef({ expanded, children });
  useEffect(() => {
    latest.current = { expanded, children };
  }, [expanded, children]);
  const shownRoots = useRef(roots);

  const rows = useMemo(
    () => visibleRows(roots, { expanded, children, errors, loading }),
    [roots, expanded, children, errors, loading],
  );

  const fetchChildren = useCallback(
    (path: string) => {
      setLoading((s) => new Set(s).add(path));
      setErrors((s) => without(s, path));
      loadChildren(path, 0).then(
        (page) => {
          setChildren((m) => new Map(m).set(path, fromPage(page)));
          setLoading((s) => without(s, path));
        },
        () => {
          setErrors((s) => new Set(s).add(path));
          setLoading((s) => without(s, path));
        },
      );
    },
    [loadChildren],
  );

  const expand = useCallback(
    (path: string) => {
      setExpanded((s) => new Set(s).add(path));
      if (!latest.current.children.has(path)) fetchChildren(path);
    },
    [fetchChildren],
  );

  const collapse = useCallback((path: string) => setExpanded((s) => without(s, path)), []);

  const loadMore = useCallback(
    (path: string) => {
      const have = latest.current.children.get(path);
      if (!have || have.nextOffset === null) return;
      setMoreFailed((s) => without(s, path));
      loadChildren(path, have.nextOffset).then(
        (page) => {
          setChildren((m) => {
            const now = m.get(path) ?? have;
            return new Map(m).set(path, {
              items: [...now.items, ...page.children],
              nextOffset: page.nextOffset,
              total: page.total,
            });
          });
          const first = page.children[0];
          if (first) {
            moveFocus.current = true;
            setFocused(first.nodePath);
          }
        },
        () => setMoreFailed((s) => new Set(s).add(path)),
      );
    },
    [loadChildren],
  );

  // A new snapshot gave new roots: open again what was open (BR93.2, NFR6.35).
  useEffect(() => {
    if (shownRoots.current === roots) return;
    shownRoots.current = roots;
    let active = true;
    const { expanded: open, children: before } = latest.current;
    const parentOf = new Map<string, string>();
    for (const [parent, state] of before)
      for (const c of state.items) parentOf.set(c.nodePath, parent);
    const map = rootChildren(roots);
    const rootPaths = new Set(roots.map((r) => r.nodePath));
    setChildren(map);
    setErrors(new Set());
    setMoreFailed(new Set());
    void (async () => {
      const keep = new Set<string>();
      const failed = new Set<string>();
      for (const path of open) {
        const parent = parentOf.get(path);
        const reachable = rootPaths.has(path) || (parent !== undefined && keep.has(parent));
        if (!reachable) continue;
        if (map.has(path)) {
          keep.add(path);
          continue;
        }
        try {
          map.set(path, fromPage(await loadChildren(path, 0)));
          keep.add(path);
        } catch (err) {
          if (!isNotFound(err)) {
            keep.add(path);
            failed.add(path);
          }
        }
        if (!active) return;
      }
      if (!active) return;
      setChildren(new Map(map));
      setErrors(failed);
      setExpanded(keep);
    })();
    return () => {
      active = false;
    };
  }, [roots, loadChildren]);

  useEffect(() => {
    if (!moveFocus.current || focused === null) return;
    moveFocus.current = false;
    items.current.get(focused)?.focus();
  }, [focused, rows]);

  const activate = (row: TreeRow): void => {
    if (row.type === 'more' && row.parentPath) loadMore(row.parentPath);
    else if (row.type === 'error' && row.parentPath) fetchChildren(row.parentPath);
    else if (row.type === 'node' && row.expandable) {
      if (row.expanded) collapse(row.path);
      else expand(row.path);
    }
  };

  const tabStop = rows.some((r) => r.path === focused) ? focused : (rows[0]?.path ?? null);

  const onKeyDown = (event: KeyboardEvent<HTMLUListElement>): void => {
    const current = tabStop;
    // Browser and assistive-technology shortcuts (Alt, Ctrl, Cmd + key) pass through untouched.
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (TREE_KEYS.includes(event.key)) {
      event.preventDefault();
      const move = nextFocus(rows, current, event.key as TreeKey);
      if (move.expand) expand(move.expand);
      if (move.collapse) collapse(move.collapse);
      moveFocus.current = true;
      setFocused(move.focus);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const row = rows.find((r) => r.path === current);
      if (row) activate(row);
    }
  };

  const collapseAll = (): void => {
    setExpanded(new Set());
    const button = collapseButton.current?.querySelector('button');
    button?.focus();
  };

  return (
    <div data-testid="u9-trace-tree-area">
      <div ref={collapseButton}>
        <Button onClick={collapseAll} data-testid="u9-trace-collapse-all">
          {t('u9.tree.collapseAll')}
        </Button>
      </div>
      <ul
        role="tree"
        aria-label={t('u9.tree.label')}
        data-testid="u9-trace-tree"
        onKeyDown={onKeyDown}
        style={{ listStyle: 'none', margin: 'var(--atlas-space-xs) 0 0', padding: 0 }}
      >
        {rows.map((row) => (
          <li
            key={row.path}
            ref={(el) => {
              if (el) items.current.set(row.path, el);
              else items.current.delete(row.path);
            }}
            role="treeitem"
            aria-level={row.level}
            aria-setsize={row.setSize}
            aria-posinset={row.posInSet}
            aria-expanded={row.type === 'node' && row.expandable ? row.expanded : undefined}
            tabIndex={row.path === tabStop ? 0 : -1}
            data-testid={row.type === 'node' ? 'u9-trace-row' : `u9-trace-${row.type}`}
            data-path={row.path}
            data-kind={row.node?.kind}
            // NFR8.31: the verdict value as written (Met, N/A, ...) only in the tooltip.
            title={row.node?.kind === 'verdict' ? (row.node.statusDetail ?? undefined) : undefined}
            onClick={(event) => {
              event.stopPropagation();
              setFocused(row.path);
              activate(row);
            }}
            onFocus={() => setFocused(row.path)}
            // U37 (BR372.1, BR372.3): spacing tokens; the indent stays 20px (the l step) per
            // level below the first.
            style={{
              padding: 'var(--atlas-space-xxs) 0',
              paddingInlineStart: `calc(var(--atlas-space-l) * ${row.level - 1})`,
              cursor: 'pointer',
            }}
          >
            {row.type === 'node' && <RowContent row={row} />}
            {row.type === 'more' &&
              (row.parentPath && moreFailed.has(row.parentPath)
                ? t('u9.tree.failed')
                : t('u9.tree.more', {
                    shown: children.get(row.parentPath ?? '')?.items.length ?? 0,
                    total: row.setSize,
                  }))}
            {row.type === 'error' && t('u9.tree.failed')}
            {row.type === 'loading' && t('u9.tree.loading')}
          </li>
        ))}
      </ul>
    </div>
  );
}
