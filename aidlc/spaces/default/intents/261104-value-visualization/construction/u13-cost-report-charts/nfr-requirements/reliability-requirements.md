# 신뢰성 요구사항 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/functional-design/{rules.md BR95.4·BR96.1·BR98.1, functional-spec.md 2절}`, `inception/requirements-analysis/requirements.md`(NFR6, NFR7), `inception/contract-design/contract-summary.md`(오류·재시도 표), 지금 코드 `src/server/u8-reports-analytics/index.ts`(한 스냅샷 읽기 5번·409).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR6.41 | 한 스냅샷 읽기: trend·activity는 U4·U5·U3 답의 snapshotId가 같을 때만 계산하고, 다르면 다시(5번 넘으면 409). 두 스냅샷 값을 섞지 않는다. daily는 지난 U5 view() 순서 | 경로 시험(대역 snapshotId 다르게) |
| NFR6.42 | 화면 오류 격리: 도넛·선·증감 줄·히트맵 각자 실패는 그 자리만 "불러오지 못함" + [다시 시도]. 지연 묶음을 불러오지 못해도 그 자리만. 지난 표·요약은 그대로 | 화면 시험(대역 실패, 지연 import 실패) |
| NFR6.43 | 값 이상: 비용 정보 없음·금액 모름뿐·진짜 0을 구분해 보인다(BR95.4). 직전 자료 없음·REPORT_MIN_DATE 앞은 400이 아니라 "직전 자료 없음"(BR96.1) | 계산·화면 시험 |
| NFR7.41 | 호환: 지난 /cost/summary·/reports/summary·/analytics/* 응답 값과 지난 비용·보고 화면의 표 값·testid를 바꾸지 않는다. `intentsOf`·`auditTimesOf`를 calc/inputs로 옮겨도 ReportsAnalytics 결과는 같다(지난 U8 시험 전부 통과). 시연 장면 5(`u5-share-model`) 그대로 | 지난 시험 전체, 끝-끝 시연 |
| NFR8.41 | 시간대: 날짜·주·칸은 서버 시간대(`CostLedger.timeZone`와 같은 값), 서머타임 주·시각 처리(히트맵 같은 칸 합침·없는 시각)는 시험으로 확인 | 계산 시험(America/New_York) |
