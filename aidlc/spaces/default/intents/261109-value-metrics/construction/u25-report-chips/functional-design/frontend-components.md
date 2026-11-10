# 화면 부품 — u25-report-chips

> 입력: 이 단위의 `rules.md`(BR231~235)·`functional-spec.md`·`functional-design-questions.md`(Q1~Q7 A), `inception/refined-mockups/mockups.md`(0.1·1·3절)·`interaction-spec.md`(DeltaChip props), 계약 C40 Delta·C43(DeltaChip·어댑터), 기존 코드(`HeroSlot.tsx`·`hero-format.ts`·`ReportCharts.tsx`·`TrendLine.tsx`·`trend-format.ts`·`MetricCard.tsx`·`HeroMetricCard.tsx`·`DeltaChip.tsx`·`delta-format.ts`), 실측(히어로 132px·안쪽 폭 최소 약 263px, 보고 136px·900px 폭 230px).

## 1. 부품 구조

```
shared contracts
  value-insights.ts     Delta + 선택 필드 unit ('pct' | 'pp') — BR235.4
  value-metrics.ts      HeroMetric + 선택 필드 delta?: Delta — BR231.5
  charts.ts             PeriodDelta + 선택 필드 goodDirection? — BR232.2

visual-kit (진입)
  MetricCard            + 선택 prop valueAside(값 줄의 숫자 뒤, 줄바꿈 없음) — BR235.2
  HeroMetricCard        + 선택 prop valueAside(그대로 MetricCard에 넘김)
  delta-format.ts       unit = pp 표기(소수 한 자리, %p / pp) — BR235.4
  DeltaChip             (props 그대로 — delta.unit을 delta-format이 읽음)

web-u8 (진입)
  HeroSlot              카드 props에 칩·지렛대 문구를 더해 넘기고, 기간 줄에 비교 기간을 더함
  hero-format.ts        비용 값 센트 생략
  hero-chips.ts (신설, 순수) heroChipDelta(metric) · leverageSecondary(metric, t, lang) · 기간 줄 키 선택

web-u8 (지연 묶음 delta-chip — NFR 설계에서 진입 묶음 몫 때문에 분리)
  HeroDeltaChip (신설)  검증된 Delta 하나를 DeltaChip으로 그림(HeroSlot이 React.lazy로 가져옴)

web-u8 (지연 묶음 report-charts)
  ReportCharts          기간 라벨을 한 번 계산해 TrendLine에 넘김
  TrendLine             값 줄 = 현재 값, secondary(보조 줄) = DeltaChip 또는 ChangeWords
  ChangeWords (신설)    낱말 상태("—"·"직전 자료 없음") + 선택 단서 아이콘
  trend-view.ts (신설, 순수) periodDeltaToDelta 결정표 · 기간 라벨 · 현재 값 텍스트
```

순수 계산은 부품 밖 파일에 둔다 — 히어로 쪽은 기존 `hero-format.ts`에 더하고, 보고 쪽은 새 `trend-view.ts`, 칩 표기는 기존 `delta-format.ts`. 경로별 기준 등재 여부·파일 이름 확정은 NFR 단계.

## 2. props와 상태

### 2.1 MetricCard / HeroMetricCard — `valueAside?: ReactNode`

- 값 줄(`awsui-value-large`) 안, `.atlas-number` 글자 **뒤**에 놓인다. 칩의 글꼴은 칩 자신의 12px — 값 글꼴 단계(28→24→20)의 영향을 받지 않는다.
- 값과 칩은 줄바꿈 없이 한 줄(BR235.1의 최악 폭 계산 — 히어로 칩은 기간 라벨이 없어 짧다).
- 없으면 그리기 결과가 지금과 같다(다른 화면의 MetricCard 전부, 보고 카드 포함).

### 2.2 히어로 카드

| prop | 값 |
|---|---|
| value | 비율은 기존 `percentText`, 비용은 `moneyWhole(센트, 'USD')`(BR234.5) |
| secondary | 사람 차례: `leverageSecondary` 결과(BR234.2) 또는 기존 문구(BR234.3) / 나머지: 기존 |
| valueAside | `heroChipDelta(metric)`가 Delta를 주면 `<DeltaChip delta>` — 기간 라벨·단서 없음 |

- `heroChipDelta`: `metric.delta`가 객체이고 `state`가 네 값 중 하나일 때만 Delta를 돌려준다. `pct`는 유한한 수일 때만, `goodDirection`은 'up'·'down'일 때만, `unit`은 'pp'일 때만 옮긴다(모르는 값은 버림 — 중립색·상대 %). 그 밖은 null(칩 없음).
- 기간 줄: 칩을 보이는 카드가 하나라도 있으면 `u8.hero.periodWithDelta`, 없으면 기존 `u8.hero.period`(BR234.6).
- `leverageSecondary`: 보이는 글자는 `aria-hidden` 축약형("사람 669h → 2,327.4h · ×3.5"), 화면 읽기 프로그램용 문장은 숨김 글자로("사람 669시간으로 2,327.4시간 분량 진행, 3.5배") — 같은 숫자.
- 상태별로 칩이 붙는 경우는 `functional-spec.md` 3.1절 표.

### 2.3 보고 추이 카드 (TrendLine)

| prop(기존 + 바뀜) | 값 |
|---|---|
| value 줄 | `currentValueText(metric, delta, t)` — 요약 카드와 같은 형식(BR233.1), 없으면 "—" |
| secondary(보조 줄) | `periodDeltaToDelta` 결과가 칩이면 `<DeltaChip delta periodLabel noteText?>`, 낱말이면 `<ChangeWords words noteText?>` |
| 스파크라인·부분 주 안내 | 기존 그대로 |

