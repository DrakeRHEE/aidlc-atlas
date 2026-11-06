# 논리 구성 요소 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/nfr-design/{performance-design.md, security-design.md, reliability-design.md, observability-design.md}`, `construction/u12-dashboard-hero/nfr-requirements/tech-stack-decisions.md`(NFR9.21, NFR9.22, NFR10.22, NFR11.22), `construction/u12-dashboard-hero/functional-design/frontend-components.md` 6절, `vitest.config.ts`(PATH_TARGETS 소유자 목록), `inception/contract-design/contract-summary.md`(C19, C20, C26, C28).

## 1. 조각과 실패 범위

| 조각 | 위치 | 실패가 미치는 범위 | 장치 |
|---|---|---|---|
| U4 문 | `src/server/u4-decisions-time/index.ts`(IndexSlot.scopeRuns·scopeEvents) | 핵심 지표만(기존 U4 경로는 안 씀) | 기능 시험(기억한 같은 배열, 인자 있으면 걸러짐) |
| U5 문 | `src/server/u5-cost/index.ts`(CostLedger.weekly) | 핵심 지표 비용 카드 | 기능 시험(주 합 = 같은 기간 summary 합계, lastDay 뒤 제외, hasCostEver) |
| ValueMetrics | `src/server/u8-reports-analytics/value-metrics/{index.ts, weeks.ts, metrics.ts}` | 핵심 지표만 | 순수 계산 시험(AC2.1.2·2.1.3·2.1.7·서머타임·계획 승인·git 연결), 캐시 시험, 성능 시험 |
| 경로 | `src/server/u8-reports-analytics/routes.ts`(`/metrics/hero`), `register.ts`(ValueMetrics 만들어 넘김) | 이 경로 | 경로 시험(400·409·no-store·이름 없음·로그) |
| 공유 타입 | `src/shared/contracts/value-metrics.ts`(HeroMetricsData, `HERO_REQUIRED_FIELDS`), contracts `index.ts` | 서버·화면 | 계약 시험 |
| HeroSlot | `src/web/u8-reports-analytics/{HeroSlot.tsx, hero-format.ts, api.ts, messages.ts, register.ts}` | 대시보드 핵심 지표 자리 | 화면 시험, hero-format 순수 시험 |
| 안내 카드 | `src/web/u3-hierarchy-people/{OnboardingCard.tsx, onboarding.ts, Dashboard.tsx, slots.tsx, messages.ts}` | 대시보드 | 화면 시험, onboarding 순수 시험 |
| 시연 버튼 | `src/web/u7-demo/{slots/DemoStartButton.tsx, register.ts}` | 안내 카드의 버튼 하나 | 화면 시험 |
| 시험 설정 | `vitest.config.ts` | 커버리지 판정 | 설정 시험 — **U12 코드 생성 첫 단계** |

## 2. 시험 설정 (NFR9.21, NFR9.22)

