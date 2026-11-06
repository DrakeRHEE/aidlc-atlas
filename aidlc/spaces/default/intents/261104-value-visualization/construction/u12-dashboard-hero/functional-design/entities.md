# 엔티티 — U12 대시보드 핵심 지표 영역

> 입력: `inception/units-generation/unit-of-work.md`(U12), `inception/domain-design/components.md`(ValueMetrics의 HeroMetric, DecisionIndex, CostLedger, DashboardScreens), `inception/contract-design/contract-summary.md`(C19 응답 모양, C20 U4·U5 문, C24 주 경계, C26 숫자 자리, C28 ValueMetrics 모듈), `inception/requirements-analysis/requirements.md`(FR2), 이 단계의 `functional-design-questions.md`(Q1 A: 미확인이 아닌 사람 결정을 연결됨으로 셈, Q2 A: 기록이 없으면 안내 카드만).
>
> 용어: 이 문서의 "핵심 지표 영역"은 대시보드 맨 위 큰 숫자 넷의 영역이다(화면 제목 "핵심 지표"). 코드·계약 이름은 `dashboard.hero`, `/metrics/hero`, `HeroMetric` 그대로다.
>
> U12는 새로 저장하는 데이터가 없다. 아래는 서버가 스냅샷에서 계산해 메모리에 두는 값과, 화면이 이 브라우저에 남기는 닫음 표시 하나다.

