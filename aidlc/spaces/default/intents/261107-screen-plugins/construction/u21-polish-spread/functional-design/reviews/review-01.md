**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory

### Critical

1. 확산 줄을 "켜짐 1 이상인 쌍만"(Q2 A) 내면 AC10.1.2("모두 확인 불가 → —와 확인 불가 n")가 만들어질 수 없다.
   - `src/server/u6-governance/index.ts:470~492`: `enabled[]`는 상태가 `enabled`인 칸만 담고, `unknown`은 "판정 가능한 칸이 하나도 없음"(`!judgeable`)이다. 모두 확인 불가인 프로젝트는 `enabled`가 항상 빈 배열이다.
   - 따라서 조직의 프로젝트가 모두 확인 불가이면 모든 플러그인의 `adopted`가 0이라 줄이 하나도 나오지 않는다. 확인 불가 프로젝트가 섞여 있어도 `adopted >= 1`이려면 판정 가능 프로젝트가 1개 이상이므로 `judgeable === 0`인 줄은 어떤 입력에서도 나올 수 없다.
   - rules.md BR131.2 끝 문장("judgeable-0 row only appears when some project of that organization enabled the plugin while every project is unknown")은 코드와 모순이다. 켜짐이 있으면 그 프로젝트는 확인 불가가 아니다.
   - 상류도 같은 줄을 요구한다: `refined-mockups/mockups.md` 9절 예시 3행("조직 없음 · prd-doc · — (분모 0) · 2")은 Q2 A로는 나올 수 없다. 또한 AC10.1.1 "채택률은 플러그인마다 한 줄"과도 어긋난다(아무도 안 켠 플러그인은 줄이 없다). 그 조직의 "확인 불가 n"은 켜짐이 없는 조직에서는 아예 화면에 나오지 않는다.

### Major

1. `rules.md` BR131.3 / C39 대 지금 코드: "from·to는 검사한 뒤 쓰지 않는다"가 기존 동작과 다르다.
   - `src/server/u8-reports-analytics/calc/period.ts:116`: `takesPeriod`가 false인 종류(org-comparison·rule-spread)는 유효한 날짜라도 `from`/`to`가 하나라도 있으면 400(`field: from`)이다. `index.ts:237`은 `takesPeriod`를 `bottleneck`·`quality`로 하드코딩하고, `reports.ts:21`의 `PERIOD_ANALYTICS`도 둘뿐이다.
   - C39와 BR131.3은 "나쁜 값만 400, 유효한 값은 받고 무시"로 읽혀 두 가지 구현이 가능하다. 시험이 갈리는 결정이다(유효한 `from`/`to`를 보내면 200이냐 400이냐).
   - 조치: 둘 중 하나로 FD에 못 박는다. 코드 선례(rule-spread와 같이 어떤 날짜든 400)가 가장 작은 변경이고, C39 문장을 이에 맞춰 고치거나 예외를 명시한다.

2. `rules.md` BR132.2 / `functional-spec.md` 2절: 사이드바 접힘 경계 폭을 NFR로 넘긴 것은 이미 상류에서 정해진 값을 비워 둔 것이다.
   - `mockups.md` 10절: 1600 이상 펼침, 900~1599 접힘. `ShellLayout.tsx:192`는 `useState(true)`로 제어형(`navigationOpen`)이라 Cloudscape 자체 좁은 화면 접힘(모바일 구간)이 적용되지 않는다. 900px에서 접히려면 초기값을 폭 기준으로 정하는 코드가 필요하다.
   - 조치: FD에 경계 1600과 "초기값만 폭으로 정하고 이후는 사람 조작을 따른다"를 적고, 폭 판정 방법(초기 `matchMedia` 한 번, 크기 변경 시 재판정 여부)을 정한다. 또 사이드바가 접히면 900px 대시보드 폭이 달라지므로 U18 900x900 시험이 "불변"인지 확인해야 한다는 점을 BR133.2에 위험으로 적는다.

### Minor

