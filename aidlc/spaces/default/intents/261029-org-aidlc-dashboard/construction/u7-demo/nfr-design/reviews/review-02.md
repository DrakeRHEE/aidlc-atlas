## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 2
**Verdict Dictated:** no

### 전체 평가

1차의 Major 3건(신호 출처 없음, 라우트마다 초기화되는 패널 상태, U1~U6 웹 시험 영향)은 설계에서 코드 근거와 함께 해소되었다. `selfIncluded`는 서버가 계산하는 `/demo/featured` 응답 필드이고, 배지는 `ProjectDetail.sources[].sourceId`(`hierarchy.ts`의 `ProjectSource`에 존재)를 slot context로 받으며, 패널·장면 상태는 `ShellProvider`와 `App.tsx` 제공자로 올라갔다. 남은 것은 Major 1건과 Minor 2건이며 Major는 2건 이하라서 막지 않는다. Major는 구현 전에 한 줄 고치는 것이 좋다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-design/security-design.md > NFR2.37 안내·배지; performance-design.md > NFR1.62; logical-components.md > 이 저장소 배지 | 안내 줄과 배지 조건이 `statusMeta.sources`의 `demo:self`를 읽는다고 하지만, `Meta`(src/shared/contracts/common.ts)에는 `dataMode`, `snapshotId`, `readAt`, `partial`, `failedSources`, `page`만 있고 `sources`가 없다. `ReadStatus`에도 없다. `grep`으로 `src/web`에서 `demo:self`를 쓰는 곳도 없다. 그래서 상단 막대의 "요청 없음"(NFR1.62)과 "샘플 안내 줄은 self 포함일 때만"(NFR2.37)을 동시에 만족할 입력이 없다. 배지도 마찬가지다. 슬롯 context는 `{ projectKey }`뿐이어서 슬롯이 프로젝트의 `sources`를 알 수 없다. `ProjectDetail.sources`는 `Overview`가 이미 갖고 있다. | 신호의 출처를 정한다. 예: 안내 줄은 `/demo/featured` 응답이나 `/projects` 응답에서 self 포함 여부를 얻는다. 요청이 늘면 NFR1.62을 "닫힘 상태 추가 요청 0"에서 완화하거나, 안내 줄을 패널을 연 뒤에만 그린다. 배지는 `ProjectDetailPage`가 slot context에 `sourceIds`나 `isSelf`를 넘기게 한다(더하기만, 선언된 U3 변경 안). `Meta` 확장은 공유 계약 변경이므로 선택한다면 contract-summary에 명시한다. 그 뒤 두 문서의 문장을 코드에 있는 필드로 고친다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-design/logical-components.md > 앱 틀 분할 패널 자리; nfr-requirements/tech-stack-decisions.md 시연 패널 행 (이를 받는 설계) | "`ShellLayout`이 `splitPanelOpen`·`splitPanelPreferences` 상태를 갖고 라우트 전환에도 유지"는 현재 구조에서 성립하지 않는다. `RouteOutlet`이 라우트마다 다른 `Page`를 그리고 각 페이지(Dashboard, ProjectDetailPage, IntentDetailPage, CostPage 등 12곳)가 자기 `<ShellLayout>`을 직접 그린다. 라우트가 바뀌면 `ShellLayout`과 `AppLayout`이 다시 마운트되어 `useState`가 초기화된다. 지금도 `navigationOpen`이 같은 이유로 매 이동마다 초기화된다. 패널 안에서 [장면 이동]을 누르는 순간 패널이 닫히거나 깜박이고, 제목 포커스 effect가 매번 다시 돌아 포커스를 가져간다. `guide-state.tsx`(현재 장면, 모드 전환 플래그)도 같은 문제가 있다. | 패널 열림·크기·위치·`useSplitPanel()` 상태와 `guide-state`(sceneIndex, 이전 `dataMode`, 이중 이동 플래그)를 `ShellProvider`(또는 `App` 위쪽 한 번만 마운트되는 곳)로 올린다. `ShellLayout`은 그 값을 읽기만 한다. 제목 포커스는 "열린 순간"에만 한 번 주고 다시 마운트될 때는 주지 않는 조건을 설계에 쓴다. 이 변경이 `ShellProvider` 값에 더해지는 것(U1 `shell-context.tsx`, 선언된 변경 목록에 없음)임을 BR60.1 목록과 traceability에 반영한다. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-design/performance-design.md > NFR6.61; logical-components.md > 경계 규칙 | "U1/U2 시험에 더하기만"이 확인되지 않았다. 웹 시험은 모두 `loadRegistrations()`(`import.meta.glob('../u*/register.ts')`)로 앱을 그린다. U7 `register.ts`가 생기는 순간 모든 U1~U6 웹 시험에 U7의 `topBar` 요소([▶ 시연 시작], `Select`)와 `splitPanel` 자리가 들어간다. `tests/u1-walking-skeleton/web/app-shell.test.tsx`는 등록 단위 목록을 `toEqual`로 정확히 비교하므로 `u7-demo` 추가로 바로 깨진다. NFR6.61은 "샘플 데이터 변경으로 바뀌는 기대값"만 말해서 이 시험 변경을 덮지 않는다. 또 `splitPanel`을 항상 넘기면 패널이 닫혀 있어도 Cloudscape가 기본 토글 버튼을 그려 [▶ 시연 시작]과 중복되고 axe·버튼 이름 검사에 영향을 줄 수 있는데, 설계에 `splitPanel` prop을 언제 넘기는지 적혀 있지 않다. | (a) 닫힘 상태에서 `AppLayout`에 `splitPanel`을 넘기지 않거나(열 때만 넘김) 기본 토글을 쓰지 않는 방식을 정하고 이유를 쓴다. (b) 고쳐야 할 기존 시험을 NFR6.61에 명시한다: 등록 목록 단언, 상단 막대 검사, 샘플 개수 단언 등. 코드 생성 요약에 목록을 남긴다. (c) U1 `fake-api`가 닫힌 패널 상태에서 `/demo/featured`를 부르지 않음을 시험으로 고정한다(NFR1.62). | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-design/performance-design.md > NFR6.57; logical-components.md > 시연 패널 | 모드 전환 감지에 쓴다는 "전환 중 표시"는 `ShellState`에 없다. `switching`은 `ShellLayout` 안에서 `status.state === 'reading' && status.settingsDataMode !== statusMeta.dataMode`로 계산하는 지역 값이다. 다만 `statusMeta.dataMode`는 새 스냅샷이 도착해야 바뀌고 그때는 `settingsDataMode`와 같아지므로 "`dataMode`가 이전 값과 다름" 한 조건으로 충분히 믿을 수 있다. 설계의 이중 조건은 불필요하고 존재하지 않는 플래그를 가리킨다. 또 전환 중에는 `ShellLayout`이 children 대신 스피너를 그리므로 (2번의 마운트 문제와 겹쳐) 이동은 반드시 `dataMode` 변경 뒤에 해야 한다. | "전환 중 표시" 대신 `statusMeta.dataMode`의 이전 값 대비 변경 하나만 조건으로 쓴다(`status.settingsDataMode`가 필요하면 `useShell().status`에서 읽는다고 쓴다). 첫 `/status` 응답(이전 값 null)에는 이동하지 않는다는 규칙을 적는다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-design/performance-design.md > NFR7.16 Esc 처리기 | Esc 처리기가 `document` keydown에서 "`defaultPrevented`이거나 열린 `[role="dialog"]`가 있으면 무시, 그 밖이면 닫기"다. 포커스가 패널 밖(페이지의 `Select` 드롭다운, 필터 입력, 팝오버 등)에 있을 때도 Esc 한 번에 패널이 닫힌다. Cloudscape 컴포넌트가 Esc에서 `preventDefault`를 부른다는 보장은 코드로 확인되지 않았다. 드롭다운을 닫으려던 Esc가 패널까지 닫을 수 있다. | 패널 안에 포커스가 있을 때만 닫는 것(패널 루트의 `onKeyDown`)으로 범위를 좁히거나, `aria-expanded="true"`인 요소가 있으면 무시하는 조건을 더한다. 끝-끝 시험에 "열린 Select에서 Esc는 패널을 닫지 않음"을 넣는다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-design/performance-design.md > NFR6.60 | AC1.4.1 서버 시험 문장 `listDemoSources(appRoot, { includeSelf: true }) + 샘플 워크스페이스`가 모호하다. 임시 앱 루트에는 `demo/workspaces`가 없으므로 이 호출은 `demo:self` 하나만 돌려준다. 실제 `demo/workspaces`의 소스는 `listDemoSources(APP_ROOT, { includeSelf: false })`로 따로 얻어 임시 루트의 self 소스와 이어 붙여야 한다(`tests/u3-hierarchy-people/fixtures/app.ts`의 `demoSnapshot` 방식). "미확인 참여자"가 어느 소스에서 나오는지(billing 클론 줄)도 적혀 있지 않다. | 시험 구성을 두 소스 목록을 합치는 방식으로 명시하고, 가짜 `.git`에 커밋이 없어 self 쪽 작성자는 조회 불가가 되는 점과 미확인 참여자·변경 요청 단언이 billing 기록에서 오는 점을 적는다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-design/logical-components.md > 앞부분 안내문, 경계 규칙; nfr-requirements/tech-stack-decisions.md 경계 규칙 | 선언된 다른 단위 변경 목록(BR60.1)에 U7을 실제로 연결하는 파일이 빠져 있다: `src/server/main.ts`(서버 `createU7` 등록), `eslint.config.js`(`src/server/u7-demo/**` 제한 블록과 앞 단위 블록의 `u7Whole` 추가), `vitest.config.ts`(include), `src/shared/contracts`(`/demo/featured` 응답 타입, 쓰는 경우), 위의 `shell-context.tsx`. "다른 단위는 U7을 import하지 않는다"는 ESLint 규칙도 `main.ts` 합성 지점을 예외로 해야 한다. | 위 파일을 "더하기만" 변경 목록에 명시하고, ESLint의 `u7Whole`이 `main.ts`를 허용하는 방식을 한 줄 적는다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-design/performance-design.md > NFR1.60, logical-components.md > 경계 규칙 | 강조 설계가 "`MutationObserver`(body, childList·subtree) 최대 3초"이고 "속성 바꾸기 없이 `outline`만 inline style"이라고 하는데, inline style 설정은 속성 변경이다. 옵저버가 `attributes`를 보지 않으므로 루프는 없지만 문구가 모순된다. 또 `scrollIntoView`는 jsdom에 없어 화면 시험에서 막힌다. 콜백이 3초 동안 모든 DOM 변경마다 선택자를 다시 찾으므로 호출을 `requestAnimationFrame` 한 번에 묶는다는 설명도 없다. | 문구를 "다른 단위 DOM의 속성은 `outline`만 잠깐 바꾸고 원래 값으로 복원"으로 고치고, 옵저버는 `attributes`를 관찰하지 않는다고 적는다. `scrollIntoView?.()` 가드와 콜백 합치기(프레임당 최대 한 번 조회)를 설계에 더한다. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-design/performance-design.md > NFR6.58 | 깨진 설정 파일을 "읽지 못한 기록 1(U2 방식 ReadIssue 대신 로그 + meta)"로 알린다고 하지만 `Meta`에 이를 실을 필드가 없다(위 1번 Finding과 같은 원인). 실제로는 로그와 `basis`만 가능하다. | `meta`를 빼고 "로그 + `basis: auto` 응답"으로 고치거나, 필드를 쓴다면 어느 계약 변경인지 밝힌다. | Resolved (reviewer) |
| R-10 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-design/performance-design.md > NFR6.61 (마지막 문장), NFR1.62 | U1 `tests/u1-walking-skeleton/web/helpers/fake-api.ts`의 기본 `dataMode`는 `'demo'`이고, 알 수 없는 경로는 `throw new Error('fake api: unexpected path ...')`를 던진다. 샘플 모드에서 `SampleNotice`가 `/demo/featured`를 요청하므로 `loadRegistrations()`로 그리는 U1~U6 웹 시험 대부분이 U7 등록 직후 이 요청을 하고 실패하거나, `calls` 목록 단언이 깨진다. NFR6.61은 fake-api가 "실제 모드에선 부르지 않음"만 확인한다고 적어 기본이 샘플 모드인 현실과 맞지 않는다. 또 이 요청 실패를 `reportError`로 올리면 오류 알림이 생기는지 설계에 없다. | NFR6.61에 (a) fake-api가 `/demo/featured`에 `selfIncluded: false`로 답하는 분기를 더한다(U1 파일, 더하기만), (b) `calls`를 정확히 비교하는 시험을 고칠 목록에 넣는다, (c) 안내 줄 요청 실패는 `reportError`를 거치지 않고 조용히 숨김으로 처리한다고 쓴다. | New |
| R-11 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-design/logical-components.md > 상단 막대·시연 패널 행 | `topBar`와 `splitPanel`은 라우트마다 다시 마운트되는 `ShellLayout` 안에서 그려진다. `SampleNotice`가 `/demo/featured` 결과와 "`dataVersion`마다 한 번"의 기준 값을 어디에 두는지 적혀 있지 않아, 컴포넌트 안 상태면 화면 이동마다 요청이 반복된다. `GuidePanel`도 다시 마운트될 때 "열린 순간" 판단을 내부 이전 값으로 하면 포커스가 매번 이동한다. | 대표 대상 응답과 이전 열림 값을 `GuideProvider`에 두고 컴포넌트는 읽기만 한다고 한 줄 적는다. | New |
| R-12 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u7-demo/nfr-design/traceability.json > coverage NFR1.62 | target이 "닫힌 패널 요청 0, 상단 막대 요청 없음"으로 남아 있어, 설계 본문(샘플 모드에서 `/demo/featured` 한 번)과 어긋난다. | target 문구를 본문과 같게 고친다. | New |

