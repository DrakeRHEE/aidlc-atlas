# 코드 요약 — U12 대시보드 핵심 지표 영역

> 입력: `code-generation-plan.md`(Step 1~18, 승인됨), `unit-test-instructions.md`, `construction/u12-dashboard-hero/functional-design/`·`nfr-requirements/`·`nfr-design/`·`infrastructure-design/`, `inception/contract-design/contract-summary.md`(C19, C20, C26, C28). 커밋은 아직 하지 않았다.

## 만든 것·바꾼 것

| 구분 | 파일 |
|---|---|
| 공유 응답 타입 | `src/shared/contracts/value-metrics.ts`(HeroMetricKind·HeroEmptyReason·HeroMetric·HeroMetricsData·`HERO_REQUIRED_FIELDS`), contracts `index.ts` |
| U4 문(C20) | `src/server/u4-decisions-time/index.ts`: `IndexSlot.scopeRuns(intentKeys?)`·`scopeEvents(intentKeys?)` — 인자 없으면 슬롯에 기억한 같은 배열 |
| U5 문(C20) | `src/server/u5-cost/ledger/weekly.ts`(순수 `weeklyCents` — `view.intents`·`viewIntent` 규칙, `localDate`, 범위 하나면 사전 걸러내기), `index.ts` `CostLedger.weekly(weekStarts, lastDay)` → `{ snapshotId, hasCostEver, weeks }` |
| ValueMetrics(C28) | `src/server/u8-reports-analytics/value-metrics/{weeks.ts, metrics.ts, index.ts}` — 주 8개, 지표 넷 계산, 한 스냅샷 읽기 5번·409, 캐시 하나(앞 일곱 주 + 마지막 주 실행·사건), 로그 |
| 경로(C19) | `routes.ts` `GET /metrics/hero`(쿼리 검사, no-store, meta.timeZone), `register.ts`(교차 타입 문, ValueMetrics 만들어 넘김) |
| 핵심 지표 화면 | `src/web/u8-reports-analytics/{HeroSlot.tsx, hero-format.ts, api.ts, messages.ts, register.ts}` — `dashboard.hero` 자리 |
| 대시보드·안내 카드 | `src/web/u3-hierarchy-people/{Dashboard.tsx, OnboardingCard.tsx, onboarding.ts, slots.tsx, messages.ts}` — 배치(BR89.1), 지난 EmptyGuide를 안내 카드로, 새 자리 id `dashboard.onboarding.demo` |
| 시연 버튼 | `src/web/u7-demo/{slots/DemoStartButton.tsx, register.ts, messages.ts}` |
| 설정 | `vitest.config.ts`(include 세 글롭, 경로 기준 셋 95% 소유자 u12), `eslint.config.js`(value-metrics 순수 파일 시계 금지) |
| 새 시험 | `tests/u12-dashboard-hero/`(server 11, web 6 + helpers, fixtures 5 — 규모 생성기 `hero-world.ts` 포함), `tests/e2e/u12-dashboard-hero/dashboard-hero.spec.ts` |
| 바꾼 시험 | `tests/u10-visual-kit/server/vitest-config.test.ts`, `tests/u3-hierarchy-people/web/dashboard.test.tsx` |

새 실행 의존 0개(`package.json` 무변경). CSP·바인딩 무변경. 지난 API 응답 무변경(`/reports/summary` 같음 시험). 지운 파일 없음. `main.ts`·`u8-setup.ts` 무변경. 샘플 데이터 무변경.

## 주요 결정과 계획·설계와 다른 점

