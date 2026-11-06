# 확장성 설계 — U9 요구사항 추적

> 입력: `construction/u9-traceability/nfr-requirements/scalability-requirements.md`(NFR1.38~NFR1.40), `performance-design.md`(1·3·4절), team.md Deployment(로컬 Node 프로세스 하나).

| 항목 | 설계 |
|---|---|
| 규모 (NFR1.38) | 읽기는 파일 수, 사슬 계산은 coverage 줄 수에 비례(performance-design 2절). 인텐트 2,000개가 목표이고 그 위는 막지 않는다 |
| 동시 요청 (NFR1.39) | 읽는 중 Map(snapshotId, intentKey) → 약속으로 같은 인텐트는 한 번만 읽는다. 목록 요약 만들기도 snapshotId당 약속 하나. 추적 전용 제한 도구는 출처마다 하나(동시 4, performance-design 2절) — 목록·상세 요청이 같은 출처에서 함께 돌아도 합이 4를 넘지 않는다. 목록 요약은 쉬는 때 미리 만들고 바뀌지 않은 인텐트는 재사용(performance-design 4·5절) |
| 캐시 크기 (NFR1.40) | 상세 사슬 LRU(20개·coverage 50,000줄), 목록 요약 스냅샷당 하나, 스냅샷 바뀌면 모두 버림 |
| 프로세스 | 하나. 여러 프로세스·외부 캐시는 범위 밖 |
