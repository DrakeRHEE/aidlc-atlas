# 코드 생성 계획 — U14 화면 다듬기·동작 수정

## Summary

- Builds: 위 표시줄 설정 메뉴(언어·테마·다시 읽기)와 칸 순서, 사이드바 제목 한 번, 라우트별 문서 제목, 파비콘과 첫 화면 콘솔 오류 0건, 인텐트 목록 이름 → 상세·소속 경로 링크·필터 접힘·완료 진행률(새 경로 `/intents/progress`)·상대 시간, 종류 배지와 전체 이름, 숫자 카드 한 모양, 스켈레톤·이니셜 아바타 구현, 비용 비중 막대의 모델·에이전트 색
- Touches: `src/server/u3-hierarchy-people/{routes.ts, directory/{progress.ts, build.ts}}`, `src/shared/contracts/`, `src/web/app-shell/{ShellLayout.tsx, App.tsx, registry.ts, messages.ts, top-bar.css, title.ts, document-title.tsx, now.tsx, visual/{MetricCard, RelativeTime, Avatar, Skeleton, HeroMetricCard}.tsx, visual/visual-kit.css, visual/index.ts}`, `src/web/u2-ingestion/{TopBar.tsx, messages.ts, register.ts}`, `src/web/u3-hierarchy-people/{IntentTable.tsx, IntentListPage.tsx, list-model.ts, Dashboard.tsx, PeoplePage.tsx, api.ts, messages.ts, register.ts}`, `src/web/u1-walking-skeleton/{IntentDetailHeader.tsx, format.ts}`, `src/web/u4-decisions-time/{feed/DecisionFeed.tsx, graph/GraphParts.tsx, DecisionSearchPage.tsx, slots/NumberSlots.tsx, SummaryTab.tsx, format.ts}`, `src/web/u5-cost/{ShareBars.tsx, CostPage.tsx, slots/CostSlots.tsx}`, `src/web/u7-demo/register.ts`, `src/web/u8-reports-analytics/SummaryTab.tsx`, `src/web/{index.html, favicon.svg}`, 라우트 등록(titleKey), `eslint.config.js`, `vitest.config.ts`, `tests/u14-polish-fixes/`·`tests/e2e/u14-polish-fixes/`(새), 기존 시험 기대값
- Tests: 새 시험 파일 약 16개 100여 개(진행률 셈·경로·규모, 제목·필터·진행률 순수 함수, 앱 틀·설정 메뉴·상대 시간·틱·카드·스켈레톤·아바타·배지·목록·막대 색·파비콘, 경로 기준 셋 95%), 끝-끝 1개 파일(설정 메뉴·제목·파비콘·첫 화면 콘솔·목록·axe 테마별·CSP), 기존 시험은 값만 고침(확인 수 유지)

> 입력: `construction/u14-polish-fixes/functional-design/{functional-spec.md, rules.md BR99.1~BR106.1, frontend-components.md 1~8절, functional-design-questions.md}`, `nfr-requirements/`(NFR1.51~NFR11.52), `nfr-design/{performance-design.md 1~7절, security-design.md 1~6절, logical-components.md 1~4절}`, `infrastructure-design/{infrastructure-specification.md, monitoring-design.md, cicd-pipeline.md}`, `inception/contract-design/contract-summary.md`(C25, C27, C29), `inception/units-generation/unit-of-work.md`(U14), `inception/requirements-analysis/requirements.md`(FR7, FR8), `inception/refined-mockups/`(mockups.md 0절, design-system-mapping.md 1·2절), `construction/u13-cost-report-charts/code-generation/code-summary.md`(진입 703,016B).
>
> 이 단위가 구현하는 스토리: US7.1, US7.2, US7.3, US7.4, US8.1, US8.2, US8.3, US8.4.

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

