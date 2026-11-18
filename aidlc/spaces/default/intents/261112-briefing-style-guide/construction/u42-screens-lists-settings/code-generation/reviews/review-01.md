## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-19
**Iteration:** 1
**Verdict Dictated:** no

자문(advisory) 검토다. Critical 0건, Major 0건, Minor 4건. 모든 항목은 코드를 직접 읽어 확인했다. `npm run verify`와 vitest는 다시 돌리지 않았다. 개발자가 보고한 exit 0에 기댄다.

### 동의 안전성 판단 (SD-1, NFR2.421)

일곱 경우 (a)-(g)를 `planOf` / `needsConsent` / `run`에서 추적했다. 동의 없이 켜기 또는 받는 곳 바꾸기 PUT이 나가는 경로는 찾지 못했다.

- 켜기(`enable`): `consentState !== 'valid' || recipientChanged`이면 모달이 먼저 뜬다. 라디오는 제어 컴포넌트라서 모달이 열려도 서버가 확인하기 전까지 꺼짐으로 남는다.
- 모달에 보이는 값과 `consentFor`는 같은 `recipientOf(action, form, view)`에서 나온다. 모달 뒤의 입력은 편집할 수 없다. 그래서 모달이 보여 준 값과 보낸 값이 어긋나지 않는다.
- 끄기: `send({ enabled: false }, null)`만 나간다. 편집값은 `adopt`가 보존한다.
- 불러오기 실패(`c === null`): 켜기 라디오가 아예 없다. 켜진 상태에서 받는 곳을 바꾸면 PUT 없이 안내문만 나온다. 서버의 409 consent-required는 `c`가 없을 때 일반 저장 실패 줄로 끝난다. 안전한 쪽이다.
- 400/409: 필드 오류는 모달을 닫고 입력 아래에 함께 보인다. consent-stale은 다시 GET한 뒤 모달을 다시 연다.
- 서버 쪽 `consentFor` 대조가 마지막 방어선으로 남아 있다.

### SD-3 / NFR11.421

`BriefingSettingsPart.tsx`는 `./BriefingControls.tsx`에서 `import type`만 가져온다. 값은 `loadControls()`가 돌려준 모듈 객체로만 쓴다. `boundary.tsx`는 `typeof import()`와 동적 `import()`만 쓴다. 청크 결합은 없다.

### boundary.tsx 로더 메모

실패하면 `controls = null`로 비우고 다시 던진다. 두 번째 실패는 `tries > 0`으로 `controls.reload` 문구를 낸다. console 오류 이름은 쓰지 않는다. 문제 없다.

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/u11-briefing/settings/BriefingControls.tsx:63-66 (`recipientOf`), :115-118 (`planOf` recipientChanged), BriefingSettingsPart.tsx:184 | R-01. 폼 값을 trim하지 않고 `consentFor`와 본문에 그대로 넣는다. 서버 `mergeUpdate`는 받는 곳 값을 trim해 저장하고, `consentFor`는 모양만 검사한 뒤 저장된 값(`after`)과 글자 그대로 비교한다. 예: 모델 칸에 끝 공백이 붙은 `anthropic.xxx `를 붙여 넣고 켠다. 모달에서 동의하면 서버가 `consentFor`가 `after`와 다르다며 409 consent-stale을 돌려준다. 폼은 편집값을 그대로 두므로 모달이 같은 값으로 다시 떠서 막다른 반복이 된다. 서버가 동의 없이 켜 주는 일은 없으므로 안전성 문제는 아니고, 사용성 결함이다. 이 동작은 U36부터 있었을 가능성이 높다. | 폼 값을 `planOf`와 `recipientOf`에서 한 번 trim한다. 모달에 보이는 값도 trim한 값으로 한다. 다음 비교로 `recipientChanged`도 trim한 값을 쓴다. 청크가 한계(4,096B)에 8B 남아 있으니 `.trim()` 세 번이 들어갈 수 있는지 측정한다. 이 수정은 `briefing-controls` 청크(3,610B대)에서 하고 `briefing-settings` 청크는 건드리지 않는다. | New |
| R-02 | Minor | src/web/u11-briefing/settings/BriefingSettingsPart.tsx:268 (`onChoose`의 끄기 분기), :247-248 (`run`의 busy 검사) | R-02. 켜기는 `run`의 `busy` 검사를 거치지만 끄기는 `send({ enabled: false }, null)`로 바로 나가 검사가 없다. 저장 PUT이 진행 중일 때 라디오를 '꺼짐'으로 누르면 두 PUT이 동시에 나간다. 응답이 뒤바뀌어 도착하면 `adopt`가 마지막 응답으로 `view.enabled`를 덮어쓴다. 화면의 스위치 상태가 서버와 달라 보일 수 있다. 쌓이는 동의는 없고 서버가 순서를 정하므로 피해는 표시 오류에 그친다. | 끄기에도 `busy`일 때 무시하는 검사를 넣거나, 저장 중에는 라디오 그룹을 `disabled`로 한다. `briefing-settings` 청크가 8B밖에 남지 않았으므로 `if (busy) return;` 한 줄만 쓰고 측정한다. 못 넣으면 deferred-backlog에 기록한다. | New |
| R-03 | Minor | src/web/u6-governance/slots/GovernanceSlots.tsx:40-42 (`VERSION_INFO`, `VERSION_WARNING`) | R-03. 버전 배지의 '정보'와 '경고' 색을 맞추려고 `trace.in-progress`와 `trace.unknown` 의미를 빌렸다. 색 대비는 U38 대비 시험에 들어 있어서 대비는 괜찮다. 그러나 `data-meaning`이 `trace.unknown`이라고 표시되므로 추적 상태를 뜻하는 의미 표(U28 의미 색 시험의 읽는 기준)와 뜻이 섞인다. 나중에 `trace.*` 의미를 바꾸면 버전 배지 색이 의도 없이 같이 바뀐다. 색만으로 오래됨을 알리지 않고 `u6-slot-version-older` 글이 따로 있어서 접근성은 지켜진다. | 요약에 적힌 대로 임시로 쓰되, 시각 키트에 `info` / `warning` 의미를 더하는 일을 deferred-backlog에 남긴다. 코드 주석에 이미 이유가 있으므로 이번 단위에서 고칠 필요는 없다. | New |
| R-04 | Minor | src/web/u1-walking-skeleton/IntentList.tsx:111-114 | R-04. `aria-busy`를 렌더 때마다 DOM에서 직접 `setAttribute`로 붙인다(의존 배열 없는 `useEffect`). Cloudscape `Table`이 `<table>`을 다시 만들면(예: 열 크기 변경으로 안쪽 구조가 새로 만들어질 때) 다음 부모 렌더까지 속성이 빠질 수 있다. 사용자 영향은 보조기기 알림 하나라서 작다. 시험은 한 번 렌더 뒤의 값만 확인한다. | 지금은 그대로 두어도 된다. 다음에 이 목록을 손볼 때 `Table`의 `loading` 속성(`loadingText`)이나 컨테이너 `role="region"`의 `aria-busy`로 옮기는 것을 검토한다. | New |

