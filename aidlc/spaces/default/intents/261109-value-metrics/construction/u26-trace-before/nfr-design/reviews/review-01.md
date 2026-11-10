**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10T02:05:17Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/nfr-design/security-design.md > e2e 도입 전 행의 원천 > 주 방식·대비 (nfr-design-questions.md > Assumptions도 같음) | 주 방식이 근거로 든 `tests/e2e/helpers/settings.ts`에는 기록 출처를 등록하는 흐름이 없다. 이 파일은 상단 [⚙ 설정] 메뉴(언어·테마·다시 읽기)를 여는 도우미일 뿐이다. 실제 선례는 `tests/e2e/u9-traceability/trace.spec.ts`다. 이 명세는 `buildWorkspace`(`tests/u2-ingestion/fixtures/workspace-builder.ts`)로 임시 폴더(`mkdtempSync(tmpdir())`)에 지어낸 작업 공간을 만들고, `POST /api/v1/sources`와 `PUT /api/v1/settings`(dataMode real)로 등록한 뒤, beforeEach·afterEach의 `reset`(출처 전부 삭제 + 데모 모드)으로 되돌린다. 주석에도 "made-up records, nothing committed"라고 적혀 있다. 설계는 이 선례와 달리 `tests/e2e/fixtures/` 아래에 기록 폴더를 커밋하겠다고 하는데, 그 폴더는 지금 없다. 그리고 주 방식이 가능한지를 확인되지 않은 가정으로 남겨 둔 채, 대비책으로 비용이 큰 데모 인텐트 추가와 시연 8장면·대시보드 기대값 갱신을 걸어 두었다. 주 방식은 기존 코드에서 이미 되는 방식이므로 이 가정과 대비책은 필요 없다. | 주 방식의 근거를 `tests/e2e/u9-traceability/trace.spec.ts`의 흐름(buildWorkspace로 임시 작업 공간 생성 → `POST /api/v1/sources` → real 모드 전환 → `reset`으로 원복)으로 고친다. fixture는 커밋하는 폴더 대신 시험이 실행 때 만드는 지어낸 완료 인텐트 1개(`aidlc-state.md` 완료 상태 + 설계·검증 traceability, 코드 생성 traceability 없음)로 정한다. nfr-design-questions.md의 가정과 security-design.md의 데모 데이터 대비책은 지우거나 "불필요(선례로 확인)"로 바꾼다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/nfr-design/performance-design.md > 계산 경로 둘째 줄 ("파생은 판정 입력을 만드는 기존 자리(목록 구축·상세 응답)에서 한 번씩만 호출") 및 logical-components.md > index.ts·routes.ts 행 | 코드에서 자르기 전 전체 `records.issues`가 남아 있는 곳은 읽는 시점의 두 자리, 곧 `index.ts`의 `readChain`과 `readSummary`뿐이다. 지금 `hasCodeGenTraceability`도 이 두 자리에서 계산한다(index.ts 330·360행). 목록 구축(`buildList`, 537행)과 상세 응답(`routes.ts` 166행)에는 요약(`IntentTraceSummary`)과 체인만 남는다. 체인의 `readIssues`는 `relativeIssues`가 앞 200건으로 자르고 인텐트 기준 경로로 바꾼 값이며, 접두어가 안 맞으면 파일 이름만 남긴다. 설계대로 "목록 구축·상세 응답"에서 파생하면 BR241.5의 두 전제를 어긴다. 하나는 자르기 전 전체에서 파생한다는 것, 다른 하나는 작업 공간 기준 경로로 비교한다는 것이다. 200건 초과 시험(reliability-design)도 이 자리에서는 성립하지 않는다. | 파생을 호출하는 자리를 `readChain`·`readSummary`(읽는 시점, `hasCodeGenTraceability` 계산 바로 옆)로 바로잡는다. 파생 함수 입력에는 전체 `records.issues`와 `place.target.intentDirRelative`를 쓴다고 적는다. 목록 구축과 상세 응답은 저장된 불리언을 `decideTraceState`에 넘기기만 한다고 고친다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/nfr-design/logical-components.md > Assumptions (캐시 필드 추가 지점 2~3곳) 및 performance-design.md > 캐시 | 설계는 불리언을 함께 실을 캐시 구조로 "목록 행 재사용 맵과 체인 캐시" 두 곳만 들었다. 코드에서 같은 값을 나르는 구조는 더 많다. `IntentTraceSummary`(재사용 맵 값, `EMPTY_SUMMARY`, `summaryOf`), `CachedChain`(LRU), `ChainWithCodeGen`(진행 중 읽기 `reading` 맵의 약속 값, `chainOf`·`cached()` 반환, `view()` 반환형)이 있다. 상세 읽기가 재사용 맵에 요약을 써 넣는 교차 경로(`chainOf`의 `reuse.set(summaryOf(...))`)도 있고, 목록이 LRU에 적중하는 경로(`summarize`의 `summaryOf(hit.chain, ...)`)도 있다. 한 곳이라도 빠뜨리면 그 경로만 기본값 false가 되어 before-tracing으로 내려가고, 네 경로 일관성(BR241.4)이 깨진다. | 실어야 할 구조와 경로를 이름으로 나열한다. 네 경로 일관성 시험에 상세→목록 교차 경로(상세를 먼저 연 뒤 목록 재사용 적중)와 LRU 적중 경로를 uncertain=true 사례로 함께 넣는다고 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/nfr-design/security-design.md > 품질 게이트 > 파생 함수 위치 | 설계는 `trace-state.ts`에 "경로별 기준(100%)"이 걸려 있다고 적었다. 그러나 `vitest.config.ts`의 `pathTargets()`가 거는 값은 `{ lines: 95 }`이고, 100%는 U20이 남긴 측정값이지 기준이 아니다. 또한 u26 범위 실행(`vitest run tests/u26-trace-before`)은 u26이 소유한 경로 기준이 없어 어떤 경로 기준도 검사하지 않는다. 새 파생 분기가 실제로 기준의 감시를 받는 것은 u20 범위 실행과 전체 실행뿐이다. 이 점이 설계 문서에 적혀 있지 않다. | 기준값을 95%(측정 목표 100%)로 바로 적는다. 파생 경계 입력 시험 가운데 어느 몫이 `tests/u20-trace-chain/server/trace-state.test.ts`에 들어가야 u20 범위 실행만으로 이 파일 전체를 덮는지 정한다. logical-components.md의 tests/u26 행("파생 경계 입력")과 tests/u20 행("파생 분기 커버")이 겹치므로 경계를 나눠 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/nfr-design/logical-components.md > tests/e2e 행 및 vitest.config.ts 행 | 세 가지가 빠졌다. ① NFR10.261이 요구하는 진입 묶음 실측(여유 5,914B)을 어디서 어떻게 확인하는지가 어느 설계 문서에도 없다. traceability.json은 "새 파일·새 의존 0"만 대상으로 적었다. ② team.md가 바뀐 화면에 쓰라고 정한 e2e 공용 도우미(`watchProblems`, `ensureNavigationOpen`, 실제 Chromium 채널)를 언급하지 않는다. ③ vitest include에 등록할 정확한 경로 모양이 없다. server 프로젝트는 `tests/u26-trace-before/server/**/*.test.ts`, web 프로젝트는 `tests/u26-trace-before/web/**/*.test.tsx`처럼 하위 폴더를 나누는 기존 관례를 따라야 한다. | 묶음 검사 실측을 code-summary에 남긴다는 줄을 더하고, traceability.json의 NFR10.261 대상에도 넣는다. e2e 명세에 공용 도우미와 Chromium 채널을 쓴다고 적는다. include 경로 모양을 server/web 하위 폴더 기준으로 명시한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| (스테이지 정의에 검증 도구 없음) | 해당 없음 | 대신 기존 코드를 직접 대조했다. `index.ts`(캐시 구조·판정 호출 2곳), `routes.ts`, `chain/index.ts`(`relativeIssues` 200건 자르기·경로 변환), `record-reader/trace.ts`(issue 경로는 `posix.join(intentDirRelative, rel)`, 200파일 상한일 때 `construction` 경로의 too-many-files, 목록 실패일 때 `''`), `vitest.config.ts`(PATH_TARGETS 95, u20 소유), `tests/e2e/helpers/settings.ts`, `tests/e2e/u9-traceability/trace.spec.ts`를 봤다. traceability.json은 NFR 요구 15개를 모두 덮는다(NFR6.201은 인용이라 N/A). 설계 문서에 미리 쓴 구현 코드는 없다. |

### Summary

설계의 세 결정 가운데 파생 함수를 `trace-state.ts`에 두는 것과 u20 소유를 유지하는 것은 기존 코드 구조와 맞는다. 다만 파생을 호출하는 자리를 "목록 구축·상세 응답"으로 적은 것은 코드와 어긋난다. 그 자리에는 잘리고 경로가 바뀐 issue만 남기 때문에, 읽는 시점(`readChain`·`readSummary`)으로 바로잡아야 한다. e2e 도입 전 행 방식은 잘못된 선례(settings.ts)와 커밋하는 fixture를 근거로 삼았지만, 실제로 쓸 수 있는 선례(`trace.spec.ts`의 임시 작업 공간 + 출처 등록)가 이미 있으므로 고치기 쉽다. Major 2건, Minor 3건이라 판정 규칙상 READY이며, 승인 전에 두 Major를 고칠지 따져볼 것을 권한다.

**Verdict:** READY
