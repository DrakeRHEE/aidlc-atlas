# 코드 생성 계획 — U18 숫자 카드·대시보드 재배치

> 입력: 이 단위의 `functional-design/{rules.md BR115~BR118, functional-spec.md, frontend-components.md}`, `nfr-requirements/*.md`(NFR1.181~NFR9.183), `nfr-design/*.md`(performance·security·logical-components), `infrastructure-design/*.md`, `inception/contract-design/contract-summary.md`(C37), `inception/units-generation/unit-of-work.md`(U18, US2.1~US2.3·US3.1), team.md(Testing Posture: test-after, 줄 80%·경로별 95%, axe 등급 무관 0건, 기대값만 고치고 단언 수 유지).
>
> 이 단위는 화면만 바꾼다(서버 변경 없음 — 커밋 전 `git diff --name-only`에 `src/server/` 없음 확인). 새 파일은 화면 부품 2개와 시험뿐이다. 방법은 test-after다. 각 층을 먼저 만들고, 같은 단위 안에서 그 층의 시험을 쓰고 돌린다.

## 계획

### 준비

- [x] **Step 1 — 구조와 설정 뼈대.** 다음 세 곳을 고친다.
  - `vitest.config.ts`
    - `web` include에 `tests/u18-metric-cards-dashboard/web/**/*.test.tsx`
    - `server` include에 `tests/u18-metric-cards-dashboard/server/**/*.test.ts`(정적 검사·린트 자체 시험, DOM 불필요)
    - `PATH_TARGETS`에 `src/web/app-shell/visual/MetricCard.tsx`, 소유자 [u18-metric-cards-dashboard](24 → 25곳)
  - `tests/u10-visual-kit/server/vitest-config.test.ts`의 기대값(24 → 25, 값만, 이유는 코드 요약)
  - `eslint.config.js`
    - `src/web` 블록(854행 부근)에 `no-restricted-syntax`: `Literal[value='awsui-value-large']` 금지(선택자 하나, security-design 4절)
    - 기존 `src/web/app-shell/visual/**` 블록(866행 부근)에 `'no-restricted-syntax': 'off'` 추가
    - 규칙은 Step 10에서 IntentCostSlot을 걷어낸 뒤 켠다(그 전까지 주석 또는 Step 10과 같은 커밋 안에서만 켬 — 중간에 lint가 깨지지 않게 Step 1에서는 추가만 하고 전체 lint는 Step 10 뒤에 확인)
  - 스토리: 공통
- [x] **Step 2 — 시험 실행기 확인.** `npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts`가 통과하는지 확인하고, 이 단위 명령을 `unit-test-instructions.md`에 적는다. 스토리: 공통

### 층 1 — VisualKit 카드 한 규격 (C37, BR118.1·BR118.2)

- [x] **Step 3 — MetricCard 고침.** `src/web/app-shell/visual/MetricCard.tsx`, `visual-kit.css`:
  - 선택 prop `unit?: string`(값 옆 0.6em, 글자 자식만)
  - 루트를 래퍼 `.atlas-metric-box`(`container-type: inline-size`)로 감싼다. `testids.root`는 지금처럼 안쪽 `.atlas-metric`에 남는다(기존 선택자 불변)
  - 값 줄 기본 28px(`white-space: nowrap` 유지), `@container` 단계 규칙 두 개로 24px·20px. 문턱값은 도출식 W(F)(최장 합격 값 `$1,234,567.89`의 F px 실측 폭 + 카드 여백)로 정하고 근거를 코드 요약에 적는다(performance-design 1절)
  - 래퍼 `min-inline-size: W(20)`(폭이 밖에서 안 정해지는 배치용 변형 또는 기본)
  - 측정 훅·`ResizeObserver`·resize 리스너 금지
  - 스토리: US3.1