### 항목별 확인 결과 (결함 없음)

- **Explorer**: `notice`는 `Table` `filter`에 들어가고, 흐림은 `tbody` 행에만 걸린다. 빈 목록과 not-found 경우가 갈린다(`listEmpty`). F6과 U19 패널 코드는 그대로다. 기존 `atlas-dimmed`와 `aria-busy`의 단언은 새 위치의 시험(`explorer.test.tsx`)으로 옮겨졌다.
- **플러그인**: `Cards variant="full-page"`가 맞다. 기여 배지는 중립 `TintedBadge`다. 글은 그대로다.
- **설정 폭**: `FieldWidth`는 입력 하나만 감싼다. 값은 `--atlas-size-field`(30rem) 토큰에서 오고, `max-width: 100%`라 600px에서도 넘치지 않는다. 인라인 크기 값은 없다. `u1.css`의 트리 창은 토큰, 최소 200px, 최대 50%, 구분선, `align-items: stretch`다. `--atlas-shell-border`는 `theme-values.ts`에 있다.
- **시험**: `briefing-save.test.tsx`에 (a)-(g)와 불러오기 실패, 400 두 필드, 409 두 경우가 있고 PUT 본문을 `toEqual`로 단언한다. 동어반복이 아니다. U36 시험은 `limit-save` 대신 `save` 클릭으로 바꿨고 단언 수는 그대로다. e2e `resetFakeBriefing`이 프로필·리전까지 되돌리고 `renewal()`이 프로필을 되돌려 놓는다. U32/U33/U35/U36 명세는 `enableFakeBriefing`이 빈 프로필에 가짜 이름을 채우고, 개발자 보고의 e2e 251개 통과로 함께 확인됐다.
- **비어 있는 PUT**: 불러오기 실패 상태에서 아무것도 안 바꾸고 저장하면 `{}`가 나간다. 서버 `mergeUpdate`는 빈 객체를 받아들이므로 해가 없다. '저장됨' 표시만 나온다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| npm run verify (개발자 보고) | exit 0, 3,545 tests, 97.37% lines, 251 e2e | 이 검토에서 다시 돌리지 않았다. 보고를 신뢰했다. 청크 크기 4,088B/4,096B는 측정하지 않았다. |

### Summary

동의 경로에 구멍이 없고, SD-3 청크 분리와 로더 메모, 탐색기·플러그인·설정 폭이 설계대로다. 남은 것은 trim 누락으로 인한 모달 반복(R-01) 같은 Minor 4건이라 READY로 본다.

Critical 0 / Major 0 / Minor 4
