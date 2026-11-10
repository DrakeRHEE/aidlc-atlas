# 코드 생성 계획 — u28-visual-polish

## Summary

- Builds: 의미 고정 색 합격 시험(AC9.1.1), 에이전트 전용 8색과 비용 막대·도넛의 쪽별 색 규칙(FR9.2), 빈 상태 열한 자리의 규격 적용(지연 묶음 `empty-states`, FR10.1) (BR261~263)
- Touches: visual-kit(`colors.ts`·`semantic-colors.css`·`index.ts`), u5-cost(`share-colors.ts`·`charts/donut-slices.ts`·막대·도넛 부품), app-shell `empty-states/`(신설 4파일), 빈 상태 화면 파일 10개, vite·check-bundle·vitest 설정, tests/u28-visual-polish(신설), 소유 폴더 추가·기존 기대값 이동, tests/e2e/u28-visual-polish(명세 1)
- Tests: 단위·통합 약 40개(색 합격·에이전트 색·자리 표·문구 표·지연 경계·비용 색·빈 상태 화면, 소유 폴더 추가분) + e2e 1명세(약 7 — 비용·사람·탐색·빈 상태 axe 라이트·다크, 실패 대체)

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

해당하는 층: 비즈니스 로직(색 목록·쪽별 색 규칙·빈 상태 자리 표 — 순수), 화면(지연 경계·빈 상태 열한 자리·비용 막대·도넛). 서버·저장소·DB·API 층은 이 단위에 없다. 러너는 기존 Vitest(server·web) + Playwright.

