# 기능 명세 — U13 비용·보고 차트

> 입력: `inception/units-generation/{unit-of-work.md(U13), unit-of-work-story-map.md(US6.1~US6.4)}`, `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`(FR6), `inception/domain-design/components.md`(CostLedger, CostScreens, ValueMetrics, ReportsScreens), `inception/contract-design/contract-summary.md`(C20~C23, C28), `inception/refined-mockups/`(mockups.md 4·5절, interaction-spec.md, design-system-mapping.md), `entities.md`, `rules.md`(BR95.1~BR98.1).
>
> 이 단위가 구현하는 스토리: `inception/user-stories/stories.md`의 US6.1(비중 도넛), US6.2(날짜별 비용 추이), US6.3(보고 증감과 주간 추이), US6.4(활동 히트맵).

## 1. 흐름

### 1.1 비용 화면

1. 지난 비용 화면(기간·범위 고르기, `/cost/summary`)은 그대로.
2. 화면 위쪽에 차트 줄: 모델·에이전트 도넛 둘(summary 응답의 byModel·byAgent로, 새 요청 없음)과 날짜별 비용 선(`/cost/daily` 한 번). 셋은 지연 묶음에서 그린다(BR98.1).
3. 그 아래 지난 합계 표·순위·비중 표 그대로.
4. 기간·범위를 바꾸면 summary와 daily를 다시 부른다.

### 1.2 보고 요약

1. 지난 보고 요약(`/reports/summary`)은 그대로.
2. `/reports/trend` 한 번 — 숫자마다 증감 한 줄과 8주 스파크라인(BR96.3).
3. 그 아래 활동 히트맵(지연 묶음): `/reports/activity?humanOnly=false`, 토글을 켜면 `humanOnly=true`로 다시.

## 2. 상태 전이

| 자리 | 상태 | 다음 |
|---|---|---|
| 도넛·선·히트맵 | loading(지연 묶음 또는 요청) → ready / empty(빈 상태 문구) / error(그 자리만 불러오지 못함 + 다시 시도) | 기간·범위·토글 바뀜 → loading |
| 증감 줄 | loading → ready / error(그 줄만 "—") | 기간 바뀜 → loading |
| 히트맵 포커스 | 처음 월 0시 → 방향키 이동 → 나가면 마지막 칸 기억 | — |

## 3. 엔티티 관계

`entities.md`의 YAML이 원본이다.

```mermaid
erDiagram
  CostSummary ||--o{ ShareSlice : "byModel / byAgent"
  CostDaily ||--|{ DailyCostPoint : points
  ReportTrend ||--|{ PeriodDelta : deltas
  ReportTrend ||--|{ TrendWeek : "8 weeks"
  ActivityHeatmap ||--|| ReportPeriod : period
```

글로 보기: 비용 요약에서 도넛 조각이, 날짜별 비용 응답에서 선 점이 나온다. 보고 추이 응답은 증감 여섯과 주 여덟을, 히트맵 응답은 7×24 칸을 갖는다.

## 4. 규칙 요약

`rules.md`의 YAML이 원본이다. BR95.1 날짜별 비용, BR95.2 도넛, BR95.3 선, BR95.4 빈 상태, BR96.1 증감, BR96.2 8주 추이, BR96.3 증감 글자, BR97.1 활동 세기, BR97.2 히트맵, BR98.1 지연 불러오기·지난 표 유지.

## 5. 다른 단위와 닿는 곳

| 어디 | 무엇 | 계약 |
|---|---|---|
| U5 서버 `index.ts`·`ledger/` | `CostLedger.daily(level, key, from, to)`(U12 weekly와 같은 포함 규칙을 날짜 단위로), 경로 `GET /cost/daily` | C20, C21 |
| U8 서버 `value-metrics/` | `trend(period)`, `activity(period, humanOnly)`, scope()에 auditTimes 더함(U8의 지난 auditTimesOf 값 — U4에 scopeAuditTimes를 새로 두지 않음, 아래 가정), 경로 둘 | C22, C23, C28 |
| U5 화면 | 비용 화면에 도넛·선(지연 묶음) | C21 |
| U8 화면 | 보고 요약에 증감·스파크라인, 히트맵(지연 묶음) | C22, C23 |
| U10 VisualKit | Sparkline, 모델·에이전트 색, series.value, neutral | C25 |

## 6. 인수 기준 대응

| AC | 규칙 |
|---|---|
| AC6.1.1 | BR95.2, BR98.1 |
| AC6.1.2 | BR95.4 |
| AC6.2.1 | BR95.1, BR95.3 |
| AC6.3.1 | BR96.2, BR96.3("%p" 절은 여섯 지표에 비율이 없어 해당 없음 — U12 몫) |
| AC6.3.2 | BR96.1, BR96.3 |
| AC6.3.3 | BR96.1, BR96.3 |
| AC6.4.1 | BR97.1, BR97.2 |
| AC6.4.2 | BR97.1 |
| AC6.4.3 | BR97.2 |

## Assumptions & Open Questions

- [assumption] 계약 C20은 U13이 U4 `index.ts`에 `scopeAuditTimes`를 더한다고 적었지만, U8은 이미 스냅샷에서 감사 항목 시각을 모으는 `auditTimesOf`와 calc 입력을 만드는 `intentsOf`를 갖고 있다(지금 ReportsAnalytics 비공개). 둘을 U8 안 새 모듈 `calc/inputs.ts`로 옮겨 ReportsAnalytics와 ValueMetrics가 함께 쓴다 — 보고 증감의 current가 /reports/summary totals와 같은 이유다(U4 변경 없음, 계약 요약 C20·C28에 적음, 리뷰 R-03).
- [assumption] 리뷰(NOT-READY, Critical 1·Major 4·Minor 4) 반영: 열린 기간의 날짜별 비용(BR95.1), 증감 자료 경로·한 스냅샷 읽기·캐시(BR96.1), 기록 없음·금액 모름뿐·진짜 0(BR95.4), 진입 묶음 어림·대안·dynamicImports 검사(BR98.1), 직전 자료 없음·REPORT_MIN_DATE(BR96.1), partial 뜻(BR96.2), 글자 대안·aria-live(BR95.2·95.3·96.3·97.2), 기타 비중 센트 계산(BR95.2).
- [assumption] 도넛은 지난 summary 응답의 비중을 그대로 그리므로 새 서버 요청이 없다. 비중 퍼센트는 지난 U5 값(금액 아는 줄 합 기준) 그대로다.
- [assumption] 증감의 "전주 대비" 앞말은 기간이 월~일 7일이고 직전 기간도 그런 경우에만 쓴다. 지난 보고 기본 기간(지난주)이 이 경우다.