- [x] **Step 4 — HeroMetricCard 고침.** 라벨·값·보조를 MetricCard 틀 합성으로 그린다(BR118.2, `atlas-hero__value` 직접 그림 제거). 스파크라인·뜻 줄과 일곱 상태는 그대로. 기존 test id 유지. 스토리: US3.1
- [x] **Step 5 — 층 1 시험.** 쓰고 돌린다.
  - `tests/u18-metric-cards-dashboard/web/metric-card.test.tsx`: unit prop, 세 줄 구조, 래퍼·root id 위치, HeroMetricCard가 `atlas-metric` 뼈대를 그림(구조 단언), `vi.stubGlobal` 자리 표시로 `ResizeObserver` 미생성·resize 리스너 미등록 spy
  - `tests/u18-metric-cards-dashboard/server/static-check.test.ts`: `src/web/app-shell/visual/` 원문에 `ResizeObserver`·`addEventListener('resize'` 글자 없음
  - 스토리: US3.1

### 층 2 — 대시보드 재배치 (BR115~BR117)

- [x] **Step 6 — SummaryLine 구현.** 새 파일 `src/web/u3-hierarchy-people/SummaryLine.tsx`: `조직 n · … · 미분류 n` + `조직 탐색 →`(/explore, followHandler), test id `dashboard-summary-line`, tabular-nums, 900px 단어 단위 줄바꿈. 문구 `u3.dashboard.summary.*` ko·en. 스토리: US2.2
- [x] **Step 7 — DetailedNumbers 구현.** 새 파일 `src/web/u3-hierarchy-people/DetailedNumbers.tsx`: controlled `ExpandableSection`(`useState(false)`, BR116.2), 머리 `자세한 숫자 (<개수>)`(`u3.dashboard.detailed.*` ko·en), 지난 카드 6개(`cardsOf` 재사용, test id·href 유지) + 자리 칸 3개(cost `*` 각주 포함), 4열 격자(900px 2열), test id `dashboard-detailed-numbers`. 빈 자리는 그리지 않고 개수 감소. 스토리: US2.3
- [x] **Step 8 — Dashboard.tsx 재배치.** 순서: 제목 → Onboarding(조건 그대로) → hero → SummaryLine → (최근 결정 · 조직 표) → DetailedNumbers(BR115.1). 첫 화면 `Cards` 그리드와 채워진 자리 칸 그리드 제거(BR115.2). `SLOT_OWNERS` 불변. 스토리: US2.1
- [x] **Step 9 — 층 2 시험.** `tests/u18-metric-cards-dashboard/web/dashboard.test.tsx` 등을 쓰고 돌린다: 배치 순서, 요약 줄 값·링크, 늘 접힘 + 다시 마운트하면 접힘, 펼친 값·링크·머리 개수, 자리 칸 하나 실패 시 격리(나머지 카드·개수 정상), 동작 구간 storage `setItem` 증가 0·cookie·URL 불변, 마운트 시 `/dashboard` fetch 1회 유지. 스토리: US2.1~US2.3

### 층 3 — 카드 교체 (BR118.3)

- [x] **Step 10 — 직접 그리던 곳 교체.** frontend-components.md 목록대로, 카드 그리기 부분만:
  - `src/web/u5-cost/IntentCostSlot.tsx`: `awsui-value-large` 직접 그림 → MetricCard (마지막 직접 그림 — 이 뒤 ESLint 규칙이 깨끗이 통과)
  - `src/web/u6-governance/slots/GovernanceSlots.tsx`, `src/web/u9-traceability/TraceSummaryLine.tsx`, `src/web/u8-reports-analytics/TrendLine.tsx`: key-label 카드 모양 → MetricCard(플러그인 칸·추적 상태·증감 글자는 그대로 — U16·U20 몫)
  - `src/web/u4-decisions-time/slots/NumberSlots.tsx`, `src/web/u5-cost/slots/CostSlots.tsx`: 단위 있는 값에 `unit` prop만
  - 자리 분류(격자 칸/줄 안)를 확인해 줄 안 배치에 `min-inline-size` 적용, 코드 요약 표에 기록
  - 스토리: US3.1
