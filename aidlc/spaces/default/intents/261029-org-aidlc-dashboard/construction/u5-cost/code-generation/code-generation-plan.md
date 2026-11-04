# 코드 생성 계획 — U5 비용

## Summary

- Builds: 단계 완료 기록의 비용 읽기·합산(센트 정수, (클론, 단계) 마지막 기록, 정보 없음 이유 넷), 비용 API 둘, 비용 화면(기간·범위·합계 표·순위·비중 막대), 대시보드·프로젝트·팀·인텐트 목록의 비용 칸
- Touches: 새로 `src/server/u5-cost/**`, `src/web/u5-cost/**`, `tests/u5-cost/**`, `tests/e2e/u5-cost/**`; 바꿈 `src/server/main.ts`(등록 한 줄), `eslint.config.js`, `vitest.config.ts`, `.prettierignore`(한 줄), `README.md`, 칸이 채워져 기대값이 바뀌는 U3 화면 시험
- Tests: Vitest 단위·통합 약 75개(구성 요소 10개 × 5~8개, 성질 시험 500조·성능·메모리·린트 경계 포함) + Playwright 끝-끝 7개, U1~U4 시험 439개는 그대로 통과(칸 기대값만 고침)

## 입력과 방식

> 입력: `construction/u5-cost/functional-design/`(entities.md, rules.md BR36~BR43, functional-spec.md W22~W25), `construction/u5-cost/nfr-requirements/`(NFR1.45~NFR1.51, NFR2.29~NFR2.31, NFR5.7, NFR6.41~NFR6.47, NFR7.12~NFR7.13, NFR8.5, NFR9.12, NFR10.7, NFR11.7), `construction/u5-cost/nfr-design/`(logical-components.md, security-design.md, performance-design.md, scalability-design.md, reliability-design.md, observability-design.md), `construction/u5-cost/infrastructure-design/`(infrastructure-specification.md, monitoring-design.md, cicd-pipeline.md), `inception/contract-design/contract-summary.md`(C6과 U5 더함, C9, C11, C13), `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`(FR8), U1~U4 코드(`src/**`, `tests/**`), 기록 도구 `.claude/tools/aidlc-usage.ts`(형식만 참고, 내용은 옮기지 않음).
>
> 방식: 테스트 후작성(test-after). 층마다 구현한 뒤 같은 단계 안에서 그 층의 테스트를 쓰고 돌린다. 새 실행 의존은 없다. GitHub Actions 파일은 뒤의 CI Pipeline 단계가 만든다.
>
> 다른 단위 파일을 바꾸는 것(설계에서 정한 것만): `src/server/main.ts`에 `createU5` 등록 한 줄, `eslint.config.js`(U5 블록과 다른 단위의 U5 내부 import 금지), `vitest.config.ts`(include, ledger 95% 경로 기준), 사람의 파일 `.prettierignore`에 고정 입력 폴더 한 줄, `README.md`, 칸이 채워져 기대값이 바뀌는 U3 화면 시험(확인 수는 줄이지 않음). U1 `errors.ts`·`app.ts`, U3·U4 소스는 고치지 않는다.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.",
  "scope": "mvp",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(Q4 = A). 1인 + AI로 약 한 달이라는 일정과, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있다는 점에서 구현 뒤 테스트가 부담이 가장 적다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 Bolt의 정식 산출물이다. 테스트 없는 Bolt는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 이 기준은 단계를 통과시키려고 낮추지 않는다. (Q5)\n- 검사는 두 겹이다: (1) Bolt를 `main`에 병합하기 전에 로컬에서 린트·테스트·커버리지 검사를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 검사를 다시 돌린다. (Q5)\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(`discovered-rules.md`의 Forbidden 규칙, Q10).\n- 테스트·커버리지 도구는 기술 스택이 정해지는 단계에서 그 언어의 표준 도구로 정한다."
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
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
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
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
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
  "input_sha256": "sha256:e8035f40ac69659d050516d32264c57494c60a7a35f607150d87bce8356aebdc",
  "contract_sha256": "sha256:a9bf2f001b3b78e9cee0ff656fbd6e631dea2b2136e1b9421bbdd5e1b7955ca0"
}
```

## 단계

### Step 1: 틀, 계약 타입, 경계 설정
- [x] 폴더 틀: `src/server/u5-cost/{ledger/,index.ts,routes.ts,register.ts}`, `src/web/u5-cost/{slots/,register.ts}`
- [x] `src/shared/contracts/cost.ts` + `index.ts` 내보내기: C6 `CostSummary`·`CostRow`·`RankRow`·`ShareRow`·`IntentCostItem`(계약 요약의 U5 더함 그대로, 금액은 글자) + `COST_REQUIRED_FIELDS`, `NoInfoReason`(unknown-harness, other-harness, no-completed-stage, no-cost-record)
- [x] `eslint.config.js`: logical-components.md 경계 규칙의 블록 셋 — (1) `src/server/u5-cost/**` 파일·네트워크 import 금지 + `no-restricted-globals`(fetch, XMLHttpRequest, WebSocket) + U4 블록과 같은 동적 로드·런타임 RegExp 금지(기존 목록 모두 다시 적음), (2) `src/server/u5-cost/ledger/**`에 시계 선택자(`Date.now`, 인자 없는 `new Date()`) 추가, (3) 다른 서버 단위·`src/web/**`에서 `server/u5-cost/*` import 금지, `server/u5-cost/index.ts`만 허용

### Step 2: 시험 도구 준비와 단위 범위 명령
- [x] `vitest.config.ts`: `server` include에 `tests/u5-cost/server/**/*.test.ts`·`tests/u5-cost/web/**/*.test.ts`, exclude에 `tests/u5-cost/server/memory/**`, `web` include에 `tests/u5-cost/web/**/*.test.tsx`, `memory` include에 `tests/u5-cost/server/memory/**/*.test.ts`. `thresholds`에 `'src/server/u5-cost/ledger/**': { lines: 95 }` 추가(전체 80·time-rules 95 그대로)
- [x] `tests/u5-cost/fixtures/`: `real-shape/`(지어낸 STAGE_COMPLETED 조각: 반올림 차이 4.33 + 0.42 / 4.76, `Cost USD: null`, `모델=null`, 같은 클론 같은 단계 둘, Unit만 다른 둘, 줄어드는 누적값, 클론 둘, 기간 밖, 깨진 값 `-1`·`1e3`·`4.761`·30자리, By Model 없음, Kiro 인텐트 1건 + Claude Code 2건($4.76, $1.52)의 AC3.3.1 입력), `cost-builder.ts`(작은 스냅샷 인텐트와 IntentSummary 만들기, U4 `timeline-builder.ts` 방식), `synth-cost.ts`(설계 한계 규모, 시드 고정, 파일 없이 코드로 생성)
- [x] 빈 시험 대신 고정 입력 확인 시험 하나로 `npx vitest run tests/u5-cost`가 도는지 확인(unit-test-instructions.md의 명령)

### Step 3: 업무 논리 층 — 금액·필드·기간 구현 (BR36.3~BR36.5, BR38.1·BR38.2, BR39.1, NFR6.47, NFR8.5)
- [x] `ledger/money.ts`: `parseCents`(정규식 `^\d+(\.\d{1,2})?$`, 정수부 8자리 이하, 안전 정수), `formatUsd`('4.76', '-0.01'), `addCents`(안전 정수 불변식, 넘치면 마지막 값을 빼고 broken 표시, 상한 주입 가능)
- [x] `ledger/fields.ts`: Cost USD 세 상태(값·null·없음), By Model(`;` 나누기, 마지막 `=`, null 몫), By Agent, Tokens 네 개 — 던지지 않고 `{ value, broken }`
- [x] `ledger/period.ts`: `createPeriod({ timeZone, now })` — from·to 검사(형식·실제 날짜·from ≤ to), 요청 단위 변환기 하나와 completedAt → 날짜 Map, `inPeriod`, preset 날짜(이번 달·지난 달·올해) 계산

### Step 4: 업무 논리 층 — 금액·필드·기간 시험
- [x] `tests/u5-cost/server/money.test.ts`: 476·40·750 변환, `5.`·`.5`·`4.761`·`-1`·`1e3`·30자리 broken, 10^10 경계(통과·+1 broken), 음수 차이 글자, 넘침 시 빼고 다시 더함(상한 주입) — 7개
- [x] `tests/u5-cost/server/fields.test.ts`: Cost USD 세 상태, By Model 이름에 `=` 든 조각·null 몫·빈 조각, By Agent 깨진 조각 수, 필드 없음 → 빈 목록, Tokens 숫자 — 6개
- [x] `tests/u5-cost/server/period.test.ts`: from·to 400 사유(format·after-to·없는 날짜 2026-02-30), `Asia/Seoul`·`UTC`에서 10월 31일 23:59 UTC 완료가 다른 달, `America/New_York` 일광절약 경계, preset 세 개(now 주입), from만·to만 — 6개

### Step 5: 업무 논리 층 — 단계 비용 묶음·합계 구현 (BR36.1·BR36.2·BR36.6, BR37.1~BR37.3, BR38.3, BR39.2·BR39.3, BR40.1·BR40.2, NFR6.41, NFR6.42)
- [x] `ledger/stage-costs.ts`: 인텐트마다 STAGE_COMPLETED 모으기, Cost USD 있는 것만 후보, (클론, 단계) 마지막 하나(시각 → 파일 순번), 줄어든 누적값 수, 끝난 단계 유무(초기화 세 단계 제외), 인텐트별 전체 합·깨진 수, 예상 밖 예외는 인텐트별 try로 세고 계속. 결과는 얼린 묶음 `{ byIntent: Map }`
- [x] `ledger/summary.ts`: 순수 함수 `summarize(bundle, intents, scope, period, page)` — 인텐트 상태 셋, no-info 이유 넷(하니스는 `IntentSummary.harness`, 진행 중은 `status-group.ts`), 제외 건수(기간에 걸친 no-info: 감사 기록 시각 → 시작일 → 기간 없을 때만), 줄(level·key별, `level=intent` key 없음이면 빈 줄, 빈 줄은 0, 모두 no-info면 null), 순위(cents 큰 순 → intentKey, 20개씩), 몫(아는 금액 합, `partlyUnpriced`, 가격 모름 줄), 비율(소수 첫째, 코드 단위 이름 순), 반올림 차이 둘, `hasCostEver`, `includedIntentCount`, `inProgressIntentCount`, `hasUnpriced`, 깨진 수 합

### Step 6: 업무 논리 층 — 묶음·합계 시험
- [x] `tests/u5-cost/server/stage-costs.test.ts`: 같은 클론 같은 단계 4.00 → 5.50 = 5.50, Unit만 다른 둘도 하나, 다른 클론 둘은 합, 같은 시각은 파일 순번 뒤, 줄어드는 값(5.50 → 3.00) = 3.00 + 수 1, Cost USD 없는 완료는 끝난 단계만, 초기화 단계만 있으면 끝난 단계 없음, 깨진 필드는 비용 없이 끝난 단계 — 8개
- [x] `tests/u5-cost/server/summary.test.ts`: AC3.3.1('$6.28', 제외 1, 이유 other-harness 1), AC3.3.2(Kiro 줄 usd null), AC3.3.3(모델 차이 1센트), 상태 셋(기간 안·밖·없음), 이유 넷(unknown·other·no-completed·no-cost), 진행 중 포함 수, 가격 모름(partlyUnpriced, 모두 null인 모델 줄), 빈 팀 줄 0 — 8개
- [x] `tests/u5-cost/server/summary-levels.test.ts`: org key 없음 → 조직 줄, project key → 팀 줄, space key → 인텐트 줄, intent key → 단계 줄(첫 완료 순), `level=intent` key 없음 → 빈 줄 + 순위, 순위 20개씩·동률 intentKey 순·마지막 쪽 넘김 빈 순위, 기간 고른 제외 건수(감사 기록 시각·시작일·둘 다 없음) — 7개
- [x] `tests/u5-cost/server/summary.property.test.ts`: 시드 고정 생성기 500조 — 성질 (a) 줄 합 = 합계·줄 제외 합 = 제외(org·project·space), (b) 전체 순위 합 = 합계, (c) 단계 줄 합 = 인텐트 금액, (d) 몫 합 + 반올림 차이 = 합계(모델·에이전트) — 4개

### Step 7: API 층 구현 (BR38.2, BR40.1~BR40.4, BR43.1, NFR2.29, NFR2.31, NFR5.7, NFR6.43, NFR6.45, NFR6.46, NFR1.51)
- [x] `src/server/u5-cost/index.ts`: 묶음 캐시 한 칸 `{ snapshotId, bundle }`(새 id면 교체), 스냅샷 맞추기(id 확인 → `await directory.listIntents()` → 다시 확인, 5번 넘으면 `HttpError(409, 'READ_IN_PROGRESS')`), `cost-built`/`cost-slow` 로그(수와 시간만), 시간대·now 주입(기본값은 여기서만), `costSummary({ level, key?, from?, to?, page? })`(센트 정수, 없는 key는 null)와 `intentCosts(keys)`
- [x] `src/server/u5-cost/routes.ts`: `GET /cost/summary`, `GET /cost/intents` — querystring 스키마(`additionalProperties: false`, level enum, key 4096, page 정수 1~10000, keys 8000자), 라우트 안 날짜·키 개수(≤50) 확인, 400 `details.fields`만, 404 key 없음, meta(page, timeZone, brokenCostFields, nonMonotonicCostStages). `register.ts`(`createU5({ store, directory, logger })`), `src/server/main.ts`에 한 줄

### Step 8: API 층 — 시험
- [x] `tests/u5-cost/server/routes.test.ts`(Fastify inject): summary·intents 모양(`COST_REQUIRED_FIELDS`), 각 400 사유와 본문에 입력값 없음, 없는 key 404 본문에 key 없음, 모르는 query 이름 200, `POST /cost/summary` 404, meta.page·timeZone·깨진 수(범위 안만) — 7개
- [x] `tests/u5-cost/server/index.test.ts`: 두 번째 요청 캐시, 새 스냅샷이면 새 묶음, 같은 snapshotId에서 조직 지정을 바꾸면 다음 요청 줄이 새 조직(NFR6.43), 스냅샷을 매번 바꾸는 가짜 저장소 → 5번 뒤 409, `costSummary` 센트 정수·없는 key null, 로그 줄 형식 — 6개
- [x] `tests/u5-cost/server/privacy-log.test.ts`: debug에서 비용 요청 뒤 로그에 cloneId·이름·인텐트 이름·금액 0건 — 1개
- [x] `tests/u5-cost/server/fixtures-check.test.ts`: `real-shape/` 모든 파일이 이메일·URL 허용 규칙(지어낸 이름, example.com) — 1개
- [x] `tests/u5-cost/server/lint-boundaries.test.ts`: ESLint API로 u5-cost 안 `node:fs`·`fetch`·`Date.now`(ledger) 오류, 다른 단위에서 `u5-cost/register.ts`·`ledger/money.ts` import 오류, `index.ts` import 통과 — 4개
- [x] `tests/u5-cost/server/perf.test.ts`: 설계 한계 규모 `/cost/summary` 캐시 있음 200ms·없음 800ms(모든 level, 기간 있음/없음), `/cost/intents` 50개 100ms·800ms (CI 2배 여유) — 4개
- [x] `tests/u5-cost/server/memory/cost.memory.test.ts`: 묶음 20MB 이하(gc 뒤 세 번 최소값), 최악 가정(항목 20,000개 모두 비용 있는 완료) 20MB 안, 새 스냅샷 뒤 이전 묶음 사라짐(WeakRef) — 3개

### Step 9: 화면 층 구현 (BR41.1~BR41.5, BR42.1, NFR1.47, NFR1.48, NFR2.30, NFR7.12, NFR7.13, NFR10.7)
- [x] `src/web/u5-cost/register.ts`: 경로 `/cost`, 메뉴 "비용", 문구 `u5.*` ko·en, 칸 넷(dashboard.card.cost, project.summary.cost, space.intentList.cost, intentList.cost, 열 머리 `headerKey`)
- [x] `api.ts`·`paths.ts`·`format.ts`: C6 클라이언트, `costPath(...)`(URLSearchParams), 인텐트 주소(encodeURIComponent), '$1,234.56', 이유 글자, 'main' → '주 대화'
- [x] `CostPage.tsx` + `PeriodPicker.tsx`(SegmentedControl 전체·이번 달·지난 달·올해·직접 + DateRangePicker, meta.timeZone으로 preset), `ScopePicker.tsx`(Select 셋, U3 C2 목록), `CostTable.tsx`(이름 칸 Link로 Tab·Enter 이동), `Ranking.tsx`(20개씩 Pagination, 진행 중·가격 모름 글자), `ShareBars.tsx`(Table: 이름·장식 막대·금액·비율, 반올림 차이 줄), 합계 '$6.28*' + 숨긴 '(추정치)' + 추정치 줄(제외 이유별·진행 중·가격 모름), 각주(단계 끝 기록·마지막 완료 날짜·읽지 못한 비용 기록 n건), 빈 화면 두 가지, 404 고정 문구
- [x] `slots/CostSlots.tsx` + `slots/intent-cost-loader.ts`: 대시보드·프로젝트 칸(합계 + 추정치 줄), 목록 칸(배치 로더: 같은 틱 키 모아 중복 제거 → 50개·8,000자 단위, 열쇠 `${intentKey}#${dataVersion}`, 무시 깃발), '…'·'정보 없음 (이유)'·'불러오지 못함'

