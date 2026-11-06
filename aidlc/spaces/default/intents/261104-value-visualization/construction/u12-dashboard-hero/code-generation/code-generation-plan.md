# 코드 생성 계획 — U12 대시보드 핵심 지표 영역

## Summary

- Builds: 대시보드 맨 위 핵심 지표 넷(사람 차례·비용·사람 결정 추적률·자동화율, 8주 스파크라인, 표로 보기)과 서버 계산(`GET /metrics/hero`, ValueMetrics, 캐시), 온보딩 안내 카드(시연 시작 버튼 포함), 지난 카드·표는 그 아래로
- Touches: `src/server/u8-reports-analytics/value-metrics/`(새)·`routes.ts`·`register.ts`, `src/server/u4-decisions-time/index.ts`, `src/server/u5-cost/{index.ts, ledger/weekly.ts}`, `src/shared/contracts/`, `src/web/u8-reports-analytics/`(HeroSlot), `src/web/u3-hierarchy-people/`(Dashboard·안내 카드·slots), `src/web/u7-demo/`(시연 버튼), `eslint.config.js`, `vitest.config.ts`, `tests/u12-dashboard-hero/`·`tests/e2e/u12-dashboard-hero/`(새), 기존 대시보드 시험 기대값
- Tests: 새 시험 파일 약 15개 90여 개(순수 계산·주 경계·캐시·경로·U4·U5 문·화면, 경로 기준 셋 95%), 성능 시험 1개 파일(인텐트 2,000개 생성기), 끝-끝 1개 파일(핵심 지표·안내 카드·axe 라이트·다크·CSP), 기존 시험은 값만 고침(확인 수 유지)

> 입력: `construction/u12-dashboard-hero/functional-design/{entities.md, rules.md BR88.1~BR89.4, functional-spec.md, frontend-components.md 6·7절}`, `nfr-requirements/`(NFR1.21~NFR11.22), `nfr-design/{performance-design.md 1~6절, security-design.md, reliability-design.md, observability-design.md, logical-components.md 1~5절}`, `infrastructure-design/{infrastructure-specification.md, monitoring-design.md, cicd-pipeline.md}`, `inception/contract-design/contract-summary.md`(C19, C20, C25, C26, C28), `inception/units-generation/unit-of-work.md`(U12), `inception/requirements-analysis/requirements.md`(FR2), `inception/refined-mockups/`(mockups.md 1절, interaction-spec.md HeroMetricCard·OnboardingCard), `construction/u10-visual-kit/`(HeroMetricCard·Sparkline·time-rules 공개 문), `construction/u11-intent-detail/code-generation/code-summary.md`(진입 묶음 692,316B, 여유 17,294B).
>
> 이 단위가 구현하는 스토리: US2.1, US2.2, US2.3.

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

층 대응: "Data model"은 이 단위에서 공유 응답 타입(저장소 없음), "Repository / data access"는 U4·U5 문(스냅샷 읽기), "Business logic"은 ValueMetrics, "API"는 `/metrics/hero` 경로, "Frontend"는 HeroSlot·안내 카드·대시보드 배치다.

## 단계

### 틀과 설정

- [x] **Step 1. 진입 묶음 구성 재기(NFR10.21, U11 리뷰 R-01).** 지금 `main`(73cfd8d)을 `npm run build` 하고 `scripts/check-bundle.mjs` 출력과 진입 JS 안 큰 모듈(Cloudscape 부품별) 크기를 재서 코드 요약에 적을 표로 남긴다(바꾸는 파일 없음). `Alert`·`ExpandableSection`이 이미 진입 묶음에 있는지 확인.
- [x] **Step 2. 시험 설정 먼저(NFR9.21·9.22).** `vitest.config.ts`: server include `tests/u12-dashboard-hero/server/**/*.test.ts`와 `tests/u12-dashboard-hero/web/**/*.test.ts`, web include `tests/u12-dashboard-hero/web/**/*.test.tsx`. `PATH_TARGETS`에 `src/server/u8-reports-analytics/value-metrics/**`, `src/web/u8-reports-analytics/hero-format.ts`, `src/web/u3-hierarchy-people/onboarding.ts` 각 95%·소유자 [u12-dashboard-hero]. `tests/u10-visual-kit/server/vitest-config.test.ts`: 전체 기준 수 8 → 11(이유 기록), u12 범위에서 세 기준이 걸리는지·세 include 글롭 확인 줄을 더함.
- [x] **Step 3. 시험 실행기 확인.** `npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts`로 설정을 읽는지, `npx vitest run tests/u12-dashboard-hero`가 (아직 파일이 없어) 0개로 끝나는지 확인하고 명령을 `unit-test-instructions.md`대로 쓴다.
- [x] **Step 4. ESLint(security-design 4절).** `eslint.config.js`: `src/server/u8-reports-analytics/value-metrics/{weeks,metrics}.ts`에 `calc/**`와 같은 시계 금지 블록(`u8ClockSelectors`). 지난 U8 서버 블록·웹 블록은 그대로(이미 막음).

