## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-20
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/u11-briefing/settings/BriefingControls.tsx:63-66 (`recipientOf`), :115-118 (`planOf` recipientChanged), BriefingSettingsPart.tsx:184 | R-01. 폼 값을 trim하지 않고 `consentFor`와 본문에 그대로 넣는다. 서버 `mergeUpdate`는 받는 곳 값을 trim해 저장하고, `consentFor`는 모양만 검사한 뒤 저장된 값(`after`)과 글자 그대로 비교한다. 예: 모델 칸에 끝 공백이 붙은 `anthropic.xxx `를 붙여 넣고 켠다. 모달에서 동의하면 서버가 `consentFor`가 `after`와 다르다며 409 consent-stale을 돌려준다. 폼은 편집값을 그대로 두므로 모달이 같은 값으로 다시 떠서 막다른 반복이 된다. 서버가 동의 없이 켜 주는 일은 없으므로 안전성 문제는 아니고, 사용성 결함이다. 이 동작은 U36부터 있었을 가능성이 높다. | 폼 값을 `planOf`와 `recipientOf`에서 한 번 trim한다. 모달에 보이는 값도 trim한 값으로 한다. 다음 비교로 `recipientChanged`도 trim한 값을 쓴다. 청크가 한계(4,096B)에 8B 남아 있으니 `.trim()` 세 번이 들어갈 수 있는지 측정한다. 이 수정은 `briefing-controls` 청크(3,610B대)에서 하고 `briefing-settings` 청크는 건드리지 않는다. | Resolved (reviewer) |
| R-02 | Minor | src/web/u11-briefing/settings/BriefingSettingsPart.tsx:268 (`onChoose`의 끄기 분기), :247-248 (`run`의 busy 검사) | R-02. 켜기는 `run`의 `busy` 검사를 거치지만 끄기는 `send({ enabled: false }, null)`로 바로 나가 검사가 없다. 저장 PUT이 진행 중일 때 라디오를 '꺼짐'으로 누르면 두 PUT이 동시에 나간다. 응답이 뒤바뀌어 도착하면 `adopt`가 마지막 응답으로 `view.enabled`를 덮어쓴다. 화면의 스위치 상태가 서버와 달라 보일 수 있다. 쌓이는 동의는 없고 서버가 순서를 정하므로 피해는 표시 오류에 그친다. | 끄기에도 `busy`일 때 무시하는 검사를 넣거나, 저장 중에는 라디오 그룹을 `disabled`로 한다. `briefing-settings` 청크가 8B밖에 남지 않았으므로 `if (busy) return;` 한 줄만 쓰고 측정한다. 못 넣으면 deferred-backlog에 기록한다. | Resolved (reviewer) |
| R-03 | Minor | src/web/u6-governance/slots/GovernanceSlots.tsx:40-42 (`VERSION_INFO`, `VERSION_WARNING`) | R-03. 버전 배지의 '정보'와 '경고' 색을 맞추려고 `trace.in-progress`와 `trace.unknown` 의미를 빌렸다. 색 대비는 U38 대비 시험에 들어 있어서 대비는 괜찮다. 그러나 `data-meaning`이 `trace.unknown`이라고 표시되므로 추적 상태를 뜻하는 의미 표(U28 의미 색 시험의 읽는 기준)와 뜻이 섞인다. 나중에 `trace.*` 의미를 바꾸면 버전 배지 색이 의도 없이 같이 바뀐다. 색만으로 오래됨을 알리지 않고 `u6-slot-version-older` 글이 따로 있어서 접근성은 지켜진다. | 요약에 적힌 대로 임시로 쓰되, 시각 키트에 `info` / `warning` 의미를 더하는 일을 deferred-backlog에 남긴다. 코드 주석에 이미 이유가 있으므로 이번 단위에서 고칠 필요는 없다. | Unresolved |
| R-04 | Minor | src/web/u1-walking-skeleton/IntentList.tsx:111-114 | R-04. `aria-busy`를 렌더 때마다 DOM에서 직접 `setAttribute`로 붙인다(의존 배열 없는 `useEffect`). Cloudscape `Table`이 `<table>`을 다시 만들면(예: 열 크기 변경으로 안쪽 구조가 새로 만들어질 때) 다음 부모 렌더까지 속성이 빠질 수 있다. 사용자 영향은 보조기기 알림 하나라서 작다. 시험은 한 번 렌더 뒤의 값만 확인한다. | 지금은 그대로 두어도 된다. 다음에 이 목록을 손볼 때 `Table`의 `loading` 속성(`loadingText`)이나 컨테이너 `role="region"`의 `aria-busy`로 옮기는 것을 검토한다. | Unresolved |
| R-05 | Minor | tests/e2e/u42-screens-lists-settings/screens-lists-settings.spec.ts > `checkWidths`, 600px 구간 | `expect.poll`은 조건을 계속 다시 재서 한 번이라도 통과하면 멈춘다. 그래서 너비가 잠깐만 맞아도 통과할 수 있다. 다만 `limit + 1`과 `scrollWidth <= innerWidth` 조건과 5초 기본 제한은 그대로이고, 480px 구간의 단언도 바뀌지 않았다. 확인하는 내용이 줄지 않았으므로 막지는 않는다. | 조치 필요 없음. 흔들림이 이어지면 배치가 끝난 신호를 직접 기다리는 쪽(deferred-backlog U42 설정 입력 너비 행)으로 간다. | New |

