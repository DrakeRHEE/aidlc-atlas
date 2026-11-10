# 코드 생성 계획 — u25-report-chips

## Summary

- Builds: 히어로 4카드·보고 6카드의 델타 칩(히어로 응답 `delta` 선택 필드·비교 창 계산, 보고 좋은 방향, 비율 %p 표기), 사람 차례 지렛대 문구, 히어로 비용 센트 생략, 보고 비용 카드 겹침 수정 (BR231~235)
- Touches: server-u8 `value-metrics/`(신설 순수 2 + index.ts), 계약 3파일(선택 필드), visual-kit(MetricCard·HeroMetricCard·delta-format·DeltaChip·문구), web-u8(신설 hero-chips.ts·trend-view.ts·HeroDeltaChip.tsx·ChangeWords.tsx + HeroSlot·hero-format·TrendLine·ReportCharts·trend-format·문구), vite·check-bundle·vitest 설정, tests/u25-report-chips(신설), 소유 단위 시험 폴더 추가·기대값 이동, tests/e2e/u25-report-chips(명세 1)
- Tests: 단위·통합 약 84개(서버 순수·라우트·시간 시험 33, 화면 순수·부품 40, 소유 폴더 추가분 11) + e2e 1명세(약 8 — 칩 상태 axe·배치 측정·겹침·옛 응답)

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

해당하는 층: 데이터 모델(계약 타입), 비즈니스 로직(서버 순수 2파일·화면 순수 2파일·visual-kit 표기), API(server-u8 히어로·추이 응답), 화면(HeroSlot·보고 카드). 저장소·DB 층은 이 단위에 없다. 러너는 기존 Vitest(server·web·perf) + Playwright.

