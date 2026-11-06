# 코드 생성 계획 — U11 인텐트 상세 재구성

## Summary

- Builds: 인텐트 상세 탭 다섯(주소 유지), 요약 핵심 숫자와 비용 자리, 수평 간트, 그래프 확대·묶음·미니맵·단계 경계선·첫 A 확대, 피드 기본 "사람 결정만", 시연 장면 3·4·6 경로
- Touches: `src/web/u4-decisions-time/`(탭·간트·그래프·피드·주소), `src/web/app-shell/router.ts`, `src/shared/time-rules/index.ts`, `src/web/u5-cost/`(비용 자리), `src/web/u3-hierarchy-people/slots.tsx`, `src/web/u7-demo/scenes.ts`, `eslint.config.js`, `vitest.config.ts`, `tests/u11-intent-detail/`·`tests/e2e/u11-intent-detail/`(새), 기존 U4·U5·U7·U10 시험 기대값
- Tests: 새 시험 파일 약 14개 70여 개(순수 함수 셋 95%, 성능 2, 주소·경계·화면), 끝-끝 2개 파일(키보드·axe·탭별 1초, 2,000점 확대 100ms), 기존 시험은 frontend-components 7절 목록대로 값만 고침(확인 수 유지)

> 입력: `construction/u11-intent-detail/functional-design/{rules.md BR84~BR87, functional-spec.md, frontend-components.md 6·7절}`, `nfr-requirements/{performance-requirements.md, security-requirements.md, tech-stack-decisions.md}`, `nfr-design/{performance-design.md 1~6절, security-design.md, logical-components.md 1·2·4절}`, `infrastructure-design/{infrastructure-specification.md, monitoring-design.md, cicd-pipeline.md}`, `inception/contract-design/contract-summary.md`(C25, C26, C27), `inception/units-generation/unit-of-work.md`(U11), `inception/requirements-analysis/requirements.md`, `inception/refined-mockups/`(mockups.md 2·6절, interaction-spec.md), `construction/u10-visual-kit/`(VisualKit·time-rules 공개 문).
>
> 이 단위가 구현하는 스토리: US3.1, US3.2(간트·그래프 몫), US4.1, US4.2, US5.1, US5.2, US5.3.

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

적용하지 않는 층: **데이터 모델/DB**, **저장소/데이터 접근**, **API/엔드포인트**(새 API 없음 — U5 비용 자리는 기존 `/cost/summary` 사용). 업무 논리 층은 순수 함수(주소 해석, 간트 줄, 묶음, 범위)이고, 화면 층은 탭·간트·그래프·피드다.

## 단계

### 구조와 설정

- [x] **Step 1. 시험 설정 먼저(NFR9.11·9.12).** `vitest.config.ts`: server include `tests/u11-intent-detail/server/**/*.test.ts`, web include `tests/u11-intent-detail/web/**/*.test.tsx`, `PATH_TARGETS`에 `src/web/u4-decisions-time/graph/cluster.ts`·`graph/viewport.ts`·`timeline/gantt-rows.ts` 95%(소유자 [u11-intent-detail]). `tests/u10-visual-kit/server/vitest-config.test.ts`: 전체 기준 5 → 8(이유 기록), u11 범위·include 확인 줄 더함.
- [x] **Step 2. 시험 실행기 확인.** `npx vitest run tests/u11-intent-detail`가 설정을 읽는지 확인.
- [x] **Step 3. ESLint(NFR11.11).** `src/web/u4-decisions-time/**` 블록: 기존 `WEB_RESTRICTED_PATHS`·`PATTERNS` 상수 다시 담고 `src/web/u5-cost/**`·`src/web/u6-governance/**`(화면 본체)·`src/web/u9-traceability/**` 가져오기 금지. 새 `tests/u11-intent-detail/server/lint-boundaries.test.ts`(U5·U9 가져오기 오류, 기존 U8 금지 유지, 자리 등록은 허용) 4개.

### 업무 논리 층 — 주소·사람 결정 판정

