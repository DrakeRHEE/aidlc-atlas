# 확장성 요구사항 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/functional-design/{rules.md BR95.1·BR96.1·BR97.1, functional-spec.md}`, `inception/requirements-analysis/requirements.md`(NFR1 인텐트 2,000개), `inception/contract-design/contract-summary.md`(C21~C23), team.md Deployment(로컬 Node 프로세스 하나).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR1.46 | 규모 상한: 인텐트 2,000개(지난 U8 규모)까지 NFR1.41~NFR1.43을 지킨다. 그 위는 막지 않는다. daily 점은 최대 366개, 히트맵 168칸, 추이 8주 — 응답 크기는 인텐트 수와 상관없다 | node 규모 시험 |
| NFR1.47 | 캐시: trend·activity는 (snapshotId, from, to, [humanOnly], 오늘) 키로 각각 최근 8개(지난 analytics 캐시와 같은 방식, 새 스냅샷이면 비움). daily는 캐시 없음(한 번 훑기라 빠름) | 캐시 시험 |
