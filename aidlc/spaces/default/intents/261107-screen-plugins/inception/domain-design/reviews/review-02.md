## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-07 (브리프에 `Date for this review:` 줄이 없어 환경이 알려 준 오늘 날짜를 썼다)
**Iteration:** 2
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261107-screen-plugins/inception/domain-design/components.md > StageTimeline behaviour, entity StageRun.pluginAttribution; decisions.md > ADR-003 Decision | StageTimeline(U4)은 "인텐트가 속한 프로젝트 하니스의 플러그인 노드"로 귀속하는데, 어느 하니스(claude, kiro 등 하니스마다 stage-graph.json이 따로 있다)와 어느 클론의 노드를 쓰는지 정하지 않았다. 지금 U6는 `rules/representative.ts`의 대표 클론 선택(로컬 우선, 작은 sourceId 순)으로 하니스별 값을 고르는데, U4는 U6를 가져올 수 없다(ESLint 앞 번호 규칙). 규칙이 없으면 U4가 고른 노드와 U6가 판정에 쓰는 노드가 다른 클론에서 나올 수 있어, ADR-003이 장점으로 적은 "U6와 같은 스냅샷 값"이 보장되지 않는다. 지금은 enabled 어긋남(ADR-003 결과 항목)만 적혀 있다. | 인텐트 → 노드를 얻는 규칙을 한 줄로 못 박는다. 예를 들어 "인텐트가 들어 있는 워크스페이스 기록의 하니스 중 stage-graph를 읽은 것, 여럿이면 하니스 순서상 첫 번째"처럼 정하고, 대표 클론 선택과 같은 순수 규칙이면 `shared`나 스냅샷 쪽 공용 함수로 두어 U4·U6가 함께 쓰게 한다. 이를 StageTimeline behaviour와 ADR-003에 적는다. | Resolved (reviewer) |
| R-02 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/domain-design/components.md > AppShell behaviour, entity SplitPanelOwnerState.availableOwners; decisions.md > ADR-004 Decision; src/web/app-shell/registry.ts SplitPanelRegistration, src/web/app-shell/shell-context.tsx useSplitPanel | FR1.4 소유 규칙을 구현하려면 두 가지가 더 필요한데 적혀 있지 않다. (1) "각 등록이 열 내용이 있는지 알린다"는 수단: 지금 `SplitPanelRegistration`은 정적 `component`와 `header`뿐이다. 시연 진행 상태는 U7의 provider(`guide-state.tsx`) 안에 있어서, 앱 틀이 그 값을 얻는 방법(`useNotices`처럼 모든 렌더에서 같은 순서로 부르는 훅 등)이 정해져야 한다. (2) `useSplitPanel().open()`은 요청한 쪽을 알려 주지 않는다. "마지막에 연 쪽"을 정하려면 호출 계약(인자나 등록별 훅)이 바뀌고, U7의 기존 호출부도 바뀐다. ADR-004의 "필드 추가로 한정"과 맞는지 확인이 필요하다. | ADR-004 Consequences에 두 가지를 적는다: 열 내용 유무를 알리는 훅 형태, 열기 요청이 누가 요청했는지 전달하는 방법(기존 호출과 호환되는 옵션 인자라면 그 사실). 정확한 시그니처는 Functional Design으로 넘겨도 되지만 넘긴다고 명시한다. | Resolved (reviewer) |
| R-03 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/domain-design/components.md > entity PluginAdoptionCell.references, AidlcPlugin.identifier, AidlcPluginCatalog behaviour | AidlcPlugin의 식별자는 `pluginDir`인데 PluginAdoptionCell은 `pluginName`으로 카탈로그 항목을 가리킨다. 같은 이름이 두 폴더에 있으면 "둘 다 싣고" 저작 버전 기준은 Functional Design에서 정한다고 했으므로, 칸 → 카탈로그 참조가 하나로 정해지지 않는다. 열린 질문에 적혀 있어 막지는 않는다. | 열린 질문에 "칸 → 카탈로그 참조 키(이름 기준 + 중복 시 규칙)"를 함께 적어 Functional Design에서 정하게 한다. 중복 이름이면 어느 항목이 PluginAdoption에 제공되는지(AidlcPluginCatalog 책임)도 같은 곳에서 정한다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/domain-design/components.md > entity PluginStageNode (identifier: slug), HarnessPluginSelection | PluginStageNode의 식별자가 `slug` 하나인데, 같은 슬러그가 하니스마다, 클론마다 나올 수 있다(속성에 `harnessDir`도 있다). 한 식별자로는 유일하지 않다. 위 Major의 귀속 규칙과도 연결된다. | 식별자를 (harnessDir, slug) 합성 키로 바꾸거나, 식별자가 하니스 기록 안에서만 유일하다고 적는다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/domain-design/components.md > Assumptions & Open Questions (`/plugin-status` 열); src/shared/contracts/governance.ts PluginStatusPage, PluginCell, PLUGIN_STATES | FR5.2/NFR7의 "같은 경로, 같은 모양"은 소유 위치(PluginAdoption, U6)로 충족된다. 다만 지금 `entries`는 사내 도구 카탈로그 항목(`pluginIds`는 하니스별 id)이고, 가정은 여기에 플러그인 폴더·합성 도장 이름의 AI-DLC 플러그인을 섞는다고 한다. AI-DLC 항목은 `pluginIds`가 없어 필드 의미가 달라지고, `PluginState`는 닫힌 열거(`PLUGIN_STATE_INDEX`, `STATE_CODES`)라 새 값마다 화면·내보내기·"행 우선순위"를 함께 맞춰야 한다. 모양 유지 여부는 이 가정이 맞는지에 달려 있다. | Contract Design으로 넘길 때 확인 항목으로 못 박는다: (a) 섞인 `entries`가 기존 필드만으로 표현되는지, 필드 추가가 필요한지, (b) 새 열거 값이 `PLUGIN_STATE_INDEX`·`STATE_CODES`·행 요약 순위에 미치는 범위. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/domain-design/decisions.md > ADR-003 Consequences 마지막 항목; components.md > RecordReader behaviour, PluginAdoption behaviour | 그래프 노드 `enabled`와 `harness.json`이 어긋날 때 "기록이 서로 다름" 읽기 문제를 누가 세는지가 문서마다 다르다. ADR-003은 "RecordReader가 읽기 문제로 센다"고 하고, RecordReader behaviour는 "적용 상태·유형·버전 다름 같은 뜻은 판단하지 않는다"고 하며, PluginAdoption behaviour는 어긋나면 "읽기 문제로 하나 센다"고 한다. 어긋남은 두 파일을 비교해야 알 수 있는데, 그 비교는 판정이므로 RecordReader 몫이 아니다. 또 ReadIssue는 RecordReader의 엔터티로 스냅샷에 실리는데, PluginAdoption이 그 시점 뒤에 만든 읽기 문제를 어디에 실어 어떻게 집계하는지 적혀 있지 않다. | 어긋남을 판정하는 쪽을 PluginAdoption으로 통일하고 ADR-003의 문장을 고친다. 그 읽기 문제가 스냅샷의 `readIssues`와 합쳐지는지 PluginAdoption 응답에 따로 실리는지는 Functional Design 열린 질문으로 적는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/domain-design/components.md > RecordReader entity PluginStageNode (identifier `nodeKey`) | `nodeKey`가 무엇으로 구성되는지(워크스페이스 + 하니스 + 슬러그)는 엔터티 블록과 엔터티 소유 표에 없고, 하단의 "첫 검토 반영" 메모에만 있다. 개정 이력 메모는 승인 뒤 읽는 사람에게 남지 않을 수 있다. | PluginStageNode 항목(YAML과 엔터티 소유 표)에 `nodeKey = workspaceId + harnessDir + slug`라고 한 줄 적는다. | New |