### Step 10: 화면 층 — 시험
- [x] `tests/u5-cost/web/format.test.ts`(DOM 없음): 금액 글자·천 단위·음수 차이, 이유 글자 넷, 'main' 이름, costPath 인코딩(`&`·`#`·`?`·공백), preset 날짜(시간대·now 주입) — 5개
- [x] `tests/u5-cost/web/cost-page.test.tsx`: 합계·추정치 줄(AC3.3.1), 표·순위·막대(AC3.4.1), 막대 옆 금액·비율 글자(AC3.4.2), 빈 화면 두 문구(AC3.4.3, BR41.5), 반올림 차이 줄(AC3.3.3), 범위 바꾸면 주소 query와 아래 선택 비워짐, 모델 이름 `<img onerror>`가 글자, 접근성 트리에서 '(추정치)' 읽힘 — 8개
- [x] `tests/u5-cost/web/slots.test.tsx`: 대시보드 칸, 프로젝트 칸, 목록 칸 '정보 없음 (하니스 모름)'·'진행 중'(AC3.3.2), 배치 로더(줄 60개 → 요청 2번, 같은 dataVersion 다시 부르지 않음, 떠난 칸 결과 무시), 비용 응답이 늦어도 U3 숫자·목록 먼저 보임(NFR1.48), 실패하면 그 칸만 '불러오지 못함' — 6개
- [x] `tests/u5-cost/web/i18n.test.ts`: `u5.*` ko·en 키 같음 — 1개
- [x] 칸이 채워져 바뀌는 U3 화면 시험(대시보드 카드 수, 목록 열)의 기대값만 고침(확인 수 유지)