- [x] **Step 4. 구현.** `src/web/app-shell/router.ts`: `replaceLocation(href)` + `navigate`에 같은 출처 앱 경로 검사(BR84.1, security-design 1). `src/web/u4-decisions-time/detail-query.ts`: `parseDetailQuery(params, hasTraceSlot)`(tab 추론: event → decisions, output → outputs, focus 허용값 `first-A`). `paths.ts`: `intentDetailHref`가 tab·focus 받음. `src/shared/time-rules/index.ts`: `isHumanDecision` 내보냄(결과 그대로). — US5.1, US5.2
- [x] **Step 5. 시험.** `tests/u11-intent-detail/server/detail-query.test.ts` 8개(다섯 탭, 모르는 값, event·output 추론, trace 자리 없음 → 기본값, 모르는 focus → null, `<script>` 글자), `router-guard.test.ts`(web, 5: `//evil`·`/\evil`·절대 URL 무시·던지지 않음, 앱 경로 통과, replace가 구독자에 알림), `human-decision.test.ts` 4개(shared와 서버 U4 `isHumanDecision`이 같은 고정 사건 벡터에서 같은 결과).

### 업무 논리 층 — 간트 줄 (BR85.1)

- [x] **Step 6. 구현.** `src/web/u4-decisions-time/timeline/gantt-rows.ts`: `buildGanttRows(runs, checklist, now)` — 지난 `buildTimelineRows` 순서, (stage, unit) 줄, 다시 실행은 같은 줄 여러 막대, Construction 머리 줄 + 단위 줄, 대기 = runWaits, 시간축 끝 규칙, 모르는 phase → neutral + "기타". — US3.1
- [x] **Step 7. 시험.** `tests/u11-intent-detail/server/gantt-rows.test.ts` 8개(순서, 다시 실행, Construction 묶음, 진행 중 → now, 대기 구간, 시간축 끝 두 경우, 모르는 phase, 실행 0개), `gantt-perf.test.ts` 1개(실행 500개, 워밍업 2 + 7회 중앙값 20ms, `CI`면 40ms).

### 업무 논리 층 — 그래프 범위·묶음 (BR86.1·86.2·86.4·86.6·86.7)

- [x] **Step 8. 구현.** `graph/layout.ts`: `layoutFull(input)`(레인·색·전체 범위·점 시각·연결선 다음 점 색인 O(N)·구간 선 정렬) + `applyRange(full, range)`(이분 탐색 자르기, 구간 선 자르기, 레인별 `clusterLane`, `markOf` 대응표, 연결선 양 끝 표시), 기존 `layoutGraph(input)` = `applyRange(layoutFull(input), 전체)`로 남김(POINT_GAP 밀기 제거). `graph/cluster.ts`: `clusterLane`(8 사슬 묶기 → 24 스택 연쇄 합치기). `graph/viewport.ts`: 확대·축소·좌우·확대 해제·묶음 확대·최소 범위·손잡이 제약·`firstAFocus`. — US4.1, US4.2, US5.3
- [x] **Step 9. 시험.** `tests/u11-intent-detail/server/cluster.test.ts` 8개(8 이하 사슬, 9 떨어짐, 24 연쇄 합치기, 맨 오른쪽 756, 한 점, 표시 x 가운데, 2,000점 레인당 ≤ 32, 빈 레인), `viewport.test.ts` 10개(확대·축소·좌우·끝 멈춤·해제·최소 범위 = min(1분, 전체)·결정 1개 → 버튼 꺼짐·묶음 확대 여유·손잡이 교차 금지·첫 A 규칙 3: 묶임 → 줄임, 끝 넘음 → 옮김, A 없음 → 전체), `layout-range.test.ts` 6개(범위 밖 점 없음, 레인·색 범위와 무관, 연결선 표시끼리·범위 밖 없음, 구간 선 자르기, 기존 `layoutGraph` 전체 범위 결과의 점 수·글자·모양 그대로), `graph-perf.test.ts` 1개(2,000점·레인 8, `applyRange` 워밍업 2 + 7회 중앙값 30ms, `CI`면 60ms). `tests/u11-intent-detail/fixtures/big-intent.ts`: 같은 시드로 감사 기록 텍스트와 `StageRun[]`·`DecisionEvent[]`를 함께 만듦(지어낸 이름).