> R-01 Reviewer note: StageTimeline behaviour와 ADR-003 Decision이 "인텐트 기록이 들어 있는 바로 그 워크스페이스의 `.claude` `stage-graph.json` 노드만"이라는 한 줄 규칙을 적었다. U6의 대표 클론 선택이 필요 없다는 이유, 클론이 달라 표시가 다를 수 있다는 점(의도한 차이), 공용 규칙으로 빼는 안을 버린 이유가 ADR-003 Consequences와 Alternatives에 들어 있다. 앞 번호 규칙(U4는 U6를 안 가져옴)과도 맞는다.

> R-02 Reviewer note: AppShell behaviour와 ADR-004가 등록의 선택 필드 `id`·`useAvailable` 훅과 `open(owner?)` 인자를 적었고, 인자·필드가 없으면 지금 동작(첫 등록)이라고 밝혔으며 U7·U1 호출부가 바뀐다고 적었다. 코드로 확인했다. `ShellLayout.tsx`는 모든 등록의 `useNotices()`를 매 렌더 같은 순서로 부르고, `App.tsx`의 `UnitProviders`가 `ShellLayout`보다 바깥에서 감싼다. 그래서 "훅이 등록한 단위의 provider 안에서 돈다"는 설명은 지금 구조에서 성립한다. 지금 `SplitPanelRegistration`은 `component`·`header`뿐이고 `open()`은 인자가 없어서 필드·인자 추가로 한정된다는 서술도 맞다.

