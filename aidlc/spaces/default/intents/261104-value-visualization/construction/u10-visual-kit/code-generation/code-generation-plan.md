# 코드 생성 계획 — U10 공통 시각 부품

## Summary

- Builds: 공통 의미 색(TS 목록 + CSS 변수)과 시각 부품(숫자 카드·스파크라인·게이지·배지·아바타·스켈레톤), 앱 언어 날짜 형식, 시간 규칙 4개, 새 숫자 자리 id 셋, 시험 설정·axe 공용 도우미·진입 묶음 한도
- Touches: `src/web/app-shell/visual/`(새), `src/web/main.tsx`, `src/shared/time-rules/{segments.ts, calendar.ts, index.ts}`, `src/web/u3-hierarchy-people/slots.tsx`, `vitest.config.ts`, `eslint.config.js`, `scripts/check-bundle.mjs`, `tests/e2e/helpers/axe.ts` + 단위별 e2e spec 8개, `tests/u10-visual-kit/`(새)
- Tests: 새 시험 파일 9개 약 60개(색·대비·CSS 일치, 부품 6종, 형식, 시간 함수, 성능, 설정, 경계 린트, 묶음 검사) + 끝-끝 색 변수 확인 1개, 기존 e2e spec 8개는 axe 도우미로 바꿈(확인 수 그대로)

> 입력: `construction/u10-visual-kit/functional-design/{entities.md, rules.md, functional-spec.md}`(BR80~BR83, 1.6 색 정의 표), `nfr-requirements/{security-requirements.md, tech-stack-decisions.md}`, `nfr-design/{security-design.md, logical-components.md}`, `infrastructure-design/cicd-pipeline.md`, `inception/domain-design/components.md`(VisualKit, TimeRules), `inception/contract-design/contract-summary.md`(C24, C25, C26), `inception/units-generation/{unit-of-work.md, unit-of-work-story-map.md}`(U10, US3.2), `inception/requirements-analysis/requirements.md`(FR3.5, NFR1~NFR11), `inception/refined-mockups/{design-system-mapping.md, interaction-spec.md}`.
>
> 이 단위가 구현하는 스토리: **US3.2**(AC3.2.1 색 정의·기호·글자, AC3.2.2 대비). 나머지 단계는 뒤 단위(U9, U11~U14)가 쓸 공통 부분이다(traceability의 reverse 근거와 같음).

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

적용하지 않는 층: **데이터 모델/DB**, **저장소/데이터 접근**, **API/엔드포인트**는 이 단위에 없다(저장·요청·서버 경로 없음, entities.md 머리말). 업무 논리 층은 시간 규칙·색 정의(순수 함수·데이터)이고, 화면 층은 부품이다.

## 단계

### 구조와 설정

- [x] **Step 1. 시험 설정 먼저(NFR9.2, BR83.3).** `vitest.config.ts`: `pathTargets`를 범위 목록을 받는 순수 함수로 떼어 내보내고(`PATH_TARGETS`는 `[glob, owners[]]`), 정규식 `/^tests\/(u\d+-[a-z-]+)/`, server 프로젝트 `include`에 `tests/u10-visual-kit/server/**/*.test.ts`, web 프로젝트에 `tests/u10-visual-kit/web/**/*.test.tsx`. 소유자 목록은 logical-components.md 2.4 값. 기준 값(95%, 80%)은 그대로. — US3.2(시험 기반)
- [x] **Step 2. 시험 실행기 확인.** `npx vitest run tests/u10-visual-kit` 가 0개 시험으로 끝나는지(설정이 읽히는지) 확인하고 명령을 `unit-test-instructions.md`에 적은 그대로 쓴다.
- [x] **Step 3. 진입 묶음 기준값 측정(NFR10.1).** 변경 전 `npm run build` 뒤, 다음 Step 4에서 만들 합산 함수와 같은 규칙(gzip level 9, 진입 `staticReach` 전체의 JS + 각 묶음 css)으로 잰 값을 기록한다. 측정은 Step 4의 함수를 먼저 만든 뒤 변경 전 트리의 빌드에 돌린다(그래서 Step 4의 함수만 먼저 쓰고, 한도 상수는 이 측정 뒤에 넣는다).
- [x] **Step 4. `scripts/check-bundle.mjs`.** `entryGzipBytes(manifest, readFile)`(진입 `index.html`의 `staticReach` 전체 `file` + 각 `css`)과 `checkChunks` 안의 `ENTRY_GZIP_LIMIT` 비교를 더한다. `ENTRY_GZIP_LIMIT = <Step 3 측정값> + 30_720`, 주석에 측정 날짜·커밋. 기존 markdown·report-export 검사는 그대로.
- [x] **Step 5. 묶음 검사 시험.** 기존 `tests/u8-reports-analytics/server/check-bundle.test.ts`는 그대로 두고, 새 `tests/u10-visual-kit/server/check-bundle-entry.test.ts`에 4개: 한도 안 통과, 한도 초과 실패, 지연 묶음 제외, 정적 묶음 css 포함. — NFR10.1
- [x] **Step 6. 설정 시험.** `tests/u10-visual-kit/server/vitest-config.test.ts` 5개: u10 범위에 time-rules 기준 있음, u4 범위에 계속 있음, u10 범위에 u6 rules 없음, 범위 없음이면 다섯 기준 모두, 정규식이 `tests/u10-visual-kit/...`와 `tests/u4-decisions-time/...`를 인식. 그리고 include에 u10 글롭이 있음. — NFR9.2

