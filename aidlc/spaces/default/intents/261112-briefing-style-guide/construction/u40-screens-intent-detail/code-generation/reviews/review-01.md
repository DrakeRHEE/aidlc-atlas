## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-16
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/app-shell/visual/visual-kit.css > `.atlas-metric__lines` 와 `.atlas-inline-action:focus-visible` (사용처: src/web/u9-traceability/TraceSummaryLine.tsx, src/web/u10-value-insights/boundary.tsx `FailedInPlace compact`) | 보조 줄(`.atlas-metric__lines`)은 `overflow: hidden`이고 줄 수 제한으로 잘린다. 칸 안의 [다시 시도] 단추(`.atlas-inline-action`)는 이 안에 들어가고, 포커스 윤곽은 `outline: 2px` + `outline-offset: 2px`로 글자 상자 밖 4px까지 그려진다. 단추가 보조 줄 첫 줄이나 마지막 줄에 있으면 윤곽의 위·아래·왼쪽 변이 잘려 키보드 사용자에게 포커스 표시가 일부 사라질 수 있다. 시험은 axe와 포커스 이동만 보고 윤곽이 보이는지는 보지 않는다. | 실패 상태 칸의 [다시 시도]에는 `outline-offset: 0`이나 안쪽 윤곽(음수 offset, 또는 `box-shadow: inset`)을 쓰거나, 보조 줄 안에서 윤곽이 잘리지 않는지 e2e로 한 번 확인한다. | New |
| R-02 | Minor | tests/u4-decisions-time/web/outputs.test.tsx (`findByTestId('u4-markdown', {}, { timeout: 4000 })`), code-summary.md 편차 14 | 지연 `markdown` 청크 기다림 하나에 기본 1초 대신 4초를 명시했다. 이 시험은 성능 시간 한도를 검사하는 시험이 아니라 청크가 도착하기를 기다리는 기능 시험이다. 단언은 그대로이고 U46 `kitIn` 선례도 있어 팀 규칙이 막는 "시간 한도 올리기"로 보지 않는다. 다만 이 단위가 산출물 쪽 코드를 바꾸지 않았는데도 부하 때문에 흔들렸고, 같은 방식의 `timeout: 4000`이 `detail.test.tsx`, `gantt.test.tsx` 등 다른 기존 시험에도 여럿 들어갔다. 코드 요약 편차 14는 `outputs.test.tsx` 하나만 적는다. | 코드 요약 6절이나 편차에 4초 명시가 들어간 기존 시험 목록을 함께 적는다. 푸시 뒤 CI에서 같은 파일이 다시 흔들리면 기다림을 더 늘리지 말고 시험 나누기나 청크 미리 데우기로 고친다. | New |
| R-03 | Minor | src/web/u4-decisions-time/format.ts > `hoursParts` | 값이 `/^d+(.d+)?h$/`와 맞지 않을 때("0.1h 미만", 영어 "<0.1h")의 갈래는 숫자 칸에 글자 전체를 단위 없이 넣는 길이다. U40 새 시험과 고친 기존 시험 어디에도 이 갈래를 치는 단언이 없다(`grep` 결과 U40 시험에는 `미만`·`<0.1h`·`hoursParts` 없음). 이 숫자는 24px 굵은 글자로 `white-space: nowrap`이라, 159px 폭 칸에서 영어 문구가 넘치지 않는지도 확인된 바 없다. | `hoursParts`에 0.04시간 입력의 시험을 ko·en으로 더하고, 가능하면 900px 폭 e2e의 칸 자르기 재기에 이 값을 한 번 넣는다. | New |
| R-04 | Minor | src/web/app-shell/visual/MetricCard.tsx > `isShown`, `ValueLine` (display 갈래의 `valueAside`) | 코드 주석은 "속성이 없으면 DOM이 예전 그대로"라고 쓰지만, 예전 `hasAside`는 빈 글자 `''`도 "있음"으로 보았고 새 `isShown`은 `''`를 없음으로 본다. 빈 글자 `valueAside`를 넘기는 곳이 현재 없다면 화면 차이는 없다. 그래도 다른 화면 DOM이 바뀌지 않는다는 약속과 한 줄 어긋난다. | `valueAside`는 예전 판정(`!== undefined && !== null && !== false`)을 그대로 두거나, 빈 글자를 넘기는 곳이 없음을 `grep`으로 확인해 주석을 고친다. | New |
| R-05 | Minor | src/web/u1-walking-skeleton/PhaseStrip.tsx > 빈 상태 판정 `Object.keys(phaseProgress).length === 0` | 기록된 페이즈가 모두 다섯 밖 이름인 경우(`dropped > 0`, 항목 0개)에는 빈 맵이 아니므로 다섯 칸이 모두 Skipped로 그려진다. 모르는 이름만 있는 기록이 "모두 건너뜀"으로 읽힐 수 있다. 실제 데이터와 데모의 상태 파일 15개에는 다섯 밖 이름이 없어 지금은 일어나지 않는다. | 다섯 밖 이름만 있을 때 대시(—)를 보이는 편이 맞는지 BR401.3과 대조해 정하고, 어느 쪽이든 시험 하나로 못박는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run tests/u40-screens-intent-detail` | PASS: 9 files, 61 tests | 새 시험 61개가 모두 통과한다. 읽어 본 `gantt.test.tsx`는 헤더 유지, 실패 시 콘솔 줄(장소 이름과 오류 이름만), 다시 시도 뒤에만 제목 포커스, 첫 그리기에는 포커스 없음, 범례 순서와 색, 캐럿 아이콘 바뀜, `hidden` 상태에서 접힘 유지 같은 실제 값을 단언한다. 항상 통과하는 모양은 아니다. |
| `npx tsc --noEmit -p .` | PASS (출력 없음) | 타입 오류 없음. |
| `npx eslint src/web tests/u40-screens-intent-detail` | PASS (출력 없음) | 경계 규칙 위반 없음. U1은 app-shell만, U4는 U9·U10·U6·U5를 가져오지 않는다는 점을 읽은 소스로도 확인했다(`PhaseStrip.tsx`는 app-shell만 가져옴, `SummaryTab.tsx`는 `u3-hierarchy-people/slots.tsx`로만 자리를 채움). |
| 전체 `npm run verify` | 직접 돌리지 않음 | 개발자 보고(3,060개 통과, 줄 97.17%, e2e 219개, check-bundle 진입 703,536B / 709,610B)는 코드 요약 3·11절 기록이다. 이 리뷰는 위 세 명령만 직접 확인했다. 오래 걸리는 전체 실행과 e2e는 읽기 전용 점검 범위에서 돌리지 않았다. |

### Summary

설계 충실도는 높다. 간트 머리·몸통 나누기(포커스는 다시 시도 뒤에만, `aria-labelledby`·`aria-controls` 대상이 머리에 항상 있음, 표 보기에서 차트는 `hidden`으로 마운트 유지), CSS 나누기(툴팁과 피드 규칙은 진입 CSS에 남고 피드 단추는 포커스 윤곽 유지), 칸 등록 수 기준의 KPI 줄과 고정 두 줄 보조 영역, 지렛대 칸과 규모 줄의 C40 요청 공유, 페이즈 띠(고정 id만 쓰고 페이즈마다 읽기 글자 하나), 눈금 셋은 모두 소스와 시험에서 확인되었다. 기존 시험은 기대값만 바뀌고 단언 수는 줄지 않았다(코드 요약 6절). 남은 지적은 모두 Minor이며 차단 사유가 아니다.