1. `rules.md` BR132.1 / `TopBar.tsx:154`: 지금 문구는 "마지막 읽기"(시험도 `마지막 읽기`)인데 FD는 "마지막 읽음"으로 적는다. "같은 문구"를 유지하려면 실제 문구로 맞춘다. 또 접힌 메뉴 안으로 옮기면 항목이 열기 전에는 DOM에 없으므로 `top-bar-last-read`를 읽는 시험(`top-bar.test.tsx` 60·68행, `ingestion.spec.ts` 71행)은 메뉴를 먼저 여는 단계가 필요하다(내용은 같고 선택자·절차만 바뀐다). `disabled` 항목은 사람이 읽는 정보 표시로는 어색하다(조작 불가 표시, 키보드 흐름에 낀다). 비활성 항목 대신 메뉴 그룹 제목이나 `description`을 쓰는 대안과 비교해 NFR에서 확정하고, 시작 버튼 한 줄 유지(`no-wrap`)만으로 AC11.1.1이 충족되는지부터 확인한다. 이동은 FR11.1이 요구하지 않는다.
2. `rules.md` BR131.1~131.2 / 시안 9절: 시안은 "3/4 (75%)"인데 FD는 "adopted/judgeable"만 적는다. 퍼센트를 보일지 정한다. 시안의 "조직 없음" 줄도 U3에서 조직 없는 프로젝트의 `orgName`이 무엇인지(`listProjects()`에 없는 `orgKey`일 때 대체값) FD에 한 줄 필요하다.
3. `rules.md` BR131.3: 규칙 확산이 `decisions.view()`를 건너뛰는 선례(`index.ts:~258`, `kind === 'rule-spread' ? null`)와 같이 plugin-spread도 건너뛴다는 것, 그리고 `GovernanceDoor`에 `aidlcAdoption`을 더하면 U8 시험의 가짜 문(`GovernanceDoor` 구현)을 모두 고쳐야 한다는 점을 FD에 적는다. 스냅샷 확인 후 `await`이 없어야 하는 기존 불변식(`index.ts` "From here to the return there is no await")에서 `aidlcAdoption` 호출 위치도 `listProjects()` 앞에 둔다고 정한다.
4. `rules.md` BR132.2: Cloudscape `Table`은 래퍼 안에서 이미 가로 스크롤하므로 Q1 A는 대부분 기본 동작이다. 지금 900px에서 문서가 좌우로 스크롤되는 원인(어느 요소가 넘치는지)을 FD가 확인하지 않았다. "문서 `scrollWidth <= clientWidth`"는 AC11.1.2의 측정 가능한 형태로 충분하지만, 현재 기준선(실패하는지)을 코드 생성 첫 단계에서 실제 폭 900으로 측정하도록 적는다.
5. `rules.md` BR133.1: "이미 통과한다"는 `polish.spec.ts`가 `channel: 'chromium'`(102행)과 `watchProblems`(34행)로 대시보드 첫 화면을 확인한다는 점에서 근거가 있다(AC12.1.1 문구와 일치). 그러나 `watchProblems`는 그 파일 안의 비공개 함수라 "같은 감시기를 넓힌다"는 말은 공용 위치로 꺼내는 일을 포함한다. 그 이동과, 새 화면 시험이 같은 `channel`을 쓰도록 하는 점을 적는다. 이 단위가 더하는 일은 화면 확대(플러그인 네 탭·탐색·간트·보고)이며 AC12.1.1 자체는 이 시험이 이미 덮는다는 점을 명시하면 충분하다. 이번 검토에서 시험을 실제로 돌려 녹색을 확인하지는 않았다(근거는 코드 읽기).
6. 묶음 크기: 진입 묶음 여유가 약 6.6KB(702,963B 대비 한도 709,610B)인데 다섯째 탭 코드와 폭 판정이 진입 묶음에 들어가는지 FD에 언급이 없다. 새 탭 본문은 지연 묶음으로 두는 것을 NFR 설계 입력으로 넘긴다.

### 확인된 사항