### 업무 논리 층 — 시간 규칙 (C24, BR81)

- [x] **Step 7. 구현.** `src/shared/time-rules/segments.ts`에 `humanWaitIntervals(runs, events, now)`(BR81.1: 승인 대기 전부 ∪ 사람 답의 질문 대기, 질문 없는 답은 없음, 한 질문에 첫 답만, 건너뛴 실행 제외, `mergeIntervals`). 새 `calendar.ts`에 `weekStartsOf(endInstant, timeZone, count)`, `splitByWeeks(intervals, weeks, endMs)`, `wallClockCell(instant, timeZone)`(BR81.2~81.4, `Intl.DateTimeFormat` 부분 값으로 시간대 계산, 오름차순, 월요일 0시가 없으면 그날 첫 유효 시각). `index.ts`에서 네 함수와 `Interval` 타입·`WeekWindow`·`WallClockCell` 타입을 내보낸다. 기존 함수는 고치지 않는다(BR81.5). — US3.2 공통(US2.1·US6.4의 바탕)
- [x] **Step 8. 시험.** `tests/u10-visual-kit/server/time-rules-additions.test.ts` 약 14개: AC2.1.2 벡터 2.5h, 질문 없는 답, 한 질문 두 답, 자동 승인으로 닫힌 대기 셈, 열린 대기 now까지, 건너뛴 실행 제외, end ≤ start 버림, AC2.1.7 일요일 22시→월요일 02시 2h/2h, 오름차순 8주, 일요일 끝 partial false, 수요일 now partial true, 서머타임 시간대(America/New_York 3월·11월), 자정 건너뛰기 시간대(America/Santiago 9월) 첫 유효 시각, wallClockCell 두 번 오는 시각 같은 칸. 기존 time-rules 시험은 그대로 통과.
- [x] **Step 9. 성능 시험.** `tests/u10-visual-kit/server/time-rules-perf.test.ts` 1개: 고정 시드 인텐트 2,000개 × 실행 15 × 사건 40, 순수 호출만 재서 로컬 200ms(CI 환경 변수 `CI`가 있으면 400ms). — NFR1.1

### 업무 논리 층 — 공통 색 정의 (C25, BR80)

- [x] **Step 10. 구현.** `src/web/app-shell/visual/colors.ts`: functional-spec.md 1.6 표 그대로의 `SEMANTIC_COLORS`(meaning, range, graphic/text 원천 토큰, 라이트·다크 값, glyph, labelKey), `semanticColor(meaning)`(모르는 값 → neutral), `modelAgentColor(index)`(BR80.6). 값은 BR80.3 절차로 설치본에서 옮겨 적는다. `src/web/app-shell/visual/semantic-colors.css`: 같은 값을 `:root`와 `body.awsui-dark-mode`의 `--atlas-g-*`·`--atlas-t-*`로. `src/web/main.tsx`에서 global-styles import 바로 뒤에 import(NFR2.1). 문구 카탈로그(`messages.ts`)에 뜻 이름 ko·en. — US3.2 AC3.2.1
- [x] **Step 11. 시험.** `tests/u10-visual-kit/server/semantic-colors.test.ts`(node) 약 8개: 표가 SemanticMeaning을 빠짐없이 한 줄씩(BR80.1-1), 그래픽 원천 토큰 하나 = range 하나(허용 공유 하나, BR80.1-2), 설치본 토큰 값 일치(BR80.3 절차 — 이름 변환·해시 하나·body/다크 블록만·덮어쓰기·사슬·못 찾으면 실패), 절차 자체의 시험(못 찾는 토큰·풀리지 않는 사슬이 실패로 보고됨), CSS 파일 `:root`·다크 블록이 목록과 정확히 같음(BR80.5), 글자 4.5·그래픽 3.0·배지 4.5 대비(BR80.4, 기존 `contrastRatio`를 visual로 옮기거나 같은 공식), glyph 없는 뜻은 series.value·neutral뿐(BR80.2), modelAgentColor 벡터 0·3·4·8·9·20. — US3.2 AC3.2.1, AC3.2.2

### 화면 층 — 부품·날짜 형식 (C25, BR82)