### 데이터 모양과 U4·U5 문 (Data model / Repository)

- [x] **Step 5. 구현.** `src/shared/contracts/value-metrics.ts`: `HeroMetricKind`, `HeroEmptyReason`, `HeroMetric`, `HeroMetricsData`, `HERO_REQUIRED_FIELDS`(C19 모양), contracts `index.ts`에서 내보냄. `src/server/u4-decisions-time/index.ts`: `IndexSlot.scopeRuns(intentKeys?)`·`scopeEvents(intentKeys?)`(인자 없으면 슬롯에 기억한 같은 배열, 있으면 새 배열·기억 안 함 — performance-design 2절). `src/server/u5-cost/ledger/weekly.ts`: 순수 `weeklyCents(view, ranges, period)` — `view.intents`를 `viewIntent`와 같은 규칙으로, 날짜는 `periodContext().localDate`, 범위 하나면 ISO 사전 걸러내기. `src/server/u5-cost/index.ts`: `CostLedger.weekly(weekStarts, lastDay)` → `{ snapshotId, hasCostEver, weeks }`.
- [x] **Step 6. 시험.** `tests/u12-dashboard-hero/server/u4-scope.test.ts` 5개(모든 인텐트 실행·사건 합, 두 번 부르면 같은 배열, 인자로 거름·기억 안 함, 새 슬롯이면 새 배열, 모르는 키 무시). `tests/u12-dashboard-hero/server/u5-weekly.test.ts` 7개(주 합 = 같은 기간 `summary()` 합계, 금액 모름 → unknownCount·합에 없음, lastDay 뒤 제외, 범위 하나 사전 걸러내기 같은 값, 진행 중 인텐트 포함, 비용 기록 0 → hasCostEver false, snapshotId). `tests/u12-dashboard-hero/server/contracts.test.ts` 3개(REQUIRED_FIELDS, enum 값, 모양).

### 계산 (Business logic)

- [x] **Step 7. 구현.** `src/server/u8-reports-analytics/value-metrics/weeks.ts`: `heroWeeks(now, tz)`(weekStartsOf 8, 구간 끝, partial 그대로, lastDay), 주 찾기. `metrics.ts`: 순수 `computeWeeks(runs, events, weeks, now, range)`(BR88.2~BR88.4 — 센 실행 고르기, 실행별 사건 묶기, `humanWaitIntervals([run], …)`, splitByWeeks, 사람 결정·연결·승인(gate·autonomous만)·자동, NaN·음수 0), `toHeroMetrics(sums, cost, weeks)`(비율·8주 값·빈 이유·비용 글자). `index.ts`: `ValueMetrics`(전용 문 `HeroDecisionsDoor`·`HeroCostDoor`, 한 스냅샷 읽기 5번 → `HeroRetryError`, 캐시 하나 — 앞 일곱 주 + `lastWeekRuns`·`lastWeekEvents`, 끝까지 성공해야 한 번에 바꿈, 옛 스냅샷 결과 안 넣음, `slowMs` 옵션·`hero-slow`·`hero-built` 로그, `scope()`·`weekWindow()`·`hero(now)` C28).
- [x] **Step 8. 시험.** `tests/u12-dashboard-hero/server/metrics.test.ts` 8개(AC2.1.2 25%, AC2.1.3 추적 75%·자동 37.5%, 계획 승인 섞어도 37.5%, git 연결 1건 바꿔도 75%·미확인이면 62.5%, AC2.1.4·AC2.1.9 분모 0 주 null·8주 0 → 빈 이유 셋, 변경 요청·건너뛴 실행 제외, 열린 실행 now까지, 음수·NaN 0). `weeks.test.ts` 6개(AC2.1.7 일요일 22시~월요일 02시 2h·2h·결정 주, 월요일 0시 정각 partial false, `America/New_York` 3월·11월 전환 주, 8주 앞·now 뒤 버림, 마지막 주 끝 now, lastDay). `cost-metric.test.ts` 5개(AC2.1.6 value = 점 합·추정, 기록 0 → no-cost-ever·null, 8주에 없음 → "0.00", 센트 → 달러 글자, unknown 무시). `cache.test.ts` 7개(같은 키 두 번째는 앞 일곱 주 다시 안 함, 같은 주 now 이동 → 열린 실행·now 뒤 결정이 마지막 주에, 매핑 버전 바뀜 → 다시, 주 바뀜 → 다시, 계산 중 던짐 → 캐시 그대로, 옛 스냅샷 결과 안 넣음, 동시 두 요청 같은 값·항목 1). `retry.test.ts` 3개(스냅샷 바뀌면 다시, 5번 → HeroRetryError, U4·U5 snapshotId 다르면 다시).

