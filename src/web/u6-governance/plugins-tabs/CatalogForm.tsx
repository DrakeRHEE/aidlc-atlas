// The catalog entry form (W26 step 3-4; BR44.1, AC4.1.2, NFR7.14, NFR2.35): name and tool are
// required, offered harnesses are check boxes, a plugin id field appears for each offered
// harness, and description and documentation link are optional. A problem shows under its own
// field (Cloudscape FormField errorText, tied to the input through aria-describedby) and every
// other value stays as typed. A 409 says the catalog changed elsewhere and offers a reload.
// The note asks people not to enter secret values; the server refuses known token values.
import Alert from '@cloudscape-design/components/alert';
import Box from '@cloudscape-design/components/box';
import Button from '@cloudscape-design/components/button';
import Checkbox from '@cloudscape-design/components/checkbox';
import Container from '@cloudscape-design/components/container';
import Form from '@cloudscape-design/components/form';
import FormField from '@cloudscape-design/components/form-field';
import Header from '@cloudscape-design/components/header';
import Input from '@cloudscape-design/components/input';
import SpaceBetween from '@cloudscape-design/components/space-between';
import Textarea from '@cloudscape-design/components/textarea';
import { useState } from 'react';
import {
  HARNESS_LABELS,
  HARNESSES,
  type CatalogEntry,
  type CatalogEntryInput,
  type KnownHarness,
} from '../../../shared/contracts/index.ts';
import { ApiClientError } from '../../api/client.ts';
import { useT, type Translate } from '../../app-shell/messages.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { createEntry, updateEntry } from '../api.ts';

export interface CatalogFormProps {
  /** null = a new entry. */
  readonly entry: CatalogEntry | null;
  readonly baseUpdatedAt: string | null;
  readonly onSaved: () => void;
  readonly onCancel: () => void;
  readonly onReload: () => void;
}

type Errors = Readonly<Record<string, string>>;
type FormProblem = 'stale' | 'switching' | 'token' | 'failed' | null;

interface ServerField {
  readonly field?: string;
  readonly reason?: string;
}

/** Field problems of a 400 answer as screen sentences, by field. */
export function fieldErrors(t: Translate, fields: readonly ServerField[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of fields) {
    if (!f.field || !f.reason || out[f.field]) continue;
    const specific = `u6.field.${f.field}.${f.reason}`;
    const text = t(specific);
    out[f.field] = text === specific ? t(`u6.reason.${f.reason}`) : text;
  }
  return out;
}

const blankIds = (): Record<KnownHarness, string> =>
  Object.fromEntries(HARNESSES.map((h) => [h, ''])) as Record<KnownHarness, string>;