### Step 11: 환경·빌드 설정과 끝-끝 시험
- [x] `.prettierignore`에 `tests/u5-cost/fixtures/real-shape/` 한 줄(기존 줄 그대로)
- [x] `tests/e2e/u5-cost/cost.spec.ts`(Playwright): 비용 화면 1초(NFR1.47), 대시보드 카드 '$118.11*'과 '2건 제외 (하니스 모름 2)'·진행 중 2건, '전체'와 '직접 고르기 2026-08-01 ~ 2026-10-31' 둘 다 '$118.11*', '이번 달'·'지난 달'은 주소 query·기간 글자가 바뀌고 합계 또는 '이 기간에는 비용이 없습니다' + '$0.00*'가 오류 없이 나옴, 범위 조직 → 프로젝트 → 팀과 표 줄 Tab·Enter 이동, 순위 → 인텐트 상세, 데모에서 meta 깨진 수·줄어든 수 0, 라이트·다크 axe 심각·중대 0 — 7개
- [x] 영향받는 U1~U4 끝-끝 시험의 기대값만 고침(확인 수 유지)

### Step 12: 문서와 추적
- [x] `README.md`: 비용 화면(기간·범위·순위·비중), 비용 정의(단계 완료 때 기록되는 추정치, (클론, 단계) 마지막 기록, 정보 없음 이유 넷, 진행 중 포함, 가격 모름, 반올림 차이), 비용 칸
- [x] `npx vitest run tests/u5-cost`, U1~U4 시험, `npm run verify`를 끝까지 돌려 통과 확인(린트, 타입, 데모 검사, 시험, 커버리지 80%·time-rules 95%·u5 ledger 95%, 끝-끝, 묶음 크기)
- [x] `code-summary.md`, `source-manifest.json`, `traceability.json` 작성