### 경로 (API)

- [x] **Step 9. 구현.** `src/server/u8-reports-analytics/routes.ts`: `GET /metrics/hero`(querystring 스키마 `additionalProperties: false`·`timeZone maxLength 64`, 다른 시간대 400, `reply.header('cache-control', 'no-store')`, meta.timeZone, `hero-invalid-input` warn, `hero-retry-exhausted` info). `register.ts`: `U8Options.decisions`·`cost`를 `DecisionsDoor & HeroDecisionsDoor`·`CostDoor & HeroCostDoor`로 넓히고 ValueMetrics를 만들어 경로에 넘김(`main.ts`·`u8-setup.ts`는 그대로; 대역만 쓰는 지난 U8 시험이 타입으로 깨지면 대역에 새 메서드만 더함).
- [x] **Step 10. 시험.** `tests/u12-dashboard-hero/server/routes.test.ts` 8개(200 모양·REQUIRED_FIELDS, no-store, 모르는 쿼리 400 값 없음, 다른 시간대 400, 409·로그, 샘플 응답에 사람 이름·`@`·`git:` 없음, 로그 줄에 값 없음, 지난 `/reports/summary` 응답 같음). `lint-boundaries.test.ts` 4개(가~라, security-design 4절). `tests/u12-dashboard-hero/fixtures/hero-world.ts`(인텐트 2,000개·실행 40,000·사건 100,000, 모든 사건 종류, 긴·열린·건너뜀·변경 요청 실행, 비용 단계, 고정 시드, 지어낸 값) + `hero-scale.test.ts` 3개(계산 몫 500ms·경로 1초, 캐시 있음 200ms, 200개 대 2,000개 ≤ 12배; `process.env.CI === 'true'`면 두 배).

### 화면 (Frontend)