층 대응: "Data model"은 C29 응답 타입, "Repository / data access"는 스냅샷당 레코드 조회표(`recordsByIntentKey`), "Business logic"은 진행률 셈·제목·필터 수·진행률 key 순수 함수, "API"는 `/intents/progress`, "Frontend"는 앱 틀·공용 부품·각 화면 적용이다.

## 단계

### 틀과 설정

- [x] **Step 1. 시작 측정.** `npm run build && npm run serve`로 실제 빌드를 띄워 첫 화면(샘플 모드 대시보드)의 브라우저 콘솔 오류 원인을 확인하고 기록한다(예상: `/favicon.ico` 404). `npm run check:bundle`로 U14 전 진입 바이트 기록(설계 기준 703,016B). `npm run typecheck` 통과 확인.
- [x] **Step 2. 시험 설정 먼저(NFR9.51·9.52).** `vitest.config.ts`: server include `tests/u14-polish-fixes/server/**/*.test.ts`·`tests/u14-polish-fixes/web/**/*.test.ts`, web include `tests/u14-polish-fixes/web/**/*.test.tsx`. `PATH_TARGETS` 새 세 줄 95%·소유자 [u14-polish-fixes]: `src/server/u3-hierarchy-people/directory/progress.ts`, `src/web/app-shell/title.ts`, `src/web/u3-hierarchy-people/list-model.ts`. `tests/u10-visual-kit/server/vitest-config.test.ts`: 전체 기준 수 17 → 20(이유 기록), `pathTargets(['u14-polish-fixes'])`가 세 줄을 내는지 확인 줄.
- [x] **Step 3. 시험 실행기 확인.** `npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts` 통과, `npx vitest run tests/u14-polish-fixes`가 (아직 파일이 없어) "No test files found"로 끝나는지 확인. 명령은 `unit-test-instructions.md`대로.
- [x] **Step 4. ESLint(security-design 4절).** `title.ts`·`list-model.ts` 경로 블록: 지난 `WEB_RESTRICTED_PATHS`·`WEB_RESTRICTED_PATTERNS`를 펼쳐 넣고 react, react-dom, `@cloudscape-design/*`만 더함. `progress.ts`가 U3 서버 블록을 받는지 확인.

### 데이터 모양 (Data model)

- [x] **Step 5. 구현.** `src/shared/contracts/`: C29 `IntentProgress { intentKey, completed, doneStages, totalStages }`, `INTENT_PROGRESS_REQUIRED_FIELDS`, 상수 `MAX_PROGRESS_KEYS = 50`·`MAX_PROGRESS_KEYS_LENGTH = 8000`, contracts `index.ts`에서 내보냄.
- [x] **Step 6. 시험.** `tests/u14-polish-fixes/server/contracts.test.ts` 3개(REQUIRED_FIELDS, 상수, 지난 IntentSummary 필드 그대로).

### 조회표 (Repository / data access)

- [x] **Step 7. 구현.** `directory/build.ts`의 intentKey 조립(`${spaceKey}/${record.dirName}`)을 한 함수로 내보냄. `directory/progress.ts`: `recordsByIntentKey(snapshot)` — `WeakMap<Snapshot, Map<intentKey, IntentRecord>>`, `snapshot.workspaces→spaces→intents` 한 번 훑기.
- [x] **Step 8. 시험.** `tests/u14-polish-fixes/server/records-lookup.test.ts` 4개(같은 스냅샷 재사용(한 번 훑기), 다른 스냅샷 따로, intentKey가 디렉터리 색인 key와 같음, 없는 key → undefined).

### 셈과 순수 함수 (Business logic)