> R-03 Reviewer note: PluginAdoptionCell에 `catalogPluginDir`가 생겼고, references가 "폴더에 없으면 없음, 같은 이름이 여럿이면 Functional Design의 기준으로 하나를 고름"이라고 적었다. 엔터티 소유 표와 YAML이 같다. 열린 질문에 "같은 이름 플러그인의 저작 버전 기준"이 남아 있어 참조 키가 어디서 정해지는지 추적된다.

> R-04 Reviewer note: PluginStageNode의 identifier가 `nodeKey`로 바뀌고 속성에 `nodeKey`·`workspaceId`·`harnessDir`·`slug`가 있다. 다만 `nodeKey`의 구성(워크스페이스 + 하니스 + 슬러그)은 "첫 검토 반영" 메모에만 있다는 점은 아래 새 지적 N-2로 옮긴다.

> R-05 Reviewer note: `/plugin-status` 모양 확인 항목(기존 `entries`의 필수 필드 시험, 닫힌 열거 `PluginState`와 `PLUGIN_STATES`·`PLUGIN_STATE_INDEX`·`STATE_CODES`의 영향 범위, 열거 값 추가 대신 새 필드로 갈 안과의 비교)이 components.md의 Assumptions & Open Questions에 "Contract Design에서 반드시 확인할 것"으로 못박혔고, decisions.md의 같은 절과 ADR-001 Consequences도 같은 내용을 가리킨다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 카탈로그 점검(components.md의 YAML을 node와 `yaml` 패키지로 직접 파싱) | 구성 요소 20개·이름 20개(중복 0), 해석 안 되는 참조 0, depends_on/dependents 비대칭 0, 한 엔터티 소유자 둘 이상 0, references의 `owned_by` 불일치 0, depends_on 그래프 순환 0 | 카탈로그가 잘 짜여 있다. 개정으로 생긴 구조 문제가 없다. |
| YAML ↔ 사람용 표 대조 | 구성 요소 요약 표의 Depends On / Dependents / Entities Owned와 엔터티 소유 표가 YAML과 일치한다(PluginAdoptionCell의 `catalogPluginDir`, PluginStageNode의 `nodeKey` 포함). 외부 의존 표와 근거 표도 일치한다. | 표와 원본이 어긋나지 않는다. |
| 상류 일관성 | traceability.json의 US 27개가 stories.md 목록과 같고 대상 이름이 모두 YAML에 있다. FR5.3의 enabled 어긋남 규칙(requirements.md 95행)·FR6.1·FR6.3과 StageTimeline·PluginAdoption 서술이 맞는다. | 고아 스토리와 요구사항 충돌이 없다. |
| 코드 대조(`src/web/app-shell`) | 현재 `SplitPanelRegistration`은 `component`·`header`뿐, `open()`은 인자 없음, 첫 `splitPanel` 등록만 그림(`ShellLayout.tsx` 91행), `useNotices`는 shell이 매 렌더 부름 | ADR-004의 현재 상태 서술과 "필드·인자 추가" 변경 범위가 사실과 맞는다. |

### Summary

첫 검토의 Major 1건과 Minor 4건이 모두 해소됐고(R-01~R-05 Fixed), 개정이 구조 문제를 새로 만들지 않았다. 남은 것은 enabled 어긋남 읽기 문제의 주체가 문서마다 다르다는 Minor와 `nodeKey` 구성이 본문에 없다는 Minor뿐이라 Functional Design에서 메울 수 있다.

READY