- server 프로젝트(node) include에 `tests/u12-dashboard-hero/server/**/*.test.ts`와 `tests/u12-dashboard-hero/web/**/*.test.ts`(화면 쪽 순수 함수 시험 — `hero-format.test.ts`, `onboarding.test.ts`; 지난 `tests/u5-cost/web/**/*.test.ts`와 같은 방식), web 프로젝트(jsdom) include에 `tests/u12-dashboard-hero/web/**/*.test.tsx`. 설정 시험이 세 글롭을 확인한다(빠지면 순수 시험이 조용히 안 돎).
- `PATH_TARGETS`에 세 줄, 각 95%, 소유자 [u12-dashboard-hero]: `src/server/u8-reports-analytics/value-metrics/**`, `src/web/u8-reports-analytics/hero-format.ts`, `src/web/u3-hierarchy-people/onboarding.ts`. 새 `src/server/u5-cost/ledger/weekly.ts`는 이미 있는 `src/server/u5-cost/ledger/**`(소유자에 u12 이미 있음) 기준을 받는다.
- 바뀌는 기존 단언: `tests/u10-visual-kit/server/vitest-config.test.ts`의 전체 실행 기준 수 8 → 11(이유: U12 경로 기준 셋). 확인 수 그대로, u12 범위·include 확인 줄을 더함.
- U12 범위 실행(`vitest run tests/u12-dashboard-hero --coverage`)에는 소유자에 u12가 든 기준(`ledger/**`, 그리고 소유자 목록에 u12가 있다면 `u8-reports-analytics/calc/**`·time-rules)도 걸린다. U12 시험은 그 폴더를 다 채우지 않으므로, U11과 같이 U12 몫 경로 기준 판정은 전체 `npm run verify` 한 번으로 하고, 범위 실행은 새 세 경로의 줄 커버리지를 코드 요약에 적는 데만 쓴다.
- 끝-끝 새 spec `tests/e2e/u12-dashboard-hero/dashboard-hero.spec.ts`(샘플 모드 핵심 지표·표로 보기·axe 라이트·다크·CSP, 안내 카드는 실제 모드 출처 등록 상태를 임시 폴더로 만들어 확인하고 afterAll에서 되돌림).

## 3. 공유 자원

| 자원 | 같이 쓰는 단위 | 규칙 |
|---|---|---|
| U4 `index.ts`, U5 `index.ts` | U8, U13(daily, scopeAuditTimes) | 더하기만. U13은 이 위에서 다시 검사 |
| `value-metrics/` 모듈 | U13(trend, activity) | C28 — U13은 scope()에 필드를 더하는 것 말고 기존 뜻을 바꾸지 않음 |
| `slots.tsx` SLOT_OWNERS | U7 | `dashboard.onboarding.demo` 더함(C26) |
| `vitest.config.ts` | 모든 단위 | 나중 단위가 먼저 들어간 main 위에서 다시 검사 |
| 새 실행 의존 | — | 0개(NFR10.22) |

## 4. ValueMetrics가 받는 문 (C20, C28)

```ts
interface HeroDecisionsDoor {
  view(): Promise<{
    readonly snapshotId: string;
    readonly mappingVersion: number;
    scopeRuns(): readonly StageRun[];
    scopeEvents(): readonly DecisionEvent[];
  }>;
}
interface HeroCostDoor {
  weekly(weekStarts: readonly string[], lastDay: string): Promise<{
    readonly snapshotId: string; readonly hasCostEver: boolean;
    readonly weeks: readonly { weekStart: string; usdCents: number; knownCount: number; unknownCount: number }[];
  }>;
}
```

U4 `DecisionIndex`(view()가 IndexSlot — snapshotId·mappingVersion·새 scope 메서드가 있음)와 U5 `CostLedger`가 이 모양을 그대로 맞춘다. U8의 지난 `DecisionsDoor`·`CostDoor`는 바꾸지 않고 ValueMetrics 전용으로 둘을 새로 둔다. 시험 대역은 이 모양을 따른다(performance-design 6절). `register.ts`는 같은 U4·U5 인스턴스를 두 문에 넘긴다.

## 5. 접근성·시간 표기 (NFR3.21, NFR3.22, NFR8.21)

- 끝-끝 `dashboard-hero.spec.ts`가 axe 모든 등급을 라이트·다크에서 상태 목록(기록 있음 + 안내 카드, 표로 보기 펼침, 기록 없음 안내 카드, 핵심 지표 오류 — 경로를 막아 만듦)마다 돈다. 키보드: Tab으로 [표로 보기] → 펼침 → 표 제목 포커스, 안내 [닫기] → "핵심 지표" 제목 포커스.
- 이번 주 점과 빈 주는 U10 Sparkline의 속 빈 점 + 글자, 표의 "기록 없음" 글자로(색 아님) — 화면 시험이 글자를 확인.
- 주 경계는 서버 시간대(`CostLedger.timeZone`와 같은 값, register가 넘김), 숫자·날짜 글자는 앱 언어(ko·en) — hero-format 시험이 두 언어 문구를 확인.
