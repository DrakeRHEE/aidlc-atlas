# 기능 명세 — u25-report-chips

> 입력: `inception/units-generation/unit-of-work.md`(U25), `unit-of-work-story-map.md`, `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md`(web-u8·visual-kit), `inception/contract-design/contract-summary.md`(C19 확장·C40 Delta·C43·C44·C47), `inception/refined-mockups/mockups.md`, 이 단위의 `rules.md`(BR231~235)·`frontend-components.md`·`functional-design-questions.md`(Q1~Q7 전부 A).
>
> 이 단위가 구현하는 스토리(`inception/user-stories/stories.md`): **US1.1**(히어로의 지렛대 프레임), **US1.3**(두 위치 중 히어로 쪽 — 요약 탭 쪽은 U24), **US5.3**(보고 6카드·히어로 칩, 비용 카드 겹침 수정), **US10.2**(히어로 금액 센트 생략).

## 1. 범위와 설계 변경

- **보고 "직전 기간 대비" 6카드**(지연 묶음 `report-charts`): 큰 숫자 자리를 현재 값으로, 값 아래 보조 줄 자리에 U22 DeltaChip(기간 라벨 포함). 긴 변화 줄과 "(일부 금액 모름)" 꼬리가 없어져 비용 카드 겹침 버그가 고쳐진다(FR5.4).
- **대시보드 히어로 4카드**(진입 묶음): 큰 숫자 바로 옆에 짧은 DeltaChip(기간 라벨 없음 — 비교 기간 "직전 8주 대비"는 카드 위 기간 줄에 한 번), 사람 차례 카드의 보조 문구를 지렛대 축약형으로, 비용 값은 센트 생략. 비율 카드의 변화는 %p.
- **서버 server-u8**: 히어로 응답(C19)에 지표별 선택 필드 `delta`(BR231), 보고 추이 응답(C22)의 `PeriodDelta`에 선택 필드 `goodDirection`(C47, BR232).
- **공용 계약·visual-kit**: 계약 C40의 `Delta`에 선택 필드 `unit`(`pct`|`pp`, BR235.4) + DeltaChip의 %p 표기, `MetricCard`에 값 옆 자리 선택 prop 하나(BR235.2 — 히어로가 씀).

**설계 변경 1(Q1 A — 요청자 승인)**: 단위 정의와 도메인 설계는 히어로의 지렛대·델타 값을 U23 응답(C40)에서 받는다고 적었지만, 이 단위는 **히어로 응답 하나**로 네 칩과 지렛대 문구를 그린다.

- 근거: 네 칩이 같은 스냅샷·같은 기간 규칙을 쓰고 대시보드 요청 수가 늘지 않는다. web-u8은 U24의 u10 캐시를 가져올 수 없어(ESLint 경계) C40을 쓰면 같은 응답을 한 번 더 요청해야 한다. 지렛대 문구의 N·M은 히어로 응답의 사람 차례 분자·분모(시간, 반올림 없음)이고, 이는 U23이 쓰는 값과 같은 함수·같은 창·같은 시간 상수에서 나온다(U23 BR211.2) — 배수 M ÷ N은 U23의 `multiplier`와 같은 값이다.
- 영향: web-u8 → ValueMetricsEngine(U23) 간선은 쓰이지 않는다. U23의 `leverage.delta`는 C40에 그대로 남고 시험도 그대로이며, 히어로만 쓰지 않는다. 계약으로는 C19(히어로, 소유 server-u8)에 선택 필드 하나, C40 `Delta`에 선택 필드 하나가 더해진 것이고, NFR7이 "히어로/요약(지렛대·델타 필드)" 확장을 허용 목록에 이미 적어 두었다.