- [x] Step 1. 러너·설정 준비: `vitest.config.ts` — server include `tests/u25-report-chips/server/**/*.test.ts`·`tests/u25-report-chips/web/**/*.test.ts`(단 `server/perf/**` 제외), perf include `tests/u25-report-chips/server/perf/**/*.test.ts`, web include `tests/u25-report-chips/web/**/*.test.tsx`; PATH_TARGETS 신설 4곳(95%, 소유 `u25-report-chips`): `src/server/u8-reports-analytics/value-metrics/hero-delta.ts`·`value-metrics/good-direction.ts`, `src/web/u8-reports-analytics/hero-chips.ts`·`trend-view.ts`. 설정 시험(`tests/u10-visual-kit/server/vitest-config.test.ts`) 기대값 43 → 47(단언 수 유지). 단위 한정 명령 확인(`unit-test-instructions.md`)
- [x] Step 2. 데이터 모델 구현: 계약 선택 필드 3개 — `value-insights.ts` `Delta.unit?: 'pct' | 'pp'`, `value-metrics.ts` `HeroMetric.delta?: Delta`(타입만 가져옴), `charts.ts` `PeriodDelta.goodDirection?: 'up' | 'down'`. 필수 필드 목록 세 개 불변(BR231.5·232.2·235.4)
- [x] Step 3. 데이터 모델 시험: `tests/u25-report-chips/server/contracts.test.ts`(~3 — 세 필수 목록 불변, 선택 필드가 목록에 없음, 순환 import 없음)
- [x] Step 4. 서버 비즈니스 로직 구현: `hero-delta.ts` — 비교 시점(서버 시간대 벽시계 기준 56일 전 같은 시각, 전환 시각 처리·비교 마지막 주 끝 − 1ms로 묶기), `prevLastWeek` 입력 거르기(시작 < 비교 시점 실행, 발생 < 비교 시점 이벤트), 두 창의 HeroMetric 값 → 지표별 Delta(비율 pp·비용 상대 %·new/none/up/down, 값 없으면 생략 — BR231.1~231.3); `good-direction.ts` — 히어로 표(BR231.4)·추이 표(BR232.1)·추이 응답에 붙이는 함수. `metrics.ts`·`weeks.ts`·`trend.ts`는 고치지 않음
- [x] Step 5. 서버 비즈니스 로직 시험: `tests/u25-report-chips/server/hero-delta.test.ts`(~12 — 상태 전수, pp·상대 %, 비교 0·분모 0·비용 기록 없음, 값 없음 생략, 비교 시점: 보통 주·일광 절약 시간 전환 주(경과가 비교 주 길이를 넘는 경우 포함)·묶기, 입력 거르기) + `good-direction.test.ts`(~6 — 두 표 전수, 모르는 지표 생략, 추이 응답 부착이 다른 필드를 바꾸지 않음)
- [x] Step 6. API 구현: `value-metrics/index.ts` — `hero()`의 캐시 없음·캐시 맞음 경로에 비교 창 계산(기존 `heroWeeks`·`computeWeeks`·`lastWeekInputs`·`withWeeks`·`toHeroMetrics` 재사용), `HeroCacheEntry`에 `prevPastWeeks`·`prevPastCents`·`prevLastWeek`, 두 번째 비용 응답을 스냅샷 일치 검사에 포함, 지표별 `delta` 부착(BR231.6); 추이는 `buildTrend` 결과에 좋은 방향을 붙인 뒤 캐시. 캐시 키 불변
- [x] Step 7. API 시험: `tests/u25-report-chips/server/hero-delta-route.test.ts`(~8 — 라우트가 지표별 delta를 실음, 비교 창 값이 고정 자료와 맞음, 두 번째 비용 응답 스냅샷 불일치 → 재시도·다섯 번 뒤 409, 캐시 맞음 경로가 비교 마지막 주를 다시 계산, 기존 필드 값 불변, 추이 응답의 좋은 방향 셋·생략 셋); 시험 보조 `tests/u12-dashboard-hero/fixtures/hero-world.ts`에 기간 인자(기본 8주 — 기존 호출 불변); 시간 시험 `tests/u25-report-chips/server/perf/hero-delta-scale.perf.test.ts`(4 — 16주 세계에서 캐시 없음 계산 500ms·라우트 1초, 캐시 라우트 200ms, 2,000 대 200 비 12배, CI 2배만). 기존 `hero-scale.test.ts` 세 시험 그대로 녹색 확인
- [x] Step 8. visual-kit 구현: `MetricCard` 선택 prop `valueAside`(값 Box 안 `.atlas-number` 뒤, 줄바꿈 없음, 앞 간격 6px — 새 색 없음), `HeroMetricCard` `valueAside` 전달 + `secondary` ReactNode로 넓힘; `delta-format` `unit = pp` 분기(절댓값 소수 한 자리 half-up + 상태 부호, 문구 틀 키), `DeltaChip`이 틀 키가 있으면 `t(키, { value })`로 그림; visual 문구 `u10.visual.delta.ppValue` ko "{value}%p" / en "{value} pp"
- [x] Step 9. visual-kit 시험(소유 폴더): `tests/u22-value-kit/web/delta-format.test.ts`에 pp 행(~6 — up·down·반올림 0 "+0.0"·half-up 경계·모르는 unit은 pct·NaN 생략), `tests/u22-value-kit/web/DeltaChip.test.tsx`에 pp 표기 ko·en(~2) — 기존 표 행은 그대로; `tests/u18-metric-cards-dashboard/web/metric-card.test.tsx`에 `valueAside`(~3 — 없으면 기존과 같은 DOM, 있으면 값 Box 안 `.atlas-number` 뒤, 값 Box의 다음 형제는 보조 줄 그대로)
- [x] Step 10. 화면 순수 구현: `hero-chips.ts` — `heroChipDelta`(모양 검증·정리), 지렛대 문구(보이는 축약형 long/short·읽기 문장, 대체 조건 — BR234.2·234.3), 기간 줄 키 선택(BR234.6); `trend-view.ts` — `periodDeltaToDelta` 결정표(BR233.2), `trendPeriodLabel`(BR233.3), `currentValueText`(BR233.1), 단서 여부(BR233.4); `hero-format.ts` 비용 값 `moneyWhole`(BR234.5); `trend-format.ts`에서 `deltaText`·`deltaPrefix`·`amountText` 제거(남은 함수 불변)
- [x] Step 11. 화면 순수 시험: `tests/u25-report-chips/web/hero-chips.test.ts`(~10 — 칩 Delta 검증·모르는 값 버림, 지렛대 long/short 경계 10,000·대체 조건 전수·읽기 문장, 기간 줄 키, ko·en) + `trend-view.test.ts`(~14 — 결정표 일곱 행·0 → 0 none·단서 행, 기간 라벨 전주/직전 n일, 현재 값 형식 지표 여섯 — U13 `deltaText`·`deltaPrefix` 시험이 확인하던 상태 다섯·단서·앞말을 옮겨 단언 수 이상); 기대값 이동: `tests/u12-dashboard-hero/web/hero-format.test.ts`(비용 "$80"), `tests/u13-cost-report-charts/web/trend-format.test.ts`(제거 함수 시험을 위 파일로 옮김 — 이유 기록)
- [x] Step 12. 화면 부품 구현: `HeroSlot` — 칩 자리를 `React.lazy(() => import('./HeroDeltaChip.tsx'))` + `Suspense`(빈 자리) + 오류 경계(실패 시 칩만 지움)로, 사람 차례 보조 문구 두 토막(보이는 축약형 `aria-hidden` + 숨김 문장), 기간 줄 키; `HeroDeltaChip.tsx`(신설 — Delta 하나를 DeltaChip으로); `TrendLine` 값 = 현재 값, `secondary` = DeltaChip 또는 `ChangeWords`; `ReportCharts` 기간 라벨 한 번 계산; `ChangeWords.tsx`(신설 — 낱말 + 선택 단서 아이콘 팝오버); 문구: `messages.ts` 히어로 4쌍, `chart-messages.ts` 3쌍 추가 + 참조 0인 옛 키 제거
- [x] Step 13. 화면 부품 시험: `tests/u25-report-chips/web/hero-slot.test.tsx`(~8 — 상태별 칩 유무, %p·상대 % 표기, 기간 줄 두 문구, 지렛대·대체 문구, 칩 묶음 적재 실패 흉내 → 칩만 사라짐, `/value/insights` 요청 0회, 옛 응답 칩 0) + `report-cards.test.tsx`(~8 — 결정표 행의 화면 표기, 보조 줄 자리, 단서 팝오버 Enter/Esc·포커스, 기간 라벨, 중립색 폴백, ko·en); 기대값 이동: `tests/u12-dashboard-hero/web/hero-slot.test.tsx`(보조 문구·비용 값·기간 줄), `tests/u13-cost-report-charts/web/report-charts.test.tsx`(변화 줄 → 현재 값 + 칩/낱말), `tests/u13-cost-report-charts/web/chart-messages.test.ts`(키 목록) — 단언 수 유지·이유 기록
- [x] Step 14. 묶음·빌드 설정: `vite.config.ts` `REPORT_CHART_FILES`에 `trend-view.ts`·`ChangeWords.tsx`, 새 그룹 `delta-chip`(`DeltaChip.tsx`·`delta-format.ts`·`HeroDeltaChip.tsx`); `scripts/check-bundle.mjs`에 `delta-chip` "진입에서 정적으로 닿지 않음" 검사와 경로 한도 시작값 4,096B(+ `.d.mts` 타입); 묶음 시험 기대값(`tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` 등) 이동 — 단언 수 유지
- [x] Step 15. e2e: `tests/e2e/u25-report-chips/report-chips.spec.ts` — (1) 히어로 칩 네 상태(응답 치환: up %p·down 상대 %·none·new) + 기간 줄 + axe 라이트·다크, (2) 보고 결정표 행(응답 치환) + 비용 단서 팝오버 연 상태 axe 라이트·다크 + 키보드(Tab·Enter·Esc, 포커스 유지), (3) 배치 측정 900·1280·1600 × ko·en × 가장 긴 경우(히어로 `$123,456`·`▲ +12.3%p`·`▲ +2685%`, 보고 en `(prior 366 days)` + 아이콘) — 높이·세로 중심·가로 넘침·겹침, (4) 1600×1000 실제 "지난주" 보고에서 비용 카드 변화 표시가 옆 카드와 교차 0, (5) 옛 응답(delta 없음) → 칩 0·기존 기간 줄; `watchProblems`·`ensureNavigationOpen`·`test.use({ channel: 'chromium' })`, 칩은 나타난 뒤 측정. 기대값 이동: `tests/e2e/u12-dashboard-hero/dashboard-hero.spec.ts`·`tests/e2e/u13-cost-report-charts/charts.spec.ts`(단언 수 유지); `tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts`는 고치지 않고 녹색
- [x] Step 16. 단위 범위 시험 + `npm run verify` 완주 — 기존 시험 전부 녹색, 실측 기록: 진입 묶음(직전 707,450B → 708,650B 이하 = 몫 +1,200B), `report-charts` 경로(10,905B 이하), `delta-chip` 경로(4,096B 이하), 히어로 시간(기존 세 시험 + 16주 네 한도), 순수 4파일 줄 커버리지 100%. **몫을 넘으면 한도를 바꾸지 않고 멈춰 요청자에게 묻는다**(선택지: 문구 축약, U29 몫 +200B 재배분, U28 몫과 재배분 — performance-design 4절)
- [x] Step 17. 문서·추적: `code-summary.md`(결정·실측·기존 시험 이동표와 이유·편차), `source-manifest.json`, `traceability.json`(AC·BR23x·NFRx.25y → 실제 파일, OK target은 실존 경로 하나씩)

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | NFR9.251(경로별 기준·include) |
| 2·3 | US5.3(AC5.3.1 — 칩 입력 모양), NFR7.251 — BR231.5·232.2·235.4 |
| 4·5 | US5.3(AC5.3.1 — 히어로 칩 값), US1.3(AC1.3.1) — BR231.1~231.4, BR232.1 |
| 6·7 | US5.3(AC5.3.1), NFR1.251·1.252·1.253 — BR231.6, BR232.2 |
| 8·9 | US5.3(AC5.3.1 — 같은 칩 규격), NFR3.252 — BR235.2·235.4 |
| 10·11 | US1.1(AC1.1.1~1.1.3), US10.2(AC10.2.1~10.2.2), US5.3(AC5.3.1) — BR233.1~233.5, BR234.1~234.6 |
| 12·13 | US1.1·US1.3(AC1.3.1)·US5.3(AC5.3.1~5.3.2)·US10.2 — BR233·234, NFR3.251, NFR8.251 |
| 14 | NFR10.251 — 진입 몫·지연 묶음 |
| 15 | AC5.3.2(겹침 0), AC1.3.1, AC5.3.1 끝-끝 — NFR3.251·3.252, NFR7.252 |
| 16·17 | 검증·추적 의무 |

## Assumptions & Open Questions

- 없음.
