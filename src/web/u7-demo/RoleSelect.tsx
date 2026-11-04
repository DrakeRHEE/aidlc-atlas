// U7 role select (BR57.1, BR57.2, NFR2.39): a Cloudscape Select labelled '역할'. Choosing a role
// opens its first screen; the role stays in this browser and changes no menu and no request.
import Select, { type SelectProps } from '@cloudscape-design/components/select';
import { ROLE_IDS } from '../../shared/contracts/index.ts';
import { useT } from '../app-shell/messages.ts';
import { useGuide } from './guide-state.tsx';
import { toRole } from './role.ts';

export function RoleSelect() {
  const t = useT();
  const { role, setRole } = useGuide();
  const options: SelectProps.Option[] = ROLE_IDS.map((id) => ({
    value: id,
    label: t(`u7.role.${id}`),
  }));
  const selected = options.find((o) => o.value === role) ?? options[0]!;
  return (
    <div className="u7-top__role" data-testid="u7-role-select">
      <Select
        selectedOption={selected}
        options={options}
        ariaLabel={t('u7.role.label')}
        placeholder={t('u7.role.label')}
        onChange={(e) => setRole(toRole(e.detail.selectedOption.value))}
      />
    </div>
  );
}
