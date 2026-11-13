// U28 empty-state wordings (BR263.1, BR263.2, BR263.4; NFR8.281; functional-spec.md section 3,
// word for word). Loaded with the lazy `empty-states` chunk only (BR263.3), so these keys are
// outside the registry's key-clash check: the tests keep the discipline instead - every place
// present, ko and en pairs, no empty value, the `u1.shell.empty.` prefix, and no key that any
// registered bundle (shell, visual kit, screens) also defines (the U24 part-messages way).
// The eight frequently seen places keep today's empty wording as their title (passed in as the
// fallback line), so only their descriptions are here.
import type { Lang, MessageBundle } from '../registry.ts';
import { EMPTY_KEY_PREFIX } from './empty-state-places.ts';

const PAIRS: Readonly<Record<string, readonly [ko: string, en: string]>> = {
  // Required 1: people - unresolved clones (positive).
  'people.unresolved.title': [
    '모든 클론이 사람과 연결됐습니다',
    'Every clone is linked to a person',
  ],
  'people.unresolved.description': [
    '새 클론이 생기면 여기에 나타납니다',
    'New clones appear here when they show up',
  ],
  // Required 2: people - merge suggestions.
  'people.suggestions.title': ['묶을 후보가 없습니다', 'No people to merge'],
  'people.suggestions.description': [
    '같은 사람으로 보이는 항목이 생기면 제안합니다',
    'We suggest a merge when two entries look like the same person',
  ],
  // Required 3: the explorer's first screen (the page and the detail panel).
  'explorer.first.title': ['조직을 골라 시작하세요', 'Pick an organization to start'],
  'explorer.first.description': [
    '왼쪽 트리에서 조직이나 프로젝트를 고르면 상세가 보입니다',
    'Choose an organization or project in the tree to see its details',
  ],
  // 1: settings - source list.
  'settings.sources.description': [
    '위에서 AI-DLC 워크스페이스 폴더를 더하면 기록을 읽기 시작합니다',
    'Add an AI-DLC workspace folder above to start reading its records',
  ],
  // 2: intent list (the existing [Clear filters] action moves into the kit).
  'intents.list.description': [
    '필터를 바꾸거나 지우면 다시 보입니다',
    'Change or clear the filters to see intents again',
  ],
  // 3: people list (today a bare "-", so a new title).
  'people.list.title': ['아직 사람이 없습니다', 'No people yet'],
  'people.list.description': [
    '기록에 Git 작성자가 모이면 여기에 보입니다',
    'People appear here once the records have Git authors',
  ],
  // 4: decision feed.
  'decisions.feed.description': [
    '필터를 바꾸거나, 단계가 진행되어 결정이 쌓이면 여기에 보입니다',
    'Change the filters, or decisions collect here as the stages run',
  ],
  // 5: decision search.
  'decisions.search.description': [
    '검색어나 기간을 바꿔 보세요',
    'Try other words or another period',
  ],
  // 6: trace list.
  'trace.list.description': [
    '출처를 더하거나 다른 조직을 고르면 인텐트가 보입니다',
    'Add a source or pick another organization to see intents',
  ],
  // 7: cost table.
  'cost.table.description': [
    '기간을 넓히거나 다른 범위를 골라 보세요',
    'Try a longer period or another scope',
  ],
  // 8: team detail intent list.
  'space.intents.description': [
    '이 팀의 첫 인텐트가 기록되면 여기에 보입니다',
    "This team's first intent appears here once it is recorded",
  ],
  // U32 (BR326.2): the anomaly list - positive (nothing crossed a rule).
  'anomalies.none.title': ['특이점 없음', 'No anomalies'],
  'anomalies.none.description': [
    '규칙에 걸리는 항목이 생기면 여기에 보입니다',
    'Items that cross a rule appear here',
  ],
};

function bundle(index: 0 | 1): MessageBundle {
  return Object.fromEntries(
    Object.entries(PAIRS).map(([key, pair]) => [`${EMPTY_KEY_PREFIX}${key}`, pair[index]]),
  );
}

export const EMPTY_STATE_MESSAGES: Readonly<Record<Lang, MessageBundle>> = {
  ko: bundle(0),
  en: bundle(1),
};
