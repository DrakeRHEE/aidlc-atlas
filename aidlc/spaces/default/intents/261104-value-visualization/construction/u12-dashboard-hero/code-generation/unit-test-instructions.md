# 단위 시험 안내 — U12 대시보드 핵심 지표 영역

> 입력: `code-generation-plan.md`(Step 1~18, Testing Contract test-after·standard), `nfr-requirements/{performance-requirements.md, tech-stack-decisions.md}`(NFR1.21~NFR1.27, NFR9.21·9.22), `nfr-design/{performance-design.md 6절, logical-components.md 2·4절}`, team.md Testing Posture.

## 시험 도구와 설정

- Vitest: U12 시험은 **server**(node: ValueMetrics 계산·주 경계·캐시·재시도·경로·U4·U5 문·계약·경계 린트·성능, 그리고 화면 쪽 순수 함수 `web/*.test.ts`)와 **web**(jsdom + Testing Library: HeroSlot, 안내 카드, 대시보드 배치, 시연 버튼 `web/*.test.tsx`) 프로젝트에 들어간다. Step 2에서 include 세 글롭을 더한다.
- 끝-끝: Playwright(chromium, `testDir: tests/e2e`) + U10 공용 `axeViolations`·기존 `watchCsp`.

## 이 단위 시험 돌리기

시험 실행기 확인(Step 3):

```bash
npx vitest run tests/u10-visual-kit/server/vitest-config.test.ts
```

U12 시험 전부(Step 16):

```bash
npx vitest run tests/u12-dashboard-hero
```

U12 범위 커버리지(따로 — 이 명령만 커버리지 기준으로 끝날 수 있다):

```bash
npx vitest run tests/u12-dashboard-hero --coverage
```

U12 끝-끝:

```bash
npx playwright test tests/e2e/u12-dashboard-hero
```

U12가 기대값을 고칠 수 있는 기존 시험(따로 확인):

```bash
npx vitest run tests/u3-hierarchy-people/web/dashboard.test.tsx tests/u10-visual-kit/server/vitest-config.test.ts tests/u8-reports-analytics
```

## 기대 커버리지

- **경로별 95%**: `src/server/u8-reports-analytics/value-metrics/**`, `src/web/u8-reports-analytics/hero-format.ts`, `src/web/u3-hierarchy-people/onboarding.ts`(소유자 u12). 새 `src/server/u5-cost/ledger/weekly.ts`는 기존 `ledger/**` 95%를 받는다. U12 범위 커버리지 명령이 이 넷을 잰다.
- U12 범위 실행에는 소유자 목록에 u12가 든 다른 기준(`ledger/**` 전체 등)과 전체 80%도 걸려, 선택된 시험이 모두 통과해도 그 기준 때문에 0이 아닌 값으로 끝날 수 있다. 그것은 실패한 시험이 아니라 결과에 그렇게 적고, 그 기준들은 Build and Test가 전체 `npm run verify`로 확인한다.

## 시험 양 (Standard: 부품마다 5~8개)

| 파일 | 수 |
|---|---|
| `tests/u12-dashboard-hero/server/u4-scope.test.ts` | 5 |
| `tests/u12-dashboard-hero/server/u5-weekly.test.ts` | 7 |
| `tests/u12-dashboard-hero/server/contracts.test.ts` | 3 |
| `tests/u12-dashboard-hero/server/metrics.test.ts` | 8 |
| `tests/u12-dashboard-hero/server/weeks.test.ts` | 6 |
| `tests/u12-dashboard-hero/server/cost-metric.test.ts` | 5 |
| `tests/u12-dashboard-hero/server/cache.test.ts` | 7 |
| `tests/u12-dashboard-hero/server/retry.test.ts` | 3 |
| `tests/u12-dashboard-hero/server/routes.test.ts` | 8 |
| `tests/u12-dashboard-hero/server/lint-boundaries.test.ts` | 4 |
| `tests/u12-dashboard-hero/server/hero-scale.test.ts` | 3 |
| `tests/u12-dashboard-hero/web/{hero-format, onboarding}.test.ts` | 8 + 6 |
| `tests/u12-dashboard-hero/web/{hero-slot, onboarding-card, dashboard-layout, demo-start}.test.tsx` | 8 + 6 + 6 + 3 |
| `tests/e2e/u12-dashboard-hero/dashboard-hero.spec.ts` | 5 |

## 대역(mock)과 시험 데이터

- 계산·캐시 시험은 ValueMetrics 전용 문 모양(`HeroDecisionsDoor`: `view()` → `{ snapshotId, mappingVersion, scopeRuns(), scopeEvents() }`, `HeroCostDoor`: `weekly()`)의 대역을 쓴다. 캐시 없음은 새 ValueMetrics 인스턴스, 캐시 있음은 같은 인스턴스.
- U4·U5 문 시험은 지난 U4·U5 시험의 스냅샷 도우미(작은 감사 기록 조각)로 진짜 `DecisionIndex`·`CostLedger`를 만든다.
- 시각은 고정(`now` 인자·고정 ISO). 시간대는 시험마다 명시(`Asia/Seoul`, 서머타임 시험은 `America/New_York`).
- 규모 데이터: `tests/u12-dashboard-hero/fixtures/hero-world.ts`가 같은 시드로 인텐트 2,000개(실행 40,000·사건 100,000, 지어낸 값)를 메모리에 만든다. 저장소에 기록 파일을 커밋하지 않는다(project.md).
- 화면 시험은 api 모듈 대역(`fetchHeroMetrics`, `fetchDashboard`)과 localStorage 대역(던지는 것 포함)을 쓴다.
- 끝-끝 안내 카드는 실행 때 임시 폴더에 인텐트 2개를 만들어 출처로 등록하고 `afterAll`(try/finally)에서 되돌린다.
- 성능 시험 한도: `process.env.CI === 'true'`면 두 배.