- [x] **Step 11 — 층 3 시험.** 쓰고 돌린다.
  - `tests/u18-metric-cards-dashboard/web/card-replacements.test.tsx`: 교체 4곳이 `atlas-metric` 구조로 같은 값을 그림, 실패 상태 분기 유지
  - `tests/u18-metric-cards-dashboard/server/lint-rule.test.ts`: 실제 `eslint.config.js`를 읽는 `ESLint` 클래스로 `src/web/foo/Bar.tsx` 위반 1건 이상 + `src/web/app-shell/visual/` 경로 0건
  - 스토리: US3.1

### 층 4 — 시연·기존 시험 이동 (BR115.4, BR118.4, NFR7.181)

- [x] **Step 12 — 시연 장면 1.** `src/web/u7-demo/scenes.ts`의 장면 1 선택자를 `[data-testid="dashboard-summary-line"]`로(값만). 스토리: US2.1
- [x] **Step 13 — 기존 시험 이동.** 기능 명세 4절 표대로: 준비 신호 `dashboard-summary-line`(e2e 5파일 + perf), 펼친 뒤 읽기(`dashboard-hero.spec.ts`, `hierarchy.spec.ts`, `slots.test.tsx`, `dashboard.test.tsx`), 배치 단언 교체(`dashboard-layout.test.tsx`), 장면 1(`demo.spec.ts`, `highlight.test.tsx` + 강조 요소 보임 단언). 값·위치만 바꾸고 단언 수 유지, 파일별 전후 단언 수를 코드 요약 표에 기록. 영향 받은 지난 시험 묶음을 돌린다. 스토리: US2.1~US2.3

### 층 5 — 끝-끝 (NFR1.184, NFR3.181, BR115.3·BR115.5)

- [x] **Step 14 — 끝-끝 시험.** `tests/e2e/u18-metric-cards-dashboard/dashboard.spec.ts` 등을 쓰고 돌린다(샘플 모드):
  - 합격선: 1600×1000에서 hero 4장 + 요약 줄 스크롤 없이 보임(온보딩 없는 샘플 모드, BR115.5), 900×900에서 2×2·가로 넘침 없음
  - 키보드: 머리 버튼 Enter·Space 토글, `aria-expanded`, 펼친 카드 링크 도달
  - 장면 1 강조 요소 보임
  - AC3.1.3 측정: 네 화면(대시보드 펼침·인텐트 요약·비용·보고), 측정 전 보임·폭>0 단언, 라벨·보조 동일, 값 ∈ {28,24,20}px, `scrollWidth <= clientWidth`, 높이 96~144px; 경계 탐침(`page.evaluate` 탐침 노드, W(28)−1·W(24)−1·W(20) 폭에서 24px·20px·잘림 없음)
  - axe 라이트·다크 × 접힘·펼침 0건(등급 무관), 기존 다른 화면 axe 시험 그대로 통과
  - 스토리: US2.1~US3.1

### 마무리

