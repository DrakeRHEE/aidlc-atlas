# 시험 결과 — 가치 시각화 인텐트 (2026-11-07)

> 입력: `build-instructions.md`, `integration-test-instructions.md`, U9~U14 `code-generation/unit-test-instructions.md`(서로 다른 명령을 한 번씩), `package.json` scripts. 실행 환경: macOS, Node 26.13.0, Chromium(Playwright). 부하가 있는 컴퓨터(보안 에이전트 실행 중).

## 빌드와 전체 검사

| 명령 | 종료 | 결과 |
|---|---|---|
| `npm run build && npm run check:bundle` | 0 | 진입 707,933B gzip(한도 709,610B), cost-charts 경로 50,905B(한도 153,600B), report-charts 경로 7,394B(한도 10,905B), markdown·report-export 지난 한도 안, 지연 조각은 진입에서 정적으로 안 닿음 |
| `npm run verify`(lint·typecheck·demo:audit:check·test·test:e2e·check:bundle) | 0 | 239초. Vitest 257 파일 1,457개 통과(실패·건너뜀 0), 끝-끝 92개 통과(Chromium), 묶음 검사 통과 |
| `npm test`(`vitest run --coverage`, 프로젝트 전체 커버리지 — `verify` 안의 같은 명령) | 0 | 줄 96.47%, 문장 94.43%, 분기 85.05%, 함수 94.23%. 경로 기준 22개 모두 95% 이상 |
| `npm run audit` | 0 | 높음 이상 취약점 0 |

## 단위 명령 (서로 다른 명령을 한 번씩)

| 단위 | `npx vitest run tests/<unit>` | `npx vitest run tests/<unit> --coverage` | 끝-끝 |
|---|---|---|---|
| u9-traceability | 0 · 152 통과 | 종료 1 · 152 통과, 원인은 전체 80% 기준뿐(31.35%) → 통과로 셈 | `tests/e2e/u9-traceability` 0 · 6 통과 |
| u10-visual-kit | 0 · 89 통과 | 종료 1 · 89 통과, 전체 80% 기준뿐(7.46%) → 통과로 셈. time-rules 기준 통과 | — |
| u11-intent-detail | 0 · 99 통과 | 처음: 종료 1, 전체 80%와 **time-rules 95%(54.8%)**. 아래 "고친 것" 뒤: 전체 80% 기준뿐 → 통과로 셈 | `tests/e2e/u11-intent-detail` 0 · 7, `detail-tabs.spec.ts` 0 · 6 |
| u12-dashboard-hero | 0 · 97 통과 | 처음: 종료 1, 전체 80%와 **time-rules·ledger·calc·value-metrics 95%**. 고친 뒤: 전체 80% 기준뿐 → 통과로 셈 | `tests/e2e/u12-dashboard-hero` 0 · 5 |
| u13-cost-report-charts | 0 · 114 통과 | 처음: 종료 1, 전체 80%와 **time-rules·ledger·calc·value-metrics 95%**. 고친 뒤: 전체 80% 기준뿐 → 통과로 셈 | `tests/e2e/u13-cost-report-charts` 0 · 6 |
| u14-polish-fixes | 0 · 101 통과 | 종료 1 · 101 통과, 전체 80% 기준뿐(26.04%) → 통과로 셈 | `tests/e2e/u14-polish-fixes` 0 · 7 |

그 밖의 안내 명령(기존 시험 묶음 확인):

| 명령 | 종료 | 결과 |
|---|---|---|
| `npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts` | 0 | 10 통과 |
| `npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts tests/u11-intent-detail tests/u2-ingestion tests/u4-decisions-time` | 0 | 59 파일 346 통과 |
| `npx vitest run tests/u3-hierarchy-people/web/dashboard.test.tsx tests/u10-visual-kit/server/vitest-config.test.ts tests/u8-reports-analytics` | 0 | 16 파일 89 통과 |
| `npx vitest run tests/u4-decisions-time/web tests/u5-cost/web tests/u10-visual-kit/server/vitest-config.test.ts` | 0 | 14 파일 76 통과 |
| `npx vitest run tests/u5-cost tests/u8-reports-analytics tests/u12-dashboard-hero tests/u10-visual-kit/server/vitest-config.test.ts` | 0 | 52 파일 282 통과 |
| `npx vitest run tests/u1-walking-skeleton tests/u2-ingestion tests/u3-hierarchy-people tests/u4-decisions-time tests/u5-cost tests/u8-reports-analytics tests/u10-visual-kit tests/u13-cost-report-charts` | 0 | 143 파일 825 통과 |
| `npx playwright test tests/e2e/u1-walking-skeleton` | 0 | 7 통과 |
| `npx playwright test tests/e2e/u4-decisions-time tests/e2e/u7-demo` | 0 | 15 통과 |

