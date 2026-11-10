**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10T05:36:30Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-design/performance-design.md > 요청·캐시 (NFR1.242) | 캐시 키가 범위(`'org'` \| intentKey)뿐이고 무효화는 "기준선 PUT 성공·데이터 출처 전환 성공" 두 경우뿐이다. 그런데 이 앱은 데이터가 바뀌었다는 신호를 앱 틀의 `dataVersion` 하나로 준다. `src/web/app-shell/shell-context.tsx`는 /status를 10초마다 물어 snapshotId가 바뀌면 `dataVersion`을 올리고, 모드 전환도 이 경로를 탄다. 기존 `src/web/u3-hierarchy-people/use-request.ts`는 이 값을 키(`${key}#${dataVersion}#${tick}`)에 넣어 다시 요청한다. 설계대로 만들면 대시보드가 떠 있는 동안 기록이 다시 읽혀도 히어로·최근 의사결정은 새 값을 보이고 u10 리드·보증·절감·규모 행은 옛 값에 머문다. 같은 화면에서 숫자가 서로 어긋난다. "데이터 출처 전환 성공"을 누가 어떻게 알리는지도 정해지지 않았다. 출처 전환은 web-u2의 `TopBar.tsx`·`SettingsPage.tsx`·`notices.tsx` 세 곳(`saveSettings`·`addSource`·`removeSource`·`requestReload`)에서 일어나는데, 설계에는 무효화 함수를 부르는 쪽도, 그 함수의 이름도 없다. | 캐시 키에 앱 틀 `dataVersion`을 넣어(`'org'#dataVersion` 식) 출처 전환·다시 읽기·스냅숏 변경을 기존 useRequest와 같은 신호로 받게 한다. 그러면 "출처 전환 시 비움"은 따로 둘 필요가 없다. 기준선 PUT 성공 때의 명시적 비움만 남기고, 그 함수의 이름과 호출자(BaselineSettingsSection)를 적는다. 단위 시험 3개에 "dataVersion이 바뀌면 새 요청" 하나를 더한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-design/logical-components.md > 실패 영역·격리 / security-design.md > 묶음(NFR10.241) | 설계는 "실패 반경은 u10 부품 각각의 블록·카드 안", "lazy 분리 덕에 u10 부품 코드 오류는 진입 묶음 로드에 영향 없음"이라고 하지만, 오류 경계(error boundary)가 어디에도 없다. 본뜨겠다는 u9 선례(`src/web/u9-traceability/register.ts`)는 `Suspense`만 두고 오류 경계는 두지 않는다. 그래서 지연 청크를 받지 못하거나(네트워크 오류, 재배포로 해시가 바뀐 경우) 부품이 렌더링 중 던지면, 오류가 가장 가까운 경계까지 올라가 대시보드와 설정 화면 전체가 내려간다. 같은 문서가 선례로 드는 U19·U21의 지연 경계(`src/web/u1-walking-skeleton/ExplorerPanelBoundary.tsx`, `src/web/u8-reports-analytics/SpreadTabBoundary.tsx`)는 `getDerivedStateFromError`와 재시도(`lazy(load)` 재생성)를 함께 둔다. 데이터 오류는 훅이 부품 안 문구로 바꾸지만, 코드 적재 실패와 렌더링 예외는 그 경로를 타지 않는다. | 자리 부품 5개와 BaselineSettingsSection을 감싸는 오류 경계를 설계에 넣는다. 위치는 `suspended()` 감싸개 안이다. 실패했을 때의 표시는 부품별 BR 규칙(리드는 블록 생략, 카드는 카드 안 오류 문구와 재시도, 설정 섹션은 섹션 안 문구)으로 정하고, 이 경계에 대한 시험 1개(청크 적재 실패를 흉내 내 다른 대시보드 요소가 남는지 확인)를 시험 행에 더한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-design/performance-design.md > 첫 표시 (NFR1.241) | 화면에 "스켈레톤이 자리를 지킨다"고 적었지만, 지연 분리를 하면 로딩이 두 단계가 된다. 먼저 청크를 받는 동안 `Suspense` fallback이 보이고, 그다음 데이터를 받는 동안 부품 안 스켈레톤이 보인다. u9 선례의 fallback은 `Spinner`다. 이 fallback을 정하지 않으면 리드 블록 자리와 오른쪽 열 카드가 스피너에서 스켈레톤으로, 다시 내용으로 바뀌며 높이가 흔들린다. 1600×1000에서 200px 빈 띠가 없다는 AC7.2.2 e2e도 측정 시점에 따라 결과가 달라질 수 있다. | 자리별 `Suspense` fallback을 정한다. 예를 들어 카드는 부품 안 스켈레톤과 같은 높이의 진입 쪽 스켈레톤으로, 리드·줄 자리는 `null` 또는 한 줄 높이로 둔다. AC7.2.2 e2e가 어느 시점(u10 부품이 보인 뒤)에 재는지도 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-design/security-design.md > 묶음(NFR10.241) | `value-insights` 그룹을 "vite 그룹과 check-bundle 경로 한도에 등재"한다고만 했다. 한도 값이 없고, 그룹의 `test` 함수가 어떤 파일을 고르는지도 없다. 선례들은 이 값을 설계 단계에서 정했다(`scripts/check-bundle.mjs`의 `EXPLORER_PANEL_LIMIT_BYTES = 30_720` — "performance-design.md section 1", `GOVERNANCE_PLUGINS_LIMIT_BYTES = 61_440` — "section 2 proposed"). `CHART_CHUNKS`의 검사는 이름 붙은 청크가 정확히 하나이고 dynamicImports로만 닿을 것을 요구한다. 그래서 진입에 남아야 할 register.ts·messages·훅·순수 2파일이 `test`에 걸리지 않게 해야 하고, 선례대로 `priority: -2`(`$initial` 아래)도 써야 한다. 설계는 이 둘을 적지 않았다. | 경로 한도의 시작값과 근거(예: 측정 뒤 U21처럼 조인다)를 적는다. 그룹 `test`가 고르는 파일은 부품 6개 `.tsx`로 한정하고, 선례대로 `priority: -2`를 쓴다고 명시한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-design/performance-design.md > 요청·캐시 수명 | "마운트 수 0이 되면 삭제"에는 두 가지 경합이 빠져 있다. (1) `src/web/main.tsx`가 `StrictMode`를 쓰므로, 개발 모드에서는 마운트→언마운트→마운트 순으로 돌 때 수가 잠깐 0이 된다. 그 순간 진행 중인 요청이 지워지면 요청이 2회 나간다. (2) 기준선 PUT으로 비운 직후 이미 떠 있던 GET 응답이 도착해 옛 값을 다시 캐시에 써넣을 수 있다. 운영 빌드에서 일어날 확률은 낮지만, "방문당 1회" 시험의 결과가 실행 방식에 따라 달라질 수 있다. | 삭제는 수가 0이 된 뒤 다음 틱에 하거나, 진행 중인 요청은 남겨 두도록 정한다. 비울 때는 세대 번호를 올려 그보다 앞서 출발한 응답은 캐시에 쓰지 않는다는 규칙을 한 줄로 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-design/logical-components.md > lead-template.ts·insights-view.ts 행 | `insights-view.ts`가 맡는다는 "조각별 생략 판정"이 리드 문장 조각(BR221.1의 available 판정, BR221.2의 decision-trace.pct 참조와 전 조각 공백 판정)까지 포함하는지, 지렛대 줄·규모 행(BR226.1·226.2)만 뜻하는지 정해지지 않았다. `lead-template.ts`의 "조각 → 문장 조립"과 겹칠 수 있다. 두 파일 모두 경로별 100%를 목표로 하므로, 같은 판정이 두 곳에 생기면 시험도 둘로 갈라진다. | 리드 조각의 생략·과장 방지 판정은 lead-template, LeverageLine·ScaleRow 조각과 절감 4상태·basis 형식은 insights-view, 하는 식으로 BR 번호 단위로 소유를 한 줄씩 적는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u24-value-dashboard/nfr-design/traceability.json > NFR4.241 | NFR4.241의 대상은 "logical-components.md 시험 행 (지어낸 값·기존 fixture)"인데, logical-components.md의 시험 행(`tests/u24-value-dashboard/web/`, `tests/e2e/u24-value-dashboard/`)에는 지어낸 값이나 U23 기본값을 다시 쓴다는 말이 없다. 추적 대상이 가리키는 설계 내용이 실제로는 없다. | 시험 행에 "시험 데이터·샘플 값은 지어낸 값, 샘플 기준선은 U23 기본값 재사용(NFR4.241)"을 한 줄 더하거나, 추적 대상을 그 내용이 있는 곳으로 고친다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 없음 (스테이지가 정한 검증 도구 없음) | N/A | 기존 코드(`use-request.ts`·`shell-context.tsx`·`u9-traceability/register.ts`·`ExplorerPanelBoundary.tsx`·`SpreadTabBoundary.tsx`·`vite.config.ts`·`scripts/check-bundle.mjs`·`main.tsx`)를 직접 읽어 대조했다. |

### Summary

NFR 요구의 12개 id는 모두 설계 해법으로 덮였다. 순수 2파일·ESLint·e2e 상태 생성도 기존 선례와 맞다. 승인 전에 따져볼 것은 두 가지다. 캐시가 앱 틀 `dataVersion`을 무시해 같은 화면의 숫자가 어긋날 수 있다는 점, 그리고 지연 부품에 오류 경계가 없어 "부품별 실패 격리" 주장을 뒷받침하지 못한다는 점이다. Major 2건·Minor 5건이라 판정은 READY다.

**Verdict:** READY
