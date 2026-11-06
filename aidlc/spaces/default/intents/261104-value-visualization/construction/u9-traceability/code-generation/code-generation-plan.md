# 코드 생성 계획 — U9 요구사항 추적

## Summary

- Builds: 인텐트마다 요구사항 → 스토리 → 구성 요소·작업 단위 → 인수 기준·업무 규칙 → 파일 → 판정 사슬(읽기·계산·API 셋), 추적 탭(게이지·배지·읽기 문제·키보드 트리), 요약 탭 추적 요약 줄, 메뉴 "추적" 목록(쉬는 때 미리 만들기), 샘플 인텐트 셋의 지어낸 추적 기록
- Touches: `src/server/record-reader/{trace.ts, trace-limit.ts, index.ts, types.ts}`, `src/server/u9-traceability/`(새), `src/server/main.ts`, `src/shared/contracts/trace.ts`, `src/web/u9-traceability/`(새), 화면 단위 등록 목록, `demo/workspaces/`(세 인텐트), `eslint.config.js`, `vitest.config.ts`, `tests/u9-traceability/`·`tests/e2e/u9-traceability/`(새), 기존 시험 기대값
- Tests: 새 시험 파일 약 20개 130여 개(읽기·제한 도구·사슬·게이지·nodePath·경로·캐시·화면, 경로 기준 셋 95%), 규모·메모리 시험(인텐트 2,000개 생성기), 끝-끝 1개 파일(추적 탭·목록·키보드·axe 라이트·다크·CSP), 기존 시험은 값만 고침(확인 수 유지)

