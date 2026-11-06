# 관측 설계 — U13 비용·보고 차트

> 입력: `construction/u13-cost-report-charts/nfr-design/{observability-design.md, performance-design.md, reliability-design.md, security-design.md, scalability-design.md, logical-components.md}`, `construction/u13-cost-report-charts/functional-design/functional-spec.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`, team.md Deployment(로컬 실행만 — 운영 관측 단계 없음).
>
> 서버 환경이 없어 지표 수집·경보는 두지 않는다. 관측은 로그 줄, 화면이 문제를 보이는 방식, 시험이다.

| 무엇 | 어떻게 보이나 | 근거 |
|---|---|---|
| 서버 로그 | trend·activity는 지난 U8 `run()` 줄(report-built·report-slow·report-invalid-input·report-retry-exhausted, kind trend·activity), daily는 http 경계 줄만 — 수와 시간만 | observability-design |
| 요청·묶음 실패 | 도넛·선·증감 줄·히트맵 자리마다 "불러오지 못함" + [다시 시도], 지난 표는 그대로 | reliability-design 2절 |
| 값 상태 | 비용 기록 없음·금액 모름뿐·진짜 0, 직전 자료 없음, 최근 366일만 — 글자로 | functional-design BR95.4·BR96.1·BR95.1 |
| CSP 위반 | 끝-끝이 기존 `watchCsp`로 비용·보고 화면에서 0건 | security-design 3절 |
| 성능 | node 규모 시험과 끝-끝 시간 시험이 `npm run verify`마다 | performance-design 7절 |
| 접근성 | axe 공용 도우미로 비용·보고 상태 목록, 라이트·다크 | logical-components 4절 |
