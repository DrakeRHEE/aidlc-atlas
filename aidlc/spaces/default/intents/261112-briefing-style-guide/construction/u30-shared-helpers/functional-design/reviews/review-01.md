## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-12T12:53:54Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u30-shared-helpers/functional-design/functional-spec.md > 1절 세 번째 항목, 2절, 3절, Assumptions & Open Questions 둘째 항목 (contract-summary.md C58과의 관계) | 이 설계는 C58의 두 시그니처를 사실상 다시 쓴다. `withStableSnapshot`은 `(store, gather, compute, options)`에서 `(attempt, { exhausted, maxAttempts })`로 바뀌고, 다 떨어졌을 때 항상 409라던 C58 규칙은 자리마다 다른 오류로 바뀐다. `useResource`는 `{ state: idle\|loading\|ready\|error, data, error }`와 `onError: inline\|notify`에서 `{ value, failed, reload }`와 `share`·`failureLog` 옵션으로 바뀐다. C58이 FD에 맡긴 것은 "정확한 타입 이름과 인자 순서"뿐인데 의미가 달라졌다. 그런데 설계에는 contract-summary.md의 C58 본문을 고치는 일이 없다. C58의 소비자로 적힌 U32·U33·U43 서버와 U32~U36·U43 화면은 옛 시그니처를 읽고 설계·구현하게 된다. 또 `useResource`의 `value null`과 `failed false`는 "요청 안 함(key null)"과 "불러오는 중"을 구분하지 못한다. C58의 `idle`/`loading`은 이 구분을 담고 있었다. | 이 단위의 완료 조건에 contract-summary.md C58 본문 수정(또는 수정 기록)을 넣는다. 고친 시그니처, 자리별 `exhausted` 오류, `value`/`failed`/`reload` 모양, `share`·`failureLog` 옵션을 적는다. 새 화면(U33 이후)에 idle과 loading 구분이 필요한지 정하고, 필요하면 `ResourceState`에 `idle`/`loading`을 더하거나 필요 없다고 기록한다. | New |
| R-02 | Minor | functional-spec.md > 1절 첫 항목, 2절 표; rules.md > BR301.2, BR301.3, BR304.1 의 "20곳(10개 파일)" | 실제 코드는 9개 파일의 19곳이다. u3 3, u4 1, u5 1, u6 3, u7 1, u8 보고 2, u8 히어로 5, u9 2, u10 1을 더하면 19이고, `MAX_ATTEMPTS` 상수도 9개다. 2절 표 자체도 9개 파일만 적는다. 요구사항의 "약 9벌"이 파일 수로는 맞았는데 설계가 이를 "10개 파일의 20곳"으로 잘못 바로잡았다. BR301.1의 위반 판정("헬퍼 밖에 MAX_ATTEMPTS 루프가 남으면")이나 코드 요약의 개수 점검을 20에 맞추면 영원히 어긋난다. | "9개 파일 19곳, MAX_ATTEMPTS 상수 9개"로 고치고, BR304.1의 "서버 10개 파일"도 9개로 맞춘다. 완료 확인은 "서버 `src` 안에 MAX_ATTEMPTS 루프 0건"으로 적는다. | New |
| R-03 | Minor | functional-spec.md > 1절 네 번째 항목, 4절; stories.md > AC8.1.1; requirements.md > FR8.1 | AC8.1.1과 FR8.1은 두 쌍의 쌍둥이 파일 모두 `useResource`를 쓴다고 쓴다. 설계는 `LazyCostCharts`↔`ReportChartsSlot` 쌍을 `useResource`가 아닌 `LazyPlace`로 모은다. 지연 청크 자리라 합리적이고 "쌍둥이 제거" 목적은 달성되지만, 문서 그대로는 AC8.1.1의 문구를 만족하지 않는다. 이 이탈은 Assumptions & Open Questions에 없고 1절에만 있어 승인 때 놓치기 쉽다. 또 `LazyPlace` 파일이 어느 폴더에 놓이는지도 적혀 있지 않다. 지금 U5·U8이 둘 다 `app-shell`을 가져오는 것은 확인했으나 위치는 설계에 없다. | AC8.1.1의 이탈을 Assumptions & Open Questions에 `[assumption]`으로 올려 요청자가 승인하게 하고, 승인 기록이나 AC 문구 보정을 남긴다. `LazyPlace`의 폴더(예: `src/web/app-shell/`)를 3절의 훅처럼 못박는다. | New |
| R-04 | Minor | functional-spec.md > 3절 흐름 표, rules.md > BR302.2 | U4·U6 `use-load`는 지금 `ApiAbortedError`를 따로 거르지 않아 실패(`failed: true`)로 취급한다. 차트 훅만 `ApiAbortedError`와 `signal.aborted`를 실패에서 뺀다. `useResource`가 이를 모든 자리에 공통으로 적용하면 U4·U6에서는 중지 오류가 "불러오지 못함"이 아니라 영원한 "불러오는 중"이 된다. 또 `useResource`로 바꾼 U6(중지 없는 요청)에 AbortController가 새로 생기고, U4 나눠 받기 키가 `key#dataVersion`에서 `key#dataVersion#0`으로 바뀐다. 모두 눈에 띄지 않을 가능성이 높지만 FR8.3의 "동작 불변"에 해당한다. | 이 차이를 3절에 적고 "U4·U6에서 `ApiAbortedError`는 지금도 안 나오므로(또는 나와도 같은 처리) 동작이 같다"는 근거를 코드 생성이 확인하도록 한다. 근거가 없으면 `ApiAbortedError`를 실패에서 빼는 일을 `share: false` 자리에만 적용한다. 지금 `export`되는 `sharedRequest`를 시험이 직접 쓰는지 확인하고, 있으면 유지 여부를 정한다. | New |
| R-05 | Minor | functional-spec.md > 2절 "옮기기 규칙", rules.md > BR301.2; src/server/u7-demo/index.ts의 `featured()` | BR301.2는 "몸통은 그대로, `continue`는 RETRY"만 적는다. 그런데 u7 `featured()`는 루프 밖의 `started` 시각과 성공 뒤 `logger.debug`(걸린 시간 포함)를 루프 안에서 한다. u9 `view`/`list`는 `isAbortError`일 때 `continue`하고 그 밖의 오류는 다시 던진다. 시도 몸통과 루프 밖 부수 효과의 경계가 자리마다 다른데 규칙에 없다. 또 헬퍼가 `await attempt()`를 한 번 더 거치므로 마이크로태스크 한 칸이 끼어든다. 일관성 구간("여기서부터 return까지 await 없음") 안은 영향이 없지만, 시도 횟수나 순서를 정확한 틱으로 재현하는 기존 시험이 있다면 흔들릴 수 있다. | BR301.2에 "루프 밖에 있던 부수 효과(u7 로그와 `started`)는 헬퍼 호출 앞뒤로 옮긴다"를 한 줄 더한다. 코드 계획에서 이 경계가 자리마다 다른 곳(u7, u9, u6 `view`의 `viewFor` null)을 표로 점검한다고 적는다. | New |
| R-06 | Minor | functional-spec.md 전체 (진입 묶음 영향 없음) | `useResource`와 `LazyPlace`가 `app-shell`에 놓이면 진입 묶음에 들어간다. 두 훅 쌍과 두 지연 자리가 하나로 합쳐지므로 순감소일 가능성이 높다. 그러나 team.md의 "진입 묶음 몫은 CI 숫자로 정한다" 규칙상 CI 기준 여유가 약 778B밖에 없는데, 설계는 묶음 영향을 한 줄도 적지 않는다. `useResource`는 `share` 표와 `failureLog`·`reload`를 한 훅에 모아 지금 가장 큰 훅보다 커진다. | 코드 요약에 이전 전·후 진입 묶음 크기(로컬 숫자에 약 600B 보정)를 적는다고 BR304에 한 줄 더한다. 순증이면 `LazyPlace`/`useResource`의 일부를 지연 청크로 나누는 대안을 정한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| sensor-traceability (functional-design, traceability.json) | PASS: gaps 0, orphans 0, invalid_entries 0, invalid_targets 0, findings_count 0 | US8.1·AC8.1.1~AC8.1.5와 FR8.1~FR8.3이 규칙에 빠짐없이 이어진다. 구조적 문제 없음. 위 Minor 중 AC8.1.1 이탈은 추적표가 아니라 내용의 문제다. |

### Summary

설계의 큰 방향(재시도 루프만 헬퍼로 옮기고 시도 몸통은 자리에 남기는 것, 중복된 화면 훅·지연 자리를 하나로 모으는 것)은 현재 코드와 맞고 구현할 수 있다. 가장 무거운 걱정은 C58 시그니처를 사실상 다시 썼는데 계약 문서의 수정이 설계에 없다는 점이고, 이대로면 U32 이후 단위가 옛 시그니처를 따른다. 재시도 루프 개수(19곳, 9개 파일)와 AC8.1.1 이탈 표기는 승인 전에 고치는 편이 좋다. Major 1건이라 READY(참고용)로 둔다.