> R-01 Reviewer note: `BriefingControls.tsx`의 `recipientOf`가 `profileName`과 `region`을 trim한 값으로 모달, `consentFor`, 본문을 채운다. 앱 코드는 이번 재실행에서 바뀌지 않았다.

> R-02 Reviewer note: `BriefingSettingsPart.tsx`의 끄기 분기가 `busy \|\| send({ enabled: false }, null)`로 저장 중에는 무시한다.

> R-03 Reviewer note: 버전 배지는 아직 `trace.in-progress`와 `trace.unknown` 의미를 빌린다. 단위 안에서 고치지 않기로 했고 deferred-backlog에 "시각 키트의 info·warning 뜻" 행으로 기록돼 있다. 막지 않는다.

> R-04 Reviewer note: `IntentList.tsx`는 아직 렌더마다 `aria-busy`를 직접 단다. deferred-backlog에 "인텐트 표 aria-busy 자리" 행으로 기록돼 있다. 막지 않는다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `git diff` (e2e 명세) | 600px 두 조건만 `expect.poll`로 바뀌었다. 조건식과 `limit + 1` 여유는 같다. | 확인 내용을 줄이지 않았다. |
| `git status` (src, package.json, package-lock.json, vitest.config.ts) | 변경 없음 | 앱 코드, 의존, `PATH_TARGETS`, 임계값이 바뀌지 않았다. |
| `npx vitest run tests/u35-bedrock-client/web/controls-load.test.tsx` (커버리지 끔) | 1개 파일, 1개 시험 통과 | 첫 호출이 거부되고 둘째 호출이 `load`를 다시 불러 `BriefingSwitch`를 받는다. `boundary.tsx` 35~36줄의 실패 시 `controls = null` 경로를 덮는다. `toHaveBeenCalledTimes(2)`가 다시 불렀는지를 확인하므로 항상 통과하는 시험이 아니다. 모의는 `vi.resetModules()`와 `vi.restoreAllMocks()`와 `finally`의 `mockRestore`로 새지 않는다. |

### Summary

이번 재실행은 e2e 600px 대기와 `boundary.tsx` 실패 후 재로딩 시험만 더했고 확인 범위는 줄지 않았다. R-01과 R-02는 고쳐졌고, R-03과 R-04는 backlog에 기록된 Minor로 남는다. Critical 0, Major 0, Minor 3(prior 2 + new 1)이며 READY다.
