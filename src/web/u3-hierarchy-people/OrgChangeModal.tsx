// [Change organization] (W13, BR16.3): choose an existing organization (automatic or
// administrator, never "unassigned") or type a new administrator organization name. Saving
// sends PUT /org-assignments; errors stay in the dialog (409 while the mode switches,
// field errors for 400).
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import FormField from '@cloudscape-design/components/form-field';
import Input from '@cloudscape-design/components/input';
import Modal from '@cloudscape-design/components/modal';
import RadioGroup from '@cloudscape-design/components/radio-group';
import Select from '@cloudscape-design/components/select';
import SpaceBetween from '@cloudscape-design/components/space-between';
import { useEffect, useState } from 'react';
import {
  MAX_ORG_NAME_LENGTH,
  type OrgAssignment,
  type OrgSummary,
} from '../../shared/contracts/index.ts';
import { ApiClientError } from '../api/client.ts';
import { useT } from '../app-shell/messages.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { fetchOrgs, saveAssignment } from './api.ts';

export interface OrgChangeModalProps {
  readonly project: { readonly projectKey: string; readonly name: string } | null;
  readonly onDismiss: () => void;
  readonly onSaved: (saved: OrgAssignment) => void;
}

type Mode = 'existing' | 'new';

export function OrgChangeModal({ project, onDismiss, onSaved }: OrgChangeModalProps) {
  const t = useT();
  const { reportError } = useShell();
  const [orgs, setOrgs] = useState<readonly OrgSummary[]>([]);
  const [mode, setMode] = useState<Mode>('existing');
  const [orgKey, setOrgKey] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // The parent gives each opening its own key, so the fields start empty every time.
  useEffect(() => {
    if (project === null) return undefined;
    let active = true;
    fetchOrgs().then(
      (res) => {
        if (active) setOrgs(res.data.filter((o) => !o.isUnassigned));
      },
      (err: unknown) => {
        if (active) reportError(err);
      },
    );
    return () => {
      active = false;
    };
  }, [project, reportError]);

  const save = async (): Promise<void> => {
    if (project === null) return;
    const trimmed = name.trim();
    if (mode === 'existing' && orgKey === null) return setError(t('u3.change.choose'));
    if (mode === 'new' && (trimmed === '' || trimmed.length > MAX_ORG_NAME_LENGTH)) {
      return setError(t('u3.change.nameError'));
    }
    setSaving(true);
    try {
      const res = await saveAssignment(
        mode === 'existing'
          ? { projectKey: project.projectKey, orgKey: orgKey ?? '' }
          : { projectKey: project.projectKey, orgName: trimmed },
      );
      if (res) onSaved(res.data);
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'CONFLICT')
        setError(t('u3.change.switching'));
      else if (err instanceof ApiClientError && err.code === 'INVALID_INPUT') {
        setError(mode === 'new' ? t('u3.change.nameError') : t('u3.change.choose'));
      } else {
        setError(t('u3.change.failed'));
        reportError(err);
      }
    } finally {
      setSaving(false);
    }
  };

  const selected = orgs.find((o) => o.orgKey === orgKey);
  return (
    <Modal
      visible={project !== null}
      onDismiss={onDismiss}
      header={t('u3.change.title')}
      footer={
        <Box float="right">
          <SpaceBetween direction="horizontal" size="xs">
            <Button variant="link" onClick={onDismiss} data-testid="u3-change-cancel">
              {t('u3.change.cancel')}
            </Button>
            <Button
              variant="primary"
              loading={saving}
              onClick={() => void save()}
              data-testid="u3-change-save"
            >
              {t('u3.change.save')}
            </Button>
          </SpaceBetween>
        </Box>
      }
    >
      <div data-testid="u3-change-modal">
        <SpaceBetween size="m">
          <Box variant="p">{project?.name}</Box>
          <FormField label={t('u3.change.mode')}>
            <RadioGroup
              value={mode}
              onChange={({ detail }) => {
                setMode(detail.value as Mode);
                setError(null);
              }}
              items={[
                { value: 'existing', label: t('u3.change.existing') },
                { value: 'new', label: t('u3.change.new') },
              ]}
            />
          </FormField>
          {mode === 'existing' ? (
            <FormField label={t('u3.change.org')} errorText={error ?? undefined}>
              <div data-testid="u3-change-org">
                <Select
                  selectedOption={
                    selected ? { value: selected.orgKey, label: selected.displayName } : null
                  }
                  onChange={({ detail }) => {
                    setOrgKey(detail.selectedOption.value ?? null);
                    setError(null);
                  }}
                  options={orgs.map((o) => ({ value: o.orgKey, label: o.displayName }))}
                  placeholder={t('u3.change.choose')}
                />
              </div>
            </FormField>
          ) : (
            <FormField label={t('u3.change.name')} errorText={error ?? undefined}>
              <div data-testid="u3-change-name">
                <Input
                  value={name}
                  onChange={({ detail }) => {
                    setName(detail.value);
                    setError(null);
                  }}
                  ariaLabel={t('u3.change.name')}
                />
              </div>
            </FormField>
          )}
        </SpaceBetween>
      </div>
    </Modal>
  );
}