## 스토리·인수 기준 → 단계

| Story / AC | 단계 |
|---|---|
| US3.3 AC3.3.1(합계 '$6.28*' + 추정치 · Claude Code 작업만 · 1건 제외) | Step 3, 4, 5, 6, 9, 10 |
| US3.3 AC3.3.2(Kiro 인텐트 '정보 없음') | Step 5, 6, 9, 10 |
| US3.3 AC3.3.3(반올림 차이 $0.01) | Step 3, 4, 5, 6, 9, 10 |
| US3.4 AC3.4.1(기간 '이번 달' → 조직·프로젝트·팀 합계와 인텐트 순위) | Step 3, 5, 6, 7, 8, 9, 10, 11 |
| US3.4 AC3.4.2(막대 옆 금액·비율 글자) | Step 5, 9, 10, 11 |
| US3.4 AC3.4.3(비용 정보가 없을 때 문구) | Step 5, 9, 10 |
| US2.1 AC2.1.1의 U5 몫(비용 합계 카드) | Step 7, 9, 10, 11 |
| US2.4 AC2.4.1의 U5 몫(프로젝트 비용) | Step 7, 9, 10 |
| US2.5 AC2.5.1의 U5 몫(팀 인텐트 목록 비용 열) | Step 7, 9, 10 |
| 넘기는 기준: 나머지 US2.1·US2.4·US2.5 기준 → U3·U4·U6 | — |
