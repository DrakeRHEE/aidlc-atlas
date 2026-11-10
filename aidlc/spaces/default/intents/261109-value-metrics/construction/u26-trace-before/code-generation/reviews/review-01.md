**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10T02:59:14Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/code-generation/code-summary.md > 실측 확인 (Step 10) 절 | 구현은 승인된 규칙(BR241.1~241.5)과 맞고, 실측에 맞추려고 규칙을 몰래 바꾸지도 않았다. 그런데 실측 결과, 이 단위를 만든 이유였던 두 사례(`starter-kit-polish` 0/8·끊김 160, `intent-coach-chatbot`)가 모두 코드 생성 추적 파일을 갖고 있어 traced로 남는다. 실제 데이터의 목록 8행 가운데 "도입 전"은 0행이다. 그래서 AC6.2.1이 바라던 결과, 곧 실측 사례 줄이 덜 위협적으로 보이는 결과가 실제 데이터에서는 나타나지 않는다. 사용자 스토리의 R-11 가정은 정의 때문에 실측 사례가 "추적 기록 있음"이 되면 그 사례를 "FR6.1의 표시 완화로 다룬다"고 적었다. 하지만 이번 구현은 before-tracing 줄만 완화하므로 그 대체 경로가 비어 있다. 끊김 160인데 읽기 문제 0건이고 추적 파일도 있다는 것은 원인이 "도입 전"이 아니라 다른 데(예: 사슬 연결 형식)에 있다는 신호이기도 하다. code-summary는 이 충돌을 정확히 기록했고 요청자 판단으로 넘겼다. | 승인 게이트에서 요청자가 둘 중 하나를 고른다. (a) 이 단위를 지금 규칙대로 받아들이고, AC6.2.1과 FR6.1 합격 기준에서 실측 사례 문구를 "정의상 traced이며 이 단위의 완화 대상이 아님"으로 고친다. (b) 실측 사례의 끊김 원인(추적 파일이 있는데 0/8·끊김 160인 이유)을 밝히고 줄 단위 완화 규칙을 정하는 일을 후속 작업으로 기록한다. 어느 쪽이든 결정을 code-summary나 상류 스토리의 가정 항목에 남긴다. | New |
| R-02 | Minor | tests/u26-trace-before/server/four-path-consistency.test.ts > U26 cache paths carry the read uncertainty | BR241.5의 "자르기 전의 전체 records.issues에서 파생" 조건은 `trace-state.test.ts`의 순수 함수 시험(250건 중 250번째 issue)으로만 고정되어 있다. `index.ts`의 `codeGenFlagsOf`가 `records.issues` 대신 체인의 200건 `readIssues`를 넘기도록 바뀌어도 잡을 통합 시험이 없다. 지금 코드는 맞게 되어 있다(`readChain`·`readSummary`가 `records.issues`를 넘긴다). | 네 경로 시험에 시험 하나를 더한다. 해가 없는 issue를 200건 넘게 만들고, 그 뒤에 construction 아래 손실 issue가 하나 오는 완료 인텐트를 둔다. 그리고 목록과 상세가 모두 traced를 돌려주는지 확인한다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/code-generation/traceability.json > coverage NFR10.261, NFR11.261 | 대상 파일은 모두 실제로 있다(누락 0). 다만 두 항목은 대상이 요구를 증명하지 못한다. NFR10.261(새 실행 의존 0, `package.json`·`package-lock.json` 불변)의 대상은 `scripts/check-bundle.mjs`라서 묶음 크기만 보여 준다. NFR11.261(record-reader 불변)의 대상 `trace-state.ts`도 reader가 바뀌지 않았다는 증거가 아니다. | NFR10.261의 대상에 `package.json`을 더하거나 바꾸고, NFR11.261의 대상을 경계 규칙(`eslint.config.js`)이나 code-summary의 "record-reader 변경 없음" 줄로 바꾼다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| `npx vitest run --project server tests/u26-trace-before tests/u20-trace-chain/server/trace-state.test.ts` | PASS: 2 files, 20 tests | code-summary의 수치(trace-state 12 + 네 경로 8)와 같다 |
| `npx vitest run --project web tests/u26-trace-before` | PASS: 2 files, 11 tests | code-summary와 같다(목록 줄 7 + 미지 값 폴백 4) |
| `npx playwright test tests/e2e/u26-trace-before` | PASS: 5 passed (9.9s) | API 일치, 배지와 보조 글자, 영어, 펼침 상세, axe 라이트·다크 모두 통과했다. 명세는 `mkdtempSync(tmpdir())` 임시 작업 공간만 쓰고 `afterAll`에서 지운다. 데모 데이터와 커밋되는 기록 폴더에는 변경이 없다 |
| traceability.json 대상 경로 실존 검사 (node 스크립트) | PASS: 누락 0 | OK 대상 37개가 모두 디스크에 있다(`scripts/check-bundle.mjs` 포함) |
| `npm run verify` | 직접 실행 안 함(브리프 지시) | code-summary에 1차 exit 1(다른 단위 시간 시험 5건, 부하 평균 약 30)과 2차 exit 0(324파일·1,957개, 줄 96.87%, e2e 138, 묶음 703,720B)이 기록돼 있다. 한도는 바꾸지 않았다고 적혀 있고, 이는 team.md 원칙과 맞다 |

