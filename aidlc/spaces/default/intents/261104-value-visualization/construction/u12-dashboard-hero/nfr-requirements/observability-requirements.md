# 관측 요구사항 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/functional-design/{rules.md BR88.6·BR88.7, functional-spec.md}`, `inception/requirements-analysis/requirements.md`(NFR1, NFR2 로그에 개인정보·값 없음), `aidlc/spaces/default/codekb/aidlc-atlas/technology-stack.md`(http-boundary 로그), `src/server/u5-cost/index.ts`(SLOW_BUILD_MS 느린 만들기 경고 줄 — 같은 방식), team.md Deployment(로컬 실행만, 지표 수집·경보 없음).
>
> 서버 환경이 없어 지표 수집·경보·대시보드는 두지 않는다. 관측은 로그 줄과 시험이다.

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR2.26 | 경로 로그: 지난 http-boundary 규칙 그대로(경로 틀 `/api/v1/metrics/hero`, 상태, 걸린 ms). 쿼리 값·사람 이름 없음 | 경로 시험(로그 대역 글자) |
| NFR1.30 | 느린 계산 경고와 회귀 잡기: ValueMetrics 계산 몫(U4·U5 답을 받은 뒤부터, 그 둘의 만들기 시간은 빼고)이 500ms를 넘으면 warn 줄 하나(`hero-slow`, 걸린 ms, 인텐트 수, 실행 수, 사건 수 — 수만). 한도는 시험에서 바꿀 수 있다(U5 slowMs와 같은 방식). 성능 회귀는 `npm run verify` 안의 node 성능 시험(NFR1.21~NFR1.24, NFR1.27)이 매번 잡고, GitHub Actions(`CI` 있음)에서는 한도 두 배 | 기능 시험(한도 0이면 줄 하나, 수만 있음), `npm run verify`, CI |
| NFR6.25 | 409 재시도가 다 떨어지면 지난 U8 `report-retry-exhausted`처럼 info 줄(`hero-retry-exhausted`) 하나 | 경로 시험 |