- [x] Step 1. 러너·설정 준비: `vitest.config.ts` — server include `tests/u28-visual-polish/server/**/*.test.ts`·`tests/u28-visual-polish/web/**/*.test.ts`, web include `tests/u28-visual-polish/web/**/*.test.tsx`; PATH_TARGETS 신설 1곳 `src/web/app-shell/empty-states/empty-state-places.ts`(95%, 소유 `u28-visual-polish`) — 설정 시험(`tests/u10-visual-kit/server/vitest-config.test.ts`) 기대값 47 → 48(단언 수 유지). 단위 한정 명령 확인(`unit-test-instructions.md`)
- [x] Step 2. 색 목록 구현(BR262.1·262.3, NFR3.282 — NFR 요구 Q2 A로 조합 다시 고름): `colors.ts` — `TOKENS`에 `colorChartsPaletteCategorical36`·`colorChartsYellow900`·`colorChartsPaletteCategorical32`·`colorChartsGreen1200`·`colorChartsPaletteCategorical34`·`colorChartsYellow500`·`colorChartsGreen700`·`colorChartsRed800`의 라이트·다크 값(설치된 테마에서 기존 BR80.3 절차로), `ColorRange`에 `'agent'`, `AGENT_COLORS`(8개, `--atlas-g-agent-1..8`, 이 순서) → `ALL_THEME_VALUES`에 포함, `agentColor(index)`(0~7, 그 밖 중립); 기존 `'model-agent'`·`MODEL_AGENT_COLORS`·`modelAgentColor` 이름 불변(주석 "모델만"); `semantic-colors.css`에 8개씩(라이트·다크). 세 가족 행 불변
- [x] Step 3. 색 시험: ΔE 도우미 `tests/u28-visual-polish/helpers/delta-e.ts`(보안 설계 3절의 상수 그대로) + `tests/u28-visual-polish/server/agent-colors.test.ts`(~8 — 도우미 식 고정(같은 색 0, `#ffffff`↔`#000000` = 100 ±0.001, `#ff0000` → Lab 53.24·80.09·67.20 ±0.01), 토큰 이름·순서·변수 `--atlas-g-agent-1..8`, (a) 대비 3:1 라이트·다크, (b) 모델 9색과 ΔE ≥ 10, (c) 8색끼리 ΔE ≥ 10, (d) `SEMANTIC_COLORS` 모든 행(범위 필터 없음)의 그래픽 값과 ΔE ≥ 10, (e) agent 행을 뺀 `ALL_THEME_VALUES` 그래픽·글자 값과 같은 모드·다른 모드 모두 값 겹침 없음(sRGB→XYZ(D65)→Lab→CIE76, 반올림 없이 ≥), `agentColor` 경계·중립, 세 가족 행 고정; 조건을 하나라도 못 지키면 기준을 낮추지 않고 멈춰 요청자에게 — NFR3.282) + `tests/u28-visual-polish/server/meaning-colors.test.ts`(~4 — AC9.1.1: 세 가족 토큰 이름 참조 0건(`Categorical1(?!\d)` 경계), 세 가족 hex 대소문자 무시 6자리 겹침은 허용 목록 두 줄만(파일·값·뜻·이유), 판정 규칙 표본 단언, 허용 목록 밖 새 겹침 실패); U10 색 목록 시험(`tests/u10-visual-kit/server/semantic-colors.test.ts`)은 `'agent'` 범위를 "한 토큰 한 범위"·"다른 범위와 값 겹침 없음"(plugin만 보던 단언을 **plugin·agent 두 범위**까지 — 비교 상대는 그 밖의 모든 그래픽 값과 모델 9색, 같은 모드; 모든 범위로 일반화하지 않는다: 모델 4번 다크 `#f89256` = 상태 Medium 다크의 기존 겹침은 범위 밖 목록)으로 넓히고 숫자 기대값 갱신(단언 수 유지·이유 기록)
- [x] Step 4. 비용 색 규칙 구현(BR262.2): `u5-cost/share-colors.ts` — `shareColors(rows, side)`, 쪽별 이름 붙은 개수(모델 9 — 기존 `NAMED_SHARE_COLORS` 값 유지, 에이전트 8 — 새 상수); `charts/donut-slices.ts`(소유 u13) `donutSlices(rows, totalUsd, side)`가 같은 규칙·개수; 막대(`ShareBars.tsx`)·도넛(`charts/CostShareDonut.tsx`)·호출부가 자기 쪽을 넘김
- [x] Step 5. 비용 색 시험: `tests/u28-visual-polish/web/share-colors.test.ts`(~4 — 쪽별 개수·중립 폴백·금액 없는 줄·모델 쪽 결과 불변) + 소유 폴더 `tests/u13-cost-report-charts/web/donut-slices.test.ts`에 에이전트 쪽 행(~3 — 8개·9위부터 기타·모델 쪽 그대로); 기대값 이동: `tests/u14-polish-fixes/web/share-bars-color.test.tsx`(에이전트 막대 → `--atlas-g-agent-*`, 단언 수 유지)
- [x] Step 6. 빈 상태 순수·문구 구현(BR263.1~263.4): `src/web/app-shell/empty-states/empty-state-places.ts`(열한 자리 id → 제목(새 키 또는 대체 문구 사용)·설명 키·긍정), `empty-state-messages.ts`(ko·en, 접두사 `u1.shell.empty.<자리>.`, 기능 명세 3절 문구 그대로)
- [x] Step 7. 빈 상태 순수·문구 시험: `tests/u28-visual-polish/server/empty-state-places.test.ts`(~5 — 열한 자리 전부·긍정은 미확인 클론뿐·제목 규칙·모르는 id) + `tests/u28-visual-polish/server/empty-state-messages.test.ts`(~4 — ko·en 쌍·빈 값 없음·접두사·등록 문구 묶음(app-shell·visual-kit·각 화면 messages)과 키 겹침 0)
- [x] Step 8. 지연 경계·화면 구현: `src/web/app-shell/empty-states/LazyEmptyState.tsx`(진입 — 마운트마다 `useState(() => lazy(loadEmptyStates))`, `Suspense` fallback = 대체 줄(지금 문구 + 있던 행동 버튼), 자리마다 오류 경계 → 대체 줄), `EmptyStates.tsx`(지연 — `EmptyStateKit.tsx`를 직접 가져와 자리 표·문구 표로 그림, `useShell().lang`); visual-kit `index.ts`에서 `EmptyStateKit` **값** 재내보내기 제거(타입만); 화면 10파일의 빈 자리를 `LazyEmptyState`로(PeoplePage 세 자리·ExplorerPage·ExplorerDetailPanel·SettingsPage·IntentListPage(행동 [필터 지우기] → 부품은 `empty-state-action`, 대체 줄은 기존 `u3-intent-clear`)·DecisionFeed·DecisionSearchPage·TraceListPage·CostTable·SpaceDetailPage) — 감싸는 기존 test id 유지
- [x] Step 9. 화면 시험: `tests/u28-visual-polish/web/lazy-empty-state.test.tsx`(~5 — 적재 전 대체 줄, 적재 뒤 부품·✓ 톤, 적재 실패 → 대체 줄·행동 버튼 동작·다른 요소 생존, 실패 → 다시 마운트 → 부품, ko·en) + `tests/u28-visual-polish/web/empty-places.test.tsx`(~4 — 사람 화면 세 자리·탐색 첫 화면·인텐트 목록 행동·대표 여덟 자리 중 둘); 기대값 이동: `tests/u3-hierarchy-people/web/{people.test.tsx,intent-filters.test.tsx,details.test.tsx}`, `tests/u19-explorer-master-detail/web/explorer-master-detail.test.tsx`, `tests/u4-decisions-time/web/search-slots.test.tsx` 등 빈 상태 단언(같은 id 안 새 제목·설명 — 단언 수 유지·이유 기록)
- [x] Step 10. 묶음·빌드 설정(NFR10.281·NFR11.281): `vite.config.ts` 새 그룹 `empty-states`(test = `app-shell/empty-states/{EmptyStates.tsx,empty-state-places.ts,empty-state-messages.ts}` + `visual/EmptyStateKit.tsx`, 우선순위 −2); `scripts/check-bundle.mjs`(+ `.d.mts`) `EMPTY_STATES_CHUNK`를 `CHART_CHUNKS`에(진입에서 정적으로 닿지 않음·import()로만·경로 한도 시작값 4,096B); 시험 `tests/u28-visual-polish/server/check-bundle-empty.test.ts`(~3 — 묶음 등재·한도·`index.ts`에 `EmptyStateKit` 값 재내보내기 없음); 묶음 시험 기대값(`tests/u13-cost-report-charts/server/check-bundle-charts.test.ts` 등) 이동
- [x] Step 11. e2e: `tests/e2e/u28-visual-polish/visual-polish.spec.ts` — (1) 비용 화면 도넛 두 개·막대(에이전트 쪽 `--atlas-g-agent-*`, 첫 세 조각 색 순서가 모델 쪽과 다름 — AC9.2.1) + axe 라이트·다크, (2) 사람 화면 세 빈 상태(응답 치환 — ✓ 톤 포함) + axe, (3) 조직 탐색 첫 화면 + axe, (4) 여덟 자리 빈 상태(응답 치환·임시 작업 공간) + axe, (5) 빈 상태 묶음 적재 차단(`page.route`로 `empty-states` 묶음 실패) → 대체 줄 + 콘솔 오류는 그 실패만(감시 규칙 안에서); `watchProblems`·`ensureNavigationOpen`·`test.use({ channel: 'chromium' })`, 부품이 나타난 뒤 측정. 기대값 이동: `tests/e2e/u19-explorer-master-detail/explorer.spec.ts`(첫 화면 문구), 비용·사람 e2e 중 영향받는 단언(단언 수 유지)
- [x] Step 12. 단위 범위 시험 + `npm run verify` 완주 — 기존 시험 전부 녹색, 실측: 진입 묶음(직전 708,281B → 708,881B 이하 = 몫 +600B, 넘으면 U25가 덜 쓴 369B까지 709,250B 이하로 기록, 그래도 넘으면 멈추고 요청자에게), `empty-states` 경로(4,096B 이하), `explorer-panel` 경로(30,720B 이하), `empty-state-places.ts` 줄 커버리지 100%
- [x] Step 13. 문서·추적: `code-summary.md`(결정·실측·기존 시험 이동표와 이유·범위 밖 목록 확인·편차), `source-manifest.json`, `traceability.json`(AC·BR26x·NFRx.28y → 실제 파일, OK target은 실존 경로 하나씩)

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 1 | NFR9.281 |
| 2·3 | US9.1(AC9.1.1~9.1.2), US9.2(AC9.2.1) — BR261.1·261.2·262.1·262.3, NFR3.282·NFR7.282 |
| 4·5 | US9.2(AC9.2.1) — BR262.1·262.2 |
| 6·7 | US10.1(AC10.1.1~10.1.2) — BR263.1·263.2·263.4, NFR8.281 |
| 8·9 | US10.1(AC10.1.1~10.1.2) — BR263.1~263.4, NFR6.281·NFR7.281 |
| 10 | NFR10.281·NFR11.281 — BR263.3 |
| 11 | AC9.2.1·AC10.1.1·AC10.1.2 끝-끝, NFR3.281 |
| 12·13 | 검증·추적 의무 |

## Assumptions & Open Questions

- 없음.
