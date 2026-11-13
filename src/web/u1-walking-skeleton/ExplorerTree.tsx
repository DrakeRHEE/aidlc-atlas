// Explorer tree: organization -> project -> team (BR5.1, BR5.3). Each level is sorted by
// name; the unassigned organization is always last. Choosing an item narrows the scope and
// expands it; the tree itself never holds intents (scalability-design.md NFR1.7).
import Box from '@cloudscape-design/components/box';
import Header from '@cloudscape-design/components/header';
import Icon from '@cloudscape-design/components/icon';
import Link from '@cloudscape-design/components/link';
import TreeView from '@cloudscape-design/components/tree-view';
import { useState, type KeyboardEvent } from 'react';
import type { OrgSummary, ProjectSummary, SpaceSummary } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { followHandler } from '../app-shell/router.ts';
import { byName } from './format.ts';
import { scopeHref, type Scope } from './scope.ts';

export interface TreeData {
  readonly orgs: readonly OrgSummary[];
  readonly projectsByOrg: Readonly<Record<string, readonly ProjectSummary[]>>;
  readonly spacesByProject: Readonly<Record<string, readonly SpaceSummary[]>>;
}

type TreeNode =
  | { readonly kind: 'org'; readonly id: string; readonly org: OrgSummary }
  | { readonly kind: 'project'; readonly id: string; readonly project: ProjectSummary }
  | { readonly kind: 'space'; readonly id: string; readonly space: SpaceSummary };

const orgId = (key: string) => `org:${key}`;
const projectId = (key: string) => `project:${key}`;
const spaceId = (key: string) => `space:${key}`;

/** Sorted tree nodes with the unassigned organization last (BR5.1). */
export function sortedOrgs(orgs: readonly OrgSummary[], label: (o: OrgSummary) => string) {
  const sort = byName(label);
  return [...orgs].sort((a, b) =>
    a.isUnassigned !== b.isUnassigned ? (a.isUnassigned ? 1 : -1) : sort(a, b),
  );
}

export function ExplorerTree({
  data,
  scope,
  onSelect,
}: {
  data: TreeData;
  scope: Scope;
  /** U19 (BR119.5): called on every user selection (the page opens its detail panel). */
  onSelect?: () => void;
}) {
  const t = useT();
  // U3 (BR16.6): same-name organizations are told apart by their display name.
  const orgLabel = (o: OrgSummary) => (o.isUnassigned ? t('u1.tree.unassigned') : o.displayName);
  // Expanded = (levels on the chosen path, BR5.3) + (opened by the user) - (closed by the user).
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const [closed, setClosed] = useState<ReadonlySet<string>>(new Set());
  const onPath = [
    scope.orgKey ? orgId(scope.orgKey) : null,
    scope.projectKey ? projectId(scope.projectKey) : null,
  ].filter((id): id is string => id !== null);
  const expanded = new Set([...onPath, ...opened].filter((id) => !closed.has(id)));

  const toggle = (id: string, open: boolean): void => {
    const add = (set: ReadonlySet<string>) => new Set([...set, id]);
    const remove = (set: ReadonlySet<string>) => new Set([...set].filter((x) => x !== id));
    setOpened(open ? add : remove);
    setClosed(open ? remove : add);
  };

  const roots: TreeNode[] = sortedOrgs(data.orgs, orgLabel).map((org) => ({
    kind: 'org',
    id: orgId(org.orgKey),
    org,
  }));

  const labelOf = (node: TreeNode): string =>
    node.kind === 'org'
      ? orgLabel(node.org)
      : node.kind === 'project'
        ? node.project.name
        : node.space.name;

  const childrenOf = (node: TreeNode): TreeNode[] | undefined => {
    if (node.kind === 'org') {
      const projects = [...(data.projectsByOrg[node.org.orgKey] ?? [])].sort(byName((p) => p.name));
      return projects.map((project) => ({
        kind: 'project',
        id: projectId(project.projectKey),
        project,
      }));
    }
    if (node.kind === 'project') {
      const spaces = [...(data.spacesByProject[node.project.projectKey] ?? [])].sort(
        byName((s) => s.name),
      );
      return spaces.map((space) => ({ kind: 'space', id: spaceId(space.spaceKey), space }));
    }
    return undefined;
  };

  const render = (node: TreeNode) => {
    const text = labelOf(node);
    let href: string;
    let selected: boolean;
    let icon: 'group' | 'folder' | 'user-profile';
    let testId: string;
    if (node.kind === 'org') {
      href = scopeHref({ orgKey: node.org.orgKey });
      selected = scope.orgKey === node.org.orgKey && !scope.projectKey;
      icon = 'group';
      testId = 'explorer-tree-org-link';
    } else if (node.kind === 'project') {
      href = scopeHref({ orgKey: node.project.orgKey, projectKey: node.project.projectKey });
      selected = scope.projectKey === node.project.projectKey && !scope.spaceKey;
      icon = 'folder';
      testId = 'explorer-tree-project-link';
    } else {
      href = scopeHref({
        orgKey: node.space.orgKey,
        projectKey: node.space.projectKey,
        spaceKey: node.space.spaceKey,
      });
      selected = scope.spaceKey === node.space.spaceKey;
      icon = 'user-profile';
      testId = 'explorer-tree-space-link';
    }
    return {
      icon: <Icon name={icon} />,
      announcementLabel: text,
      content: (
        <Link
          href={href}
          onFollow={(event) => {
            // Choosing an item always opens it, even if the user closed it earlier.
            if (closed.has(node.id)) toggle(node.id, true);
            followHandler(href)(event);
            onSelect?.();
          }}
          data-testid={testId}
          variant="secondary"
        >
          {selected ? (
            <Box fontWeight="bold" variant="span">
              {text}
            </Box>
          ) : (
            text
          )}
        </Link>
      ),
    };
  };

  // U3 (BR23.1, NFR7.5): TreeView already moves with the arrows, Home and End and toggles
  // with its buttons; only "Space chooses the item" is missing, so Space on an item's link
  // follows it like Enter does (instead of scrolling the page).
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.key !== ' ' || event.defaultPrevented) return;
    const target = event.target as HTMLElement;
    if (target.tagName === 'A' && target.closest('[data-testid="explorer-tree"]')) {
      event.preventDefault();
      target.click();
    }
  };

  return (
    <Box padding={{ horizontal: 'l', vertical: 's' }} data-testid="explorer-tree">
      {/* U38 (BR381.2): the page h1 is the explorer's page head now, so the tree title is an h2
          (heading order); the look stays h3. */}
      <Header variant="h3" headingTagOverride="h2">
        {t('u1.tree.header')}
      </Header>
      <div onKeyDown={onKeyDown}>
        <TreeView<TreeNode>
          ariaLabel={t('u1.tree.ariaLabel')}
          items={roots}
          getItemId={(node) => node.id}
          getItemChildren={childrenOf}
          renderItem={render}
          expandedItems={[...expanded]}
          onItemToggle={({ detail }) => toggle(detail.id, detail.expanded)}
          i18nStrings={{
            expandButtonLabel: () => t('u1.tree.expand'),
            collapseButtonLabel: () => t('u1.tree.collapse'),
          }}
        />
      </div>
    </Box>
  );
}