- [x] **Step 9. 구현.** `progress.ts` `stageProgress(record)`(BR101.1 — SKIP 대소문자 무시·mark S·s 건너뜀, x·X 끝남, 목록 없음 0·0, completed = status complete), `splitProgressKeys(raw)`(U5 `splitKeys` 규칙). `src/web/app-shell/title.ts`: `documentTitle(screenName, target, appName)`, `screenKeyFor(path, routes, menu)`(정확한 경로 먼저, 패턴, titleKey → 메뉴 글자 → 앱 이름). `src/web/u3-hierarchy-people/list-model.ts`: `activeFilterCount(query)`, `progressKeys(rows)`(complete·쉼표 없음), `progressText(progress, lang)`, `sameKeySet(a, b)`.
- [x] **Step 10. 시험.** `tests/u14-polish-fixes/server/stage-progress.test.ts` 8개(SKIP·skip·Skip, S·s, x·X, 진행 중 줄, 목록 없음, completed 참·거짓, 섞인 실제 모양, mode 없음). `split-keys.test.ts` 5개(`a,,b`, `a,`, `,`, 51개, 8,001자). `tests/u14-polish-fixes/web/title.test.ts` 8개(AC7.3.2 인텐트 상세, AC7.3.4 "추적 — AIDLC Atlas", 이름 전·404, 모르는 경로 "AIDLC Atlas", 패턴 경로, titleKey 우선, 메뉴 글자, 마크업 글자 그대로). `list-model.test.ts` 7개(AC8.1.2 필터 수 0·n, 진행률 key(완료만·쉼표 제외·비면 빈 목록), 진행률 글자 ko·en·total 0, key 집합 같음·다름).

### 경로 (API)

- [x] **Step 11. 구현.** U3 `routes.ts`: `GET /intents/progress`(`/intents/facets` 옆, querystring `{ keys: string, minLength 1, maxLength 8000 }`·`additionalProperties: false`, 지난 `cache.directory()` 입구와 데이터 모드 전환 가드, 400 details.fields `['keys']`만, no-store, 모르는 key 빠짐, 로그에 key 없음).
- [x] **Step 12. 시험.** `tests/u14-polish-fixes/server/progress-route.test.ts` 7개(C29 모양·no-store, 모르는 key 빠짐, 모르는 쿼리 400, 빈 조각·51개·8,001자 400 값 없음, `/intents/:intentKey`와 충돌 없음, 로그 줄에 key 값 없음, 지난 `/intents` 응답 값 그대로). `progress-scale.test.ts` 2개(지어낸 인텐트 2,000개 + 단계 30줄: 첫 호출 ≤ 200ms, 이후 key 50개 예열 1 + 5 중앙값 ≤ 50ms, `CI === 'true'` 두 배). `lint-boundaries.test.ts` 3개(title.ts에서 react → 오류, list-model.ts에서 `@cloudscape-design/components` → 오류, 지난 웹 금지 하나 → 여전히 오류).

### 화면 (Frontend)

