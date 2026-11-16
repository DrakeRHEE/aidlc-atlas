// U7 messages (C13: keys start with 'u7.'), Korean and English (NFR7.17): the top-bar controls,
// the role names, the demo guide panel, the eight scenes (title, speaker notes, highlighted
// area) and the sample-mode notice and badge (BR58.2). What is not real data is called
// '샘플' / 'sample' (BR58.1).
import type { Lang, MessageBundle } from '../app-shell/registry.ts';

const ko: MessageBundle = {
  // U37 (BR375.3, Q5 A): the play sign is the buttons' caret-right-filled icon, not text.
  'u7.top.start': '시연 시작',
  'u7.top.running': '시연 중',
  // U12 (C26): the button of the dashboard onboarding card.
  'u7.onboarding.start': '시연 시작',
  'u7.onboarding.running': '시연 중 — 안내 패널로',
  'u7.panel.header': '시연 가이드',
  // U19 (BR121.2): the shell's switch button while the guide is hidden behind the detail.
  'u7.panel.switchToGuide': '시연 가이드로',
  'u7.panel.position': '{act}막 {actName} · {position}/{total}',
  'u7.panel.notes': '발표 메모',
  'u7.panel.prev': '이전',
  'u7.panel.next': '다음',
  'u7.panel.finish': '끝내기',
  'u7.panel.close': '닫기',
  'u7.panel.noData': '이 모드에는 보여줄 데이터가 없습니다',
  'u7.panel.loading': '보여줄 대상을 불러오는 중…',
  'u7.panel.highlightMissing': '이 화면에서 강조할 곳을 찾지 못했습니다',
  'u7.panel.highlighted': '강조됨: {name}',
  'u7.act.trace': '추적',
  'u7.act.outcome': '성과',
  'u7.act.governance': '거버넌스',

  'u7.scene.1.title': '조직 전체를 한눈에',
  'u7.scene.1.highlight': '조직 목록',
  'u7.scene.1.notes':
    '대시보드의 조직 목록은 조직마다 프로젝트와 인텐트 수를 보여 줍니다. 조직 전체가 AI-DLC를 어디까지 쓰는지 숫자로 먼저 봅니다.',
  'u7.scene.2.title': '프로젝트와 팀',
  'u7.scene.2.highlight': '팀 목록',
  'u7.scene.2.notes':
    '프로젝트는 AI-DLC 워크스페이스 하나이고, 팀은 그 안의 스페이스입니다. 한 프로젝트에서 여러 팀이 함께 일할 수 있습니다.',
  'u7.scene.3.title': '누가 언제 무엇을 승인했나',
  'u7.scene.3.highlight': '첫 승인 점',
  'u7.scene.3.notes':
    '의사결정 그래프의 점 하나가 사람의 결정 하나입니다. 점을 누르면 무엇을 물었고 어떻게 답했는지 원문이 나옵니다.',
  'u7.scene.4.title': '단계별 경과와 대기',
  'u7.scene.4.highlight': '단계 타임라인',
  'u7.scene.4.notes':
    '단계마다 일한 시간과 사람의 승인을 기다린 시간을 나눠 봅니다. 기다린 시간이 길면 그곳이 병목입니다.',
  'u7.scene.5.title': '비용은 어디에 쓰였나',
  'u7.scene.5.highlight': '모델별 비중',
  'u7.scene.5.notes':
    '비용은 기록된 값으로 낸 추정치이고, 지금은 Claude Code 기록만 셉니다. 모델별 비중으로 어디에 쓰였는지 봅니다.',
  'u7.scene.6.title': '단계마다 만든 것',
  'u7.scene.6.highlight': '산출물 영역',
  'u7.scene.6.notes':
    '단계마다 만든 문서를 바로 열어 봅니다. 요구사항부터 코드 요약까지 결정의 근거가 남아 있습니다.',
  'u7.scene.7.title': '사내 도구 플러그인 적용 현황',
  'u7.scene.7.highlight': '적용 현황 표',
  'u7.scene.7.notes':
    '프로젝트마다 어떤 사내 도구 플러그인을 켰는지 봅니다. 앱은 보여 주기만 하고 설정을 바꾸지 않습니다.',
  'u7.scene.8.title': '참고한 사내 문서',
  'u7.scene.8.highlight': '문서 목록',
  'u7.scene.8.notes': '팀이 AI-DLC에 읽혀 둔 사내 문서와, 그 문서를 쓴 인텐트를 봅니다.',

  'u7.notice.self': '샘플 모드에는 이 앱 저장소의 실제 작업 기록(사람 이름 포함)도 함께 보입니다',
  // U39 (BR392.2, BR392.3): the info button's name and the closable notice's second line.
  'u7.notice.open': '샘플 안내 보기',
  'u7.notice.reopenHint': '상단 표시줄의 정보 아이콘으로 다시 볼 수 있습니다.',
  'u7.badge.self': '이 앱의 실제 작업 기록',
};