### 화면 층 — 탭 틀·요약·비용 자리 (BR84)

- [x] **Step 10. 구현.** `IntentDetailPage.tsx`: Cloudscape `Tabs`(`DetailTabs.tsx`), tab은 `parseDetailQuery`, 바꾸면 `replaceLocation`, 모든 `go()`·`OutputPanel` 이동이 tab 유지. `SummaryTab.tsx`: 머리 + `SummaryNumbers`(경과·대기 = 지난 요약, `u4-summary`·`u4-summary-value` 유지, 사람 결정·참여자(미확인) BR84.5) + 자리 `intent.detail.cost`·`traceSummary`·`version`. timeline·decisions·outputs·trace 탭 내용(BR84.2), 단계 선택 머리 표시(BR84.4). `slots.tsx`에 `'intent.detail.cost': 'u5-cost'`. `src/web/u5-cost/IntentCostSlot.tsx` + `register.ts`(불러오는 중·실패·정보 없음, BR84.6). 문구 ko·en. — US5.1
- [x] **Step 11. 시험.** `tests/u11-intent-detail/web/detail-tabs.test.tsx` 8개(탭 바꿈 → 주소, 새로 고침 같은 탭, ?event → decisions, 단계 고르기·산출물 열기 뒤 tab 유지, trace 탭 없음, 네 C5 요청 각 1회, 자리 값 그대로), `summary-tab.test.tsx` 6개(경과·대기 값 지난과 같음, 사람 결정 3·참여자 2·미확인 1 벡터, hasAudit false, 사건 0, 비용 자리 그려짐). `tests/u5-cost/web/*`의 자리 수 4 → 5와 `intent-cost-slot.test.tsx`(새, 4: 값·추정·실패·정보 없음).

### 화면 층 — 간트 (BR85)

- [x] **Step 12. 구현.** `timeline/GanttTimeline.tsx`(SVG, 페이즈 칩 + 이름, 빗금 `<pattern>`, 진행 중 화살표, 단위 줄 펼침 버튼, 막대 영역 roving, 포커스 툴팁, Enter·Space 단계 고르기, [표로 보기] = 지난 `StageTimeline`, 빈 상태), `register.ts`에서 `intent.detail.timeline` 자리를 이 부품으로(루트 `data-testid="u4-timeline"` 유지). — US3.1, US3.2
- [x] **Step 13. 시험.** `tests/u11-intent-detail/web/gantt.test.tsx` 8개(줄·막대 길이 비례, 빗금 + 범례, 진행 중 글자, 단위 줄 접힘·펼침, 툴팁 내용·시각 형식, 키보드 ↑↓←→·Enter 선택·Esc, 빈 상태, 색 + 글자·마크업 글자 벡터).

### 화면 층 — 그래프·미니맵·피드 (BR86·BR87)

- [x] **Step 14. 구현.** `DecisionGraph.tsx`: `layoutFull`/`applyRange` 사용, 묶음 원 + 개수(`data-testid="u4-graph-cluster"`), 점은 지난 모양·글자·`u4-graph-point`·`data-letter`, 단계 경계선, `GraphToolbar.tsx`(다섯 버튼, 꺼짐 규칙, 단축키), `GraphMinimap.tsx`(slider 둘, 끌기), 점 영역 roving 키보드·포커스 규칙(BR86.5), LiveRegion, 상세 dialog 그대로, [표로 보기] = 범위 안 점 전부, `?focus=first-A`. `feed/DecisionFeed.tsx`: `SegmentedControl` 사람 결정만(기본)·전체 보기, 목표 행이 사람 결정이 아니면 전체 보기로 열림. — US4.1, US4.2, US5.2
- [x] **Step 15. 시험.** `tests/u11-intent-detail/web/graph-zoom.test.tsx` 8개(버튼 확대·축소·좌우·해제, 단축키, 묶음 Enter 확대, 확대 뒤 포커스 → 범위 글자, 흡수된 표시 → 묶음 포커스, 미니맵 slider 값·키, LiveRegion 문장, 결정 0 빈 상태), `graph-a11y.test.tsx` 5개(점·묶음 이름, roving 한 정지, 상세 Esc → 그 점, 마크업 글자 벡터, 경계선 이름 줄임표 + title), `feed-default.test.tsx` 5개(기본 사람 결정만, 전체 보기 전환, 자동 승인 목표 행 → 전체 보기, 종류·사람 필터 함께, 단계 선택 함께). 기존 `tests/u4-decisions-time/web/graph.test.tsx`·`detail.test.tsx`는 frontend-components 7절대로 값만 고침.