- [x] **Step 13. 앱 틀 구현(BR99.1·99.2·99.4).** `registry.ts`에 선택 필드 `topBarOrder`(기본 50)·라우트 `titleKey`. `ShellLayout.tsx`: 앱 이름을 대시보드 링크로, 칸을 `topBarOrder` 순(U3 10·U2 20·U7 30 — 각 register.ts에 값), SideNavigation 머리 없앰. `now.tsx`(NowProvider 1분 틱 하나, 시험용 value, useNow), `document-title.tsx`(DocumentTitle — 앱 틀이 유일하게 씀, useTitleTarget, 라우트가 바뀌면 이름 지움, useLayoutEffect). `App.tsx`: 둘을 ShellProvider 안·RouteOutlet 바깥에. 화면 이름 문구 ko·en.
- [x] **Step 14. 설정 메뉴 구현(BR99.1).** U2 `TopBar.tsx`: 데이터 모드 전환 그대로, `ButtonDropdown`("⚙ 설정", expandToViewport) 묶음 셋 — 언어 체크 항목 `top-bar-lang-ko`·`top-bar-lang-en`, 다크 테마 체크 항목 `top-bar-theme`, `top-bar-reload`(읽는 중 비활성·이유 글자). 고른 뒤 지난 save·다시 읽기, 포커스 [⚙ 설정]. 마지막 읽은 시각·읽기 문제 글자 그대로, 저장값 불러오기 효과 그대로.
- [x] **Step 15. 공용 부품 구현(BR103.1·103.2·104.1·101.2).** `visual/MetricCard.tsx`(라벨 / 큰 숫자 tabular-nums / 보조, href면 라벨 링크, testid 통과), `HeroMetricCard`가 같은 틀 사용(props 그대로). `Skeleton.tsx`(props 그대로 — 모양별 막대, role status·aria-busy·숨긴 busyLabel, CSS 밝기 움직임, 움직임 줄이기 멈춤, 고정 높이). `Avatar.tsx`(props 그대로 — 원 aria-hidden + 이름 글자, 미확인 점선 + "?" + "미확인" 글자, 중립 색). `RelativeTime.tsx`(useNow + formatRelative, focusable 기본 true: `<time>` 포커스·`aria-describedby`, 툴팁은 body 포털 position fixed·2px 겹침·떠난 뒤 100ms 닫힘·Esc 닫힘(포커스 남음); focusable false: 숨긴 절대 시각 글자). `visual/index.ts`에서 내보냄. CSS는 `visual-kit.css`.
- [x] **Step 16. 화면 적용 구현.** (가) 파비콘(BR99.3): `src/web/favicon.svg`(지어낸 단순 도형, 스크립트·외부 참조 없음) + `index.html` `<link rel="icon" type="image/svg+xml" href="./favicon.svg">`; Step 1의 원인이 다르면 그 원인을 고침. (나) 목록(BR100.1·100.2·101.1·101.2): `IntentTable` 이름 → `/intents/:intentKey`(C27), 소속 칸 링크 셋(지난 탐색 주소), 현재 단계 칸 ProgressCell, 시작 칸 RelativeTime; `IntentListPage` 필터 ExpandableSection(걸린 필터 있으면 펼침, 머리 "필터 · n개 적용"), 진행률 요청(완료 key만, 늦은 응답 key 집합 비교로 버림, dataVersion 다시, 실패 → 숫자 없음); `api.ts` fetchIntentProgress. (다) 상세 머리(BR101.1·101.2): `IntentDetailHeader` 완료면 C29 key 하나, 앱 언어 절대 형식; `u1-walking-skeleton/format.ts` 고정 ko-KR 없앰(공용 형식 함수로); 상세·프로젝트·팀 화면이 useTitleTarget로 이름 알림. (라) 의사결정(BR102.1·104.1·101.2): 피드 줄 머리 = 배지 + 전체 이름(+ D 개수) · Avatar + 이름 · RelativeTime focusable false(버튼 안 포커스 요소 0), 본문 첫 줄 절대 시각, `u4-feed-row` 그대로; 그래프 점 상세·검색 결과·대시보드 최근 결정 칸 배지 + 이름, 점 SVG 글자·data-letter 그대로; 남은 `localDateTime`도 앱 언어 기준. (마) 카드(BR103.1·103.2): U3 Dashboard·U4 SummaryTab·NumberSlots·U5 CostPage·CostSlots·U8 SummaryTab을 MetricCard로, 불러오는 중은 Skeleton card, 지난 testid·값 그대로(`dashboard-card-orgs` 등). (바) 사람 화면(BR104.1): PeoplePage 이름 칸·미확인 클론 표 Avatar. (사) 막대 색(BR105.1): ShareBars 줄마다 `modelAgentColor`(donut-slices와 같은 번호 규칙 함수를 공유). 새 문구 ko·en 모두.
- [x] **Step 17. 시험.** `tests/u14-polish-fixes/web/` — `app-shell.test.tsx` 6개(AC7.3.3 앱 이름 한 번·대시보드 링크, 칸 순서 topBarOrder, topBarOrder 없는 등록 → 지난 순서(NFR7.52), 메뉴 항목·활성 그대로, NowProvider 라우트 두 번 옮긴 뒤 타이머 하나, 제목 라우트 바뀜 → 이름 지움). `settings-menu.test.tsx` 6개(AC7.3.1 세 항목·데이터 모드·시연 시작 보임, 언어 고름 → 저장·체크 aria-checked, 다크 테마 → 저장, 다시 읽기·읽는 중 비활성, 닫힌 뒤 포커스 [⚙ 설정], Esc). `relative-time.test.tsx` 7개(AC8.2.2 ko·en, 포커스·마우스 → 절대 시각, 호버 유지(포인터 툴팁 위), Esc 닫힘·포커스 남음, 포커스 이동 닫힘, focusable false → 포커스 요소 없음·숨긴 글자, 미래 → 방금). `relative-time-tick.test.tsx` 2개(틱 한 번 다시 그리기 ≤ 50ms(피드 200 + 목록 50), 타이머 하나). `parts.test.tsx` 8개(AC7.1.1 MetricCard 세 줄·tabular-nums·링크 라벨, HeroMetricCard 같은 틀, AC7.1.2 Skeleton 모양 셋·aria-busy·움직임 줄이기, 자리 높이 같음, AC7.4.1 Avatar 이니셜·이름·미확인 점선·이름 없음, 마크업 글자 벡터). `intent-list.test.tsx` 8개(AC8.1.1 이름 → 상세 주소·경로 링크 셋, AC8.1.2 필터 접힘·펼침·수 글자, AC8.2.1 완료 줄 "✓ 완료 · 끝난 단계 n / m"·total 0·진행 중 그대로, 진행률 실패 → 숫자 없음·알림 없음, 늦은 응답 버림, 완료 줄 없으면 요청 없음, dataVersion 다시). `detail-header.test.tsx` 3개(인텐트 상세·탐색 둘 다 진행률, 앱 언어 절대 형식, 제목에 이름). `kind-badge.test.tsx` 5개(AC8.3.1 피드 배지 + 전체 이름, 피드 머리 버튼 안 포커스 요소 0·버튼 이름에 같은 정보, 그래프 상세, 자동 승인 모양, 검색 결과). `share-bars-color.test.tsx` 3개(AC7.2.1 막대 색 = 도넛 색, 9번째 뒤·금액 모름 중립, 지난 testid·값 그대로). `i18n.test.ts` 2개(새 키 ko·en 짝, 고정 ko-KR 없음(NFR8.51)). `favicon.test.ts` 2개(SVG 글자에 `<script`·`on*=`·`<foreignObject`·외부 href 없음, 빌드 `dist/web/index.html`에 `assets/favicon-<hash>.svg` 링크와 파일 — 빌드 산출물이 있을 때). 기존 시험 기대값(frontend-components 7절, grep 확정): 언어·테마·다시 읽기를 누르는 끝-끝 8개(`skeleton`·`ingestion`·`hierarchy`·`decisions`·`cost`·`governance`·`demo`·`reports` spec)와 U2 화면 시험 둘(`top-bar.test.tsx`, `first-run-i18n.test.tsx` — aria-pressed → aria-checked)은 메뉴 여는 단계 더함; 이름 링크 주소(`tests/u3-hierarchy-people/web/details.test.tsx`, `intent-filters.test.tsx`, `tests/e2e/u3-hierarchy-people/hierarchy.spec.ts`)는 `/intents/:key`; 필터(`intent-filters.test.tsx`)는 펼친 뒤 고름; 상대 시간·"—" 글자(`tests/u1-walking-skeleton/web/intent-list.test.tsx`)는 값만; Avatar·Skeleton(`tests/u10-visual-kit/web/avatar-skeleton.test.tsx`)·HeroMetricCard(`hero-metric-card.test.tsx`)·불러오는 중 Spinner를 보는 시험(U4 `detail.test.tsx`, U13 차트 시험)은 대상 요소만 — 모두 단언 수 유지, 이유는 코드 요약에.

