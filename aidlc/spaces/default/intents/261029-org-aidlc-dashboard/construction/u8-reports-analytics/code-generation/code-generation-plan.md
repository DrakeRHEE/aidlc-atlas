# 코드 생성 계획 — U8 보고와 분석

## Summary

- Builds: 기간 요약 화면(완료·진행 인텐트, 기간으로 자른 경과·대기 시간, 비용, 의사결정, 조직별), 요약 내보내기 PDF·PNG·Markdown·CSV(수식 막기), 분석 탭 넷(병목, 품질 신호, 조직 비교, 학습 규칙 확산), 샘플 조각(10월 완료 인텐트, 겹치는 학습 규칙, 샘플 기준 기간). 사내 도구 링크(US5.9)는 다음 인텐트로
- Touches: 새로 `src/server/u8-reports-analytics/**`, `src/web/u8-reports-analytics/**`, `src/shared/contracts/reports.ts`, 샘플 조각(`demo/workspaces/insights/.../261006-dashboard-filters/**`, 두 스페이스 `memory/project.md`), `tests/u8-reports-analytics/**`, `tests/e2e/u8-reports-analytics/**`, `tests/e2e/helpers/csp.ts`; 바꿈(더하기만) C12 `src/shared/time-rules/`, U4 `index.ts`(타입 하나), U7 `featured.ts`·`index.ts`·`contracts/demo.ts`(`loadReportPeriod`), U1 `http/app.ts`(CSP 한 항목), `src/server/main.ts`, `scripts/make-demo-audit.mjs`·`scripts/check-bundle.mjs`, `demo/demo-guide.json`·`demo/people-mapping.json`, `package.json`(의존 둘), `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `README.md`, 기대값이 바뀌는 U1~U7 시험
- Tests: Vitest 단위·통합 약 80개(구성 요소 10개 × 5~8개, 시간대 경계·묶음 검사·로그·CSP 포함) + Playwright 끝-끝 8개, U1~U7 시험 721개는 기대값만 고쳐 통과

## 입력과 방식

> 입력: `construction/u8-reports-analytics/functional-design/`(entities.md, rules.md BR61~BR69, functional-spec.md W34~W36·6절 기준·9절 가장자리, 리뷰 두 번), `construction/u8-reports-analytics/nfr-requirements/`(NFR1.63~NFR1.70, NFR2.41~NFR2.45, NFR4.6, NFR5.10, NFR6.63~NFR6.71, NFR7.18~NFR7.19, NFR8.8, NFR9.15, NFR10.10, NFR11.10, tech-stack-decisions.md), `construction/u8-reports-analytics/nfr-design/`(logical-components.md의 변경 목록, performance-design.md, security-design.md, reliability-design.md, observability-design.md), `construction/u8-reports-analytics/infrastructure-design/`(cicd-pipeline.md의 샘플 조각 순서·기존 시험 목록·끝-끝), `inception/contract-design/contract-summary.md`(C8·C12와 U8 더함, C13), `inception/units-generation/unit-of-work.md`(U8, R-01), `inception/requirements-analysis/requirements.md`(FR14, FR16), U1~U7 코드·시험, 이 단위의 `functional-design-questions.md`(Q1 A, Q2 A, Q3 A, Q4 A).
>
> 방식: 테스트 후작성(test-after). 층마다 구현한 뒤 같은 단계 안에서 그 층의 테스트를 쓰고 돌린다. 새 실행 의존은 브라우저용 둘(html-to-image, jsPDF — 내보내기 조각에만). GitHub Actions 파일은 뒤의 CI Pipeline 단계가 만든다.
>
> 다른 단위 파일을 바꾸는 것(설계에서 정한 것만, 더하기만): C12 `src/shared/time-rules/{segments,totals,index}.ts`(새 함수만, 기존 동작 그대로), U4 `src/server/u4-decisions-time/index.ts`(`Timeline` 타입 내보내기), U7 `src/server/u7-demo/{featured,index}.ts`·`src/shared/contracts/demo.ts`(`loadReportPeriod`, `reportPeriod` 선택 필드), U1 `src/server/http/app.ts`(CSP `img-src 'self' data:` + 주석), `src/server/main.ts`(시간대 한 번 정하기, 등록 한 줄), `scripts/make-demo-audit.mjs`(맨 끝 항목 + 그 항목만 쓰는 선택 필드), `scripts/check-bundle.mjs`(검사 함수 나눔·report-export 검사), `demo/demo-guide.json`(`reportPeriod`), `demo/people-mapping.json`(새 클론 둘), `vite.config.ts`, `vitest.config.ts`, `eslint.config.js`, `package.json`, `README.md`, U1 시험 도우미 `fake-api.ts`, U4 끝-끝(`watchCsp`를 공용 도우미로), 기대값이 바뀌는 U1~U7 시험(확인 수 유지).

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

### Step 1: 틀, 계약 타입, 경계·의존 설정
- [x] 폴더 틀: `src/server/u8-reports-analytics/{index.ts,routes.ts,register.ts,calc/}`, `src/web/u8-reports-analytics/{register.ts,export/}`
- [x] `src/shared/contracts/reports.ts` + `index.ts` 내보내기: PeriodSummary(period { from, to, timeZone }, dataMode, generatedAt, hasActivity, totals, byOrg, completedWithoutTime), SummaryMetrics, OrgSummaryRow, BottleneckRow(otherClosedWaits 포함), QualityBucket(bucketStart·bucketEnd, findingsCritical·Major·Minor·Other), OrgComparisonRow, RuleGroup, `ANALYTICS_KINDS`(bottleneck, quality, org-comparison, rule-spread), 응답 필드 순서 상수, `DefaultPeriod`
- [x] `package.json` dependencies에 `html-to-image ~1.11.13`, `jspdf ~4.2.1`(`npm install`), `package-lock.json` 갱신
- [x] `eslint.config.js`: `src/server/u8-reports-analytics/**` 블록(쓰기 fs·`child_process`·네트워크·전역 fetch·런타임 RegExp 금지, U3~U7은 입구만 — U1~U7 제한 다시 적음), 앞 단위 블록과 U8 밖 `src/web/**`에 `u8Whole`, `html-to-image`·`jspdf`는 `src/**`에서 금지하고 `src/web/u8-reports-analytics/export/render.ts`만 풂

### Step 2: 시험 도구 준비와 단위 범위 명령
- [x] `vitest.config.ts`: `server` include에 `tests/u8-reports-analytics/server/**/*.test.ts`·`tests/u8-reports-analytics/web/**/*.test.ts`, `web` include에 `tests/u8-reports-analytics/web/**/*.test.tsx`, thresholds에 `src/server/u8-reports-analytics/calc/**`·`src/web/u8-reports-analytics/export/{csv,markdown,escape,pages}.ts` 줄 95, `coverage.exclude`에 `src/web/u8-reports-analytics/export/render.ts`(기존 기준 그대로)
- [x] `tests/u8-reports-analytics/fixtures/`: `u8-setup.ts`(샘플·합성 스냅샷, U4·U5·U6·U3 입구 대역, `now`·timeZone 주입), `synthetic.ts`(설계 한계 규모 합성 스냅샷)
- [x] 기간 계산 시험 하나(`server/period.test.ts`의 첫 경우)로 `npx vitest run tests/u8-reports-analytics`가 도는지 확인(unit-test-instructions.md의 명령)

### Step 3: 데이터 층 — 샘플 조각 구현 (BR68.3, NFR4.6, NFR6.68)
- [x] `git status`로 `demo/workspaces`에 커밋 안 된 변경이 없음을 확인
- [x] `demo/workspaces/insights/aidlc/spaces/default/intents/261006-dashboard-filters/` 상태 파일, `intents.json` 줄(지어낸 값)
- [x] `scripts/make-demo-audit.mjs`: 그 항목만 쓰는 선택 필드 처리(`reviewVerdicts` 판정 차례, `findings` 지적 심각도 목록 — `rand()`를 부르지 않음)와 DEMO_INTENTS **맨 끝(billing 뒤)** 항목(클론 둘, 두 번째에 `startOffsetHours` 약 17일 → 2026-10-24 무렵 완료, 리뷰 NOT-READY → READY, 지적 Major 1·Minor 2, 변경 요청 1번, costs true) → `npm run demo:audit` → `git diff --exit-code -- demo/workspaces`로 기존 파일 차이 0 확인
- [x] `demo/people-mapping.json`: 새 클론 둘을 insights의 기존 지어낸 사람 둘에 이음
- [x] `demo/workspaces/{orders,insights}/aidlc/spaces/default/memory/project.md`(같은 학습 규칙 한 줄 + 각자 한 줄, `(learned 2026-10-…)`), `demo/demo-guide.json`에 `reportPeriod: { from: "2026-10-01", to: "2026-10-31" }` → `npm run demo:audit:check`

### Step 4: 데이터 층 — 시험과 기존 시험 기대값
- [x] `npm test`와 `npm run test:e2e`를 둘 다 돌려, 샘플 조각으로 기대값이 바뀐 U1~U7 시험 목록을 확정(cicd-pipeline.md 9번이 조사 기준) — 기대값만 고침, 확인 수 유지
- [x] U1 `demo-data.test.ts`가 새 샘플 파일까지 덮는지 확인(이메일 example.com, URL 허용 목록, 이름 허용 목록)

### Step 5: 업무 논리 층 — C12·앞 단위 입구 더하기와 계산 구현 (BR61~BR67, BR68.4)
- [x] C12 `src/shared/time-rules/`: `runWaits` 입구 내보냄, `waitEntries(run, now)`, `periodRunTotal(run, now, startMs, endMs)`, `periodIntentTotal(runs, now, startMs, endMs)` — 기존 함수는 바꾸지 않음
- [x] U4 `src/server/u4-decisions-time/index.ts`에 `Timeline` 타입 내보내기 한 줄, U7 `src/server/u7-demo/featured.ts`·`index.ts`에 `loadReportPeriod(appRoot, logger)`(느슨하게 읽음, 깨지면 null; `loadDemoGuide` 반환 모양 그대로), `src/shared/contracts/demo.ts` `DemoGuideConfig`에 선택 필드 `reportPeriod`
- [x] `src/server/u8-reports-analytics/calc/period.ts`: query 검사, 처음 기간(지난주 / 샘플 기준 기간), `dayStartMs`(15분 후보, 없는 자정·두 번 자정, 날짜 없음 → 400), 주·달 칸
- [x] `calc/summary.ts`(BR62.1~BR62.7), `calc/bottleneck.ts`(BR64), `calc/quality.ts`(BR65, 승인 점만), `calc/org-comparison.ts`(BR66, U6 judgement 칸 줄), `calc/rule-spread.ts`(BR67)

### Step 6: 업무 논리 층 — 시험
- [x] `tests/u8-reports-analytics/server/time-rules.test.ts`: 기간 함수(자르기, 열린 실행·열린 대기, skipped, `periodIntentTotal(-∞, +∞)` = `intentTotal`, `waitEntries`의 open·closedBy) — 7개
- [x] `server/period.test.ts`: 처음 기간 두 가지, 경계(NFR8.8의 시간대·날짜와 기대 숫자 고정: Sao_Paulo 2018-11-04, Beirut 2026-03-29·10-24, Havana 2026-11-01, Berlin 2026-03-29·10-25, Seoul, 2026-12-28 주), 입력 오류, 날짜 없음 → 400 — 8개
- [x] `server/summary.test.ts`: 완료·진행·completedWithoutTime, 기간 자른 시간, 비용 null 판정, 사람 의사결정 수, 조직 줄 합 = 전체(반올림 전), 빈 상태 + 진행 줄, 샘플 기준 기간 기대값 — 8개
- [x] `server/analytics.test.ts`: 병목(평균·openWaits·otherClosedWaits·이번 주 승인 대기 1·순위), 품질(주·달 칸, 경계 칸, 승인 점만 = 두 번 세지 않음, 심각도 넷), 조직 비교(완료율 반올림, 적용률 분모·확인 불가, null), 규칙 확산(정규화, 같은 스페이스 두 파일은 한 번, 정렬, org.md 제외) — 8개

### Step 7: API 층 구현 (C8과 U8 더함, NFR2.41, NFR6.63, NFR6.69~NFR6.70)
- [x] `src/server/u8-reports-analytics/index.ts`: `createU8({ store, decisions, cost, governance, directory, reportPeriod, timeZone, logger, now })`, `attempt()` 스냅샷 맞추기(U4 `slot.snapshotId`, U5 `answer.view.snapshot.snapshotId`, U6 `view.snapshot.snapshotId`, U3는 await 뒤 `store.get().snapshotId`, 5번 넘으면 409), 분석 캐시 8개
- [x] `routes.ts`: `GET /reports/summary`(querystring 스키마, from·to 없으면 처음 기간, meta.defaultPeriod·timeZone), `GET /analytics/:kind`(넷, 기간 없는 분석에 from·to → 400), 로그(`report-built`, `report-slow`, `report-invalid-input`, `report-retry-exhausted`)
- [x] `register.ts`, `src/server/main.ts`: 시간대를 한 번 정해 U4·U5·U8에 넘김, U8 등록 한 줄
- [x] `src/server/http/app.ts` CSP에 `img-src 'self' data:` + 주석, `vite.config.ts` `assetsInlineLimit` 주석

### Step 8: API 층 — 시험
- [x] `server/routes.test.ts`(Fastify inject): 응답 모양(필드 순서 상수), 사람 관련 필드 없음, 400 경우들과 값 없는 오류, 404 kind·tool-links, POST 404, 5번 뒤 409, 캐시 재사용·8개 넘으면 버림·새 스냅샷, 설계 한계 규모 응답 1MB 이하, 시간 일치(샘플 끝난 인텐트 = `/decisions/totals`) — 8개
- [x] `server/scale.test.ts`: 설계 한계 규모 시간(두 번째 1초·첫 요청 2초, 분석 캐시 있음·없음), N과 2N 시간 비 2.5배 이하 — 3개
- [x] `server/privacy-log.test.ts`: 로그 키 허용 목록, 값·이름 없음 — 2개
- [x] `server/csp.test.ts`: 헤더에 `img-src 'self' data:`, `script-src 'self'`, `connect-src` 없음 — 1개
- [x] `server/lint-boundaries.test.ts`: u8 서버 쓰기·fetch 금지, U4·U5·U6 내부 import 금지, 앞 단위에서 U8 import 금지, `jspdf`는 render.ts 밖에서 금지 — 4개

### Step 9: 화면 층 — 보고 화면 구현 (BR68.2, NFR1.65, NFR7.18~NFR7.19, NFR10.10)
- [x] `src/web/u8-reports-analytics/api.ts`, `ReportsPage.tsx`(탭 다섯, 주소 query, 기간 없으면 먼저 요약을 기간 없이 불러 주소 채움), `PeriodPicker.tsx`(이번 주·지난주·이번 달·지난달·직접, meta.timeZone의 오늘, '샘플 기준 기간' 표시)
- [x] `SummaryTab.tsx`(머리 줄·숫자 카드 다섯·조직 표·각주·빈 상태·진행 줄, 보고 영역 DOM), `BottleneckTab.tsx`(정렬 둘), `QualityTab.tsx`(막대 + 표 + '커버리지 정보 없음'), `OrgComparisonTab.tsx`, `RuleSpreadTab.tsx`(묶음, 'N개 스페이스', 팀 화면 링크)
- [x] `register.ts`(라우트 `/reports`, 메뉴 '보고'), `messages.ts`(`u8.*` ko·en, 샘플 표기 BR58)

### Step 10: 화면 층 — 내보내기 구현 (BR63, NFR2.42, NFR2.43, NFR2.45, NFR1.66~NFR1.67, NFR1.70, NFR6.67)
- [x] `export/escape.ts`(Markdown 이스케이프 순서), `export/csv.ts`(수식 막기 → 따옴표, BOM·CRLF, row_type 열), `export/markdown.ts`, `export/filename.ts`, `export/pages.ts`(`pageSlices`, 16,000px 한계, PNG 가능 여부)
- [x] `export/render.ts`(유일한 라이브러리 import, `toCanvas` skipFonts, `toBlob`, jsPDF `addImage` + `output('blob')`, fetch 없음, 내려받기 + revoke, 실패 시 파일 없음), 보고 화면은 `import()`만
- [x] `vite.config.ts` `codeSplitting.groups`에 `report-export` 그룹, `scripts/check-bundle.mjs`를 순수 함수 `checkChunks(manifest, readFile)` + 실행 부분으로 나누고 report-export 검사(정확히 하나, `isEntry`에서 정적으로 안 닿음, `render.ts`는 dynamicImports로만, 실제 빌드에서 고른 라이브러리별 표지 글자, gzip 150KB) 더함 — 기존 markdown 검사 그대로

### Step 11: 화면 층 — 시험
- [x] `tests/u8-reports-analytics/web/export.test.ts`(DOM 없음): CSV(시작 글자 일곱, 따옴표·쉼표·줄바꿈, 순서, BOM·CRLF·열 이름·total 줄, en 'Total', 숫자 칸 0 이상 속성 시험), Markdown 이스케이프(맨 주소·이메일·역슬래시와 세로 막대·이미지·javascript 링크·img·script·줄바꿈 → 마크다운 처리기로 그려 a·img·HTML 0, 표 칸 수 그대로), 파일 이름 — 8개
- [x] `web/pages.test.ts`: 한 쪽, 여러 쪽(조직 200개 높이), 16,000px 넘으면 PNG 불가, 마지막 쪽 높이 — 4개
- [x] `web/i18n.test.ts`: `u8.*` ko·en 키 같음, 샘플 표기 — 2개
- [x] `server/check-bundle.test.ts`: 가짜 manifest 양성·음성(정적으로 닿음, 조각 둘, 크기 초과, 표지 글자 있음·없음) — 5개
- [x] `web/reports.test.tsx`: 탭·주소 query, 기간 없이 들어오면 처음 기간으로 채움, 기간 바꿈 → 이전 요청 취소, 빈 상태 + 진행 줄, 오류 알림, 내보내기 버튼 비활성·`loading`, 내보내기 실패 → 알림·파일 없음(render 대역), 성공 낭독 문구 — 8개
- [x] 기대값이 바뀌는 기존 화면 시험 고침(U1 fake-api에 `/reports/summary`·`/analytics/*` 분기, 등록 목록·메뉴 수 시험 — 확인 수 유지), CSP 감시 `watchCsp`를 `tests/e2e/helpers/csp.ts`로 옮기고 U4 spec이 가져옴

### Step 12: 환경·빌드 설정과 끝-끝 시험
- [x] `tests/e2e/u8-reports-analytics/reports.spec.ts`(Playwright, CI 2배): 요약 탭이 샘플 기준 기간으로 1초 안에·완료 1 이상·조직 줄(AC5.2.1), 활동 없는 기간 → 빈 상태·내보내기 비활성(AC5.2.2), CSV·Markdown·PDF·PNG 내려받기(`download.saveAs(testInfo.outputPath(...))`, 파일 이름, BOM·열 이름·total 줄, `%PDF-`, PNG 시그니처, 5초·300ms) + 그동안 CSP 위반 0·앱 밖 요청 0(AC5.3.1, AC5.3.2, NFR2.45), 병목·품질(NOT-READY·Major·Minor)·조직 비교·규칙 확산('2개 스페이스') 탭(AC5.5.1, AC5.6.1, AC5.7.1, AC5.8.1), `/analytics/tool-links` 404, 라이트·다크 axe 심각·중대 0. `beforeEach`·`afterEach`에서 샘플 모드로 되돌림 — 8개
- [x] 기대값이 바뀌는 U1~U7 끝-끝 시험 고침(Step 4에서 확정한 목록, 확인 수 유지)

### Step 13: 문서와 추적
- [x] `README.md`: 보고 화면(탭 다섯, 기간, 샘플 기준 기간), 내보내기 네 형식(PDF·PNG는 시스템 글꼴, CSV 앞 작은따옴표가 보이는 이유), 사용 라이브러리 목록(html-to-image, jsPDF, MIT), CSP 예외 한 줄
- [x] `npx vitest run tests/u8-reports-analytics`, `npx playwright test tests/e2e/u8-reports-analytics`, `npm run verify`를 끝까지 돌려 통과 확인(린트, 타입, 샘플 감사 기록 검사, 시험, 커버리지 80%·경로 기준 다섯, 끝-끝, 묶음 검사). 진입 묶음·`report-export` gzip 크기·jsPDF 선택 의존 조각 목록·첫 `npm run audit` 결과를 기록
- [x] `code-summary.md`(바꾼 기존 시험 목록 포함), `source-manifest.json`, `traceability.json` 작성

## 스토리·인수 기준 → 단계

| Story / AC | 단계 |
|---|---|
| US5.2 AC5.2.1(기간 요약) | Step 3, 4, 5, 6, 7, 8, 9, 11, 12 |
| US5.2 AC5.2.2(활동 없음) | Step 5, 6, 9, 11, 12 |
| US5.3 AC5.3.1(PDF·PNG·Markdown 같은 내용) | Step 10, 11, 12 |
| US5.3 AC5.3.2(CSV) | Step 10, 11, 12 |
| US5.3 AC5.3.3(CSV 수식 막기) | Step 10, 11 |
| US5.5 AC5.5.1(병목) | Step 3, 5, 6, 8, 9, 12 |
| US5.6 AC5.6.1(품질) | Step 3, 5, 6, 8, 9, 12 |
| US5.7 AC5.7.1(조직 비교) | Step 5, 6, 8, 9, 12 |
| US5.8 AC5.8.1(규칙 확산) | Step 3, 5, 6, 8, 9, 12 |
| US5.9 AC5.9.1(사내 도구 링크) | 다음 인텐트로 넘김(BR69.1) — Step 8의 tool-links 404 시험만 |
