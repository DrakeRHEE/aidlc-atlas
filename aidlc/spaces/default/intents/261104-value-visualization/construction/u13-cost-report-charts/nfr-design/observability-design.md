# 관측 설계 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/nfr-requirements/observability-requirements.md`(NFR2.45, NFR6.44), 지금 코드 `src/server/u8-reports-analytics/routes.ts`(`run()`: report-built debug·SLOW_REPORT_MS면 report-slow info·report-invalid-input warn·report-retry-exhausted info), `src/server/u5-cost/routes.ts`, team.md Deployment(지표 수집·경보 없음).

| 로그 줄 | 언제 | 내용 | 수준 |
|---|---|---|---|
| (http-boundary) | 모든 요청 | 경로 틀, 상태, ms | 지난 그대로 |
| `report-built` | trend·activity 응답 | kind(trend·activity), ms, intents, cached | debug |
| `report-slow` | 지난 SLOW_REPORT_MS 넘음 | 같은 수 | info(지난 그대로) |
| `report-invalid-input` | 400 | field 이름만 | warn |
| `report-retry-exhausted` | 409 | kind | info |
| (http 경계 줄만) | daily | 경로 틀, 상태, ms | 지난 그대로 |

- 값·이름은 어느 줄에도 없다. 지표 수집·경보는 두지 않는다. 성능 회귀는 `npm run verify`의 규모·끝-끝 시험이 잡고 `CI=true`면 두 배.
