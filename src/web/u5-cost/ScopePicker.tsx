// Scope choice of the cost screen (BR41.1): organization -> project -> team, each list from
// the U3 C2 paths; changing one clears the ones after it. Names are text only (NFR2.30).
import ColumnLayout from '@cloudscape-design/components/column-layout';
import FormField from '@cloudscape-design/components/form-field';
import Select, { type SelectProps } from '@cloudscape-design/components/select';
import { useCallback } from 'react';
import { UNASSIGNED_ORG_KEY } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { fetchOrgProjects, fetchOrgs, fetchProject } from '../u3-hierarchy-people/api.ts';
import { useRequest } from '../u3-hierarchy-people/use-request.ts';

export interface ScopeValue {
  readonly orgKey?: string | undefined;
  readonly projectKey?: string | undefined;
  readonly spaceKey?: string | undefined;
}

const ALL = '';

function ScopeSelect(props: {
  label: string;
  value: string | undefined;
  options: readonly SelectProps.Option[];
  disabled?: boolean;
  testId: string;
  onChange(value: string | undefined): void;
}) {
  const t = useT();
  const all: SelectProps.Option[] = [{ value: ALL, label: t('u5.scope.all') }, ...props.options];
  const selected =
    all.find((o) => o.value === (props.value ?? ALL)) ??
    ({ value: props.value ?? ALL, label: props.value ?? '' } satisfies SelectProps.Option);
  return (
    <FormField label={props.label}>
      <Select
        selectedOption={selected}
        options={all}
        filteringType="auto"
        disabled={props.disabled ?? false}
        onChange={({ detail }) => props.onChange(detail.selectedOption.value || undefined)}
        data-testid={props.testId}
      />
    </FormField>
  );
}

export interface ScopeLists {
  readonly orgOptions: readonly SelectProps.Option[];
  readonly projectOptions: readonly SelectProps.Option[];
  readonly spaceOptions: readonly SelectProps.Option[];
  /**
   * Whether the deepest chosen key is in the U3 list it was picked from: true / false, or
   * null while that list is still loading. The cost screen uses it to tell "a picked scope
   * without intents" (an empty state) from a key typed into the address (not found).
   */
  readonly deepestListed: boolean | null;
}

/** The three U3 C2 lists of the scope pickers. */
export function useScopeLists(value: ScopeValue): ScopeLists {
  const t = useT();
  const { orgKey, projectKey, spaceKey } = value;
  const orgs = useRequest('u5:orgs', fetchOrgs);
  const loadProjects = useCallback(() => fetchOrgProjects(orgKey ?? ''), [orgKey]);
  const projects = useRequest(orgKey ? `u5:projects:${orgKey}` : null, loadProjects);
  const loadProject = useCallback(() => fetchProject(projectKey ?? ''), [projectKey]);
  const project = useRequest(projectKey ? `u5:project:${projectKey}` : null, loadProject);
  const orgOptions = (orgs.stale?.data ?? []).map((o) => ({
    value: o.orgKey,
    label: o.orgKey === UNASSIGNED_ORG_KEY ? t('u5.unassigned') : o.displayName,
  }));
  const projectOptions = (projects.value?.data ?? []).map((p) => ({
    value: p.projectKey,
    label: p.name,
  }));
  const spaceOptions = (project.value?.data.spaces ?? []).map((s) => ({
    value: s.spaceKey,
    label: s.name,
  }));
  const listed = (
    key: string,
    list: { value: unknown; notFound: boolean; loading: boolean },
    options: readonly SelectProps.Option[],
  ): boolean | null =>
    list.notFound
      ? false
      : list.value === null
        ? list.loading
          ? null
          : false
        : options.some((o) => o.value === key);
  const deepestListed = spaceKey
    ? projectKey
      ? listed(spaceKey, project, spaceOptions)
      : false
    : projectKey
      ? orgKey
        ? listed(projectKey, projects, projectOptions)
        : false
      : orgKey
        ? orgs.value === null && orgs.stale === null
          ? orgs.notFound
            ? false
            : null
          : orgOptions.some((o) => o.value === orgKey)
        : true;
  return { orgOptions, projectOptions, spaceOptions, deepestListed };
}

export function ScopePicker(props: {
  value: ScopeValue;
  lists: ScopeLists;
  onChange(value: ScopeValue): void;
}) {
  const t = useT();
  const { orgKey, projectKey, spaceKey } = props.value;
  const { orgOptions, projectOptions, spaceOptions } = props.lists;
  return (
    <ColumnLayout columns={3} minColumnWidth={180}>
      <ScopeSelect
        label={t('u5.scope.org')}
        value={orgKey}
        options={orgOptions}
        testId="u5-scope-org"
        onChange={(value) => props.onChange({ orgKey: value })}
      />
      <ScopeSelect
        label={t('u5.scope.project')}
        value={projectKey}
        options={projectOptions}
        disabled={!orgKey}
        testId="u5-scope-project"
        onChange={(value) => props.onChange({ orgKey, projectKey: value })}
      />
      <ScopeSelect
        label={t('u5.scope.space')}
        value={spaceKey}
        options={spaceOptions}
        disabled={!projectKey}
        testId="u5-scope-space"
        onChange={(value) => props.onChange({ orgKey, projectKey, spaceKey: value })}
      />
    </ColumnLayout>
  );
}