### 화면 층 — 시연·끝-끝

- [x] **Step 16. 구현.** `src/web/u7-demo/scenes.ts` 장면 3 `?tab=decisions&focus=first-A`, 4 `?tab=timeline`, 6 `?tab=outputs`. 대표 샘플 인텐트 첫 A 시험(`tests/u11-intent-detail/server/demo-first-a.test.ts`, 샘플 감사 기록으로 `firstAFocus` 결과가 묶이지 않는 점 — 실패할 때만 `scripts/make-demo-audit.mjs`에서 그 인텐트 첫 A 주변 간격을 늘리고 `demo:audit` 다시 생성).
- [x] **Step 17. 끝-끝.** `tests/e2e/u11-intent-detail/detail-tabs.spec.ts`: 탭 넷별 첫 내용 1초, 키보드 시나리오(security-design 6절), axe 상태 목록(탭 넷 라이트·다크, 툴팁 열림, 단위 줄 펼침, 확대 상태, 점 상세, 피드 전체 보기, 결정 0·실행 0) — U10 `axeViolations`로 모아 한 번 단언, `watchCsp` 0건, 결정 찾기 → `?event=` → 의사결정 탭 피드 행. `tests/e2e/u11-intent-detail/graph-zoom.spec.ts`: 큰 인텐트를 임시 폴더에 만들어 출처 등록 → 실제 모드 → 사전 단언 → 페이지 안 click 캡처·MutationObserver(범위 글자 노드만)로 [확대] 5회(사이마다 [확대 해제]) 중앙값 100ms(`CI` 200ms) → `afterAll`에서 출처 삭제·샘플 모드·임시 폴더 삭제. 기존 `tests/e2e/u4-decisions-time/decisions.spec.ts`·`tests/e2e/u7-demo/demo.spec.ts`는 7절대로 값만 고침(장면 1~8 강조 그대로).

### 확인과 기록

- [x] **Step 18. 단위 범위 실행.** `unit-test-instructions.md`의 명령으로 U11 시험 전부 통과, 세 순수 함수 파일 줄 커버리지 기록.
- [x] **Step 19. 전체 확인.** `npm run verify` 통과(경로 기준 여덟 포함, 진입 묶음 한도, axe 모든 등급).
- [x] **Step 20. 기록.** `code-summary.md`(바뀐 파일, 시험 수, 커버리지, 진입 묶음 증가분, 기존 시험 기대값 변경과 이유 목록, 샘플 데이터를 바꿨는지), `traceability.json`, `source-manifest.json`.

## 스토리 → 단계

| 스토리 | 단계 |
|---|---|
| US3.1 수평 간트 | Step 6, 7, 12, 13 |
| US3.2 같은 뜻 같은 색(간트·그래프) | Step 12, 13, 14, 15 |
| US4.1 확대·이동 | Step 8, 9, 14, 15, 17 |
| US4.2 단계 경계선·묶음 | Step 8, 9, 14, 15 |
| US5.1 탭 다섯 | Step 4, 5, 10, 11, 17 |
| US5.2 피드 기본값 | Step 4, 5, 14, 15 |
| US5.3 시연 장면 | Step 8, 9, 16, 17 |

## 지키는 것

- 새 실행 의존 0개, CSP·바인딩·서버 API 그대로.
- 지난 숫자 뜻(요약 경과·대기, 점 글자·모양·색·상세, 다른 단위 자리 값) 그대로. 기존 시험 기대값 변경은 frontend-components.md 7절 목록대로 값만, 확인 수 유지, 이유는 코드 요약에.
- 커밋은 `npm run verify` 통과 뒤 `main`에 하나, 푸시(team.md).