- `periodDeltaToDelta(delta, facts)`의 결과: `{ kind: 'chip', delta: Delta }` 또는 `{ kind: 'words', key: 'u8.trend.none' | 'u8.trend.noData' }` — 결정표는 `rules.md` BR233.2. 보고 칩은 `unit`을 싣지 않는다(상대 %).
- `noteText`: 비용이고 `costHasUnpriced`이며 결과가 칩이거나 "직전 자료 없음"일 때만 `t('u8.trend.unpriced')`(BR233.4).
- `periodLabel`: `trendPeriodLabel(period, previousPeriod, t)` — "전주" / "직전 {n}일"(BR233.3). ReportCharts가 한 번 계산해 여섯 카드에 넘긴다.
- 보조 줄 높이: 칩 22px(줄 높이 20 + 테두리 2)로 기존 자리표시 16px보다 6px 커져 카드 136 → 142px(BR235.1).

### 2.4 ChangeWords (신설, web-u8 지연 묶음)

- 낱말 한 토막(기존 보조 글자 모양 — 작은 글씨, 기존 보조 글자 색 토큰) + 선택적으로 DeltaChip과 같은 모양의 정보 아이콘 팝오버(Cloudscape `Popover` + `Button variant="inline-icon"`, 이름 "비용 단서 보기" / "Show the cost note").
- 새 색 참조 없음(BR235.3).

### 2.5 delta-format / DeltaChip — `unit = 'pp'`

- `deltaDisplay`가 `unit = 'pp'`이면 퍼센트 글자를 소수 한 자리 반올림(half-up) 절댓값 + 상태 부호로 만들고 문구 틀 키를 함께 준다: ko "+2.3%p", en "+2.3 pp". 틀은 visual-kit 문구 키(아래 4절).
- `unit` 없음·`pct`·모르는 값은 기존 규칙 그대로(정수 반올림 "+12%") — U22 시험 표는 그대로 통과.
- 상태 낱말(숨김 글자)·기호·색 규칙은 바뀌지 않는다.

## 3. 상호작용·접근성

- 칩의 상태 낱말은 늘 접근 가능한 글자에 있다(DeltaChip — 기호는 장식). 백분율 옆에서는 낱말이 숨김 글자로 남는다.
- 히어로 칩은 기간 라벨이 없다 — 비교 기간은 카드보다 먼저 읽히는 기간 줄("변화는 직전 8주 대비")에 있어 화면 읽기 프로그램도 먼저 듣는다(BR234.6).
- 정보 아이콘은 키보드로 포커스되고 Enter·Space로 열리며 Esc로 닫힌다(Cloudscape Popover 기본 — DeltaChip과 같음). 포커스는 아이콘에 머문다.
- 사람 차례 카드의 화살표 "→"·"×"는 보이는 축약형에만 있고, 읽기 프로그램은 문장으로 읽는다(2.2절).
- axe 위반 등급 무관 0건, 라이트·다크(대시보드·보고 요약 탭 — 칩·팝오버 열림 포함).

## 4. 문구 (ko·en)

| 키 | ko | en |
|---|---|---|
| `u8.hero.periodWithDelta` | 최근 8주 · 변화는 직전 8주 대비 · {mode} · 서버 시간대 {timeZone} | Last 8 weeks · changes vs the prior 8 weeks · {mode} · server time zone {timeZone} |
| `u8.hero.leverage.long` | 사람 {n}h → {d}h · ×{m} | Human {n} h → {d} h · ×{m} |
| `u8.hero.leverage.short` | 사람 {n}h → ×{m} | Human {n} h → ×{m} |
| `u8.hero.leverage.sr` | 사람 {n}시간으로 {d}시간 분량 진행, {m}배 | {n} hours of people moved {d} hours of work, {m} times |
| `u8.trend.period.week` | 전주 | prior week |
| `u8.trend.period.days` | 직전 {n}일 | prior {n} days |
| `u8.trend.noteLabel` | 비용 단서 보기 | Show the cost note |
| `u10.visual.delta.ppValue` | {value}%p | {value} pp |

- `u10.visual.delta.ppValue`는 visual-kit 문구(U22 소유 묶음에 한 쌍 추가 — 칩 표기 확장의 일부). DeltaChip이 pp일 때 부호 붙은 숫자 글자("+2.3")를 이 틀에 넣는다(NFR 설계에서 단위 낱말 대신 틀로 확정).
- 지렛대 축약형의 ×{m}은 소수 한 자리 반올림, {n}·{d}는 기존 히어로 숫자 형식(BR234.2). 축약형 기준은 {n} 또는 {d}가 10,000 이상.
- 기존 키 `u8.trend.prefixWeek`·`prefixDays`·`new`·`same`·`count`·`decisions`는 쓰이지 않게 되면 지운다(시험의 키 검사로 확인 — NFR 단계에서 목록 확정).

## 5. 오류·빈 상태

- 히어로 응답에 `delta`가 없거나 모양이 틀림 → 칩 없음, 기간 줄은 기존 문구, 나머지 그대로(옛 서버·부분 실패에 견딤).
- 보고 응답에 `goodDirection`이 없음 → 칩은 중립색(C47 폴백).
- 사람 차례 시간 0 → 기존 보조 문구(BR234.3), 오류 없음.

## Assumptions & Open Questions

- [assumption] 최악 폭(BR235.1)은 어림값이다 — NFR 단계가 끝-끝 경계 상자 측정(ko·en, 가장 긴 칩·가장 큰 값)으로 확정한다.