**점검 근거 요약**

- BR241.5 충실도: `deriveCodeGenReadUncertain`는 판단할 수 없는 입력(배열 아님, 객체 아님, 모르는 reason, 문자열이 아닌 경로, 접두어 밖 경로, `.`·`..`·빈 조각·역슬래시, 빈 값·`/` 인텐트 인자)이면 true를 돌려준다. too-many-files는 경로와 상관없이 true다. 손실 이유 4종은 `''`·`construction`·`construction/…`일 때 true다. 경로 전제는 reader의 `posix.join(intentDirRelative, rel)`(`src/server/record-reader/trace.ts` 162행)과 맞는다. `TRACE_READ_REASONS` 7종이 모두 분류되어 빠진 이유가 없다.
- 캐시 동승: `IntentTraceSummary`·`EMPTY_SUMMARY`·`summaryOf`·`CachedChain`·`ChainWithCodeGen`·`cached()`·`chainOf`(LRU와 재사용 맵 쓰기)·`view()`·`summarize`의 LRU 적중 경로에 모두 실렸다. `decideTraceState` 호출은 `buildList`와 `routes.ts` 상세 두 곳뿐이고, 둘 다 저장된 값을 쓴다. 빠진 경로를 찾지 못했다.
- 계약: `TRACE_STATES`에 값 하나만 더했고 `*_REQUIRED_FIELDS`는 그대로다. record-reader, `package.json`, `package-lock.json`의 diff는 0이다. `vitest.config.ts`는 include 두 줄만 바뀌었고 PATH_TARGETS는 그대로다.
- U20 시험: 결정표 16칸 가운데 기존 `[true,true,false]` 칸의 확실한 읽기 쪽만 before-tracing으로 바뀌었다. 단언은 8→16, 8→25로 늘었다. index-paths의 기대값 두 곳은 코드 생성 파일 없는 인텐트가 완료로 바뀌는 경우이므로 BR241.2가 정한 대로이고, 단언 4개는 그대로다.
- 화면: before-tracing 분기는 `=== 'before-tracing'`에만 반응한다. traced·not-yet·none 줄과 펼침 상세, TraceSummaryLine, TraceTab이 그대로임을 시험이 확인한다(BR242.4, BR243.1, BR243.2).

### Summary

코드는 승인된 BR241~243 규칙을 그대로 구현했다. 읽기 불확실성 파생과 캐시 경로 동승에서 구조적 결함은 찾지 못했고, 시험 36개(단위·통합 31, e2e 5)를 다시 돌려 모두 통과했다. 요청자가 게이트에서 따져 볼 핵심은 하나다. 실측 결과 이 단위는 실제 데이터의 어떤 줄도 바꾸지 않는다. 그래서 AC6.2.1의 동기 사례를 어떻게 처리할지(요구 갱신 또는 후속 작업) 요청자가 정해야 한다.

**Verdict:** READY