**설계 변경 2(Q5 A — 요청자 승인)**: 히어로 칩의 비교 창은 U23 BR216.2의 "꽉 찬 직전 8주"가 아니라 **"8주 앞 같은 시점까지의 8주"**다(BR231.1). 이번 주가 덜 지난 현재 창과 꽉 찬 직전 8주를 비교하면 비용 같은 합계 지표가 주초마다 약 11% 줄어든 것처럼 보이기 때문이다. U23의 지렛대 델타는 히어로가 쓰지 않으므로 한 화면에서 두 정의가 마주치지 않는다.

**설계 변경 3(Q7 A — 요청자 승인)**: 목업 1절의 "보조 영역 2줄(문구 + 칩)"과 Q2 A의 "모든 카드에서 큰 숫자 옆 같은 줄"은 실측으로 그대로 지킬 수 없다 — 히어로 카드 132px에 칩 줄 22px를 더하면 약 156px(상한 144px 초과), 보고 카드는 900px에서 폭 230px라 값 옆에 칩이 들어가지 않고 줄이 바뀌면 약 +48px. 그래서 히어로는 값 옆 같은 줄(칩을 짧게 — 기간은 기간 줄로), 보고는 값 아래 보조 줄 자리(136 → 142px)다(BR235.1).

**FD가 닫는 열린 항목**: AC1.3.1의 방식 → "사람 차례 카드의 보조 문구 다듬기"(BR234.2), AC5.1.3의 분모 불성립 → "— 신규"(BR231.2·BR233.2, 목업 Q8 A), AC5.2.2의 좋은 방향 위치 → 서버 지표 정의(BR231.4·BR232.1), 계약 C40 열린 항목 "히어로 델타의 비교 기간" → 히어로는 BR231.1(U23 지렛대 델타는 U23 BR216.2 그대로), 목업 0.1절 히어로 칩 기간 자리표시 → 기간 줄의 "직전 8주 대비"(BR234.6).

## 2. 흐름

### 2.1 히어로 조회와 그리기

1. 대시보드가 열리면 HeroSlot이 기존대로 `/metrics/hero`를 한 번 부른다(데이터 버전이 바뀔 때·[다시 시도] 때만 다시 — 기존 BR89.4 그대로).
2. 서버는 기존 8주 값을 계산하고, 같은 함수로 "지금 − 56일" 시각의 8주 창 값을 계산해 지표마다 `delta`를 붙인다(BR231.1~231.3). 비율 지표는 %p(`unit: 'pp'`), 비용은 상대 %(BR231.2). 좋은 방향은 서버 표에서(BR231.4). 비교 창의 비용 응답도 같은 스냅샷 검사를 거친다(BR231.6).
3. 화면은 지표마다 카드 props를 만든다(`hero-format.ts`): 값 텍스트(비용은 센트 생략 — BR234.5), 보조 문구(사람 차례는 지렛대 축약형 또는 기존 문구 — BR234.2·234.3), 칩 props(delta가 C43 모양일 때만, 기간 라벨 없음 — BR234.1).
4. 칩을 보이는 카드가 하나라도 있으면 기간 줄에 "변화는 직전 8주 대비"를 넣는다(BR234.6).
5. 카드는 라벨, 큰 숫자 + 칩(한 줄), 보조 문구 한 줄, 스파크라인, 뜻 문구 순으로 그린다(높이 변화 0 — 실측 132px 유지, 상한 144px).
6. 다시 불러오는 동안(refreshing)은 직전 답의 칩을 그대로 두고, 다시 불러오기가 실패하면 기존대로 오류 상태로 바뀌며 칩도 사라진다.

### 2.2 보고 요약 탭의 추이 카드

1. 보고 요약 탭이 열리면 지연 묶음이 기존대로 `/reports/trend`를 한 번 부른다.
2. 서버는 기존 `deltas[]`에 지표별 `goodDirection`을 더한다(BR232.1).
3. 화면은 지표마다 (a) 현재 값 텍스트(요약 카드 형식 — BR233.1), (b) 변화 표시(결정표 BR233.2 — 칩 또는 낱말), (c) 칩 기간 라벨(BR233.3), (d) 비용 단서 팝오버(BR233.4)를 만든다.
4. 카드는 라벨, 현재 값, 보조 줄 자리의 칩(또는 낱말) + 단서 아이콘 한 줄, 스파크라인, 부분 주 안내 순으로 그린다(136 → 142px).
5. 추이 요청 실패는 기존과 같다 — 여섯 카드 값 자리 "—", [다시 시도].