- [x] **Step 15 — 전체 검증.** `npm run build` 산출 CSS에 `@container` 유지 확인, `npm run verify` 전체 통과(커버리지 80% + 경로별 95% 25곳), U18 단독 실행에서 `MetricCard.tsx` 95% 실측(모자라면 owners 목록 확장 여부 결정), 진입 묶음 전후 실측(순증가 목표 0B 이하, 한도 709,610B). 스토리: 공통
- [x] **Step 16 — 문서와 추적.** `code-summary.md`(교체 표 + 파일별 전후 단언 수, 문턱값 도출 근거, 묶음 순증가, `git diff --name-only`에 `src/server/` 없음, MetricCard 커버리지 실측), `source-manifest.json`, `traceability.json`(`sensor-traceability --write-upstream` 뒤 채움). 스토리: 공통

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
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 첫 인텐트에서 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(이전 Q4 = A). 1인 + AI 개발이고, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있어 구현 뒤 테스트가 부담이 가장 적다. 이 방식으로 U1~U8을 시험과 함께 끝냈고, 직전 인텐트에서도 같은 방식으로 U9~U14를 끝냈다(지금 시험 파일 257개, 끝-끝 명세 14개). 이번에도 이 방식을 바꾸자는 요청은 없었다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 작업 단위의 정식 산출물이다. 테스트 없는 작업 단위는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 설계에서 정한 경로별 기준(`vitest.config.ts`의 경로별 95%, 지금 22곳)도 지킨다. 이 기준들은 단계를 통과시키려고 낮추지 않는다. (이번 Q2)\n- 경로별 기준의 소유 단위는 **자기 시험만으로 그 경로 전체를 덮는 단위**다. 공유 경로의 일부만 건드리는 단위는 소유 단위가 아니며, 그런 경로도 전체 실행과 소유 단위의 실행에서는 늘 95%를 지킨다. (이번 Q2)\n- **접근성 자동 검사(axe)는 등급과 상관없이 위반이 하나라도 있으면 실패**로 본다(가벼움 minor·보통 moderate·중대 serious·심각 critical 모두). 밝은 테마와 어두운 테마 둘 다 검사한다. 인텐트 설명에 \"심각·중대 0건\"처럼 더 느슨한 기준이 적혀 있어도 그것은 최소 조건으로 읽고, 이 기준을 그대로 지킨다. (Q3, 이번 Q1)\n- 화면을 바꾸면서 기존 시험의 기대값(문구·선택자·배치)이 바뀌면, **바뀐 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다.** 시험을 지우거나 약하게 해서 통과시키지 않는다. (Q5)\n- 앞 작업 단위가 만든 화면을 걷어내거나 옮기는 경우에도, 그 화면의 시험이 확인하던 내용(숫자와 그 의미, API 응답 모양, 접근성, 키보드 조작, ko·en 문구)은 새 위치의 시험으로 옮겨 계속 확인한다. 없어진 배치만 확인하던 단언은 새 배치를 확인하는 단언으로 바꾼다. 단언 수는 줄이지 않고, 옮긴 내용과 이유는 코드 요약에 남긴다. (이번 Q3)\n- 시간 제한이 있는 시험이 GitHub Actions에서 흔들리면, 제한 값을 올리지 않고 측정을 안정시켜 고친다(예열, 여러 번 재서 중앙값, 시험 나누기, 재는 구간에서 실제 입출력 빼기). CI 여유 배수는 설계 문서에 적힌 값(2배)만 쓴다. 제한 값 자체를 바꾸려면 요청자와 함께 해당 비기능 요구사항을 고친다. (이번 Q5)\n- 검사는 두 겹이다: (1) 작업 단위를 `main`에 커밋하기 전에 로컬에서 `npm run verify`(린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험+커버리지, 끝-끝 시험, 묶음 크기 검사)를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 `verify`를 Node 22·24로 다시 돌리고 `npm audit`(high 이상)도 따로 돌린다.\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 시험 도구: 단위·통합은 Vitest(+ `@vitest/coverage-v8`, jsdom + Testing Library), 끝-끝은 Playwright(chromium) + `@axe-core/playwright` 접근성 검사.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(project.md의 Forbidden 규칙, Q10)."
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
  "input_sha256": "sha256:2f5d5061762021424beb9ff5c4cffb0fa9cd73961287d1757378ff6de93987a8",
  "contract_sha256": "sha256:43c2635620c9b062e0a4b1a1482ddad4061c9cfdf78a136c59723786bcb10a7a"
}
```

## Assumptions & Open Questions

- [assumption] 이 단위는 화면 전용이라 Testing Contract의 층 목록 중 데이터 모델·저장소·API 층은 해당 없음(N/A)이고, 화면 동작 층이 층 1~5로 나뉜다. 데이터베이스·마이그레이션·배포 산출물은 계획에 없다(infrastructure-specification: 새 인프라 없음).
- [assumption] ESLint 규칙(Step 1)과 마지막 직접 그림 제거(Step 10)가 같은 작업 단위 안에 있어, 커밋 시점의 저장소는 늘 lint가 통과한다. Step 1~9 사이 로컬 중간 상태에서는 규칙이 IntentCostSlot 한 곳을 잡는 것이 정상이다(Step 10에서 해소).