- [x] **Step 11. 구현.** `src/web/u8-reports-analytics/hero-format.ts`: 순수 `heroCardProps(metric, weeks, t)`(BR89.3 비율·시간·비용 글자, 보조 글자·뜻, 빈 이유 문구 키 표, 모르는 값 "알 수 없음", 스파크라인 점), `heroTableRows`. `HeroSlot.tsx`: 핵심 지표 제목 h2(tabindex -1)·기간 줄, `HeroMetricCard` 넷, [표로 보기](`ExpandableSection` 또는 버튼 + `Table`, 펼치면 표 제목 포커스), 첫 요청 loading·다시 읽기 stale·실패 error + [다시 시도](지난 U5 `useCostLoad`처럼 dataVersion으로 다시 부름), 응답 모양 검사. `api.ts` `fetchHeroMetrics`, `messages.ts` ko·en, `register.ts` `slots: { 'dashboard.hero': HeroSlot }`.
- [x] **Step 12. 시험.** `tests/u12-dashboard-hero/web/hero-format.test.ts` 8개(25%·37.5%, "2.5시간 / 전체 10시간", 비용 "$141.74"·"$0.00", 빈 이유 셋, 모르는 emptyReason, 점 퍼센트·달러, 표 행 "기록 없음"·"이번 주(진행 중)", en 문구). `hero-slot.test.tsx` 8개(카드 넷 순서·뜻 한 줄(AC2.1.1), 이번 주 속 빈 점 글자(AC2.1.5), 비용 no-cost 상태, 표로 보기 펼침·포커스, 첫 loading, 다시 읽기 중 지난 값, 실패 → error·[다시 시도], 잘못된 응답 → error).
- [x] **Step 13. 구현.** `src/web/u3-hierarchy-people/onboarding.ts`: `onboardingOf({ dataMode, sourceCount, intentCount, dismissed, empty })`, `readDismissed`/`writeDismissed`(상수 키·값, 예외 삼킴). `OnboardingCard.tsx`(Cloudscape `Alert`, [출처 등록]·[샘플 모드 켜기]·`NumberSlot dashboard.onboarding.demo`, [닫기] → 포커스 "핵심 지표" 제목). `Dashboard.tsx`: BR89.1 배치(제목 → `NumberSlot dashboard.hero` → 안내 카드 → 지난 카드·최근 의사결정·조직 표; 기록 0개면 안내 카드만, 닫기 없음), `EmptyGuide` 대신 안내 카드. `slots.tsx`: `'dashboard.onboarding.demo': 'u7-demo'`. `messages.ts` ko·en. `src/web/u7-demo/slots/DemoStartButton.tsx`(`useGuide().start`), `u7-demo/register.ts` slots에 더함.
- [x] **Step 14. 시험.** `tests/u12-dashboard-hero/web/onboarding.test.ts` 6개(실제 출처 0 → 셋, 실제 인텐트 2 → 셋, 샘플 2 → 둘, 샘플 9 → 없음, 닫음 → 없음·기록 0이면 보임·닫기 없음, localStorage 던짐 → 닫지 않음). `onboarding-card.test.tsx` 6개(AC2.2.1 버튼 셋, AC2.2.3 둘, AC2.2.2 닫고 다시 그리기 → 없음, 닫기 포커스, [샘플 모드 켜기] → 설정 저장 호출, 시연 자리 없으면 버튼 없음). `dashboard-layout.test.tsx` 6개(AC2.3.1 지난 카드 값 같음·핵심 지표 아래, 순서, 기록 0 → 안내 카드만·핵심 지표 요청 없음, 핵심 지표 대역 끝나지 않아도 지난 카드 보임(NFR1.24), `/metrics/hero` 1번(NFR1.25), dashboard.hero 채우는 단위 없으면 자리 없음). `demo-start.test.tsx` 3개(버튼 → start, 패널 열림 상태 글자, 문구 ko·en). 기존 `tests/u3-hierarchy-people/web/dashboard.test.tsx`의 빈 기록 안내 시험은 testid만 안내 카드로 바꿈(확인 수 그대로, 이유 기록).

### 끝-끝과 확인

- [x] **Step 15. 끝-끝.** `tests/e2e/u12-dashboard-hero/dashboard-hero.spec.ts`: 샘플 모드 핵심 지표 넷·점 여덟·뜻(AC2.1.1), 표로 보기 키보드, 안내 카드 없음(인텐트 9개), 실제 모드 임시 출처(인텐트 2개)로 안내 카드 버튼 셋·닫기 → 새로 고침 → 없음(AC2.2.1·2.2.2), axe 상태 목록(기록 있음 + 안내 카드, 표 펼침, 핵심 지표 오류 — `page.route`로 막음) 라이트·다크 모든 등급, `watchCsp` 0건, `afterAll` try/finally(설정 `dataMode`·`theme`·`language` 되돌림, 출처 모두 삭제, finally 임시 폴더 삭제). 기존 대시보드·시연 끝-끝이 배치 때문에 깨지면 값만 고침(이유 기록).
- [x] **Step 16. 단위 범위 실행.** `unit-test-instructions.md`의 명령으로 U12 시험 전부 통과, 경로 기준 셋 줄 커버리지 기록.
- [x] **Step 17. 전체 확인.** `npx prettier --write`(바꾼 파일), `npm run verify` 통과(경로 기준 열하나, 진입 묶음 한도, axe 모든 등급).
- [x] **Step 18. 기록.** `code-summary.md`(바꾼 파일, 시험 수, 커버리지, 성능 측정값, 진입 묶음 Step 1 표와 증가분, 기존 시험 기대값 변경과 이유, 샘플 데이터 무변경), `traceability.json`, `source-manifest.json`.

## 스토리 → 단계

| 스토리 | 단계 |
|---|---|
| US2.1 핵심 숫자 넷과 추이 | Step 5~12, 15 |
| US2.2 온보딩 안내 | Step 13, 14, 15 |
| US2.3 기존 대시보드 유지 | Step 13, 14, 15 |

## 지키는 것

- 새 실행 의존 0개, CSP·바인딩 그대로, 지난 API 응답 값 그대로(U4·U5 `index.ts`는 더하기만).
- 지난 대시보드 카드·표의 값·뜻 그대로. 기존 시험 기대값 변경은 값만, 확인 수 유지, 이유는 코드 요약에.
- 시험 데이터는 지어낸 값(project.md).
- 커밋은 `npm run verify` 통과 뒤 `main`에 하나, 푸시(team.md).
