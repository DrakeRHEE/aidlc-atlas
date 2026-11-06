## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-05
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-design/security-design.md > 7. 경계와 호환 (NFR11.11) 및 traceability.json NFR11.11 | NFR11.11 확인 수단으로 "ESLint 단위 경계 그대로"를 든다. 하지만 `eslint.config.js`의 웹 제한 목록(`WEB_RESTRICTED_PATTERNS`)에는 `src/web/u4-decisions-time/**`가 `src/web/u5-cost`, `u8-reports-analytics`, U9 화면 파일을 가져오는 것을 막는 규칙이 없다. 있는 규칙은 서버 내부 파일, U7 전체, U8 전체 차단이다. 비용 자리 연결과 나중의 추적 자리 연결은 U4 화면 코드를 계속 건드리는 일이므로, 이 상태에서 `IntentDetailPage`나 `SummaryTab`이 `../u5-cost/...`를 직접 가져와도 `npm run verify`는 통과한다. NFR11.11의 검증이 비어 있다. | `eslint.config.js`에 `src/web/u4-decisions-time/**`용 규칙(U5·U8·U9 화면 폴더 가져오기 금지)을 더한다고 설계에 쓰고, 위반하는 가져오기를 넣어 린트가 실패하는 시험 또는 확인 단계를 정한다. 아니면 NFR11.11 확인 방법을 실제로 있는 수단으로 고친다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-design/security-design.md > 1. 주소 입력 (`replaceLocation`) | 같은 문단이 서로 어긋난다. "href가 `/`로 시작하지 않으면 무시"라는 규칙은 `//evil.example`을 통과시킨다(그것도 `/`로 시작한다). 그런데 시험 벡터는 "`//evil` 같은 href는 무시"를 요구한다. 또 "지난 `navigate`와 같은 조건"이라 썼지만 실제 `src/web/app-shell/router.ts`의 `navigate`에는 출처나 접두 검사가 없다(같은 href면 건너뛰는 검사뿐). 그대로 구현하면 시험 벡터가 실패하고, 막지 못한 값은 `history.replaceState`가 교차 출처 오류(SecurityError)를 던져 탭 바꾸기 클릭 처리가 깨진다. | 허용 조건을 하나로 확정한다. 예: `/`로 시작하고 두 번째 글자가 `/`나 ``가 아니며, 파싱한 출처가 현재 출처와 같을 것. 지난 `navigate`에 검사가 있다는 문장은 지우거나, `navigate`에도 같은 검사를 더하는 변경으로 적는다. 시험 벡터에 `//evil`, `/evil`, 절대 URL을 둔다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-design/performance-design.md > 1. 그래프 계산 / logical-components.md > 1. 그래프 행 | 범위를 어디서 적용하는지가 문서마다 다르다. 기능 설계 BR86.2는 "`layoutGraph`에 range 입력을 더한다"이다. 성능 설계는 "전체 배치를 한 번 `useMemo`로 들고, 범위 적용은 이분 탐색으로 자르는 별도 단계(O(log N + k))"라고 한다. 지금 `layoutGraph`는 한 덩어리라 호출마다 사건 배열을 복사해 정렬하고(`[...input.events].sort`), 구간 선 전체(`input.segments`)를 훑고, 연결선을 만들며, 시험(`graph-perf.test.ts`)이 무엇을 호출하는지도 적히지 않았다. 구간 선(S개)이 범위 비용 표에 없고, 연결선은 "양 끝 표시"로 이어 그리려면 점에서 묶음 표시로 가는 대응표가 필요한데 설계가 이를 말하지 않는다. 2,000점이면 단순 구현도 30ms를 넘기기 어렵지 않아 위험은 작지만, 구현자가 추측해야 한다. | 전체 배치 결과(`FullLayout`)와 범위 적용 함수(예: `applyRange(full, range)`)의 이름·입력·출력을 적고, `graph-perf.test.ts`가 재는 호출을 지정한다. 구간 선 자르기와 점-표시 대응표를 비용 표에 한 줄씩 더한다. BR86.2의 "layoutGraph에 range 입력" 문장은 이에 맞춘다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-design/performance-design.md > 2. 그래프 다시 그리기 (NFR1.12 시험) | 100ms 측정 절차에 빈틈이 있다. (1) 시작 시각을 누가 재는지 적히지 않았다. 노드 쪽에서 `locator.click()` 전에 재면 Playwright의 대기·전송 시간이 들어가 100ms를 넘긴다. 페이지 안 click 캡처 단계 수신기나 `page.evaluate` 안의 `element.click()`이어야 한다. (2) MutationObserver는 "표시:" 글자 하나만 걸러야 한다. 확대 뒤 LiveRegion 문장·`aria-*` 갱신도 변화로 잡힌다. (3) 5회 반복마다 처음 범위로 돌아가는 절차가 없다. 최소 범위에서는 [확대]가 꺼져서(BR86.2) 같은 클릭을 되풀이할 수 없다. (4) 큰 인텐트 기록 생성기가 사람 8명·결정 2,000개·단계 15개를 감사 기록의 어느 필드로 만드는지, 노드 성능 시험의 사건 목록과 같은 생성기에서 나오는지 정해져 있지 않다. | 시작 시각은 페이지 안 click 캡처 수신기로 잰다고 적고, 관찰 대상은 "표시:" 범위 글자 노드의 글자가 바뀐 변화만 센다고 쓴다. 반복 사이에 [확대 해제]로 돌아가는 단계를 넣는다. `big-intent.ts`가 감사 기록 텍스트와 노드 시험용 `DecisionEvent` 목록을 같은 시드로 함께 만든다고 정한다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-design/logical-components.md > 2. 시험 설정 | 기존 `tests/u10-visual-kit/server/vitest-config.test.ts`에는 "applies all five targets at 95% to a full run"(`toHaveLength(5)`)가 있다. `PATH_TARGETS`에 세 줄을 더하면 이 단언이 8로 바뀌어야 한다. 설계는 "줄 더함"만 말한다. 팀 규칙은 기대값을 바꿀 때 이유를 코드 요약에 남기고 단언 수는 줄이지 않는 것이다. 또 소유자를 `u4-decisions-time` 포함으로 정하면, U4 범위 실행(`vitest run tests/u4-decisions-time --coverage`)에 세 새 파일의 95%가 걸린다. U4 시험은 이 파일들을 채우지 않는다. 같은 이유로 U11 범위 실행에는 소유자 목록에 이미 u11이 든 `src/shared/time-rules/**` 95%도 걸리는데, U11 시험이 그 폴더를 얼마나 채우는지 적히지 않았다. 실제로 돌려 보지는 못했다(U11 시험 폴더가 아직 없다). | 바뀌는 기존 단언(전체 실행 개수 5→8)을 7절식 목록에 올리고 이유를 적는다. 소유자는 `u11-intent-detail`만으로 하거나, U4 범위 실행에서 이 세 파일을 빼는 이유를 적는다. NFR9.11의 "U11 범위 실행" 확인이 `time-rules` 95%를 어떻게 넘는지 쓰거나, 확인 수단을 전체 `npm run verify` 한 번으로 못 박는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-design/security-design.md > 6. 접근성 장치 (키보드 시나리오) | NFR3.12는 탭 넷 바꾸기, 단위 줄 펼침, 이동 버튼, 묶음 Enter 확대, 점 상세 닫기까지 요구한다. 시나리오는 timeline과 decisions 두 탭만 오가고, 단위 줄 펼침 버튼과 묶음 확대는 없다. summary·outputs 탭 이동도 없다. traceability는 NFR3.12를 OK로 표시한다. | 시나리오에 summary·outputs 탭 이동, 펼침 버튼 Enter, 이동 버튼, 묶음 Enter 확대를 더한다. 또는 어느 부분을 화면 시험이 맡는지 적는다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-design/security-design.md > 1. 주소 입력 (`parseDetailQuery`) | `parseDetailQuery(params)`는 "trace(자리 있을 때)"를 판정해야 하지만 입력이 `params` 하나뿐이라 자리 유무를 알 수 없다. NFR3.11이 U11에서 `?tab=trace`가 기본값으로 떨어지는지 확인하라 했는데, 시험 목록(모르는 tab, 모르는 focus, `<script>` 글자)에 이 경우가 없다. | 시그니처에 `hasTraceSlot`을 더하고, `?tab=trace` 시험 벡터(자리 없음 → BR84.1 기본값)를 시험 목록에 올린다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u11-intent-detail/nfr-design/logical-components.md > 1. 조각과 장치, frontend-components.md 6절과의 정합 | 새 파일 `detail-query.ts`, `DetailTabs.tsx`, `SummaryTab.tsx`, `GanttTimeline.tsx`, `GraphToolbar.tsx`, `GraphMinimap.tsx`가 논리 구성에는 있고 기능 설계의 "바뀌는 파일" 표에는 없다(표는 기존 파일 위주). 새 파일이 `register.ts`의 자리 등록과 어떻게 이어지는지도 한 줄이 없다. 구현을 막지는 않는다. | 다음 단계의 코드 계획에서 새 파일 목록을 한 곳에서 확정한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| traceability.json 대조 (nfr-requirements 24개 ID 대 nfr-design 24개 coverage) | PASS | 빠진 NFR ID 없음 |
| `playwright.config.ts` testDir 확인 | PASS | `tests/e2e` 전체를 읽으므로 새 spec 폴더가 자동으로 잡힌다 |
| `vitest.config.ts` PATH_TARGETS 형태 확인 | PASS, 단 Minor 1건 | 소유자 목록 형태는 설계와 맞는다. 전체 실행 개수 단언은 5에서 8로 바뀌어야 한다 |
| `eslint.config.js` 웹 경계 규칙 확인 | FAIL | U4 화면의 U5·U8·U9 화면 가져오기를 막는 규칙이 없다(Major 1건) |
| `router.ts` 확인 | FAIL | `navigate`에는 출처 검사가 없다(Major 1건) |

### Summary

설계는 NFR ID를 모두 덮고 실제 코드(레이아웃 O(N²) 연결선, 시험 설정, Playwright)와 대체로 맞는다. 다만 NFR11.11을 지킬 ESLint 규칙이 코드에 없고, `replaceLocation`의 허용 조건이 시험 벡터와 어긋나므로 Major 둘(허용 범위 이내)을 코드 생성 전에 고쳐야 한다.

READY