- **캐시 있음의 마지막 주 대기(performance-design 3절 보정)**: 설계대로 `lastWeekEvents`(마지막 주 시작 이후 사건)만으로 대기를 계산하면, 앞 주에 받은 질문이 이번 주에 답해진 대기를 놓쳐 캐시 있음 결과가 캐시 없음과 달라진다. 그래서 캐시 항목에 마지막 주에 닿는 실행마다 그 실행의 사건 묶음(참조)을 더 담았다. 사건 개수 세기는 설계대로 `lastWeekEvents`만 쓴다. 시험이 "캐시 있음 결과 = 같은 시각 새 인스턴스 결과"를 확인한다. `computeWeeks`는 이 때문에 `({ runs, runEvents, events }, weeks, now, range)`를 받는다.
- **`weekly` 사전 걸러내기 기준**: 문 모양이 날짜 글자만 주므로 주 시작 UTC 시각 대신 "그 날짜 0시 UTC − 14시간"(가장 동쪽 시간대)을 기준으로 거르고, 결과는 변환 뒤 날짜 범위로 다시 판정한다(값 같음, 시험).
- **경로 등록**: `U8RouteOptions.hero`는 선택 항목이고 있을 때만 `/metrics/hero`를 등록한다(대역만 쓰는 지난 U8 시험 도우미를 고치지 않기 위해). `createU8`은 늘 넘긴다.
- **로그**: `hero-built`·`hero-slow`는 ValueMetrics `logAnswer(answer, routeMs)`가 쓴다(경로가 잰 시간을 받음). `hero-retry-exhausted` info, `hero-invalid-input` warn.
- 핵심 지표 제목 id `dashboard-hero-heading`은 U3가 U8을 가져올 수 없어(ESLint) 두 파일에 같은 상수로 둔다.
- U3 문구 키 `u3.dashboard.empty.settings`·`.demo`(지난 EmptyGuide 전용)를 지우고 `u3.onboarding.*`를 더했다. 기록 0개 카드 본문은 지난 문구 "아직 연결된 기록이 없습니다"를 그대로 쓴다.
- 시연 버튼은 패널이 열려 있으면 "시연 중 — 안내 패널로"로 바뀌고 누르면 패널로 포커스(상단 버튼과 같음).
- 캐시 키와 커밋 작성자 연결(리뷰 R-03): 커밋 작성자로 이어지는 personId는 스냅샷 안 기록(감사 기록을 커밋한 git 작성자)에서 정해지므로, 바뀌면 새 스냅샷(snapshotId)이 된다. 매핑표로 바뀌는 것은 mappingVersion이 잡는다. 그래서 키 (snapshotId, mappingVersion, 이번 주)로 둘 다 덮는다.
- `weekly` 사전 걸러내기의 가정(리뷰 R-04): U5 `StageCost.completedAt`은 UTC ISO 글자(지난 U5 계약)라 글자 비교가 시각순이다. 걸러내기 뒤 날짜 범위로 다시 판정하므로 가정이 깨져도 값은 틀리지 않고 걸러내기 이득만 줄어든다.
- 크기 비교 시험 10.93배(리뷰 R-02): 한도 12배는 바꾸지 않는다. GitHub Actions에서 흔들리면 한도가 아니라 측정 방법(반복 수·최소값)을 보강한다.
- 핵심 지표 요청 실패는 앱 알림을 띄우지 않고 자리 안에서만 오류 + [다시 시도](BR89.4).

## 시험

| 명령 | 결과 |
|---|---|
| `npx vitest run tests/u12-dashboard-hero` | 17 파일, 97개 통과(리뷰 R-01: 작업자 보고 98개는 잘못 센 값, 다시 돌려 확인) |
| `npx vitest run tests/u12-dashboard-hero --coverage` | 선택 시험 모두 통과. 범위 실행이라 다른 기준(time-rules, `ledger/**`, `calc/**`, 전체 80%)으로 0이 아닌 값 — 시험 실패 아님(안내문대로) |
| `npm test`(전체) | 191 파일, 1,087개 통과(U12 전 174 파일 989개), 전체 줄 커버리지 96.11% |
| 끝-끝 | 72개 통과(U12 5개 포함), axe 모든 등급 0건 라이트·다크, CSP 0건 |
| `npm run verify` | 종료 코드 0 |