> R-01 Reviewer note: `Meta`에 없는 `statusMeta.sources` 대신 `/demo/featured`의 `selfIncluded`(서버 판단)와 slot context `sourceIds`(`ProjectDetailPage`가 이미 가진 `project.sources`, 더하기만)로 바뀌었다. NFR1.62은 "닫힌 패널에서 `/demo/featured` 한 번, 실제 모드 0"으로 완화되었고 nfr-requirements의 NFR1.62 행도 같은 문장이다. 두 문서가 일치한다.

> R-02 Reviewer note: 패널 상태는 `ShellProvider`, 장면 상태는 `UnitRegistration.provider`로 `App.tsx`의 `ShellProvider` 안에서 `RouteOutlet`을 감싸 라우트 전환에도 유지된다. 제목 포커스는 닫힘에서 열림으로 바뀐 순간에만이다. `shell-context.tsx`·`App.tsx`·`registry.ts`가 변경 목록에 들어 있다. 현재 `App.tsx`에 이 구조를 더할 자리가 있다.

> R-03 Reviewer note: 열릴 때만 `splitPanel`을 넘겨 기본 토글이 생기지 않는다. NFR6.61이 `app-shell.test.tsx`의 `toEqual` 등록 목록 기대값 등 고칠 시험을 적었다. (c)의 fake-api 범위는 아래 새 Finding으로 이어진다.