```yaml
entities:
  - name: MetricWeek
    description: 핵심 지표의 주 하나(서버 시간대, 월요일 0시 시작). 8개가 한 묶음
    attributes:
      - { name: weekStart, type: date, required: true, unique: true, constraints: "YYYY-MM-DD, 그 주 월요일(C24 weekStartsOf)" }
      - { name: startMs, type: instant, required: true, constraints: "그 월요일 첫 순간(UTC ms)" }
      - { name: endMs, type: instant, required: true, constraints: "다음 주 startMs. 마지막 주는 요청 시각 now" }
      - { name: partial, type: boolean, required: true, constraints: "weekStartsOf가 준 값 그대로. 보통 마지막 주만 true, 월요일 0시 정각에는 모두 false" }
    constraints:
      - 8개, 오래된 주가 먼저, 이웃 주의 endMs = 다음 주 startMs(빈틈·겹침 없음)

  - name: HeroScope
    description: 계산 범위 — 지금 데이터 모드의 모든 인텐트와 그 단계 실행·의사결정 사건(C28 scope())
    attributes:
      - { name: intentKeys, type: list<text>, required: true }
      - { name: runs, type: list<StageRun>, required: true, constraints: "C5 모양 그대로(U4 scopeRuns)" }
      - { name: events, type: list<DecisionEvent>, required: true, constraints: "C5 모양 그대로(U4 scopeEvents)" }
    relationships:
      - { to: MetricWeek, cardinality: "1 → 8", direction: HeroScope → MetricWeek }

  - name: WeeklyCost
    description: 한 주의 비용 합(U5 CostLedger.weekly, C20)
    attributes:
      - { name: weekStart, type: date, required: true }
      - { name: usdCents, type: integer, required: true, min: 0, constraints: "그 주에 끝난 단계의 아는 금액 합(센트)" }
      - { name: knownCount, type: integer, required: true, min: 0 }
      - { name: unknownCount, type: integer, required: true, min: 0, constraints: "금액을 모르는 단계 수(합에 넣지 않음)" }
    constraints:
      - "U5 weekly(weekStarts, lastDay)의 답 = { snapshotId, hasCostEver, weeks: WeeklyCost[] }(C20). hasCostEver는 스냅샷에 비용 기록이 한 번이라도 있는지"
      - 주 하나의 usdCents = 그 주 날짜 범위(마지막 주는 lastDay까지)를 기간으로 한 U5 summary 합계

  - name: HeroMetric
    description: 지표 하나의 8주 값과 주별 점(C19 metrics[])
    attributes:
      - { name: kind, type: enum, required: true, unique: true, allowed: [human-share, cost, trace-rate, automation-rate] }
      - { name: value, type: "number | text | null", required: true, constraints: "비율 셋은 0~1, 비용은 \"12.34\"(달러, 소수 둘). 분모 0 또는 비용 정보 없음이면 null" }
      - { name: numerator, type: "number | null", required: true, constraints: "human-share: 사람 대기 시간(h), trace-rate: 연결된 사람 결정 수, automation-rate: 자동 승인 수, cost: null" }
      - { name: denominator, type: "number | null", required: true, constraints: "human-share: 전체 경과(h), trace-rate: 사람 결정 수, automation-rate: 승인 수, cost: null" }
      - { name: points, type: "list<number | text | null>", required: true, constraints: "8개, MetricWeek 순서. 그 주 분모 0이면 null" }
      - { name: emptyReason, type: enum, required: true, allowed: [no-runs, no-human-decisions, no-approvals, no-cost-ever, null] }
      - { name: isEstimate, type: boolean, required: false, constraints: "cost만 true" }
    constraints:
      - value가 null인 것은 비율 지표면 8주 분모 합이 0일 때, cost면 hasCostEver가 false일 때뿐이고 그때 emptyReason이 null이 아니다
      - 비율 지표 value = Σ numerator ÷ Σ denominator(주별 비율의 평균이 아님)
      - cost value = points 여덟의 합(센트로 더한 뒤 달러 글자로)

  - name: HeroMetrics
    description: C19 응답 data와 같은 모양 — 주 여덟과 지표 넷
    attributes:
      - { name: weeks, type: list<MetricWeek>, required: true, constraints: "weekStart·partial만 응답에 실음" }
      - { name: metrics, type: list<HeroMetric>, required: true, constraints: "4개, 순서 human-share, cost, trace-rate, automation-rate" }
      - { name: timeZone, type: text, required: true, constraints: "meta.timeZone(서버 시간대)" }

  - name: HeroCacheEntry
    description: 같은 스냅샷·같은 매핑·같은 주 안에서 다시 쓰는 계산 결과(서버 메모리, 하나만)
    attributes:
      - { name: snapshotId, type: text, required: true }
      - { name: mappingVersion, type: integer, required: true }
      - { name: currentWeekStart, type: date, required: true }
      - { name: pastWeeks, type: object, required: true, constraints: "다 지난 앞 일곱 주의 주별 경과·대기, 결정 수, 비용(now와 상관없는 부분)" }
    constraints:
      - 키 셋 중 하나라도 다르면 버리고 새로 계산한다
      - 마지막 주(이번 주)는 캐시에 넣지 않고 요청마다 now까지 계산한다

  - name: OnboardingState
    description: 대시보드 안내 카드를 보일지와 버튼(화면에서 계산)
    attributes:
      - { name: dataMode, type: enum, required: true, allowed: [demo, real] }
      - { name: sourceCount, type: "integer | null", required: true, constraints: "실제 모드 등록 출처 수(U2 상태). 아직 모르면 null" }
      - { name: intentCount, type: integer, required: true, min: 0, constraints: "지금 모드 인텐트 수(/dashboard DashboardCounts.intentCount)" }
      - { name: dismissed, type: boolean, required: true, constraints: "localStorage atlas.onboarding.dismissed = \"1\"" }
```

## 요약

| 엔티티 | 어디에 | 뜻 |
|---|---|---|
| MetricWeek | 서버 메모리 | 서버 시간대 월요일 시작 주 8개, 마지막은 오늘까지 |
| HeroScope | 서버 메모리 | 지금 모드 모든 인텐트의 단계 실행·사건(U4 문) |
| WeeklyCost | 서버 메모리 | 주별 아는 비용 합(U5 문) |
| HeroMetric / HeroMetrics | 응답(C19) | 지표 넷의 8주 값·주별 점·빈 이유 |
| HeroCacheEntry | 서버 메모리 | (스냅샷, 매핑 버전, 이번 주) 키의 앞 일곱 주 계산 결과 |
| OnboardingState | 화면 | 안내 카드 표시 조건, 닫음은 이 브라우저 localStorage |
