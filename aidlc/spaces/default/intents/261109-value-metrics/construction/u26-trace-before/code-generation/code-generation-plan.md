# 코드 생성 계획 — u26-trace-before

## Summary

- Builds: 추적 "도입 전" 판정 확장 — `trace-state.ts`의 before-tracing 분기 + 읽기 불확실성 파생 순수 함수(BR241.5), 계약 열거 값 1개(C46), 추적 목록 줄 표시(배지 앞세움·보조 글자 — BR242)
- Touches: src/server/u9-traceability/{trace-state.ts,index.ts,routes.ts}, src/shared/contracts/trace.ts, src/web/u9-traceability/{TraceListPage.tsx,messages.ts}, vitest.config.ts(include), tests/u20-trace-chain(결정표 갱신), tests/u26-trace-before(신설), tests/e2e(명세 1)
- Tests: 단위·통합 약 28개(결정표 네 값 전수·파생 경계 입력·네 경로 일관성·화면 분기·미지 값 폴백) + e2e 1명세(임시 작업 공간·axe 라이트/다크·watchProblems)

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.",
  "scope": "classic",
  "test_strategy": "standard",
  "project_type": "brownfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 첫 인텐트에서 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(첫 인텐트 Q4 = A). 1인 + AI 개발이고, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있어 구현 뒤 테스트가 부담이 가장 적다. 이 방식으로 U1~U8, U9~U14에 이어 직전 인텐트에서 U15~U21도 시험과 함께 끝냈다(지금 시험 파일 306개·단위/통합 시험 1,787개, 끝-끝 시험 133개·명세 파일 21개). 이번에도 이 방식을 바꾸자는 요청은 없다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 작업 단위의 정식 산출물이다. 테스트 없는 작업 단위는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 설계에서 정한 경로별 기준(`vitest.config.ts`의 `PATH_TARGETS` 경로별 95%, **지금 32곳** — 직전 인텐트에서 22 → 32곳으로 늘었고, 신설 순수 파일들은 100%로 들어왔다)도 지킨다. 이 기준들은 단계를 통과시키려고 낮추지 않는다. (직전 Q2)\n- 경로별 기준의 소유 단위는 **자기 시험만으로 그 경로 전체를 덮는 단위**다. 공유 경로의 일부만 건드리는 단위는 소유 단위가 아니며, 그런 경로도 전체 실행과 소유 단위의 실행에서는 늘 95%를 지킨다. (직전 Q2)\n- **접근성 자동 검사(axe)는 등급과 상관없이 위반이 하나라도 있으면 실패**로 본다(가벼움 minor·보통 moderate·중대 serious·심각 critical 모두). 밝은 테마와 어두운 테마 둘 다 검사한다. 인텐트 설명에 \"심각·중대 0건\"처럼 더 느슨한 기준이 적혀 있어도 그것은 최소 조건으로 읽고, 이 기준을 그대로 지킨다. (Q3, 직전 Q1)\n- 화면을 바꾸면서 기존 시험의 기대값(문구·선택자·배치)이 바뀌면, **바뀐 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다.** 시험을 지우거나 약하게 해서 통과시키지 않는다. (Q5)\n- 앞 작업 단위가 만든 화면을 걷어내거나 옮기는 경우에도, 그 화면의 시험이 확인하던 내용(숫자와 그 의미, API 응답 모양, 접근성, 키보드 조작, ko·en 문구)은 새 위치의 시험으로 옮겨 계속 확인한다. 없어진 배치만 확인하던 단언은 새 배치를 확인하는 단언으로 바꾼다. 단언 수는 줄이지 않고, 옮긴 내용과 이유는 코드 요약에 남긴다. (직전 Q3)\n- 시간 제한이 있는 시험이 GitHub Actions에서 흔들리면, 제한 값을 올리지 않고 측정을 안정시켜 고친다(예열, 여러 번 재서 중앙값, 시험 나누기, 재는 구간에서 실제 입출력 빼기). CI 여유 배수는 설계 문서에 적힌 값(2배)만 쓴다. 제한 값 자체를 바꾸려면 요청자와 함께 해당 비기능 요구사항을 고친다. 직전 인텐트에서 실측 시험이 늘자 **perf 프로젝트를 분리해 파일을 한 번에 하나씩 돌리는 장치(`fileParallelism: false`, 지금 시간 시험 4파일)**가 더해졌다 — 같은 원칙(제한은 그대로, 측정을 안정화)의 연장이다. (직전 Q5)\n- 검사는 두 겹이다: (1) 작업 단위를 `main`에 커밋하기 전에 로컬에서 `npm run verify`(린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지, 끝-끝 시험, 묶음 크기 검사)를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 `verify`를 Node 22·24로 다시 돌리고 `npm audit`(high 이상)도 따로 돌린다.\n- **끝-끝 공용 헬퍼(직전 인텐트에서 추가된 장치)**: `tests/e2e/helpers/`에 공용 헬퍼가 모였다 — `problems.ts`의 `watchProblems`(콘솔 오류·페이지 오류·4xx/5xx 응답을 0건으로 단언; 경고는 `watchWarnings`로 기록만), `navigation.ts`의 `ensureNavigationOpen`(1600px 미만에서 접힌 사이드바를 링크 사용 전에 연다), 그리고 기존 `axe.ts`·`csp.ts`·`settings.ts`. 콘솔 오류 감시가 필요한 명세는 `test.use({ channel: 'chromium' })`으로 실제 Chromium 빌드에서 돈다(U14·U21 명세가 선례). 이번 인텐트의 새 화면·바꾼 화면도 같은 헬퍼로 검사한다.\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 시험 도구: 단위·통합은 Vitest(+ `@vitest/coverage-v8`, jsdom + Testing Library), 끝-끝은 Playwright(chromium) + `@axe-core/playwright` 접근성 검사.\n- 묶음 크기 검사(`scripts/check-bundle.mjs`)도 verify의 일부다. 직전 Build and Test 실측으로 **진입 묶음 703,390B / 한도 709,610B(여유 6,220B)** — 이번 인텐트가 화면을 더하면 이 여유 안에서 움직이거나, 직전 인텐트처럼 지연 청크로 나눠야 한다.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(project.md의 Forbidden 규칙, Q10)."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Verify the existing test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Verify the existing test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:55dfd3b88a46b2d26e9a609b65a95b8c06a65085991d32f337cdf74b5a1e6b82",
  "contract_sha256": "sha256:f7a92c5ae74abb7577d03aa4acc197f72940c18e40233371ac945dce074c4f26"
}
```

## 계획 단계 (test-after — 층 구현 뒤 같은 단위에서 그 층 시험)

비즈니스 로직 층(판정·파생)·API/조립 층(네 경로 전파)·화면 층(목록 줄)이 해당하고, 저장 층은 이 단위에 없다. 러너는 기존 Vitest(server·web) + Playwright.

- [x] Step 1. 러너·설정 준비: `vitest.config.ts`의 server 프로젝트 include에 `tests/u26-trace-before/server/**/*.test.ts`, web 프로젝트 include에 `tests/u26-trace-before/web/**/*.test.tsx`를 등록하고, 단위 한정 명령이 도는지 확인. PATH_TARGETS 변경 없음(`trace-state.ts` 소유 `u20-trace-chain`·기준 95% 유지 — NFR 설계)
- [x] Step 2. 계약: `src/shared/contracts/trace.ts`의 `TRACE_STATES`에 `'before-tracing'` 추가 (C46 — 기존 필수 필드·기존 값 불변)
- [x] Step 3. 판정·파생 구현: `src/server/u9-traceability/trace-state.ts` — `decideTraceState`에 before-tracing 분기(BR241.2: 완료+기록 있음+추적 기록 없음+읽기 확실일 때만), 읽기 불확실성 파생 순수 함수 추가(BR241.5: 전체 `records.issues` + `intentDirRelative` 입력, too-many-files·construction 아래/자체/빈 경로의 unreadable-file·too-large·invalid-json·unsafe-path·판단 불가 → true; 완화는 확실할 때만)
- [x] Step 4. 판정·파생 시험: `tests/u20-trace-chain/server/trace-state.test.ts` 갱신 — 결정표 세 값 → 네 값 전수(U20 AC7.3.2를 교정 칸에 한해 대체 — FD 상류 AC 갱신), BR241.5 경계 입력 전수(작업 공간 기준 경로, `construction`·`''` 경로, unsafe-path, 200건 초과 — 자르기 전 전체에서 파생, 빈 issues는 false). 단언 수 불변, 이유는 code-summary에. u20 범위 실행으로 `trace-state.ts` 전체 커버 유지
- [x] Step 5. 조립·네 경로 구현: `src/server/u9-traceability/index.ts` — 파생 호출을 `readChain`·`readSummary`(hasCodeGenTraceability 계산 옆)에 추가, `codeGenReadUncertain`을 `IntentTraceSummary`(재사용 맵·`EMPTY_SUMMARY`·`summaryOf`)·`CachedChain`(LRU)·`ChainWithCodeGen`(`reading` 맵·`chainOf`·`cached()`·`view()` 반환형)에 동승, `buildList`의 판정 입력에 전달. `routes.ts` — 상세 응답의 판정 입력에 저장된 값 전달(재계산 없음)
- [x] Step 6. 조립 시험: `tests/u26-trace-before/server/four-path-consistency.test.ts` — 네 경로(목록·상세·재사용 적중·LRU 적중)가 같은 스냅샷에 같은 값, 상세→목록 교차 경로와 LRU 적중 경로의 uncertain=true 사례, 기존 집계 값(게이지·끊김·정렬) 불변 (약 8개)
- [x] Step 7. 화면 구현: `src/web/u9-traceability/TraceListPage.tsx` — before-tracing 줄 분기(배지는 인텐트 열 이름 앞 — not-yet 배지 방식, 상위·하위·NFR 비율 칸은 바 없는 "0/8" 보조 글자, 끊김 칸은 강조 없는 보조 글자, 배지 외 설명 문구 없음 — BR242.1~3). `messages.ts` — ko "도입 전" / en "Before tracing". 펼침 상세·요약 줄·추적 탭은 불변(BR243.2 — 미지 값은 분기에 안 걸려 자연 폴백)
- [x] Step 8. 화면 시험: `tests/u26-trace-before/web/trace-list-row.test.tsx`(AC6.1.1~3·배지 ko·en·기존 분류 줄 불변 — 약 7개) + `tests/u26-trace-before/web/unknown-fallback.test.tsx`(미지 값 주입 — 목록 줄·펼침 상세·요약 줄·추적 탭 폴백, 약 4개)
- [x] Step 9. e2e: `tests/e2e/u26-trace-before/before-tracing.spec.ts` — `buildWorkspace`로 임시 작업 공간(지어낸 완료 인텐트 1개: 설계·검증 traceability 있음, 코드 생성 traceability 없음) → `POST /api/v1/sources` + real 모드 → 목록에서 배지·보조 글자 확인 → axe 라이트·다크 0건 → `reset` 원복. `watchProblems`·`ensureNavigationOpen`·`test.use({ channel: 'chromium' })` (trace.spec.ts 선례 — 커밋되는 기록 폴더 없음)
- [x] Step 10. 실측 확인(FD 실측 확인 단계): 실제 모드로 로컬 실행해 실측 두 사례(`starter-kit-polish`·`intent-coach-chatbot`)의 판정 결과와 읽기 문제 유무를 확인하고 **요약만** code-summary에 기록(사내 데이터 커밋 금지). 읽기 문제로 traced에 머무는 사례가 나오면 요청자에게 보고
- [x] Step 11. 단위 범위 시험 실행 + `npm run verify` 완주 — 기존 시험 전부 녹색, 진입 묶음 실측(한도 709,610B, 직전 703,696B)을 기록
- [x] Step 12. 문서·추적: code-summary.md(결정·실측·기대값 갱신 이유·편차), source-manifest.json, traceability.json(AC6.x·BR24x·NFRx.26y → 실제 파일)

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 2 | C46 (US6.2의 응답 모양) |
| 3·4 | US6.2 (AC6.2.1), US6.3 (AC6.3.2) — BR241.1~241.5 |
| 5·6 | BR241.4 네 경로 일관성, BR243.3 집계 불변, NFR1.263 캐시 동승 |
| 7·8 | US6.1 (AC6.1.1~3), US6.3 (AC6.3.1·6.3.3) — BR242.1~242.4, BR243.1~243.2 |
| 9 | NFR3.261 (axe), AC6.1.x의 끝-끝 확인 |
| 10 | FD 실측 확인 단계 (questions 가정 1 검증, NFR4.261) |
| 11·12 | 검증·추적 의무, NFR10.261 묶음 실측 |

## Assumptions & Open Questions

- 없음.