### 끝-끝과 확인

- [x] **Step 18. 끝-끝.** `tests/e2e/u14-polish-fixes/polish.spec.ts`: AC8.4.1 첫 화면(샘플 모드 대시보드) console error·pageerror·응답 4xx/5xx 0건, 파비콘 응답 200, AC7.3.2·AC7.3.4 문서 제목(인텐트 상세, 메뉴 "추적"), 설정 메뉴 키보드(Tab → [⚙ 설정] → Enter → 항목 → Esc → 포커스) 열기 100ms, AC8.1.1 목록 이름 → 상세·경로 링크, AC8.1.2 필터 펼침 100ms, 쪽 바꿈 → 진행률 1초, axe 모든 등급 라이트·다크 **테마별 시험 둘**(설정 메뉴 열림, 필터 접힘·펼침, 목록 진행률·툴팁, 피드 배지·아바타, 사람 화면, 스켈레톤(늦은 응답 대역), 비용 막대), `watchCsp` 0건, `CI === 'true'` 두 배. 지난 끝-끝(시연 8장면)이 깨지면 값만 고침(이유 기록).
- [x] **Step 19. 단위 범위 실행.** `unit-test-instructions.md`의 명령으로 U14 시험 전부 통과, 경로 기준 셋 줄 커버리지·규모 측정값 기록. 한도를 넘으면 멈추고 측정값과 함께 보고(한도를 늘리지 않음).
- [x] **Step 20. 전체 확인.** `npx prettier --write`(바꾼 파일), `npm run verify` 통과(경로 기준 스물, 진입 묶음 한도, axe 모든 등급). 진입 증가가 5,000B를 넘으면 새 문구를 화면 묶음 쪽 문구 등록으로, RelativeTime 툴팁·FilterSection을 화면 지연 묶음으로 옮긴 뒤 다시 잰다. `verify` 전체 소요 시간 기록(15분 넘으면 알림). `package.json`·`package-lock.json` 변경 없음 확인.
- [x] **Step 21. 기록.** `code-summary.md`(바꾼 파일, 시험 수, 커버리지, 규모·화면 측정값, 첫 화면 콘솔 오류 원인과 고친 방법, 진입 묶음 전·후와 U14 증가분·남은 여유, verify 소요 시간, 의존 변경 없음, 기존 시험 기대값 변경과 이유), `traceability.json`, `source-manifest.json`.

