# 관측 설계 — U9 요구사항 추적

> 입력: `construction/u9-traceability/nfr-requirements/observability-requirements.md`(NFR2.37, NFR6.36~NFR6.38), 지금 코드 `src/server/u8-reports-analytics/routes.ts`(report-built·report-slow·report-retry-exhausted 줄 방식), `src/server/u5-cost/index.ts`(slowMs 옵션), team.md Deployment(지표 수집·경보 없음).

| 로그 줄 | 언제 | 내용 | 수준 |
|---|---|---|---|
| (http-boundary) | 모든 요청 | 경로 틀, 상태, ms | 지난 그대로 |
| `trace-built` | 인텐트 하나 읽기·사슬 만들기 끝 | 파일 수, 판정 줄 수, 읽기 문제 수, 읽기 ms, 계산 ms | debug |
| `trace-slow` | 위 합이 `slowMs`(기본 1,000ms) 넘음 | 같은 수 | warn |
| `trace-list-built` | 목록 요약 만들기 끝 | 인텐트 수, 걸린 ms | debug |
| `trace-list-slow` | 목록 요약 만들기가 `listSlowMs`(기본 5,000ms — 미리 만들기 판정과 같음, 요청자 결정 A에 맞춤) 넘음 | 같은 수 | warn |
| `trace-invalid-input` | 400 | field 이름만 | warn |
| `trace-retry-exhausted` | 409 | 없음 | info |

- 이름·경로·ID·intentKey는 어느 줄에도 없다. 한도 둘은 TraceIndex 옵션(시험에서 0이면 줄 하나).
- 성능 회귀는 `npm run verify`의 규모·응답·끝-끝 시험이 잡고, `CI=true`면 한도 두 배. 지표 수집·경보는 두지 않는다.
