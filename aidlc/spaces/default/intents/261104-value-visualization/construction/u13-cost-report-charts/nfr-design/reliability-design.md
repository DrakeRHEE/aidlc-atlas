# 신뢰성 설계 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/nfr-requirements/reliability-requirements.md`(NFR6.41~NFR6.43, NFR7.41, NFR8.41), `construction/u13-cost-report-charts/functional-design/{rules.md BR95.4·BR96.1·BR98.1, functional-spec.md 2절}`, 지금 코드 `src/server/u8-reports-analytics/index.ts`(summary: id → await → 비교 → 계산, MAX_ATTEMPTS 5, ReportRetryError).

## 1. 한 스냅샷 읽기 (NFR6.41)

```
trend/activity:
for attempt in 0..4:
  id = store.get().snapshotId
  slot = await decisions.view(); costs = await cost.summary(...) × 10 (trend only); projects = await directory.listProjects()
  # no await below
  # listProjects has no id: compared through store.get() (as U8 summary)
  if store.get().snapshotId != id or slot.snapshotId != id or any cost.view.snapshot.snapshotId != id: continue
  compute; cache; return
throw ReportRetryError -> 409
```

지난 U8 `summary()`와 같은 순서. 열 번의 U5 await는 비교 창을 넓혀 새 스냅샷 직후 409가 조금 더 잦을 수 있다(결과는 안전 — 코드 요약에 측정 기록). daily는 지난 U5 `view()`(id 비교 안에서 묶음).

## 2. 오류 격리 (NFR6.42)

- 화면: CostCharts·ReportCharts는 각자 `React.lazy` + 오류 경계. 지연 import 실패(묶음 못 받음)·요청 실패 모두 그 자리 "불러오지 못함" + [다시 시도](다시 import 또는 다시 요청). 지난 표·요약은 오류 경계 밖이라 그대로.
- 서버: 계산 중 예외는 500(지난 규칙), 캐시에 넣지 않음.

## 3. 값 이상 (NFR6.43, NFR8.41)

- 비용 상태 셋(BR95.4)은 화면 순수 함수 `costChartState(summary, daily)` → `no-record | unpriced-only | zero | ok`로 정하고 시험한다.
- 직전 자료 없음: trend가 previousHasData를 계산(첫 감사 시각 — inputs.ts auditTimes의 최솟값 — 와 직전 끝 비교). 직전 시작이 REPORT_MIN_DATE 앞이면 직전 summary를 부르지 않고 previous null.
- 서머타임·30분 시간대: 시각마다 wallClockCell을 그대로 부르고(캐시 없음) weekStartsOf 규칙 — `America/New_York` 3월·11월, `Asia/Kolkata`·`Asia/Kathmandu` 시험.

## 4. 호환 (NFR7.41)

- `intentsOf`·`auditTimesOf`를 `calc/inputs.ts`로 옮길 때 몸통은 바꾸지 않는다(이름·내보내기·`slot` 구조 타입만). 감사 시각 캐시는 `createU8`이 만든 AuditTimeSlot(WeakMap<Snapshot>)로 주입 — 시험: 같은 snapshotId·다른 내용의 두 스냅샷이 섞이지 않음. 지난 U8 시험이 전부 그대로 통과해야 한다. weekly를 공용 콜백 도우미로 바꿔도 지난 U12 weekly 시험 전부 그대로.
- 지난 비용·보고 화면의 표·testid는 그대로, 차트는 그 위·옆에 더함. 시연 장면 5(`u5-share-model`) 끝-끝 그대로.