> R-04 Reviewer note: `statusMeta.dataMode`의 이전 값(null 제외) 대비 변경 하나만 조건이다.

> R-05 Reviewer note: Esc는 패널 루트 `onKeyDown`, `defaultPrevented`·`aria-expanded` 가드, 열린 Select 시험이 들어갔다.

> R-06 Reviewer note: 임시 루트의 self 소스와 `APP_ROOT`의 샘플 소스를 합치는 방식, 작성자 조회 불가, 단언 위치가 명시되었다.

> R-07 Reviewer note: `main.ts`, `eslint.config.js`, `vitest.config.ts`, `contracts/demo.ts`, U1 `demo-data.test.ts`, `app-shell.test.tsx`가 목록에 있고 `main.ts`는 `u7Whole` 대상이 아니라고 적었다.

> R-08 Reviewer note: `attributes` 미관찰, `outline`만 복원, rAF 묶음, `scrollIntoView?.()` 가드가 반영되었다.

> R-09 Reviewer note: `meta` 언급이 사라지고 "로그 + `basis: auto`"로 고쳐졌다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `aidlc engine review-brief context --stage nfr-design --unit u7-demo` | R-01~R-09 열림, 결정된 항목 없음 | 위 Prior findings 표에서 모두 다뤘다. |
| 코드 대조(`App.tsx`, `registry.ts`, `shell-context.tsx`, `ShellLayout.tsx`, `ProjectDetailPage.tsx`, `hierarchy.ts`, `fake-api.ts`) | `provider`·`splitPanel`·`sourceIds`는 아직 코드에 없고 더하기로 가능한 구조. `ProjectSource.sourceId` 존재. fake-api는 기본 demo, 미지 경로에서 throw | 설계가 코드와 맞는다. 새 Major는 fake-api 기본 모드 때문이다. |

### Summary

신호 출처, 상태 유지 위치, 단위 간 시험 영향이 코드 근거로 해소되어 구현 가능한 수준이다. 구현 전에 fake-api의 `/demo/featured` 처리와 안내 줄 요청 실패 처리를 NFR6.61에 더하기를 권한다.

**Verdict:** READY

### Assumptions & Open Questions

None.
