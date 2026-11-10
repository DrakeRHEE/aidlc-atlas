# 코드 생성 계획 — u24-value-dashboard

## Summary

- Builds: 가치 화면 단위 — 새 화면 폴더 u10(리드 문장·보증 카드·절감 카드·기준선 설정 폼·요약 탭 지렛대 줄·규모 행 + 순수 2파일 + 전용 훅), C42 자리 4개, 대시보드 2단 재배치·최대 폭 1440 (BR221~228)
- Touches: src/web/u10-value-insights/(신설 10파일), app-shell/{registry.ts,ShellLayout.tsx}, u3-hierarchy-people/{Dashboard,DetailedNumbers,slots}.tsx, u4-decisions-time/SummaryTab.tsx, u2-ingestion/SettingsPage.tsx, eslint.config.js, vitest.config.ts, vite.config.ts, scripts/check-bundle.mjs, tests/u24-value-dashboard(신설), 기존 시험 갱신, tests/e2e/u24-value-dashboard(명세 1)
- Tests: 단위·통합 약 48개(조립·4상태·캐시 4시험·오류 경계·폼·배치) + e2e 1명세(1440·빈 띠·4상태 axe·저장 왕복)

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

비즈니스 로직 층(순수 2파일)·데이터 접근 층(훅·캐시)·화면 층(부품·재배치)이 해당하고, 서버 층은 이 단위에 없다. 러너는 기존 Vitest(server·web) + Playwright.

