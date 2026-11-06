# 관측 설계 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/nfr-requirements/observability-requirements.md`(NFR2.26, NFR1.30, NFR6.25), 지금 코드 `src/server/u8-reports-analytics/routes.ts`(`run()`: report-built debug, SLOW_REPORT_MS면 report-slow info, report-invalid-input warn, report-retry-exhausted info), `src/server/u5-cost/index.ts`(slowMs 옵션, cost-slow warn), team.md Deployment(지표 수집·경보 없음), 첫 리뷰(`reviews/review-01.md`).

| 로그 줄 | 언제 | 내용 | 수준 |
|---|---|---|---|
| (http-boundary) | 모든 요청 | 경로 틀, 상태, ms(지난 규칙 그대로) | 지난 그대로 |
| `hero-built` | 응답 직전 | 경로 ms(요청 전체), 계산 ms(ValueMetrics 몫), cached(bool), intents, runs, events | debug |
| `hero-slow` | ValueMetrics 계산 몫이 `slowMs`(기본 500ms)를 넘음. U4 timeline·U5 묶음 만들기(await 쪽)는 재지 않으므로 새 스냅샷 첫 요청이라는 이유만으로는 나오지 않는다 — 그 둘은 자기 단위의 cost-slow 같은 줄이 맡는다 | 같은 수 | warn |
| `hero-invalid-input` | 400 | field 이름만 | warn |
| `hero-retry-exhausted` | 409 | 없음 | info(지난 U8 report-retry-exhausted와 같음) |

- 사람 이름·쿼리 값·금액은 어느 줄에도 없다(수와 시간만).
- 한도 `slowMs`는 ValueMetrics 옵션(시험에서 0으로 두면 줄이 하나 나온다).
- 성능 회귀는 `npm run verify`의 node 성능 시험(performance-design 6절)이 잡고, CI(`process.env.CI === 'true'`, 지난 U8과 같음)는 한도 두 배. 지표 수집·경보·대시보드는 두지 않는다(로컬 앱).
