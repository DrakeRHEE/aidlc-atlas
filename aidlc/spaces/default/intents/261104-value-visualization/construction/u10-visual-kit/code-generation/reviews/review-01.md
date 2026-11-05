## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-05
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | aidlc/spaces/default/intents/261104-value-visualization/construction/u10-visual-kit/functional-design/rules.md > BR80.1 versus src/web/app-shell/visual/colors.ts (kind.autonomous) | 코드와 시험은 `colorChartsStatusNeutral`을 status·neutral·kind(autonomous만) 세 범위가 함께 쓰게 허용한다(functional-spec 1.6을 따름). BR80.1 문장은 status·neutral만 적어서, 설계 문서끼리 어긋난 채 코드가 한쪽을 따른다. 코드 요약 6개 차이점에 이미 밝혀 둔 내용이다. | BR80.1의 허용 공유 문장에 kind.autonomous를 더해 규칙과 1.6 표를 맞춘다. 코드 변경은 필요 없다. | New |
| R-02 | Minor | src/web/app-shell/visual/HeroMetricCard.tsx > 선택 prop `status` ('ready', 'loading', 'error', 'no-cost') | C25 props에 없던 선택 prop이 늘었다. 기본값 'ready'라 기존 호출에는 영향이 없지만, 계약 요약(contract-summary.md 556행은 interaction-spec의 props를 가리킴)과 interaction-spec에는 아직 반영되지 않아, 이 부품을 쓸 U12 쪽 개발자가 계약만 보면 이 prop을 모른다. | interaction-spec의 HeroMetricCard props에 `status`와 네 값의 뜻을 추가 기록한다(주인은 U10). | New |
| R-03 | Minor | scripts/check-bundle.mjs > checkEntryLimit / entryGzipBytes | 진입 항목을 `index.html`로 가정한다. 매니페스트에 그 키가 없고 다른 진입이 있으면 `starts[0]`을 쓰지만, 매니페스트에서 도달한 파일이 0개여도 0바이트로 한도를 통과한다. 지금 실제 빌드에서는 678,890 + 1,665 바이트가 나와 문제 없고, 한도 논리(기준 678,890 + 30,720)도 맞다. 다만 빌드 구성이 바뀌어 진입 CSS·JS를 못 찾으면 조용히 통과할 수 있다. | 합산 파일 수나 바이트가 0이면 오류로 처리하는 검사를 하나 더하고 시험 한 건을 추가한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| npx vitest run tests/u10-visual-kit | PASS: 14 파일, 83개 통과 | 코드 요약의 수치와 같다. 색 도우미는 없는 토큰·이름 중복·var 순환·hex 아님을 모두 TokenError로 던지는 시험이 있고(건너뛰지 않음), 검사한 토큰 수를 `ALL_THEME_VALUES.length - 5`로 고정해 거짓 통과를 막는다. |
| npx eslint (visual, time-rules, scripts, vitest.config.ts, tests/u10-visual-kit, tests/e2e) | PASS: 출력 없음 | visual 블록은 기존 web 블록의 paths와 patterns를 같은 상수로 되풀이하고 router, registry, ShellLayout, api, 다른 단위, fetch 계열을 더 막는다. 뒤따르는 web 블록(u8, markdown)은 visual 경로와 겹치지 않는다. |
| 직접 대조 | humanWaitIntervals는 BR81.1과 일치 | 건너뛴 실행 제외, 승인 대기 합집합, 답 앞 질문 없으면 대기 없음, 한 질문에 답 여럿이면 첫 답만, 실행 범위로 자르고 합침. 사람 답 거르기는 eventsByRun이 이미 한다. |
| 직접 대조 | calendar.ts 서머타임 처리 이상 없음 | 이진 탐색 범위(자정 기준 -30h, +14h)가 UTC -12h~+14h를 덮는다. 자정이 건너뛰어지면 그날 첫 유효 시각이 나오고, endInstant-1 기준으로 마지막 주를 잡으며, 칸 계산은 h23의 24시를 0으로 접는다. |
| 직접 대조 | e2e 단언 수 유지, 한도와 의존성 | 8개 spec 모두 같은 화면·테마·횟수로 `axeViolations`(등급 거르기 없음)를 쓴다(u1 3, u2 4). u1에 시험 1개를 추가했을 뿐 줄인 것이 없다. `vitest.config.ts`의 95%·80% 기준은 그대로이며 단위 한정 실행에서만 소유자 목록으로 걸러진다(전체 실행은 모두 적용). `package.json` 변경 없음. |
| 직접 대조 | 보안 | style 속성은 `var(--atlas-...)` 참조와 색 정의 상수만 쓰고, `dangerouslySetInnerHTML`·`innerHTML`은 없다. 색 정의의 단일 출처는 TS 목록이고, CSS와의 일치는 시험이 강제한다(생성이 아니라 시험 강제). |

### Summary

설계(BR80~BR83, C24~C26)와 코드가 맞고 단위 시험과 린트 모두 통과해, 막는 문제는 없다(Critical 0, Major 0). 남은 것은 설계 문서 두 곳을 코드에 맞춰 고치는 일과 번들 검사의 방어적 보강뿐이다.

READY