줄 커버리지(전체 실행): `value-metrics/**` 100%, `hero-format.ts` 100%, `onboarding.ts` 100%, `ledger/weekly.ts` 100%.

## 성능 (인텐트 2,000개·실행 40,000·사건 100,000, 로컬)

| 항목 | 측정 | 예산 |
|---|---|---|
| 계산 몫(캐시 없음, 중앙값) | 113ms | 500ms |
| 경로 전체(캐시 없음) | 135.7ms | 1초 |
| 경로 전체(캐시 있음) | 8.2ms | 200ms |
| 크기 비교(200개 12.1ms 대 2,000개 132.5ms) | 10.93배 | ≤ 12배 |

첫 요청(NFR1.23)은 합산 판정: U4 전체 색인(지난 U4 규모 시험 1초 안) + U5 묶음(500ms 안) + U12 계산 몫 113ms ≤ 2초. 크기 비교 10.93배는 한도에 가까워 부하가 큰 기계에서 흔들릴 수 있다(한도는 바꾸지 않음 — CI에서 흔들리면 fix-forward로 측정 방법을 다시 본다).

## 진입 묶음 (NFR10.3·NFR10.21)

Step 1 측정(`main` 73cfd8d, 소스맵 빌드로 모듈별, 따로 압축한 근사 gzip): Cloudscape internal 44,862 · app-layout 34,654 · table 28,409 · i18n 16,007 · icon 10,030 · date-range-picker 9,888 · button-dropdown 8,755 · select 6,667 · split-panel 6,393 · flashbar 6,165 · popover 5,179 · tabs 4,892 · expandable-section 3,251 · button 2,992 · alert 2,782 · container 2,727, react-dom 63,589, 앱 u4 24,204 · u3 13,223 · u8 10,018. `Alert`·`ExpandableSection`은 이미 진입 묶음에 있었다. 지금 진입 묶음에서 U11이 처음 쓴 `Tabs`는 4.9KB, U4 화면 코드는 24.2KB다(U11 전후를 모듈별로 비교하지는 않았으므로 U11 증가분 11.5KB의 정확한 나눔은 재지 않음 — U11 리뷰 R-01은 이 구성 측정으로 갈음).

| 항목 | 바이트(gzip) |
|---|---|
| U12 전 | 692,316 |
| U12 뒤 | 696,218 |
| U12 증가분 | +3,902(U12 몫 6KB 안) |
| `ENTRY_GZIP_LIMIT`까지 여유 | 13,392(U9 몫 8KB) |

표로 보기 지연 불러오기는 하지 않았다(증가분이 작음).

## 기존 시험 기대값 변경과 이유 (team.md 규칙 — 단언 수 줄이지 않음)

| 시험 | 바뀐 것과 이유 | 단언 수 |
|---|---|---|
| `tests/u10-visual-kit/server/vitest-config.test.ts` "applies all eight targets" | 제목 eleven, `toHaveLength(8)` → 11(U12 경로 기준 셋, NFR9.22). 새 시험 1개(u12 범위 기준 셋·include 글롭 셋) | 3 → 3, + 6 |
| `tests/u3-hierarchy-people/web/dashboard.test.tsx` 빈 기록 안내 | testid만 `dashboard-empty*` → `onboarding-card`·`onboarding-settings`·`onboarding-demo-mode`(Q2 A: 빈 기록 안내를 안내 카드로) | 4 → 4 |

그 밖의 기존 시험과 끝-끝은 바꾸지 않고 통과했다.

## 추적

`traceability.json`: 업스트림 52개 — OK 51, N/A 1(NFR1.1, U10 몫). GAP 없음. 추적 검사 통과.

## 정리할 것

Step 1 측정용 `dist/analyze-entry.mjs`, `dist/bundle-analysis/`는 gitignore 대상 `dist/` 안이라 커밋되지 않는다(다음 빌드가 덮음).