const en: MessageBundle = {
  'u7.top.start': 'Start walkthrough',
  'u7.top.running': 'Walkthrough running',
  'u7.onboarding.start': 'Start walkthrough',
  'u7.onboarding.running': 'Walkthrough running — go to the guide panel',
  'u7.panel.header': 'Walkthrough guide',
  'u7.panel.switchToGuide': 'To the walkthrough guide',
  'u7.panel.position': 'Act {act} {actName} · {position}/{total}',
  'u7.panel.notes': 'Speaker notes',
  'u7.panel.prev': 'Previous',
  'u7.panel.next': 'Next',
  'u7.panel.finish': 'Finish',
  'u7.panel.close': 'Close',
  'u7.panel.noData': 'This mode has no data to show',
  'u7.panel.loading': 'Loading what to show…',
  'u7.panel.highlightMissing': 'Could not find the area to highlight on this screen',
  'u7.panel.highlighted': 'Highlighted: {name}',
  'u7.act.trace': 'Trace',
  'u7.act.outcome': 'Outcomes',
  'u7.act.governance': 'Governance',

  'u7.scene.1.title': 'The whole organization at a glance',
  'u7.scene.1.highlight': 'organization list',
  'u7.scene.1.notes':
    'The organization list on the dashboard shows the project and intent counts of each organization. Start with how far the organization uses AI-DLC.',
  'u7.scene.2.title': 'Projects and teams',
  'u7.scene.2.highlight': 'team list',
  'u7.scene.2.notes':
    'A project is one AI-DLC workspace and a team is a space inside it. Several teams can work in one project.',
  'u7.scene.3.title': 'Who approved what, and when',
  'u7.scene.3.highlight': 'first approval point',
  'u7.scene.3.notes':
    'Each point of the decision graph is one human decision. Select a point to read the question and the answer as written.',
  'u7.scene.4.title': 'Time per stage and waiting',
  'u7.scene.4.highlight': 'stage timeline',
  'u7.scene.4.notes':
    'Each stage splits working time from time spent waiting for a human approval. Long waits are the bottlenecks.',
  'u7.scene.5.title': 'Where the cost went',
  'u7.scene.5.highlight': 'share by model',
  'u7.scene.5.notes':
    'Costs are estimates from the recorded values and count Claude Code records only for now. The share by model shows where they went.',
  'u7.scene.6.title': 'What each stage made',
  'u7.scene.6.highlight': 'outputs area',
  'u7.scene.6.notes':
    'Open the documents each stage made. The reasons behind the decisions are kept, from requirements to the code summary.',
  'u7.scene.7.title': 'Company tool plugins in use',
  'u7.scene.7.highlight': 'status table',
  'u7.scene.7.notes':
    'See which company tool plugins each project turned on. The app only shows them and never changes a setting.',
  'u7.scene.8.title': 'Company documents referenced',
  'u7.scene.8.highlight': 'document list',
  'u7.scene.8.notes':
    'See the company documents the teams gave AI-DLC to read, and the intents that used them.',

  'u7.notice.self':
    'Sample mode also shows the real work records of this app repository (with real names)',
  'u7.notice.open': 'Show the sample notice',
  'u7.notice.reopenHint': 'You can open it again from the info icon in the top bar.',
  'u7.badge.self': "This app's real work records",
};

export const U7_MESSAGES: Readonly<Record<Lang, MessageBundle>> = { ko, en };
