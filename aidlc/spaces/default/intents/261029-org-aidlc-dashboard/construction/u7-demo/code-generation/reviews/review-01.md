## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04T00:00:00Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Minor | src/web/u7-demo/messages.ts > 영어 문구 `u7.top.start` (70행), `u7.top.running` (71행), `u7.panel.header` (80행) | 영어 값에 'Start demo', 'Demo running', 'Demo guide'가 남아 있다. 한국어 값은 '시연'이라서 BR58.1이 막는 '실제가 아닌 데이터를 데모라 부르는 표현'은 아니다. 다만 '화면 문구에 데모/Demo가 남지 않는다'를 그대로 검사하면 걸린다. U1~U6 messages.ts에는 남은 '데모'/'Demo' 값이 없다(grep으로 확인, 키 이름 `*.demo`, `noDemo` 등은 식별자라 그대로). | 영어 문구를 'Start walkthrough' / 'Walkthrough running' / 'Walkthrough guide'처럼 바꾸거나, '시연 가이드'는 샘플 데이터와 다른 말이라 남긴다고 BR58.1에 한 줄 적어 둔다. | New |
| R-02 | Minor | src/web/u7-demo/guide-state.tsx > `move()` 272~288행 (`restoreFocus` 1초 타이머) | 포커스 되돌리기(선언된 편차 7)는 화면이 다시 그려질 때만 쓰이고 1초 뒤 지워진다. 장면 3→4처럼 같은 라우트라 패널이 다시 마운트되지 않는 이동에서 같은 버튼(예: `u7-guide-next`)을 1초 안에 다시 누르면, 먼저 건 타이머가 나중 요청을 `restoreFocus.current === id` 조건으로 일찍 지울 수 있다. 결과는 키보드 포커스가 body로 가는 정도라 기능은 깨지지 않는다. 시험도 이 경로는 확인하지 않는다. | 타이머 id를 `useRef`로 두고 새 요청 때 이전 타이머를 `clearTimeout` 하거나, 요청마다 증가하는 토큰으로 비교한다. 선택 사항. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/inception/contract-design/contract-summary.md > C8, C13 | 코드가 더한 계약(C8 `/demo/featured` 응답 상수, C13 `UnitRegistration.splitPanel`·`provider`, `ShellState.splitPanel`·`useSplitPanel()`, `project.header.badges` context `{ projectKey, sourceIds }`, U7의 `useNotices` 사용)이 계약 문서에 아직 적혀 있지 않다. code-summary.md도 이를 열린 질문으로 남겼다. 동작에는 영향이 없지만 이후 단위가 C13을 읽을 때 코드와 문서가 어긋난다. | Build and Test 전에 조정자가 C8·C13에 위 내용을 더하는 방식으로 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run tests/u7-demo` | 12개 파일, 60개 통과 | 코드 요약의 U7 시험 수와 같다. |
| `npm run demo:audit:check` | "demo audit logs match the generator" | 생성기 출력과 저장소의 감사 기록 9개가 일치한다. 이 저장소는 커밋이 없어 git diff 기준이 없으므로, 기존 감사 기록 7개가 그대로라는 점은 이 검사와 코드 요약에 적힌 `shasum` 전후 비교(편차 1)로 본다. billing 인텐트가 `DEMO_INTENTS` 맨 끝에 있어 기존 파일이 바뀌지 않는다는 설명과 맞는다. |
| 전체 `npm run verify` | 조정자가 통과를 확인함 | 다시 돌리지 않았다. |
| 추적표 대상 확인 | `traceability.json`과 `source-manifest.json`이 가리키는 `src/`, `tests/`, `demo/`, `scripts/` 경로가 모두 존재함 | 빠진 대상 없음. |

### 중점 확인 결과

- **BR55 대표 대상**: `featured.ts`의 점수는 사람 의사결정 수에 has-cost면 5를 더한 값이다. 비교는 점수 내림차순, 마지막 활동(`Date.parse` UTC 밀리초, 활동 없음은 맨 뒤), intentKey 코드 단위 순이고 `compareCandidates`가 이 순서를 맞게 구현한다. 활동 시각의 키(`projectKey/space/dirName`)는 데모 가이드의 intentKey 형식과 같다. key 검증(문자열, 비어 있지 않음, 4,096자 이하)과 `Object.hasOwn` 조회로 스냅샷에 없는 key만 null이 된다. 캐시는 자동 결과를 snapshotId 한 칸으로 두고 샘플 설정은 캐시하지 않는다.
- **스냅샷 다시 확인과 409**: `index.ts`의 `attempt()`는 U4 `view()`와 U5 `intentCosts()`를 기다린 뒤 스냅샷 id 세 개(현재, U4, U5)를 비교하고 그 뒤에는 await가 없다. 5번 넘게 어긋나면 409 `READ_IN_PROGRESS`이며 `routes.test.ts` 79행이 이를 시험한다.
- **BR56 시연 가이드**: 모드 전환은 `wasOpen`을 보고 새 답이 오면 `goRef`를 한 번만 부르며, 이중 이동은 `pendingScene`이 막는다. Esc는 설계 NFR7.16대로 패널 루트에서만 받는다. 이것이 BR56.4의 "문서에서 받는다"와 다르다는 편차 8은 더 구체적인 NFR 설계를 따른 것이라 받아들일 만하다. `highlight.ts`는 취소와 3초 시간 초과 때 `MutationObserver`, 프레임, 타이머를 모두 정리하고 outline을 이전 inline 값으로 되돌린다. 패널이 열린 순간에만 제목으로 포커스가 가는 규칙도 `wasOpen` 기준이다.
- **편차 5(분할 패널 제어 모드)**: Cloudscape의 비제어에서 제어로의 전환 제약을 근거로 들었고, 다른 단위는 분할 패널을 등록하지 않으면 `useSplitPanelProps`가 빈 객체를 돌려주므로 U1~U6 화면에 영향이 없다. `shell-panel.test.tsx`가 닫힘·열림·라우트 이동 뒤 유지를 확인한다.
- **BR57 역할 첫 화면**: 페이지 로드당 한 번(`redirected` ref), `/`이고 query가 없을 때만, `history.replaceState` 뒤 `popstate`로 이동한다. 모르는 값은 `toRole`이 `none`으로 만들고, localStorage 읽기·쓰기 예외는 try/catch로 메모리 상태로 처리한다. 역할은 서버로 가지 않는다.
- **BR58 표기와 배지**: 위 Minor 1 외에 사람이 읽는 값은 모두 '샘플'/'sample'로 바뀌었고 키와 API 값은 그대로다. 배지는 샘플 모드이고 `sourceIds`에 `demo:self`가 있을 때만, 안내 줄은 샘플 모드이고 `selfIncluded`일 때만 보인다.
- **ESLint 경계와 서버 읽기 전용**: `src/server/u7-demo/**` 블록과 U1~U6·`src/web/**`의 `u7Whole`이 있고 `lint-boundaries.test.ts`가 이를 확인한다. U7 서버는 U4·U5를 구조 타입으로만 받는다(편차 아님, 설계의 입구 규칙과 맞음).
- **billing 샘플 데이터**: 원격은 `https://github.com/demo-platform/billing`, 이메일은 `example.com`만 있고 다른 URL이나 `@`는 없다. 사람 이름은 지어낸 이름이다.
- **선언된 편차 12개 중 나머지**: 편차 1(해시 비교), 2(`useNotices` 사용), 3(파일 더함), 4(router 대신 `popstate`), 6(배지 위치), 9(깨진 가이드는 warn만), 10, 11, 12는 설계 의도를 해치지 않는다. 편차 7(포커스 되돌리기)은 키보드 사용성을 위한 더하기이며 Minor 2의 작은 경합 외에는 문제가 없다. 편차 15의 작업 규칙 위반은 결과 영향이 없다고 기록돼 있고 코드에서 그 흔적을 찾지 못했다.
- **시험 품질**: 서버·화면 시험이 점수 계산, 동률 처리, UTC 비교, 409, 로깅 필드, 모드 전환 한 번 이동, 포커스, Esc, 열린 드롭다운, 저장소 차단 등 구체적인 값을 확인한다. 항상 통과하는 시험은 찾지 못했다.

### Summary

Critical과 Major는 없다. 대표 대상 선택, 스냅샷 재확인, 시연 가이드, 역할 첫 화면, 샘플 표기는 설계와 맞게 구현됐고 선언된 편차 12개는 모두 받아들일 만하다. 남은 것은 영어 문구 'Demo', 포커스 복원 타이머의 작은 경합, 계약 문서 갱신뿐이다.

READY