- [x] Step 1. 러너·설정 준비: `vitest.config.ts` — server include `tests/u24-value-dashboard/web/**/*.test.ts`, web include `.../**/*.test.tsx`, PATH_TARGETS에 `lead-template.ts`·`insights-view.ts`(95%, 소유 u24 — 실측 100%는 code-summary) 등재. 설정 시험 기대값(41→43) 갱신(단언 수 유지). 단위 한정 명령 확인
- [x] Step 2. 자리 스키마: `app-shell/registry.ts`에 card-list 목록 등록 타입({order, component}, 낮은 order 먼저·동률 수집 순서, block 중복 등록은 수집 오류) 최소 추가 + `ShellLayout.tsx` 선택 최대 폭 속성. `u3-hierarchy-people/slots.tsx` SLOT_OWNERS에 자리 4개(lead·right-column·extra-line·scale-row, 전부 u10) + ListSlot 도우미
- [x] Step 3. 순수 2파일 구현: `src/web/u10-value-insights/lead-template.ts`(BR221.1~221.2 — 조각 순서·강조·8주·과장 방지 p=decision-trace.pct·전 공백 빈 결과) + `insights-view.ts`(BR223·226 — 절감 4상태·basis labelKey `u10.value.basis.<key>`·unit 형식·모르는 키 생략·지렛대/규모 조각 생략·자릿수 규칙)
- [x] Step 4. 순수 2파일 시험: `tests/u24-value-dashboard/web/lead-template.test.ts`(~12) + `insights-view.test.ts`(~12) — server 프로젝트
- [x] Step 5. 훅 구현: `use-value-insights.ts` — 모듈 캐시(키 `'org'#dataVersion` | `intentKey#dataVersion`), 방문·버전당 1회, 구독 0 → 다음 틱 삭제·진행 중 요청 유지, 세대 번호 역주입 방지, `invalidateValueInsights()`(기준선 PUT 성공 시 BaselineSettingsSection이 호출), 실패 비보관, 오류 경로(404→생략/리드→블록 생략/그 외→부품 안 문구)
- [x] Step 6. 훅 시험: `use-value-insights.test.tsx` — 캐시 4시험(방문 1회·PUT 후 새 요청·실패 재시도·dataVersion 변경) + 세대·다음 틱 (~6)
- [x] Step 7. 부품 6개 구현: `LeadSentence`·`GovernanceAssuranceCard`(4행+ASSURANCE_ORG_PERIODS 기간+링크 3 /decisions·1 /trace+빈 분모 보조 글자)·`SavingsCard`(4상태+[추정] Badge+근거 펼침+범위 항목 이름만)·`LeverageLine`(요약 탭 줄)·`ScaleRow`(규모 행+testMetrics 분기)·`BaselineSettingsSection`(폼 검증·저장 비활성·실패 보존·카드 링크) — 전부 `React.lazy()` + **오류 경계**(ExplorerPanelBoundary 선례 — 재시도, 부품별 실패 표기) + 자리별 Suspense fallback(카드=같은 높이 스켈레톤·블록/줄=한 줄), `register.ts`(자리 4 등록 + messages ko·en `u10.value.`만), u22 DeltaChip·moneyWhole·hoursWithDays 소비, 색은 `--atlas-g-*`만
- [x] Step 8. 부품 시험: `cards.test.tsx`(~9 — 오류 경계 포함) + `baseline-form.test.tsx`(~6) — web 프로젝트
- [x] Step 9. 자리 주인 재배치: `Dashboard.tsx`(BR225.1 순서 — 리드 자리 맨 위·2열 오른쪽 = ListSlot(right-column)+OrgTable 그대로 이동·최대 폭 1440 전달)·`DetailedNumbers.tsx`(scale-row 자리, 머리글 count 불변)·`SummaryTab.tsx`(경과 줄 아래 extra-line)·`SettingsPage.tsx`(BaselineSettingsSection lazy import) — U18 요소 재구성 금지(이동만)
- [x] Step 10. 배치 시험 + 기존 시험 갱신: `dashboard-layout.test.tsx`(~3) + 기존 대시보드·설정·요약 탭 시험 기대값 이동(단언 수 유지·이유 기록 — 전수 목록은 이 단계에서 확인)
- [x] Step 11. 품질 게이트 설정: `eslint.config.js`(WEB_RESTRICTED_PATTERNS에 웹 u10 금지 + u10 자신·web-u2 예외 블록 + u10 수입 허용 목록), `vite.config.ts`에 `value-insights` 그룹(test=부품 6 .tsx만, priority -2), `scripts/check-bundle.mjs`에 경로 한도 30,720B 시작값
- [x] Step 12. e2e: `tests/e2e/u24-value-dashboard/value-dashboard.spec.ts` — 재배치 순서·1440 가운데 여백·빈 띠(1600×1000, u10 부품 표시 후)·절감 4상태 axe(route 치환, 라이트·다크)·기준선 저장 왕복(임시 작업 공간, 저장 후 대시보드 반영 — 캐시 무효화 확인)·요약 탭 줄·시연 장면, `watchProblems`·`ensureNavigationOpen`·chromium 채널 (~8)
- [x] Step 13. 단위 범위 시험 실행 + `npm run verify` 완주 — 기존 시험 전부 녹색, 진입 묶음 실측(U24 몫 +2,500B gzip 이하·value-insights 청크 한도 30,720B — 초과 시 멈추고 요청자에게)
- [x] Step 14. 문서·추적: code-summary.md(결정·실측 — 순수 2파일 100%·진입/청크 바이트·기대값 갱신 이유·편차), source-manifest.json, traceability.json(AC·BR22x·NFRx.24y → 실제 파일, OK target은 실존 경로만)

## 단계–스토리 추적

| Step | 스토리/근거 |
|---|---|
| 2 | C42 (AC7.1.1의 자리), FD 검토 R-01·R-03 |
| 3·4 | US3.1·3.3 (AC3.1.x·3.3.1), US2.2 (AC2.2.x 표기), US10.2·10.3 — BR221·223·226, NFR9.241 |
| 5·6 | BR227.1, NFR1.242 (캐시 수명·무효화) |
| 7·8 | US4.1·4.2 (AC4.x), US2.1·2.2 (AC2.x), US1.3 (AC1.3.2) — BR222~224·226, NFR3.241·NFR10.241 |
| 9·10 | US7.1·7.2 (AC7.x), US1.2 (AC1.2.1·1.2.3) — BR225·226.2·228.1 |
| 11 | NFR10.241·NFR11.241 |
| 12 | AC7.2.1~2·AC2.2.2~3·AC12.1.1 끝-끝, NFR3.241 |
| 13·14 | 검증·추적 의무 |

## Assumptions & Open Questions

- 없음.
