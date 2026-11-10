# 논리 구성 요소 — u25-report-chips

> 입력: `construction/u25-report-chips/nfr-design/{performance,security}-design.md`, `construction/u25-report-chips/nfr-requirements/tech-stack-decisions.md`, `construction/u25-report-chips/functional-design/{functional-spec,frontend-components}.md`, `inception/contract-design/contract-summary.md`(C19 확장·C40 `Delta.unit`·C43·C47), 기존 코드 구조(server-u8 `value-metrics/`, web-u8, visual-kit).

## 1. 구성 요소 목록

| 구성 요소 | 자리 | 신설/변경 | 책임 | 경로별 기준 소유 |
|---|---|---|---|---|
| 계약 타입 | `src/shared/contracts/{value-insights,value-metrics,charts}.ts` | 변경(선택 필드 3개) | `Delta.unit?`, `HeroMetric.delta?`, `PeriodDelta.goodDirection?` | — |
| HeroDeltaJudge | `src/server/u8-reports-analytics/value-metrics/hero-delta.ts` | **신설 순수** | 두 창의 HeroMetric 값 → 지표별 Delta(비율 pp·비용 상대 %·상태 판정 — BR231.2·231.3), 비교 시각 계산(서버 시간대 달력 기준 8주 앞 — performance-design 1절) | u25 (100% 실측) |
| GoodDirectionTable | `src/server/u8-reports-analytics/value-metrics/good-direction.ts` | **신설 순수** | 히어로·보고 좋은 방향 표(BR231.4·232.1)와 추이 응답에 붙이는 함수 | u25 (100% 실측) |
| ValueMetrics.hero() | `value-metrics/index.ts` | 변경 | 비교 창 계산·캐시 칸 3개·두 번째 비용 응답 일관성 검사, 델타 부착(BR231.1·231.6) | 소유 없음(전체 실행 95%) |
| ValueMetrics.trend | `value-metrics/index.ts` | 변경 | `buildTrend` 결과에 좋은 방향 부착(캐시 넣기 전) — `trend.ts`는 고치지 않음 | 소유 없음 |
| 창·계산 함수 | `value-metrics/{weeks,metrics}.ts` | **변경 없음**(부르기만) | `heroWeeks`·`computeWeeks`·`lastWeekInputs`·`withWeeks`·`toHeroMetrics` | u12 그대로 |
| MetricCard / HeroMetricCard | `src/web/app-shell/visual/` | 변경 | `valueAside` 자리(값 Box 안, 줄바꿈 없음), HeroMetricCard `secondary` ReactNode로 넓힘 | MetricCard u18(시험은 U18 폴더) |
| delta-format / DeltaChip | `src/web/app-shell/visual/` | 변경 | `unit = pp` 표기(소수 한 자리·문구 틀) | delta-format u22(시험은 U22 폴더) |
| HeroChips | `src/web/u8-reports-analytics/hero-chips.ts` | **신설 순수** | 응답 delta → 칩 Delta 검증·정리, 지렛대 축약형·읽기 문장, 기간 줄 키 선택(BR234.1·234.2·234.3·234.6) | u25 (100% 실측) |
| hero-format | `src/web/u8-reports-analytics/hero-format.ts` | 변경(소폭) | 히어로 비용 값을 센트 생략 형식으로(BR234.5) | u12(시험은 U12 폴더) |
| HeroSlot | `src/web/u8-reports-analytics/HeroSlot.tsx` | 변경 | 카드 props에 칩·지렛대 토막을 더하고 기간 줄 키를 고름, 칩 자리는 지연 경계(`React.lazy` + `Suspense` + 오류 경계 — 실패 시 칩만 지움) | — |
| HeroDeltaChip | `src/web/u8-reports-analytics/HeroDeltaChip.tsx` | **신설**(지연 묶음 `delta-chip`) | 검증된 Delta 하나를 DeltaChip으로 그림 — DeltaChip·delta-format을 진입 밖에 두는 지연 경계의 실체 | — |
| 칩 묶음 그룹 | `vite.config.ts`·`scripts/check-bundle.mjs` | 변경 | vite 그룹 `delta-chip`(`DeltaChip.tsx`·`delta-format.ts`·`HeroDeltaChip.tsx`), check-bundle "진입에서 정적으로 닿지 않음" 검사 + 경로 한도 시작값 4,096B | — |
| TrendView | `src/web/u8-reports-analytics/trend-view.ts` | **신설 순수**(지연 묶음) | `periodDeltaToDelta` 결정표(BR233.2), 기간 라벨(BR233.3), 현재 값 텍스트(BR233.1), 단서 여부(BR233.4) | u25 (100% 실측) |
| trend-format | `src/web/u8-reports-analytics/trend-format.ts` | 변경(제거) | `deltaText`·`deltaPrefix`·`amountText` 제거 — 스파크라인·주 이름·숫자 변환은 그대로 | u13(남은 함수 시험은 U13 폴더) |
| TrendLine / ReportCharts | web-u8 지연 묶음 | 변경 | 값 줄 = 현재 값, 보조 줄 = 칩/낱말, 기간 라벨 한 번 계산 | — |
| ChangeWords | `src/web/u8-reports-analytics/ChangeWords.tsx` | **신설**(지연 묶음) | 낱말 상태 + 선택 단서 아이콘 | — |
| 묶음 그룹 | `vite.config.ts` REPORT_CHART_FILES | 변경 | `trend-view.ts`·`ChangeWords.tsx`를 `report-charts`에 | — |
| 시험 보조 | `tests/u12-dashboard-hero/fixtures/hero-world.ts` | 변경(인자 하나) | 기간 인자(기본 8주) — 16주 규모 세계 | 시험 코드 |

