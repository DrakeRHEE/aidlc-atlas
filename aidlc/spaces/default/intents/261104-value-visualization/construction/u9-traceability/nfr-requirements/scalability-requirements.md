# 확장성 요구사항 — U9 요구사항 추적

> 입력: `construction/u9-traceability/functional-design/{rules.md BR92.1·BR92.3, functional-spec.md}`, `inception/requirements-analysis/requirements.md`(NFR1 인텐트 2,000개), `inception/contract-design/contract-summary.md`(C15~C17 열린 질문), `src/server/record-reader/limit.ts`(출처마다 동시 읽기 2), team.md Deployment(로컬 Node 프로세스 하나).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR1.38 | 규모 상한: 인텐트 2,000개(정해진 모양, 인텐트당 traceability.json 최대 200개)까지 NFR1.31~NFR1.35를 지킨다. 그 위는 목표가 없고 막지도 않는다(느려질 뿐 오류 없음). 목록 응답은 인텐트 수에 비례(줄 하나 약 200바이트) | node 규모 시험 |
| NFR1.39 | 동시 요청: 같은 인텐트의 C15 요청이 동시에 와도 기록은 한 번만 읽는다(같은 읽기를 기다림). 목록 첫 요청이 동시에 와도 요약 만들기는 한 번. 추적 읽기의 동시 수는 출처 하나 전체 기준(출처마다 4 — Node 스레드 풀 기본 4, NFR 설계 2절. 지난 스냅샷 읽기 limitFs와는 따로 둔 추적 전용 제한, 출처마다 하나) | 경로 시험(동시 요청 둘 → 읽기 1번, 동시 읽기 수 ≤ 정한 값) |
| NFR1.40 | 캐시 크기: 상세 사슬 최근 20개이면서 coverage 줄 합 50,000줄 이하(NFR1.35, 오래 안 쓴 것부터 버림), 목록 요약은 스냅샷마다 하나. 스냅샷이 바뀌면 모두 버린다 | 캐시 시험 |
