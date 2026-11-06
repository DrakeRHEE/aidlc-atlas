# 엔티티 — U13 비용·보고 차트

> 입력: `inception/units-generation/unit-of-work.md`(U13), `inception/domain-design/components.md`(CostLedger의 DailyCostPoint, ValueMetrics의 PeriodDelta·ActivityHeatmap, CostScreens, ReportsScreens), `inception/contract-design/contract-summary.md`(C20 `CostLedger.daily`, C21~C23, C28), `inception/requirements-analysis/requirements.md`(FR6.1~FR6.5), `inception/refined-mockups/{mockups.md 4·5절, design-system-mapping.md 1·2·5절, interaction-spec.md ActivityHeatmap}`.
>
> U13은 저장하는 데이터가 없다. 아래는 서버가 지금 스냅샷에서 계산하는 값과 화면이 그리는 모양이다. 질문할 것은 없었다 — 요구사항·계약·시안에 값과 모양이 모두 정해져 있다.

```yaml
entities:
  - name: DailyCostPoint
    description: 고른 기간의 날짜 하루의 비용(C21 points[])
    attributes:
      - { name: date, type: date, required: true, unique: true, constraints: "YYYY-MM-DD, 서버 시간대, 기간 안 모든 날짜(조밀)" }
      - { name: usd, type: text, required: true, constraints: "\"12.34\"(달러, 소수 둘), 비용 없는 날 \"0.00\"" }
      - { name: knownCount, type: integer, required: true, min: 0 }
      - { name: unknownCount, type: integer, required: true, min: 0 }
    constraints:
      - 점 수 = 정한 날짜 범위의 날짜 수(최대 366 — 열린 끝은 첫 단계 끝난 날·오늘, 넘으면 to에서 366일만, 응답 clipped true)
      - clipped false면 usd 합 = 같은 범위·기간 /cost/summary 합계

  - name: ShareSlice
    description: 도넛 조각 하나(화면, 지난 /cost/summary byModel·byAgent에서 만듦)
    attributes:
      - { name: name, type: text, required: true, constraints: "모델·에이전트 이름, 9번째부터는 \"기타\"" }
      - { name: cents, type: integer, required: true, min: 0 }
      - { name: percent, type: number, required: true, constraints: "지난 U5 percent 그대로(소수 첫째)" }
      - { name: color, type: text, required: true, constraints: "U10 model-agent 색 1~9 순서, 기타는 neutral" }
    # 기타 조각의 cents = 10번째부터의 센트 합, percent = 그 센트 합 ÷ 아는 금액 합
    constraints:
      - 금액 모르는 줄(cents null)은 조각에 넣지 않는다(표에는 지난 그대로)

  - name: PeriodDelta
    description: 보고 요약 숫자 하나의 직전 기간 대비 증감(C22 deltas[])
    attributes:
      - { name: metric, type: enum, required: true, unique: true, allowed: [completedIntents, inFlightIntents, elapsedHours, waitHours, costUsd, decisionCount] }
      - { name: current, type: "number | text | null", required: true, constraints: "/reports/summary totals와 같은 값. costUsd는 글자, 비용 정보 없음이면 null" }
      - { name: previous, type: "number | text | null", required: true }
      - { name: change, type: "number | null", required: true, constraints: "(current − previous) ÷ previous, previous 0 또는 null이 끼면 null" }
      - { name: isNew, type: boolean, required: true, constraints: "previous = 0이고 current > 0일 때만(비용은 센트로 비교), previousHasData false면 false" }
    constraints:
      - 응답 data에 previousHasData·costHasUnpriced(C22 더하는 필드)

  - name: TrendWeek
    description: 보고 8주 추이의 주 하나(C22 weekly[])
    attributes:
      - { name: weekStart, type: date, required: true }
      - { name: partial, type: boolean, required: true, constraints: "그 주가 기간 끝이나 지금에서 잘림" }
      - { name: metrics, type: "map<TrendMetric, number | text | null>", required: true, constraints: "여섯 키 모두" }

  - name: ActivityHeatmap
    description: 요일 × 시 활동 수(C23)
    attributes:
      - { name: period, type: "{from, to}", required: true }
      - { name: humanOnly, type: boolean, required: true }
      - { name: cells, type: "integer[7][24]", required: true, constraints: "[0=월…6=일][0~23시], 서버 시간대 벽시계" }
      - { name: total, type: integer, required: true, min: 0, constraints: "cells 합" }
    constraints:
      - humanOnly true의 total ≤ 같은 기간 humanOnly false의 total
```

## 요약

| 엔티티 | 어디에 | 뜻 |
|---|---|---|
| DailyCostPoint | 응답(C21) | 날짜별 비용, 조밀, 합 = 기간 합계 |
| ShareSlice | 화면 | 도넛 조각(지난 비중 값, 9색 + 기타) |
| PeriodDelta | 응답(C22) | 직전 같은 길이 기간 대비 증감, 새로 생김 |
| TrendWeek | 응답(C22) | 8주 주별 값(마지막은 partial일 수 있음) |
| ActivityHeatmap | 응답(C23) | 7×24 활동 수, 사람 활동만 거르기 |
