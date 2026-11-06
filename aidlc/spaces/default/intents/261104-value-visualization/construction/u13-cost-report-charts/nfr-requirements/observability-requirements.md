# 관측 요구사항 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/functional-design/{rules.md, functional-spec.md}`, `inception/requirements-analysis/requirements.md`(NFR1, NFR2 로그에 값 없음), 지금 코드 `src/server/u8-reports-analytics/routes.ts`(`run()`: report-built debug, report-slow info, report-invalid-input warn, report-retry-exhausted info), `src/server/u5-cost/index.ts`(cost 줄), team.md Deployment(지표 수집·경보 없음).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.45 | 경로 로그: trend·activity는 지난 U8 `run()`을 그대로 써 report-built(kind trend·activity, ms, intents, cached)·report-slow·report-invalid-input·report-retry-exhausted 줄을 남긴다. daily는 지난 U5 경로 로그 방식. 값·이름 없음 | 경로 시험(로그 대역) |
| NFR6.44 | 성능 회귀는 `npm run verify`의 규모 시험(NFR1.41~NFR1.43)과 끝-끝 시간 시험이 잡는다. `CI=true`면 한도 두 배. 지표 수집·경보 없음 | `npm run verify`, CI |