- `Governance.aidlcAdoption(snapshotId)`(`u6-governance/index.ts:1135`)는 `AidlcAdoptionSummary { snapshotId, plugins, projects[{projectKey, orgKey, unknown, enabled[]}] }`를 돌려주고, 스냅샷이 바뀌면 재시도 후 409 `READ_IN_PROGRESS`를 던진다. `GovernanceDoor`에 더하는 것은 가능하며 오류는 `HttpError` 409로 같은 모양이다. FR10.1 분자·분모는 이 값으로 셀 수 있다(조직별 `judgeable`·`unknownCount`는 프로젝트의 `unknown`을 조직 단위로 센 값이라 AC10.1.1의 "3/4"와 맞는다). 단, 위 Critical 항목처럼 분모 0 줄은 나오지 않는다.
- `ANALYTICS_KINDS`(`reports.ts:19`) 소비처는 `routes.ts`(404 판정), `index.ts`, `api.ts`, 화면의 `AnalyticsPanel`, 시험 `routes.test.ts`·`scale.test.ts`로 FD의 4절과 일치한다. 단언 수 표(routes 48, top-bar 20, settings-menu 21, ingestion 34, reports 59)를 `expect(` 개수로 대조해 일치했다.
- 추적표 5개 ID(AC10.1.1·10.1.2·11.1.1·11.1.2·12.1.1)는 `stories.md`에 존재하고 FR10.1·FR11.1~11.2·FR12.1에 풀린다. 빠진 FR/AC는 없다.
- 샘플 데이터 주장은 `demo/workspaces/{orders,insights,studio}`에 `harness.json`이 있음까지만 확인했고, 각 적용 상태 판정(Q2 A가 실제 샘플로 확인되는지)은 열어 보지 않았다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Critical | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/functional-design/rules.md > BR131.1, BR131.2 (Q2 A) | 모두 확인 불가인 프로젝트는 `enabled[]`가 비어 있어(u6-governance/index.ts:470~492) "켜짐 1 이상만" 줄을 내면 판정 가능 0인 줄이 절대 나오지 않는다. AC10.1.2와 시안 9절의 "— (분모 0) · 확인 불가 2" 줄을 만들 수 없고, BR131.2의 설명도 사실과 다르다. | Q2를 다시 정한다. 예: 켜짐 1 이상인 쌍에 더해 판정 가능 프로젝트가 0이고 확인 불가가 1 이상인 조직은 플러그인 이름마다 분모 0 줄을 낸다. 또는 AC10.1.2를 요청자 승인으로 고친다. BR131.2의 거짓 설명을 고친다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/functional-design/rules.md > BR131.3 | 지금 `checkPeriodQuery`는 기간을 받지 않는 종류에 어떤 `from`/`to`든 400을 낸다(period.ts:116). FD와 C39의 "검사만 하고 쓰지 않음"은 유효한 날짜를 200으로 받는 쪽으로도 읽혀 시험 결과가 갈린다. | 유효한 `from`/`to`가 200인지 400인지 BR131.3에 못 박고, 코드 선례와 다르면 `takesPeriod` 처리 변경을 명시한다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/functional-design/rules.md > BR132.2 | 사이드바 접힘 경계를 NFR로 넘겼지만 시안 10절이 이미 1600 기준을 정했고, `ShellLayout.tsx:192`의 제어형 `navigationOpen` 초기값 변경이 필요하다. 접힘이 U18 900x900 대시보드 폭에 주는 영향도 적혀 있지 않다. | 경계 1600과 초기값만 폭으로 정한다는 방식을 FD에 적고, U18 시험과의 상호 영향을 위험으로 기록한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/functional-design/rules.md > BR132.1 | 실제 문구는 "마지막 읽기"인데 FD는 "마지막 읽음"이라 적었다. 메뉴 안 항목은 열기 전에 DOM에 없어 시험 절차가 바뀌고, 비활성 항목은 정보 표시로 어색하며, 시작 버튼 한 줄 유지만으로 AC11.1.1이 되는지도 확인되지 않았다. | 문구를 실제 값으로 맞추고, 시험 이동 절차(메뉴 열기)와 대안(그룹 제목 또는 설명)을 NFR에서 비교해 정한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/functional-design/rules.md > BR131.1~131.3 | 시안의 "(75%)" 표시 여부, 조직 없는 프로젝트의 `orgName` 대체값, `decisions.view()` 건너뛰기와 `GovernanceDoor` 가짜 문 갱신, `aidlcAdoption` 호출 위치(no-await 구간 앞)가 빠져 있다. | 각 항목을 BR131에 한 줄씩 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/construction/u21-polish-spread/functional-design/rules.md > BR132.2, BR133.1 | 900px 문서 가로 스크롤의 현재 원인과 기준선이 확인되지 않았다. `watchProblems`는 `polish.spec.ts` 안 비공개 함수이고, 진입 묶음 여유(약 6.6KB)에 대한 언급이 없다. | 코드 생성 첫 단계에서 900px 기준선을 측정하도록 적고, 감시기를 공용으로 꺼내는 일과 새 탭 지연 묶음 원칙을 NFR 입력에 넘긴다. | New |
