# 화면 부품 — U13 비용·보고 차트

> 입력: `functional-spec.md`, `rules.md`(BR95.2~BR95.4, BR96.3, BR97.2, BR98.1), `inception/refined-mockups/{mockups.md 4·5절, interaction-spec.md ActivityHeatmap, design-system-mapping.md 1·2·5절, accessibility-checklist.md}`, `inception/contract-design/contract-summary.md`(C21~C23, C25), 지금 코드 `src/web/u5-cost/{CostPage.tsx, ShareBars.tsx, api.ts}`, `src/web/u8-reports-analytics/{ReportsPage.tsx, SummaryTab.tsx, api.ts}`, `src/web/app-shell/visual/`(Sparkline, colors).

## 1. 부품 계층

```
CostPage (U5, 바뀜)
├─ (지난 기간·범위 고르기)
├─ CostCharts (lazy, 새) ─ CostShareDonut × 2 (PieChart donut) + DailyCostLine (LineChart + 표로 보기)
└─ (지난 합계 표·순위·ShareBars u5-share-model·에이전트 표 그대로)

ReportsPage > SummaryTab (U8, 바뀜)
├─ (지난 요약 표 그대로)
├─ TrendLine × 6 (새, 숫자마다 증감 한 줄 + Sparkline)
└─ ActivityHeatmap (lazy, 새) ─ Toggle 사람 활동만 + grid 7×24 + 표로 보기
```

## 2. props와 상태

| 부품 | props | 상태 |
|---|---|---|
| CostCharts | `{ summary, scope, period }` | daily 요청 |
| CostShareDonut | `{ rows: ShareCents[], totalCents, titleKey }` | 없음 |
| DailyCostLine | `{ points, hasCostEver }` | 표 펼침 |
| TrendLine | `{ delta, weekly, metric, labelPrefix }` | 없음 |
| ActivityHeatmap | `{ period }` | humanOnly, 요청, 포커스 칸, 표 펼침 |

순수 함수(시험 대상): `donutSlices(rows, totalCents)`(9 + 기타, 모르는 금액 제외 수), `deltaText(delta, metric, prefix, lang)`, `deltaPrefix(period, previousPeriod)`, `heatIntensity(count, max)`(0~0.4), `heatCellLabel(day, hour, count, lang)`, `nextHeatCell(pos, key)`.

## 3. 상호작용

| 동작 | 결과 | 포커스 |
|---|---|---|
| 기간·범위 바꿈(비용) | summary·daily 다시 | 그대로 |
| 선 [표로 보기] | 날짜 표 펼침 | 표 제목 |
| [사람 활동만] | humanOnly 바꿔 다시 부름 | 토글 |
| 히트맵 Tab | 처음 월 0시, 다시 들어오면 마지막 칸 | 그 칸 |
| ←→ ↑↓ Home End | 칸 이동 | 옮긴 칸 |
| 히트맵 [표로 보기] | 요일 × 시 표 | 표 제목 |

## 4. 검증·오류

- 차트·히트맵·증감은 각자 요청 상태. 실패는 그 자리만, 앱 알림 없음.
- 응답의 모르는 metric은 그리지 않고, 값 null은 "—".
- 기록 글자(모델·에이전트 이름)는 차트 범례·툴팁에 글자로만(Cloudscape 차트가 글자로 그림).

## 5. API 연결

| 부품 | 요청 | 계약 |
|---|---|---|
| CostCharts | `GET /api/v1/cost/daily?level=&key=&from=&to=`(U5 화면 api.ts에 더함) | C21 |
| SummaryTab | `GET /api/v1/reports/trend?from=&to=`(U8 화면 api.ts) | C22 |
| ActivityHeatmap | `GET /api/v1/reports/activity?from=&to=&humanOnly=` | C23 |

## 6. 이 단위가 바꾸는 다른 단위·공통 파일

| 파일 | 바뀜 |
|---|---|
| `src/server/u5-cost/{index.ts, ledger/daily.ts(새), routes.ts}` | daily, `/cost/daily` |
| `src/server/u8-reports-analytics/{value-metrics/{trend.ts(새), activity.ts(새), index.ts}, routes.ts}` | trend, activity, scope().auditTimes |
| `src/shared/contracts/` | C21~C23 응답 타입·REQUIRED_FIELDS |
| `src/web/u5-cost/{CostPage.tsx, charts/(새), api.ts, messages.ts}` | 차트 줄 |
| `src/web/u8-reports-analytics/{SummaryTab.tsx, TrendLine.tsx(새), heatmap/(새), trend-format.ts(새), api.ts, messages.ts}` | 증감·히트맵 |
| `eslint.config.js`, `vitest.config.ts` | 새 순수 파일 경로 기준, 시계 금지 |

## 7. 바뀌는 기존 시험 (기대값만, 확인 수 유지)

| 시험 | 바뀜 | 이유 |
|---|---|---|
| U5 비용 화면 시험 중 화면 구조(첫 영역 순서 등)를 보는 것 | 차트 줄이 위에 더해짐 — 값만 | FR6.1·6.2 |
| U8 보고 요약 시험 중 요청 수·구조를 보는 것 | /reports/trend 요청 하나 더, 증감 줄 — 값만 | FR6.3 |
| 시연 장면 5(`u5-share-model`) | 바뀌지 않아야 함 | BR98.1 |

정확한 목록은 코드 생성 계획에서 grep으로 확정한다.
