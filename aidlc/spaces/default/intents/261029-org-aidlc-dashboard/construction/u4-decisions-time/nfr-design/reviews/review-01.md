## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-04
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-design/reliability-design.md > NFR6.35 캐시 열쇠 | 처리기가 스냅샷과 매핑표 버전을 동기로 집은 뒤 `Promise.all(resolveClone)`을 기다리고, 그 결과로 만든 색인을 앞서 집은 열쇠로 저장한다고 되어 있다. U3 `cache.ts`의 불변식은 "열쇠를 집는 단계와 저장 단계 사이에 await 없음"인데 이 설계는 그 사이에 await가 있다. 또 실제 C11 `resolveClone`은 호출할 때마다 자기 시점의 스냅샷·매핑표(`cache.people()`)를 쓰므로, 매핑표 저장이나 모드 전환이 그 사이에 끝나면 새 매핑표로 푼 사람 이름이 옛 버전 열쇠 아래 저장된다. `DirectoryQuery`(directory.ts)에는 `mappingVersion()`이 없고, "없으면 더한다"만 있어 U3 쪽 변경 범위가 정해지지 않았다. | 순서를 바꿔 쓴다. 클론 풀기를 먼저 기다린 뒤, 한 번에 스냅샷 + 매핑표 버전 + 그 버전에서 푼 결과를 일관되게 돌려주는 C11 추가 메서드(예: 버전과 동기 `resolve`를 함께 주는 `peopleView()`)를 설계에 명시한다. 그 메서드를 U3 어느 파일에 더하는지, U3 시험 영향 범위와 함께 적는다. 열쇠와 결과가 같은 U3 상태에서 나왔음을 확인하는 시험(저장 경합 주입)을 reliability-design.md에 더한다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-design/security-design.md > NFR2.23 마크다운 (`safeUrl`, `SafeLink`) | react-markdown 기본 동작(원문 HTML을 글자 노드로 바꿈, `rehype-raw`·`skipHtml` 없음)과 `urlTransform` 교체 방식은 설계와 맞다(이 환경에는 패키지가 없어 직접 실행은 못 했고, 알려진 v10 소스 동작 기준이다). 다만 `safeUrl(url)`은 현재 산출물 경로와 `stageOutputs` 집합이 있어야 상대 링크를 판정할 수 있는데 인자가 URL 하나뿐이다. `file.md#절`·`file.md?x` 같은 조각·질의가 붙은 링크 처리가 없어 모두 링크 없음이 된다. 앱 안 주소는 `?output=<path>`인데, 서버 API는 `path`이고 `IntentDetailPage`는 `?event=`만 정의해 `?output=`을 읽는 쪽이 없다. `SafeLink`의 "라우터 링크"는 이 앱에 react-router가 없고 `navigate`/`followHandler`(router.ts)뿐이다. | `makeSafeUrl(currentPath, outputPaths)` 팩토리로 시그니처를 바꾸고, 조각(`#`)은 떼어 검사한 뒤 붙이는지 링크 없음으로 두는지 정한다. `?output=` 파라미터를 `IntentDetailPage`의 주소 규칙에 추가하고, `SafeLink`는 `followHandler`를 쓴다고 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-design/security-design.md > NFR2.24 산출물 열기 | 읽기 절차가 `createSafeFs`로 `open`한다고만 적혀 있다. 심볼릭 링크 탈출을 막고 `OutsideRootError`를 내는 것은 `openInside`이고 평범한 `open`(`RootedFs.open`)은 `base.open`을 그대로 부른다. 절단 규칙(1MB 위치에서 뒤로 가며 연속 바이트 `10xxxxxx`가 아닌 위치에서 자름, 그 위치 앞까지 포함)은 맞다. 다만 "1MB+3바이트 읽기"는 `fstat` 크기와 `truncated` 판정 기준이 한 줄로만 적혀 있다. | 반드시 `openInside`를 쓴다고 명시한다. `truncated`는 `fstat.size > 1MB`로 정하고 자른 위치를 어떻게 구하는지 한 줄 더 적는다. 심볼릭 링크 탈출 시험을 시험 계획에 넣는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-design/reliability-design.md > NFR6.33, NFR11.5와 logical-components.md > 경계 규칙 | ESLint 방법이 부정확하다. `no-restricted-globals`로는 `Date.now`를 막을 수 없고 `no-restricted-syntax` 선택자(`CallExpression[callee.object.name='Date'][callee.property.name='now']`, 인자 없는 `NewExpression[callee.name='Date']`)가 필요하다. eslint.config.js는 같은 파일에 대한 규칙을 병합하지 않고 교체하므로 `src/web/**` 블록(기존 `no-restricted-imports` 패턴 한 개)과 `src/server/u[4-8]-*` 블록에 `time-rules` 내부·`react-markdown` 제한을 더할 때 기존 패턴을 모두 다시 적어야 한다. U3 RegExp 금지를 U4에 걸 때도 U3 블록처럼 프로세스 모듈 동적 로드 선택자를 함께 반복해야 한다. 모두 구현 가능하다. | 린트 구현 메모에 위 선택자와 "블록마다 전체 목록 반복" 규칙을 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-design/reliability-design.md > NFR9.10 커버리지 | Vitest 5.0.5는 `thresholds`의 글롭 키(`'src/shared/time-rules/**': { lines: 95 }`)를 지원하고 전역 `lines: 80`과 함께 쓸 수 있어 가능하다. 그러나 현재 `vitest.config.ts` 프로젝트들의 `include`에는 `tests/u4-decisions-time/**`이 없고, 메모리 시험(60MB)은 `memory` 프로젝트(`--expose-gc`)에 따로 넣어야 한다. 설계는 이 설정 변경을 적지 않았다. 또 U3 `hitHref`의 인텐트 링크를 새 경로로 바꾸면 기존 U3 화면 시험이 깨질 수 있다. | 코드 생성이 `server`·`web`·`memory` 프로젝트 `include`에 U4 시험 경로를 더하는 것과 U3 `hitHref`·U1 탐색 화면 시험 갱신을 작업 항목으로 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-design/scalability-design.md > NFR1.42 | 찾기 글자를 앞 2,000자까지만 정규화한다는 것은 기능 규칙 BR32.1의 동작을 바꾸는 일(긴 질문·답의 뒷부분은 찾지 못함)인데 "code-summary에 적음"으로만 처리한다. 사용자에게 보이는 동작 변경이므로 기능 설계 승인 범위 밖이다. | 기능 설계 문서(BR32.1)에 한계를 반영하거나 화면 안내 문구를 정한다. 아니면 메모리 목표 안에서 전체 글자를 쓸 수 있는지 먼저 측정하고 정한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u4-decisions-time/nfr-design/logical-components.md > 인텐트 상세 화면 | `/intents/:intentKey`는 기존 `/intents`(정확히 일치가 우선)와 `matchesRoute`(세그먼트 수 비교, 키는 `%2F`로 한 세그먼트)로 충돌 없이 등록되고, 서버는 마지막 세그먼트에 `%`가 있으면 UI 경로로 처리해 문제없다. 다만 `intent.detail.*` 자리는 지금 어떤 화면도 그리지 않고, 탐색 화면(`/explore?intentKey=`)의 `IntentDetailHeader`와 새 페이지가 같은 헤더를 중복해 보여 준다. 이 헤더를 두 곳이 어떻게 공유하는지 정해져 있지 않다. | 새 페이지가 `IntentDetailHeader`를 그대로 재사용하고, 탐색 화면에서는 [인텐트 상세] 링크만 더한다고 적는다. U5·U6이 같은 자리에 채울 때 렌더 순서도 한 줄로 정한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 검증 도구 | 이 단계 정의가 지정한 도구 없음(현재 단계에서 실행하지 않음) | 소스(`app.ts`, `safe-fs.ts`, `cache.ts`, `directory.ts`, `router.ts`, `eslint.config.js`, `vitest.config.ts`)와 직접 대조했다. `react-markdown`은 `node_modules`에 없어 실행 확인은 못 했다(코드 생성이 설치) |

### Summary

보안·성능·관측 설계는 기존 코드(CSP, 로그 모양, `createSafeFs`, 라우터, ESLint 평면 설정, Vitest 5 글롭 임계값)와 맞고 구현 가능하다. 가장 큰 문제는 C11 비동기 호출 때문에 U3의 "열쇠 집기와 저장 사이에 await 없음" 불변식이 깨져 캐시가 새 매핑표 결과를 옛 열쇠로 저장할 수 있다는 점이며, 코드 생성 전에 C11 확장 방식을 명시해야 한다. 나머지는 Minor다.

READY