## 3. 상태

### 3.1 히어로 카드의 칩

| 카드 상태(기존 7종) | 칩 | 사람 차례 보조 문구 |
|---|---|---|
| loading | 없음 | 없음(기존) |
| error | 없음 | 없음(기존) |
| empty(값 없음) | 없음 | 기존 이유 문구 |
| no-cost | 없음 | (비용 카드 — 해당 없음) |
| default · partial-gap · zero-cost | delta가 있으면 있음 | 지렛대 축약형(말할 수 없으면 기존 문구) |

| delta | 칩 표기(DeltaChip, 기간 라벨 없음) | 색 |
|---|---|---|
| 비율 카드 up / down (`unit: 'pp'`) | `▲ +2.3%p` / `▼ -1.0%p` | goodDirection과 같으면 긍정색, 다르면 주의색 |
| 비용 카드 up / down | `▲ +12%` / `▼ -3%` | 같은 규칙(비용은 감소가 좋음) |
| none | `— 변화 없음` | 중립색 |
| new | `— 신규` | 중립색 |

### 3.2 보고 카드의 변화 표시 (BR233.2 결정표 — 보조 줄 자리)

| 입력 | 표시 | 단서 팝오버(비용·unpriced일 때) |
|---|---|---|
| 요청 실패·대기, current = null | 낱말 "—" | 없음 |
| previousHasData = false | 낱말 "직전 자료 없음" | 있음 |
| previous = null | 낱말 "—" | 없음 |
| isNew | 칩 new "— 신규 (전주)" | 있음 |
| current = previous (0 → 0 포함) | 칩 none "— 변화 없음 (전주)" | 있음 |
| change > 0 / < 0 | 칩 up/down "▲ +20% (전주)" | 있음 |

기존 화면의 낱말과의 대응: "새로 생김" → 칩 "신규"(DeltaChip의 낱말 — 같은 뜻), "변화 없음" → 칩 "변화 없음", "직전 자료 없음"·"—"은 그대로. 차이 금액·개수는 빠진다(Q4 A).

## 4. 데이터 모양 (파생 보기)

```mermaid
erDiagram
    HeroMetricsData ||--|{ HeroMetric : metrics
    HeroMetric ||--o| Delta : "delta (optional, U25)"
    ReportTrend ||--|{ PeriodDelta : deltas
    PeriodDelta }o--o| GoodDirection : "goodDirection (optional, C47)"
    Delta }o--o| GoodDirection : goodDirection
    HeroMetric {
        string kind
        string value
        number numerator
        number denominator
    }
    Delta {
        string state
        number pct
        string unit
    }
    PeriodDelta {
        string metric
        string current
        string previous
        number change
        boolean isNew
    }
    GoodDirection {
        string value
    }
```

<!-- Text fallback: HeroMetricsData는 HeroMetric 여러 개를 갖고, 각 HeroMetric은 선택 필드 Delta(state, pct, unit, goodDirection)를 하나 가질 수 있다(이 단위가 더함). ReportTrend는 PeriodDelta 여러 개를 갖고, 각 PeriodDelta는 선택 필드 goodDirection(up 또는 down)을 가질 수 있다(C47). Delta 모양은 U23 계약 파일 value-insights.ts의 Delta에 선택 필드 unit(pct 또는 pp, 없으면 pct)이 더해진 것이다. -->