## 2. 실패 영역과 영향 범위

- **히어로 응답**: 비교 창 계산이 실패하면(예외) 히어로 응답 전체가 실패하는 기존 경로와 같다 — 그래서 비교 창은 기존 함수만 쓰고 새 판정은 던지지 않는 순수 함수로 둔다(NFR6.251). 스냅샷 불일치는 기존 재시도·409.
- **화면**: 칩·지렛대 변환은 순수 함수이고 모르는 값에서 "칩 없음"으로 떨어지므로, delta가 잘못 와도 카드의 기존 숫자는 그대로 보인다. 히어로 칩 묶음 적재가 실패하면 오류 경계가 칩만 지운다(카드·숫자·기간 줄은 그대로). 보고 추이 실패는 기존 "—"·[다시 시도] 경로.
- **공유 부품**: `MetricCard`의 새 자리는 비어 있으면 그리기 결과가 같아, 대시보드·보고 외 화면의 카드에는 영향이 없다(U18 규격 시험이 그대로 지킴).

## 3. 의존 방향

```mermaid
flowchart LR
    Contracts["shared contracts<br/>(Delta.unit, HeroMetric.delta, PeriodDelta.goodDirection)"]
    HeroDelta["hero-delta.ts / good-direction.ts<br/>(server-u8, pure)"]
    Index["value-metrics/index.ts<br/>(hero(), trend)"]
    Fns["weeks.ts / metrics.ts<br/>(unchanged)"]
    VK["visual-kit<br/>(MetricCard valueAside, DeltaChip pp)"]
    HeroChips["hero-chips.ts / hero-format.ts<br/>(web-u8 entry)"]
    TrendView["trend-view.ts / ChangeWords<br/>(web-u8 report-charts)"]
    Index --> Fns
    Index --> HeroDelta
    HeroDelta --> Contracts
    Index --> Contracts
    HeroChips --> VK
    HeroChips --> Contracts
    TrendView --> VK
    TrendView --> Contracts
```

<!-- Text fallback: server-u8의 value-metrics/index.ts가 기존 weeks.ts·metrics.ts(변경 없음)와 신설 순수 파일 hero-delta.ts·good-direction.ts를 부르고, 둘 다 공유 계약 타입을 쓴다. web-u8의 진입 쪽(hero-chips.ts·hero-format.ts)과 지연 묶음 쪽(trend-view.ts·ChangeWords)은 visual-kit(MetricCard의 valueAside, DeltaChip의 pp 표기)과 공유 계약 타입을 쓴다. web-u8은 u10 화면을, server-u8은 u10 서버를 가져오지 않는다. -->

## Assumptions & Open Questions

- 없음.