- [x] **Step 12. 구현.** `src/web/app-shell/visual/`: `HeroMetricCard.tsx`, `Sparkline.tsx`, `TraceGauge.tsx`, `StatusBadge.tsx`, `DecisionKindBadge.tsx`, `Avatar.tsx`(기본 구현: 이름 글자), `Skeleton.tsx`(기본 구현: Cloudscape Spinner + busyLabel), `format.ts`(`formatDateTime`, `formatRelative` — `Intl`, 60초 미만 "방금"/"just now"), `index.ts`(공개 문). 색은 `var(--atlas-…)` 참조만 style prop으로(security-design 1), 글자는 React 자식으로만. 문구 ko·en.
- [x] **Step 13. 시험.** `tests/u10-visual-kit/web/` 부품별 파일 6개(Sparkline 6, TraceGauge 5, StatusBadge 5, DecisionKindBadge 5, HeroMetricCard 7, Avatar·Skeleton 5)와 `format.test.ts`(server 프로젝트, 6): 빈 점 선 끊김·마지막 점 속 빈 점·aria-label 8값과 "기록 없음"(BR82.2), meter 이름·최소·최대·지금 값·분모 0 글자(BR82.3), 기호 aria-hidden + 글자 읽힘, `<img …>` 글자가 요소로 안 됨(NFR2.3), 모르는 meaning → neutral + "알 수 없음", HeroMetricCard 상태 7종(interaction-spec), style이 변수 참조뿐, ko·en 절대·상대 시간과 서버 시간대.

### 설정 — 숫자 자리·경계·axe

- [x] **Step 14. 숫자 자리 id(C26, BR83.1).** `src/web/u3-hierarchy-people/slots.tsx`의 `SLOT_OWNERS`에 `'dashboard.hero': 'u8-reports-analytics'`, `'intent.detail.trace': 'u9-traceability'`, `'intent.detail.traceSummary': 'u9-traceability'`. 타입 검사로 확인(채우는 단위가 없어 화면은 그대로).
- [x] **Step 15. ESLint(BR83.2, security-design 2).** `src/web/**` 블록 뒤에 `src/web/app-shell/visual/**` 블록: `src/web/**` 블록의 paths·patterns 상수 전부 + router·registry·ShellLayout·api·다른 단위 화면 금지. 새 `tests/u10-visual-kit/server/lint-boundaries.test.ts` 6개(api·router·다른 단위 금지, messages 허용, 기존 time-rules 내부·markdown 정적 금지 유지).
- [x] **Step 16. axe 공용 도우미(BR83.4, logical-components 2.5).** `tests/e2e/helpers/axe.ts`의 `axeViolations(page, label): Promise<string[]>`(등급 거르기 없음). 단위별 spec 8개(u1~u8)의 복사된 serious·critical 필터를 이 도우미 호출로 바꾼다 — 같은 화면·같은 테마·같은 횟수, 모아서 마지막에 한 번 단언. 바뀌는 기대(필터 제거)는 코드 요약에 이유를 적는다.
- [x] **Step 17. 드러난 axe 위반 고치기.** `npm run test:e2e`로 처음 드러나는 minor·moderate 위반을 목록으로 만들고 이 단위에서 고친다. 화면 구조를 바꿔야 하는 위반이나 20건 초과면 고치기 전에 목록을 요청자에게 보고한다.
- [x] **Step 18. 끝-끝 색 변수 확인(BR80.5, NFR2.1).** 기존 `tests/e2e/u1-walking-skeleton/skeleton.spec.ts`에 1개: 진입 CSS 본문에 `--atlas-g-phase-inception`이 있고, 라이트·다크에서 `body`의 계산된 `--atlas-g-trace-broken`·`--atlas-g-phase-inception`·`--atlas-g-kind-A` 값이 목록 값(테마는 기존 설정 화면 조작 방식으로 바꿈).

### 확인과 기록

- [x] **Step 19. 단위 범위 실행.** `unit-test-instructions.md`의 명령으로 U10 시험 전부 통과, VisualKit 폴더·time-rules 줄 커버리지를 기록(NFR9.3).
- [x] **Step 20. 전체 확인.** `npm run verify`(린트·형식, 타입, 샘플 감사 기록, 전체 시험 + 커버리지 80%·경로별 95%, 끝-끝 + axe 모든 등급, 묶음 한도) 통과.
- [x] **Step 21. 기록.** `code-summary.md`(바뀐 파일, 시험 수, 커버리지, 진입 묶음 측정값과 U10 증가분, axe 필터 변경 이유, 고친 위반 목록), `traceability.json`(AC3.2.1·AC3.2.2 → 코드·시험 파일).

## 스토리 → 단계

| 스토리·AC | 단계 |
|---|---|
| US3.2 AC3.2.1 같은 뜻 = 같은 색, 늘 글자·기호와 함께 | Step 10, 11, 12, 13 |
| US3.2 AC3.2.2 라이트·다크 명암비 | Step 10, 11, 18 |
| (공통 바탕 — U9·U11~U14가 씀) | Step 1~9, 14~17 |

## 지키는 것

- 새 실행 의존 0개(`package.json` dependencies 그대로, NFR10.2). CSP·바인딩 그대로.
- 기존 시험은 모두 통과한다. 기대값을 바꾸는 곳(axe 필터)은 이유를 코드 요약에 남기고 확인 수를 줄이지 않는다.
- 커밋은 이 단위가 끝나고 `npm run verify`가 통과한 뒤 `main`에 하나(요청자 확인 후 푸시 — 지난 인텐트와 같은 방식).