- `HeroMetric.delta?`의 모양은 계약 C40의 `Delta`(`src/shared/contracts/value-insights.ts`) — 새 타입을 만들지 않는다. `value-metrics.ts`는 그 타입만 가져온다(두 계약 파일 다 다른 계약 파일을 가져오지 않아 순환 없음).
- `Delta.unit?: 'pct' | 'pp'`(BR235.4) — 없으면 상대 백분율. U23 응답·보고 어댑터는 이 필드를 싣지 않는다(기존 그대로).
- `PeriodDelta.goodDirection?: 'up' | 'down'`(C47) — `charts.ts`에 선택 필드로.
- 필수 필드 목록(`HERO_REQUIRED_FIELDS`, `CHART_REQUIRED_FIELDS`, U23의 value-insights 목록)은 불변(BR231.5·BR232.2).

## 5. 규칙 요약 (파생 보기 — 원천은 rules.md)

| 묶음 | 규칙 | 요지 |
|---|---|---|
| 히어로 델타(서버) | BR231.1~231.6 | 비교 창 = 8주 앞 같은 시점까지의 8주, 비율 %p·비용 상대 %, 값 없으면 생략, 좋은 방향 표, 선택 필드만, 일관성·캐시 |
| 보고 좋은 방향(서버) | BR232.1~232.2 | 완료↑·사람 대기↓·비용↓, 나머지 중립, 선택 필드만 |
| 보고 6카드 | BR233.1~233.5 | 현재 값 + 칩/낱말 결정표, "전주"/"직전 n일", 비용 단서 팝오버, 차이 금액 제거 |
| 히어로 4카드 | BR234.1~234.6 | 값 옆 짧은 칩, 기간 줄의 "직전 8주 대비", 지렛대 축약형과 대체 문구, 사람 차례 % 불변, 히어로 비용 센트 생략 |
| 배치·규격 | BR235.1~235.4 | 줄바꿈 없는 자리와 최악 폭 계산, 카드 틀엔 값 옆 자리만, 새 색 참조 없음, Delta 단위·%p 표기 |

## 6. 기존 시험과의 관계 (NFR7)

- U12 히어로 시험: 사람 차례 보조 문구("사람을 기다린 시간 … / 전체 …")·비용 값("$80.61")·기간 줄을 확인하던 단언은 새 표기(지렛대 축약형·"$80"·"변화는 직전 8주 대비"가 들어간 기간 줄)를 확인하는 단언으로 바꾸고, 대체 문구 경로(BR234.3)와 칩 없는 응답의 기간 줄은 기존 문구 그대로 확인한다. 단언 수 유지, 이유는 코드 요약에.
- U13 보고 추이 시험: 변화 줄 텍스트("전주 대비 ▲ 2개 (+20%)" 등)를 확인하던 단언은 현재 값·칩 상태·백분율·기간 라벨·단서 팝오버 확인으로 옮긴다. 각 상태(새로 생김·변화 없음·직전 자료 없음·—·일부 금액 모름)의 확인은 결정표 행마다 그대로 남는다.
- U22 DeltaChip 시험: 기존 입력→표기 표(unit 없음)는 그대로 통과해야 하고, `unit: 'pp'` 행을 더한다.
- U18 카드 규격 시험(라벨·보조 줄 모양 하나, 값 글꼴 28/24/20, 13자 이하 안 잘림, 높이 96~144)은 그대로 통과해야 한다 — 히어로 칩은 `.atlas-number` 밖에 있어 값 텍스트·잘림 측정에 들어가지 않고, 보고 칩은 보조 줄 자리에 들어가 보조 줄 모양 하나(a 기준)를 지키는지 NFR 단계가 확인한다.

## Assumptions & Open Questions

- [assumption] 보고 칩이 들어간 보조 줄은 칩 자신의 글꼴(12px, 줄 높이 20px)을 써서 다른 카드의 보조 줄(작은 글씨)과 모양이 다르다 — U18 시험 (a)의 "보조 줄 모양 하나" 판정이 칩 줄을 보조 줄로 읽는지 NFR 단계가 확인하고, 걸리면 시험이 칩 줄을 어떻게 다루는지를 그 단계에서 정해 기록한다(기준을 낮추지 않음).