export function CatalogForm({
  entry,
  baseUpdatedAt,
  onSaved,
  onCancel,
  onReload,
}: CatalogFormProps) {
  const t = useT();
  const { reportError } = useShell();
  const [name, setName] = useState(entry?.name ?? '');
  const [tool, setTool] = useState(entry?.tool ?? '');
  const [offered, setOffered] = useState<Record<KnownHarness, boolean>>(
    () =>
      Object.fromEntries(
        HARNESSES.map((h) => [h, entry ? entry.harnessAvailability[h] : h === 'claude']),
      ) as Record<KnownHarness, boolean>,
  );
  const [ids, setIds] = useState<Record<KnownHarness, string>>(() => ({
    ...blankIds(),
    ...(entry?.pluginIds ?? {}),
  }));
  const [description, setDescription] = useState(entry?.description ?? '');
  const [docLink, setDocLink] = useState(entry?.docLink ?? '');
  const [errors, setErrors] = useState<Errors>({});
  const [problem, setProblem] = useState<FormProblem>(null);
  const [saving, setSaving] = useState(false);

  const clear = (field: string): void => {
    if (errors[field]) setErrors({ ...errors, [field]: '' });
  };

  const input = (): CatalogEntryInput => ({
    name,
    tool,
    harnessAvailability: offered,
    pluginIds: Object.fromEntries(
      HARNESSES.filter((h) => ids[h].trim() !== '').map((h) => [h, ids[h]]),
    ),
    description: description.trim() === '' ? null : description,
    docLink: docLink.trim() === '' ? null : docLink,
  });

  const save = async (): Promise<void> => {
    const local: Record<string, string> = {};
    if (name.trim() === '') local.name = t('u6.field.name.required');
    if (tool.trim() === '') local.tool = t('u6.field.tool.required');
    setProblem(null);
    if (Object.keys(local).length > 0) return setErrors(local);
    setSaving(true);
    try {
      if (entry) await updateEntry(entry.catalogId, input(), baseUpdatedAt);
      else await createEntry(input(), baseUpdatedAt);
      onSaved();
    } catch (err) {
      if (err instanceof ApiClientError && err.code === 'INVALID_INPUT') {
        const fields = (err.details.fields as ServerField[] | undefined) ?? [];
        if (fields.some((f) => f.reason === 'contains-token' && !f.field)) setProblem('token');
        setErrors(fieldErrors(t, fields));
      } else if (err instanceof ApiClientError && err.code === 'CONFLICT') {
        setProblem(err.details.reason === 'mode-switching' ? 'switching' : 'stale');
      } else {
        setProblem('failed');
        reportError(err);
      }
    } finally {
      setSaving(false);
    }
  };

  const problemText: Record<Exclude<FormProblem, null>, string> = {
    stale: t('u6.form.stale'),
    switching: t('u6.form.switching'),
    token: t('u6.form.tokenFound'),
    failed: t('u6.form.failed'),
  };

  return (
    <div data-testid="u6-form">
      <Container
        header={
          <Header variant="h2">{entry ? t('u6.form.titleEdit') : t('u6.form.titleAdd')}</Header>
        }
      >
        <Form
          actions={
            <SpaceBetween direction="horizontal" size="xs">
              <Button variant="link" onClick={onCancel} data-testid="u6-form-cancel">
                {t('u6.form.cancel')}
              </Button>
              <Button
                variant="primary"
                loading={saving}
                onClick={() => void save()}
                data-testid="u6-form-save"
              >
                {t('u6.form.save')}
              </Button>
            </SpaceBetween>
          }
        >
          <SpaceBetween size="m">
            <Box variant="small" data-testid="u6-form-secret-note">
              {t('u6.form.secretNote')}
            </Box>
            {problem !== null && (
              <Alert
                type={problem === 'stale' ? 'warning' : 'error'}
                action={
                  problem === 'stale' ? (
                    <Button onClick={onReload} data-testid="u6-form-reload">
                      {t('u6.form.reload')}
                    </Button>
                  ) : undefined
                }
              >
                <span data-testid="u6-form-problem">{problemText[problem]}</span>
              </Alert>
            )}
            <FormField label={t('u6.form.name')} errorText={errors.name || undefined}>
              <Input
                value={name}
                onChange={({ detail }) => {
                  setName(detail.value);
                  clear('name');
                }}
                ariaRequired
                data-testid="u6-form-name"
              />
            </FormField>
            <FormField label={t('u6.form.tool')} errorText={errors.tool || undefined}>
              <Input
                value={tool}
                onChange={({ detail }) => {
                  setTool(detail.value);
                  clear('tool');
                }}
                ariaRequired
                data-testid="u6-form-tool"
              />
            </FormField>
            <FormField
              label={t('u6.form.harnesses')}
              errorText={errors.harnessAvailability || undefined}
            >
              <SpaceBetween direction="horizontal" size="s">
                {HARNESSES.map((h) => (
                  <Checkbox
                    key={h}
                    checked={offered[h]}
                    onChange={({ detail }) => setOffered({ ...offered, [h]: detail.checked })}
                    data-testid={`u6-form-offered-${h}`}
                  >
                    {HARNESS_LABELS[h]}
                  </Checkbox>
                ))}
              </SpaceBetween>
            </FormField>
            {HARNESSES.filter((h) => offered[h]).map((h) => (
              <FormField
                key={h}
                label={t('u6.form.pluginId', { harness: HARNESS_LABELS[h] })}
                constraintText={t('u6.form.pluginIdHint')}
                errorText={errors[`pluginIds.${h}`] || undefined}
              >
                <Input
                  value={ids[h]}
                  onChange={({ detail }) => {
                    setIds({ ...ids, [h]: detail.value });
                    clear(`pluginIds.${h}`);
                  }}
                  data-testid={`u6-form-plugin-id-${h}`}
                />
              </FormField>
            ))}
            <FormField
              label={t('u6.form.description')}
              info={t('u6.form.optional')}
              errorText={errors.description || undefined}
            >
              <Textarea
                value={description}
                onChange={({ detail }) => {
                  setDescription(detail.value);
                  clear('description');
                }}
                data-testid="u6-form-description"
              />
            </FormField>
            <FormField
              label={t('u6.form.docLink')}
              info={t('u6.form.optional')}
              errorText={errors.docLink || undefined}
            >
              <Input
                value={docLink}
                type="url"
                onChange={({ detail }) => {
                  setDocLink(detail.value);
                  clear('docLink');
                }}
                data-testid="u6-form-doc-link"
              />
            </FormField>
          </SpaceBetween>
        </Form>
      </Container>
    </div>
  );
}