## 스토리 → 단계

| 스토리 | 단계 |
|---|---|
| US7.1 숫자 카드·스켈레톤 | Step 15~18 |
| US7.2 모델·에이전트 색 | Step 16~18 |
| US7.3 위 표시줄·제목·파비콘 | Step 1, 9, 10, 13, 14, 16~18 |
| US7.4 아바타 | Step 15~18 |
| US8.1 목록 이름 이동·필터 접힘 | Step 9, 10, 16~18 |
| US8.2 완료 진행률·날짜 형식 | Step 5~12, 15~18 |
| US8.3 종류 배지 | Step 16~18 |
| US8.4 첫 화면 콘솔 오류 | Step 1, 16, 18 |

## 지키는 것

- 새 실행 의존 0개, CSP·바인딩 그대로, `main.ts`·`ci.yml`·`vite.config.ts`·`check-bundle.mjs` 그대로.
- 지난 API 응답 값과 화면 숫자 뜻 그대로(진행률은 새 경로, contracts는 더하기만). C25 Avatar·Skeleton props 그대로.
- 시연 장면 선택자(`dashboard-card-orgs`, `u5-share-model`, `u4-graph-point`·`data-letter`, `u4-timeline`, `u4-outputs`, `project-space-table`, `u6-*`)와 `top-bar-data-mode`·`u7-demo-start` 글자 그대로.
- 시험 데이터는 지어낸 값만, 샘플 데이터 바꾸지 않음(project.md).
- 기존 시험 기대값 변경은 값만, 확인 수 유지, 이유는 코드 요약에.
- 진입 묶음 U14 증가 ≤ 5,000B(한도 그대로).
- 커밋은 `npm run verify` 통과 뒤 `main`에 하나, 푸시(team.md).