`npm run build && npm run serve`(U14 Step 1의 첫 화면 확인)는 오래 떠 있는 서버라 여기서 따로 띄우지 않았다. 같은 확인(첫 화면 콘솔 오류 0건·파비콘 200)을 끝-끝 `polish.spec.ts`가 실제 빌드 서버에서 한다(통과).

단위 범위 커버리지 명령은 그 단위의 시험만 돌리므로 프로젝트 전체 80% 기준만으로 종료 1이 된다. 그것을 통과로 세는 조건은 셋이다: 출력에서 선택된 시험이 모두 통과했다, 그 기준이 유일한 원인이다, 그 명령 뒤에 이어 도는 단계가 없다(단독 `npx vitest` 명령). 세 조건을 모두 확인했다.

## 고친 것 (실패 단계 1 — 시험 설정, 1회)

- **원인:** U10이 공용 경로(`src/shared/time-rules/**`, `src/server/u5-cost/ledger/**`, `src/server/u8-reports-analytics/calc/**`)의 주인 목록에 U11·U12·U13을 넣어 두었다. 그 단위들의 시험은 그 경로를 일부만 건드린다. 그래서 단위 범위 실행에서 경로 95% 기준이 실패했다. `value-metrics/**`도 U12·U13 둘이 함께 있어야만 덮인다(공용 `index.ts`).
- **고침(요청자 결정 "주인 목록 정리", 메시지 e7379d57):** `vitest.config.ts`를 다음과 같이 바꿨다. 기준 값은 모두 95% 그대로이고, 전체 실행에서는 22개가 모두 적용된다.
  - 공용 경로 셋의 주인에서 U11·U12·U13을 뺐다. 이제 주인은 time-rules가 U4·U10, ledger가 U5, calc가 U8이다.
  - `value-metrics/**`는 전체 실행에서만 확인한다.
  - U12는 `value-metrics/{metrics,weeks}.ts`, U13은 `value-metrics/{trend,activity}.ts`를 각자 기준으로 갖는다. 그래서 경로 기준이 20개에서 22개가 됐다.
- **설정 시험:** `tests/u10-visual-kit/server/vitest-config.test.ts`는 기대값만 바꿨다(20 → 22, 단위별 목록). 단언 수는 줄지 않았고, U5·U8 주인 확인 두 줄을 더했다.
- **확인:** 고친 뒤 U10·U11·U12·U13 범위 커버리지는 전체 80% 기준만으로 종료한다. `npm run verify`는 다시 0이다.

## 이 단계에서 함께 고친 것

- **CI 끝-끝 경쟁 조건(커밋 66e929c):** U14 커밋의 GitHub Actions(Node 24)에서 `decisions.spec.ts`의 다크 axe 시험이 한 번 실패했다. 테마 저장 응답 전에 페이지를 다시 연 것이 원인이다. 그래서 `tests/e2e/helpers/settings.ts`가 언어·테마를 고른 뒤 설정 저장 응답을 기다리게 했다. 확인 내용은 그대로다.
- **추적 대상 둘:** U14 NFR10.51의 대상을 파일로 고쳤다. AC1.5.3은 미룬 항목을 처리됨으로 표시했다(cross-unit-traceability.md).

## 실패 상세

없음(최종 실행 기준). 처음 실행의 단위 범위 커버리지 실패 셋은 위 "고친 것"에서 다뤘다.

## Target Verification Matrix

최종 표는 `build-and-test-summary.md`의 `## Target Verification Matrix`에 있다. 목표 185개(NFR 176 + 팀·계약 9) 중 Met 184, N/A 1(CI — 계획에 CI Pipeline 없음)이고, Not Met·Unverified·Pending은 0이다.

## Assumptions & Open Questions

None.
