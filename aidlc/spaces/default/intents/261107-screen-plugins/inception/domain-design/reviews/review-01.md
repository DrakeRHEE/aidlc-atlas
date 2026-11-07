## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-07 (브리프에 `Date for this review:` 줄이 없어 환경이 알려 준 오늘 날짜를 썼다)
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261107-screen-plugins/inception/domain-design/components.md > StageTimeline behaviour, entity StageRun.pluginAttribution; decisions.md > ADR-003 Decision | StageTimeline(U4)은 "인텐트가 속한 프로젝트 하니스의 플러그인 노드"로 귀속하는데, 어느 하니스(claude, kiro 등 하니스마다 stage-graph.json이 따로 있다)와 어느 클론의 노드를 쓰는지 정하지 않았다. 지금 U6는 `rules/representative.ts`의 대표 클론 선택(로컬 우선, 작은 sourceId 순)으로 하니스별 값을 고르는데, U4는 U6를 가져올 수 없다(ESLint 앞 번호 규칙). 규칙이 없으면 U4가 고른 노드와 U6가 판정에 쓰는 노드가 다른 클론에서 나올 수 있어, ADR-003이 장점으로 적은 "U6와 같은 스냅샷 값"이 보장되지 않는다. 지금은 enabled 어긋남(ADR-003 결과 항목)만 적혀 있다. | 인텐트 → 노드를 얻는 규칙을 한 줄로 못 박는다. 예를 들어 "인텐트가 들어 있는 워크스페이스 기록의 하니스 중 stage-graph를 읽은 것, 여럿이면 하니스 순서상 첫 번째"처럼 정하고, 대표 클론 선택과 같은 순수 규칙이면 `shared`나 스냅샷 쪽 공용 함수로 두어 U4·U6가 함께 쓰게 한다. 이를 StageTimeline behaviour와 ADR-003에 적는다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/domain-design/components.md > AppShell behaviour, entity SplitPanelOwnerState.availableOwners; decisions.md > ADR-004 Decision; src/web/app-shell/registry.ts SplitPanelRegistration, src/web/app-shell/shell-context.tsx useSplitPanel | FR1.4 소유 규칙을 구현하려면 두 가지가 더 필요한데 적혀 있지 않다. (1) "각 등록이 열 내용이 있는지 알린다"는 수단: 지금 `SplitPanelRegistration`은 정적 `component`와 `header`뿐이다. 시연 진행 상태는 U7의 provider(`guide-state.tsx`) 안에 있어서, 앱 틀이 그 값을 얻는 방법(`useNotices`처럼 모든 렌더에서 같은 순서로 부르는 훅 등)이 정해져야 한다. (2) `useSplitPanel().open()`은 요청한 쪽을 알려 주지 않는다. "마지막에 연 쪽"을 정하려면 호출 계약(인자나 등록별 훅)이 바뀌고, U7의 기존 호출부도 바뀐다. ADR-004의 "필드 추가로 한정"과 맞는지 확인이 필요하다. | ADR-004 Consequences에 두 가지를 적는다: 열 내용 유무를 알리는 훅 형태, 열기 요청이 누가 요청했는지 전달하는 방법(기존 호출과 호환되는 옵션 인자라면 그 사실). 정확한 시그니처는 Functional Design으로 넘겨도 되지만 넘긴다고 명시한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/domain-design/components.md > entity PluginAdoptionCell.references, AidlcPlugin.identifier, AidlcPluginCatalog behaviour | AidlcPlugin의 식별자는 `pluginDir`인데 PluginAdoptionCell은 `pluginName`으로 카탈로그 항목을 가리킨다. 같은 이름이 두 폴더에 있으면 "둘 다 싣고" 저작 버전 기준은 Functional Design에서 정한다고 했으므로, 칸 → 카탈로그 참조가 하나로 정해지지 않는다. 열린 질문에 적혀 있어 막지는 않는다. | 열린 질문에 "칸 → 카탈로그 참조 키(이름 기준 + 중복 시 규칙)"를 함께 적어 Functional Design에서 정하게 한다. 중복 이름이면 어느 항목이 PluginAdoption에 제공되는지(AidlcPluginCatalog 책임)도 같은 곳에서 정한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/domain-design/components.md > entity PluginStageNode (identifier: slug), HarnessPluginSelection | PluginStageNode의 식별자가 `slug` 하나인데, 같은 슬러그가 하니스마다, 클론마다 나올 수 있다(속성에 `harnessDir`도 있다). 한 식별자로는 유일하지 않다. 위 Major의 귀속 규칙과도 연결된다. | 식별자를 (harnessDir, slug) 합성 키로 바꾸거나, 식별자가 하니스 기록 안에서만 유일하다고 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261107-screen-plugins/inception/domain-design/components.md > Assumptions & Open Questions (`/plugin-status` 열); src/shared/contracts/governance.ts PluginStatusPage, PluginCell, PLUGIN_STATES | FR5.2/NFR7의 "같은 경로, 같은 모양"은 소유 위치(PluginAdoption, U6)로 충족된다. 다만 지금 `entries`는 사내 도구 카탈로그 항목(`pluginIds`는 하니스별 id)이고, 가정은 여기에 플러그인 폴더·합성 도장 이름의 AI-DLC 플러그인을 섞는다고 한다. AI-DLC 항목은 `pluginIds`가 없어 필드 의미가 달라지고, `PluginState`는 닫힌 열거(`PLUGIN_STATE_INDEX`, `STATE_CODES`)라 새 값마다 화면·내보내기·"행 우선순위"를 함께 맞춰야 한다. 모양 유지 여부는 이 가정이 맞는지에 달려 있다. | Contract Design으로 넘길 때 확인 항목으로 못 박는다: (a) 섞인 `entries`가 기존 필드만으로 표현되는지, 필드 추가가 필요한지, (b) 새 열거 값이 `PLUGIN_STATE_INDEX`·`STATE_CODES`·행 요약 순위에 미치는 범위. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 카탈로그 점검(components.md의 YAML을 node로 직접 파싱) | 구성 요소 20개, 이름 중복 0, 해석 안 되는 참조 0, depends_on/dependents 비대칭 0, 순환 0, 한 엔터티 소유자 둘 이상 0 | 카탈로그는 잘 짜여 있다. 서버 쪽 방향은 U4 → (스냅샷), U8 → U6로 기존 ESLint 앞 번호 규칙(`u8ReadOnlyMessage`: U8은 U3-U7 문만, U6 index만)과 맞는다 |
| traceability.json 대상 확인 | 27개 US 모두 components.md의 구성 요소나 엔터티 이름으로 해석됨. stories.md의 US 27개와 목록이 같음 | 고아 스토리 없음 |
| ADR 구조 점검 | ADR-001~006 모두 Context, Decision, Consequences, Alternatives Rejected 보유, 대안 2개 이상(ADR-006은 1개) | 형식 충족. ADR-006의 버린 대안이 하나뿐이라 단계 규칙(대안 2개 이상)에는 약간 부족하다(비차단) |

### Summary

카탈로그는 구조상 건전하고(순환·비대칭·중복 소유 없음) FR5.2 소유 위치(U6 확장), FR6 슬러그 귀속(U4가 스냅샷 노드 사용), FR1.4 앱 틀 소유는 기존 경계와 맞다. 가장 큰 구멍은 StageTimeline이 어느 하니스·클론의 그래프 노드를 쓰는지 정하지 않아 U6의 대표 클론 선택과 어긋날 수 있다는 점이고(Major 1건), 나머지는 Functional/Contract Design에서 메울 수 있는 Minor다.

READY
