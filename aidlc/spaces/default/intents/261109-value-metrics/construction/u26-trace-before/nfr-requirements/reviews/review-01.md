**Collaborator:** aidlc-architecture-reviewer-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-10T01:55:35Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/nfr-requirements/reliability-requirements.md > NFR6.261 | "issues가 비었거나 모양이 낯설어도 false로 떨어진다"는 BR241.5의 "확실할 때만 완화" 원칙과 반대 방향이다. false는 "읽기 확실"이라 완료 인텐트를 before-tracing으로 내린다. 코드로 대조해 보면 BR241.5의 "construction/로 시작" 조건이 놓치는 읽기 실패가 실제로 있다. (1) `record-reader/trace.ts`의 `addIssue`는 filePath를 `intentDirRelative/construction/...`처럼 작업 공간 기준으로 남긴다. 그래서 원본 `records.issues`에 접두어 검사를 하면 아무것도 걸리지 않는다. 걸리는 것은 `chain/index.ts`의 `relativeIssues`를 거친 값뿐인데, 이 값은 앞 200건(`MAX_TRACE_READ_ISSUES`)만 남긴다. (2) construction 폴더 자체를 못 읽으면 경로가 `construction`으로, 목록 전체가 실패하면 `''`(인텐트 폴더)로 남는다. 둘 다 `construction/` 접두어에 걸리지 않는다. (3) 단위 폴더가 루트 밖을 가리키는 심볼릭 링크면 `unsafe-path`로 빠지는데, 이 이유는 BR241.5의 목록에 없다. 셋 다 코드 생성 추적 파일이 있는데도 "도입 전"으로 잘못 내릴 수 있는 경로다(FR6.4·BR241.3 위반 위험). | NFR6.261의 폴백을 "모르는 모양이나 판단할 수 없는 issue는 true(traced 유지)"로 바꾼다. 검증 열에는 이런 경계 입력을 단위 시험으로 고정하라고 적는다: 작업 공간 기준 경로, `construction`·`''` 경로의 unreadable-file, construction/<unit>의 unsafe-path, 200건을 넘는 issue 목록. 파생은 자르기 전의 전체 `records.issues`에서 한다고도 명시한다. BR241.5 조건 목록에 unsafe-path와 construction 폴더 자체를 넣을지는 FD 소유자에게 되돌려 확정한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/nfr-requirements/security-requirements.md > NFR3.261 | 검증 열은 "e2e axe 검사(라이트·다크, 도입 전 행 포함 상태)"다. 그런데 reliability-requirements.md의 NFR7.261은 "데모 인텐트는 전부 영향 밖(완료분은 코드 생성 추적 보유)"이라고 한다. e2e 서버는 데모 데이터로 뜨므로(`playwright.config.ts`의 webServer) 도입 전 행이 화면에 나올 원천이 없다. U20은 기존 샘플 not-yet 인텐트(`261020-refund-automation`)에 기대 같은 검사를 했지만, U26에는 그런 샘플이 없다. 그러면 새 샘플 인텐트를 데모에 넣을지(시연 가이드 8장면·대시보드 수치가 바뀔 수 있어 NFR7.261과 충돌), e2e 전용 출처를 쓸지가 정해지지 않았다. 지금 쓰인 대로는 검사를 실행할 수 없다. | 도입 전 행을 e2e에서 어떻게 만드는지 NFR에 못박는다. 데모에 지어낸 완료 인텐트를 하나 추가한다면, NFR7.261에 그 추가가 기존 장면·수치에 주는 영향과 확인할 시험을 적는다. e2e 전용 fixture 출처를 쓴다면 그 방식과 위치를 적는다. 어느 쪽이든 NFR4.261(지어낸 값)과 맞춘다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/nfr-requirements/scalability-requirements.md > NFR1.263 | "캐시 재사용 경로는 저장된 판정 값을 나르므로 재계산이 없다(기존 구조 그대로)"는 사실과 다르다. `u9-traceability/index.ts`의 `CachedChain`·`ChainWithCodeGen`·`IntentTraceSummary`(reuse 맵)에 저장되는 것은 판정 입력인 `hasCodeGenTraceability`뿐이다. 판정은 `index.ts:537`(목록)과 `routes.ts:166`(상세)에서 매번 `decideTraceState`로 다시 계산된다. 따라서 `codeGenReadUncertain`도 이 세 내부 구조에 함께 실어야 한다. 빠뜨리면 캐시 적중 경로와 첫 계산 경로가 다른 값을 내 BR241.4(네 경로 일관성)가 깨진다. | NFR1.263의 문장을 "판정 입력 두 불리언을 캐시에 함께 싣고 판정은 답할 때 계산"으로 고친다. NFR7.261의 네 경로 일관성 시험에는 캐시 재사용(signature 적중) 경로에서 uncertain=true인 경우를 넣는다고 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u26-trace-before/nfr-requirements/security-requirements.md > NFR9.261 | `vitest.config.ts:89`에 `trace-state.ts`가 `['u20-trace-chain']` 소유로 올라 있다. 소유 규칙(team.md: 자기 시험만으로 경로 전체를 덮는 단위)에 따르면, U26이 새 분기를 더한 뒤 그 분기를 `tests/u26-*`에서만 시험하면 u20 범위 실행이 95% 아래로 떨어질 수 있다. 또 파생 함수가 "판정 입력을 만드는 기존 자리"(`index.ts`, 경로 기준 밖)에 놓이면 새 논리가 경로별 95% 기준을 벗어난다. NFR 설계로 미룬 것 자체는 안전하지만, 이 두 위험이 적혀 있지 않다. | NFR9.261에 두 가지를 적어 NFR 설계가 놓치지 않게 한다. 하나는 파생을 경로 기준이 걸린 순수 파일(예: `trace-state.ts`)에 두는 것이다. 다른 하나는 소유 목록을 `['u20-trace-chain', 'u26-trace-before']`로 넓히거나, U20 시험 갱신으로 u20 범위 실행에서도 95%를 유지하는 것 중 하나를 고르는 것이다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 스테이지 정의의 검증 도구 | 없음 | nfr-requirements 스테이지 정의에 실행할 검증 도구가 없다 |
| traceability.json 파싱 | PASS | NFR1~NFR11이 모두 OK 또는 N/A로 덮였고, 대상 id(NFR1.261~263, NFR2.261~262, NFR3.261, NFR4.261, NFR6.261~262, NFR7.261~262, NFR8.261, NFR9.261, NFR10.261, NFR11.261)는 각 파일의 행과 맞는다. NFR5의 N/A(쓰기 0)는 FD와 tech-stack-decisions.md(새 쓰기 없음)에 비춰 타당하다 |
| 코드 대조(record-reader/trace.ts, u9-traceability/index.ts·routes.ts·chain/index.ts, contracts/trace.ts, vitest.config.ts) | 확인 | 첫 번째 Major와 두 Minor의 근거다. NFR3.261의 axe 기준(등급 무관 0건, 라이트·다크)은 team.md와 같다 |

### Summary

상속 주장(새 경로·새 쓰기·새 의존 없음, record-reader 불변, 열거 값 1개 추가)은 FD·C46·코드와 맞고, 추적 범위도 빠짐없이 덮였다. 다만 읽기 불확실성 파생을 "모르면 false"로 고정해 실패 쪽으로 열려 있고, 실제 issue 경로 모양과 맞지 않는 점(Major), 도입 전 행을 e2e에서 만들 원천이 없는 점(Major)은 승인 전에 따져볼 만하다.

**Verdict:** READY
