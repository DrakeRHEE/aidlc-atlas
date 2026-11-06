# 관측 설계 — U12 대시보드 핵심 지표 영역

> 입력: `construction/u12-dashboard-hero/nfr-design/{observability-design.md, performance-design.md, reliability-design.md, security-design.md, scalability-design.md, logical-components.md}`, `construction/u12-dashboard-hero/functional-design/functional-spec.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`, team.md Deployment(로컬 실행만 — 운영 관측 단계 없음).
>
> 서버 환경이 없어 지표 수집·경보는 두지 않는다. 이 단위의 "관측"은 로그 줄, 화면이 문제를 사람에게 보이는 방식, 시험이 성능을 지키는 방식이다.

| 무엇 | 어떻게 보이나 | 근거 |
|---|---|---|
| 서버 로그 | `hero-built`(debug), `hero-slow`(warn, 계산 몫 500ms 넘음), `hero-invalid-input`(warn), `hero-retry-exhausted`(info) — 수와 시간만, 지난 pino 로거 | observability-design |
| 요청 실패 | 핵심 지표 카드 넷 "불러오지 못함" + [다시 시도] 하나. 나머지 대시보드는 그대로 | reliability-design 4절, BR89.4 |
| 다시 읽기 | 지난 상태 폴링(`/status`)으로 dataVersion이 바뀌면 다시 부르고, 그동안 지난 값을 보임 | BR89.4 |
| CSP 위반 | 새 코드가 위반을 내지 않는다. 끝-끝이 기존 `watchCsp`로 대시보드(핵심 지표·안내 카드·표로 보기)에서 0건인지 본다 | security-design 3절 |
| 성능 | 서버 지표 없음. node 성능 시험(hero-scale)이 `npm run verify`마다 돈다 | performance-design 6절 |
| 접근성 | axe 공용 도우미로 대시보드 상태 목록을 라이트·다크에서 검사 | logical-components 5절 |