> 입력: `construction/u9-traceability/functional-design/{entities.md, rules.md BR90.1~BR94.2, functional-spec.md, frontend-components.md 6·7절}`, `nfr-requirements/`(NFR1.31~NFR11.32), `nfr-design/{performance-design.md 1~7절, security-design.md, reliability-design.md, observability-design.md, logical-components.md 1~5절}`, `infrastructure-design/{infrastructure-specification.md, monitoring-design.md, cicd-pipeline.md}`, `inception/contract-design/contract-summary.md`(C15~C18, C25~C27), `inception/domain-design/decisions.md`(ADR-004와 보충), `inception/units-generation/unit-of-work.md`(U9), `inception/requirements-analysis/requirements.md`(FR1), `inception/refined-mockups/`(mockups.md 2.5·3절, interaction-spec.md TraceGauge·TraceTree), `construction/u10-visual-kit/`(TraceGauge·StatusBadge·공통 색), `construction/u12-dashboard-hero/code-generation/code-summary.md`(진입 묶음 696,218B, 여유 13,392B).
>
> 이 단위가 구현하는 스토리: US1.1, US1.2, US1.3, US1.4, US1.5, US5.1의 추적 요약 줄(AC5.1.2 일부).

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
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 첫 인텐트에서 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(이전 Q4 = A). 1인 + AI 개발이고, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있어 구현 뒤 테스트가 부담이 가장 적다. 이 방식으로 U1~U8을 시험과 함께 끝냈다(시험 파일 142개, 끝-끝 명세 8개). 이번에도 이 방식을 바꾸자는 요청은 없었다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 작업 단위의 정식 산출물이다. 테스트 없는 작업 단위는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 설계에서 정한 경로별 기준(지금 `vitest.config.ts`의 95% 다섯 곳)도 지킨다. 이 기준들은 단계를 통과시키려고 낮추지 않는다.\n- **접근성 자동 검사(axe)는 등급과 상관없이 위반이 하나라도 있으면 실패**로 본다(가벼움 minor·보통 moderate·중대 serious·심각 critical 모두). 밝은 테마와 어두운 테마 둘 다 검사한다. (Q3)\n- 화면을 바꾸면서 기존 시험의 기대값(문구·선택자·배치)이 바뀌면, **바뀐 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다.** 시험을 지우거나 약하게 해서 통과시키지 않는다. (Q5)\n- 검사는 두 겹이다: (1) 작업 단위를 `main`에 커밋하기 전에 로컬에서 `npm run verify`(린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지, 끝-끝 시험, 묶음 크기 검사)를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 `verify`를 Node 22·24로 다시 돌리고 `npm audit`(high 이상)도 따로 돌린다.\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 시험 도구: 단위·통합은 Vitest(+ `@vitest/coverage-v8`, jsdom + Testing Library), 끝-끝은 Playwright(chromium) + `@axe-core/playwright` 접근성 검사.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(project.md의 Forbidden 규칙, Q10)."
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
  "input_sha256": "sha256:6186a2cee04e2f88a7df7904a4d079852a16cf1213e41309da9c99b6a80e15cf",
  "contract_sha256": "sha256:f01ba719ee90a5b75bdec549e735ee94d30be99789caa5c5165cdb97eec524b3"
}
```

층 대응: "Data model"은 공유 응답 타입(C15~C17)과 샘플 추적 기록, "Repository / data access"는 record-reader의 추적 읽기와 제한 도구, "Business logic"은 사슬·게이지·nodePath 계산, "API"는 TraceIndex(캐시·미리 만들기·재시도)와 경로 셋, "Frontend"는 추적 탭·트리·요약 줄·목록이다.

## 단계

### 틀과 설정

- [x] **Step 1. 시험 설정 먼저(NFR9.31·9.32).** `vitest.config.ts`: server include `tests/u9-traceability/server/**/*.test.ts`와 `tests/u9-traceability/web/**/*.test.ts`, server exclude에 `tests/u9-traceability/server/memory/**`, web include `tests/u9-traceability/web/**/*.test.tsx`, memory 프로젝트 include `tests/u9-traceability/server/memory/**/*.test.ts`. `PATH_TARGETS`에 `src/server/record-reader/trace.ts`, `src/server/u9-traceability/chain/**`, `src/web/u9-traceability/tree-model.ts` 각 95%·소유자 [u9-traceability]. `tests/u10-visual-kit/server/vitest-config.test.ts`: 전체 기준 수 11 → 14(이유 기록), u9 범위 기준 셋·include·exclude 확인 줄을 더함.
- [x] **Step 2. 시험 실행기 확인.** `npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts`가 통과하고 `npx vitest run tests/u9-traceability`가 (아직 파일이 없어) "No test files found"로 끝나는지 확인. 명령은 `unit-test-instructions.md`대로.
- [x] **Step 3. ESLint(security-design 5절).** `eslint.config.js`: `src/server/u9-traceability/**` 블록(record-reader는 `index.ts`로만, U4~U8 서버 폴더 금지, U3는 `directory.ts`만, 쓰기 fs·네트워크·child_process 금지 — 지난 서버 단위 블록 목록 재사용), `src/server/u9-traceability/chain/**` 시계·fs 금지 블록. 웹 블록은 지난 그대로.

### 데이터 모양과 샘플 기록 (Data model)

- [x] **Step 4. 구현.** `src/shared/contracts/trace.ts`: TraceView, FrGauge, NfrGauge, TraceNodeView, TraceReadReason, TraceNodeKind·Status, 노드 응답·목록 줄 모양, `TRACE_REQUIRED_FIELDS`, `TRACE_LIST_REQUIRED_FIELDS`, C16 nodePath 정규식 상수, contracts `index.ts`에서 내보냄. 샘플 기록(BR94.1): `demo/workspaces/orders/aidlc/spaces/default/intents/260902-order-history-export/`(inception 둘, construction/u1-export-api/{functional-design,code-generation}, construction/u2-export-ui/functional-design, construction/build-and-test/build-and-test-summary.md — 이어진·끊긴·미룸·해당 없음·알 수 없는 상태, 판정 Met·Not Met·Unverified·N/A, T 팀 목표 둘, 상위 NFR ID 판정 줄), `demo/workspaces/insights/aidlc/spaces/default/intents/260810-usage-metrics-pipeline/`(거의 다 이어짐 + 끊김 하나), `demo/workspaces/orders/aidlc/spaces/payments/intents/261020-refund-automation/`(inception 둘 + construction/u1-refund-rules/{functional-design,nfr-requirements}, code-generation 없음 → 진행 중). 상태 파일·감사 기록은 바꾸지 않는다. 지어낸 값만.
- [x] **Step 5. 시험.** `tests/u9-traceability/server/contracts.test.ts` 4개(REQUIRED_FIELDS 둘, enum 값, nodePath 정규식 맞음·틀림 벡터). `demo-trace-data.test.ts` 4개(세 인텐트에만 trace 파일, 상태 파일·감사 기록 바이트 그대로(git 해시 비교 또는 내용 비교), 이메일·전화·금지 이름 0건(AC1.5.2), JSON 모양 유효).

### 읽기 (Repository / data access)

- [x] **Step 6. 구현.** `src/server/record-reader/trace-limit.ts`: `createTraceLimiter(max)` — `run(job, signal)`, 대기 중 abort → 대기열에서 빼고 AbortError, 실행 중 abort는 끝난 뒤 finally로 자리 반환, 동시 상한. `src/server/record-reader/trace.ts`: `readIntentTrace(target, { fs, limiter, signal })`(BR90.1~BR90.4, performance-design 1절 경로 하나: readdir → 있는 파일만 openInside → stat → `read(0, min(size, 한도+1))` → close finally, 한도 상수 넷, unitFolders(단계 이름 폴더 제외, 단위 단계 폴더가 있는 것만), 200개·16MB, JSON 해석·글자만·중복 id, 판정 표 머리 7칸·이스케이프 `|`·표 끝). `types.ts`: ReadIssueReason에 too-large·invalid-json·matrix-row-shape·too-many-files, `UNREADABLE_REASONS`에 더함. `index.ts`: readIntentTrace·createTraceLimiter·한도 상수·IntentTraceRecords 내보냄(C18, unitFolders 포함).
- [x] **Step 7. 시험.** `tests/u9-traceability/server/trace-limit.test.ts` 6개(동시 상한, 대기 중 abort → 자리 안 씀, 실행 중 abort → 끝난 뒤 반환, 던지는 job도 반환, 순서, 신호 이미 끊김). `read-trace.test.ts` 8개(정해진 경로만·없는 파일 무시, unitFolders(단계 폴더 섞인 실제 모양), 루트 밖 링크 unsafe-path, 1MB·2MB 경계 위·아래, stat 크기와 실제 크기 다른 대역, 200개 too-many-files, 16MB 넘는 파일부터 too-large, AbortError). `parse-trace.test.ts` 6개(깨진 JSON invalid-json, 글자 아닌 항목 broken-line, 모르는 필드 버림, ids는 requirements-analysis만·중복 처음 것, stage 없으면 폴더 이름, 같은 id 두 줄 모두 돌려줌). `parse-matrix.test.ts` 6개(AC1.1.6 칸 수 다른 줄 하나만 빠짐·문제 1, 머리 7칸 아님 → 표 전체 빠짐, 이스케이프 `|`, 표 끝(빈 줄·다른 제목), 제목 없음 → 빈 rows, 지난 인텐트 판정 표 274줄 읽힘(Met 272·N/A 2)). `read-status.test.ts` 2개(새 이유 값이 unreadableLines에 셈, 지난 샘플 숫자 그대로).

### 사슬 계산 (Business logic)

- [x] **Step 8. 구현.** `src/server/u9-traceability/chain/`: `stage-state.ts`(BR91.1 — SKIP·S·줄 없음 → skipped, 공백·-·?·R → pending, x·모르는·체크리스트 비었음 → done, 파일 있음이 먼저), `links.ts`(BR91.2~BR91.4 — 고리 상태, 요구사항·스토리·구성 요소·작업 단위·U{n} 폴더, AC 이름 규칙·단위마다, 업무 규칙·파일 형제, 코드·시험에 닿음), `nfr.ts`(BR91.5 — 상세 NFR, 상위 NFR ID 판정 줄, 묶음 셋 늘 있음), `merge.ts`(BR91.6 — 합치기, 상태 올리기, 끊김 고리 키 셈), `gauges.ts`(BR91.7·BR91.8 — 하위·상위 FR 판정 순서·결정 표, FR·NFR 게이지, rollup), `node-path.ts`(BR91.10 — pct, 긴 글자에서 자식 경로, h: 해시 `node:crypto`, 글자 상한·truncated), `index.ts`(`buildChain(records, checklist, intentDir)` → TraceChain: 색인 한 번, roots, byPath, 게이지, brokenCount, unknownValueCount, hasTrace(BR91.9)). 순수 — 시계·fs 없음.
- [x] **Step 9. 시험.** `tests/u9-traceability/server/stage-state.test.ts` 6개(SKIP, S, 줄 없음, 공백·-·?·R, x·모르는 mark, 체크리스트 빔 → done, 파일 있으면 판단 안 함). `links.test.ts` 8개(AC1.2.2 나란한 두 가지·파일 종류, AC1.2.6 단위 폴더 없음·둘, 하위 없는 상위 FR, 고아 하위 FR, AC1.2.7 묶음, AC1.2.8 두 단위, 기능 설계 N/A·코드 생성 OK → 이어짐, OK인데 빈 target → 알 수 없음). `nfr.test.ts` 6개(AC1.2.9 두 묶음, 상위 NFR ID 판정 줄, AC1.3.5 알 수 없는 판정, AC1.3.6 판정 글자, 빈 묶음 셋, 단위마다 상세 NFR). `gauges.test.ts` 8개(AC1.1.4 상위 2/3·하위 4/5·해당 없음 2·끊김 1, AC1.1.5 진행 중 1·판정할 수 없음 1·상위 0/1, AC1.1.2, 미룸 하위 → 분모에 듦, 같은 스토리 하위 셋 끊김 → 1, 트리 줄 partial 대 게이지 broken, rollup 정의, AC1.1.1 지난 인텐트 기록 대조(NFR 272/274·N/A 2, 하위 FR linked 66·broken 1·N/A 1)). `node-path.test.ts` 6개(문법 벡터, 같은 내용 같은 경로, 512자 넘으면 h:, 긴 부모 아래 자식 경로가 정규식에 맞음, pct 특수문자, 글자 상한·truncated). `chain-states.test.ts` 6개(AC1.3.1 끊김, AC1.3.2 건너뜀, AC1.3.3 진행 중, AC1.3.4 추적 정보 없음, AC1.3.7 진행 기록 없음 → 끊김, AC1.3.8 깨진 파일 하나만 빠짐). `demo-chains.test.ts` 3개(세 샘플 인텐트 기대 게이지 — AC1.5.1 이어진·끊긴 사슬 각각 하나 이상).

### 서비스와 경로 (API)

- [x] **Step 10. 구현.** `src/server/u9-traceability/index.ts`: TraceIndex — 출처마다 추적 제한 도구(동시 4), `createSafeFs(rootPath, fsFor?.(source) ?? nodeSafeFs)`, 인텐트마다 AbortController(10초) + 스냅샷 signal(`AbortSignal.any`), 상세 LRU(20개·50,000줄), 인텐트 요약 재사용 Map(signature = 파일 경로·크기·mtimeMs + 체크리스트 해시), 목록 요약(스냅샷당), 읽는 중 Map(캐시 넣은 뒤 지움), 한 스냅샷 읽기 5번·AbortError 잡아 재시도·409, 요청 때 snapshotId 비교와 1초 감시(옵션 `watchMs`), 쉬는 때 미리 만들기(옵션 `idleMs` 기본 5초, 사슬은 LRU에 안 넣음, 인텐트마다 `setImmediate` 양보), `start()`·`close()`(타이머 멈춤, abort, 진행 중 약속 기다림), 로그(trace-built·trace-slow·trace-list-built·trace-list-slow·trace-retry-exhausted, `slowMs`·`listSlowMs`). `routes.ts`: 세 경로(querystring 스키마 `additionalProperties: false`, path 재확인, 400·404·409, `cache-control: no-store`, meta, 읽기 문제 상대 경로·처음 200, trace-invalid-input). `register.ts`: `createU9({ store, directory, logger, fsFor?, watchMs?, idleMs?, now? })` → `{ routes, index, start, close }`. `src/server/main.ts`: createU9 연결, listen 성공 뒤 `u9.start()`, 정상 종료·listen 실패 경로 둘 다 `app.close()` 앞에 `await u9.close()`.
- [x] **Step 11. 시험.** `tests/u9-traceability/server/routes.test.ts` 8개(C15 모양·no-store, C16 자식 200/100·nextOffset, C17 줄 모양·정렬(끊김 많은 순·이름순)·추적 정보 없음 줄, 모르는 쿼리·path 문법·offset 400 값 없음, 없는 인텐트·없는 줄 404, 경로 형태 nodePath → 404·fs 호출 0, 읽기 문제 상대 경로·절대 경로 없음, 로그 줄에 값 없음). `trace-index.test.ts` 8개(같은 인텐트 동시 요청 → 읽기 1번, 캐시 있음 두 번째는 안 읽음, LRU 20개·50,000줄 밀어내기, 목록 만들기가 상세 LRU를 밀어내지 않음, 스냅샷 바뀜 → AbortError 잡아 재시도·5번 → 409, 옛 스냅샷 결과 캐시 안 넣음, 한 인텐트 10초 초과(대역) → 그 인텐트만 읽기 문제·같은 출처 다른 인텐트 정상, 인텐트 요약 재사용(signature 같음 → 안 읽음, 다름 → 다시)). `prebuild.test.ts` 5개(쉬는 시간 뒤 목록 미리 만들기, 쉬는 중 또 바뀌면 끊고 이어 쓰기, 요청이 먼저 오면 진행 중 약속 기다림, 옵션 주입 짧은 시간, close 뒤 타이머·진행 중 읽기 없음·listen 실패 경로에서도). `lint-boundaries.test.ts` 4개(가~라). `tests/u9-traceability/fixtures/trace-world.ts`(임시 폴더에 실제 기록 형식 인텐트 2,000개 — 20개 큰(파일 50·coverage 1,900·판정 300), 1,980개 작은(파일 10·coverage 200·판정 50), 상태 파일 포함, 고정 시드, 지어낸 값) + `trace-scale.test.ts` 4개(beforeAll 180초, 시험마다 60초 — 미리 만들기 전체 ≤ 5,000ms, 미리 만든 뒤 목록 ≤ 300ms, 인텐트 10개 바뀐 다시 만들기 ≤ 1,000ms, 만들기 중 `/status` ≤ 250ms; 상세 C15 첫 ≤ 500ms·C16 캐시 ≤ 30ms·큰 인텐트 사슬 ≤ 200ms·응답 ≤ 1MB; 다시 읽기와 겹침은 시간만 기록; `CI === 'true'` 두 배). `tests/u9-traceability/server/memory/trace-memory.test.ts` 2개(gc 뒤 목록 요약 ≤ 60MB·만드는 중 최대 ≤ 200MB, LRU 50,000줄 상한).

### 화면 (Frontend)

- [x] **Step 12. 구현.** `src/web/u9-traceability/`: `status-meaning.ts`(C15 대응표 → U10 공통 색 이름), `tree-model.ts`(순수 `visibleRows`, `nextFocus`(↑↓→←Home·End), `badgeCounts`, `summaryText`), `api.ts`(fetchTrace, fetchTraceNodes, fetchTraceList), `TraceTab.tsx`(게이지 셋 TraceGauge — 분모 0 빈 상태, 배지 줄(하위 FR 게이지 수·brokenCount·NFR 수·읽기 문제 합), 읽기 문제 Alert + ExpandableSection(상대 경로·정해진 이유 문구), 추적 정보 없음, 오류·다시 시도, dataVersion 다시 부르기·펼침 다시 펼치기·404 접기, 트리 머리 도움말 "인수 기준은 단위 기록에 나온 것만 보입니다"), `TraceTree.tsx`(role tree/treeitem, aria-level·expanded·setsize·posinset, roving tabindex, Enter·Space·클릭, [더 보기] 100개씩, [모두 접기], 줄 C16 실패만 그 줄 아래, 글자로만), `TraceSummaryLine.tsx`(한 줄 글자 + [추적 탭에서 보기] `?tab=trace`, 추적 정보 없음, 불러오지 못함), `TraceListPage.tsx`(Table + Pagination 50 + ProgressBar 값 글자, 완료 "✓ 완료", 추적 정보 없음 줄, 줄 누르기·Enter → `/intents/<key>?tab=trace`), `messages.ts`(ko·en), `register.ts`(slots `intent.detail.trace`·`intent.detail.traceSummary` lazy, 라우트 `/trace` lazy, 메뉴 `u9.menu.trace` order 36). 화면 단위 등록 목록에 U9를 더함.
- [x] **Step 13. 시험.** `tests/u9-traceability/web/tree-model.test.ts` 8개(보이는 줄, ↑↓, → 펼침·첫 자식, ← 접음·부모, Home·End, 더 보기 반영, 배지 수, 요약 글자). `status-meaning.test.ts` 4개(trace.*·verdict.* 대응, 판정 줄, 모르는 값 → 알 수 없음, 단위 폴더 없음). `trace-tab.test.tsx` 8개(AC1.1.1 게이지 숫자 글자, AC1.1.3 "코드·시험 연결" 글자·"시험 통과" 없음, 배지 줄 수, 읽기 문제 상자(0이면 없음), AC1.3.4 추적 정보 없음·오류 알림 없음, 오류·다시 시도, dataVersion 다시 부르기·펼침 유지·404 줄만 접기, 분모 0 빈 상태). `trace-tree.test.tsx` 8개(AC1.2.1 처음 모두 접힘, AC1.2.4 키보드 이동·펼침·접음, Tab 정지 하나, AC1.2.3·AC1.2.5 더 보기 100개씩·사라짐, C16 실패 줄만, 마크업 글자 벡터 글자로만, ARIA 속성, 모두 접기). `summary-line.test.tsx` 4개(AC5.1.2 한 줄 글자, 추적 정보 없음, 불러오지 못함, 링크 `?tab=trace`). `trace-list.test.tsx` 6개(AC1.4.1 칸·추적 정보 없음 줄, 50줄 쪽 나누기, AC1.4.2 줄 누르기·Enter → 주소, 완료 표시, ProgressBar 값 글자, 오류·다시 시도). 기존 시험 기대값: U11 탭 시험의 "trace 자리를 채우는 단위가 없으면 탭 없음"은 시험 앱에서 U9 등록을 빼는 방식으로 같은 조건(값만), 메뉴·산출물 수를 세는 시험이 있으면 값만(frontend-components 7절 — grep으로 확정, 이유 기록).

### 끝-끝과 확인

- [x] **Step 14. 끝-끝.** `tests/e2e/u9-traceability/trace.spec.ts`: 샘플 모드 260902-order-history-export 추적 탭 게이지·배지·트리 첫 줄 1초(AC1.1.1·AC1.5.1 이어진·끊긴 사슬), 키보드만으로 펼치기·이동(AC1.2.4), 첫째·둘째 층 펼치기 100ms, 메뉴 "추적" 목록 3초·줄 누르기 → 추적 탭(AC1.4.1·1.4.2), 요약 탭 추적 요약 줄, axe 상태 목록(게이지·배지·읽기 문제 상자 펼침·트리 펼침·더 보기·추적 정보 없음·목록) 라이트·다크 모든 등급, `watchCsp` 0건, 시간은 페이지 안 `performance.now()` + MutationObserver, `CI === 'true'` 두 배. 기존 끝-끝(시연 8장면·산출물·메뉴)이 깨지면 값만 고침(이유 기록).
- [x] **Step 15. 단위 범위 실행.** `unit-test-instructions.md`의 명령으로 U9 시험 전부 통과, 경로 기준 셋 줄 커버리지 기록, 규모 시험 측정값 기록. 미리 만들기 전체가 5초를 넘으면 멈추고 측정값과 함께 보고(한도를 늘리지 않음).
- [x] **Step 16. 전체 확인.** `npx prettier --write`(바꾼 파일), `npm run verify` 통과(경로 기준 열넷, 진입 묶음 한도, axe 모든 등급).
- [x] **Step 17. 기록.** `code-summary.md`(바꾼 파일, 시험 수, 커버리지, 성능·메모리 측정값, 진입 묶음 증가분, 기존 시험 기대값 변경과 이유, 샘플 데이터 추가 내용), `traceability.json`, `source-manifest.json`.

## 스토리 → 단계

| 스토리 | 단계 |
|---|---|
| US1.1 검증 커버리지 게이지 | Step 6~13, 14 |
| US1.2 추적 트리 펼치기 | Step 8~13, 14 |
| US1.3 끊김·미룸·해당 없음 | Step 6~9, 12~14 |
| US1.4 인텐트별 추적 목록 | Step 10~13, 14 |
| US1.5 샘플 추적 데이터 | Step 4, 5, 9, 14 |
| US5.1 추적 요약 줄(AC5.1.2 일부) | Step 12, 13, 14 |

## 지키는 것

- 새 실행 의존 0개, CSP·바인딩 그대로, 지난 API 응답 값 그대로(record-reader·contracts는 더하기만).
- 샘플 상태 파일·감사 기록 그대로(다른 화면 숫자 그대로). 시험 데이터는 지어낸 값(project.md).
- 기존 시험 기대값 변경은 값만, 확인 수 유지, 이유는 코드 요약에.
- `deferred-backlog.md` 처리 표시(AC1.5.3)는 이 단위가 아니라 인텐트 마무리 때(BR94.2).
- 커밋은 `npm run verify` 통과 뒤 `main`에 하나, 푸시(team.md).
