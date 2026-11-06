# 관측 설계 — U11 인텐트 상세 재구성

> 입력: `construction/u11-intent-detail/nfr-design/{performance-design.md, security-design.md, logical-components.md}`, `construction/u11-intent-detail/functional-design/functional-spec.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`, team.md Deployment(로컬 실행만 — 운영 관측 단계 없음).
>
> 서버 환경이 없어 지표 수집·경보는 두지 않는다(team.md). 이 단위의 "관측"은 화면이 문제를 사람에게 보이는 방식과 시험이 성능을 지키는 방식이다.

| 무엇 | 어떻게 보이나 | 근거 |
|---|---|---|
| 요청 실패 | 지난 U4 그대로: 상세 불러오기 실패·없음은 `u4-not-found`·오류 알림 + 다시 시도. 자리 부품(비용·버전 등)은 자기 칸에만 "불러오지 못함" | functional-spec 4절, BR84.6 |
| 다시 읽기 | 지난 상태 폴링(`/status` 10초)으로 스냅샷이 바뀌면 상세 네 요청을 다시 부름(탭은 주소에 남아 그대로) | BR84.1 |
| CSP 위반 | 새 코드가 CSP 위반을 내지 않는다. 끝-끝이 기존 `watchCsp`(콘솔에서 "Content Security Policy" 글자만 거름)로 새 탭 넷·확대 상태에서 0건인지 본다. 일반 콘솔 오류 수집기는 두지 않는다(NFR2.13이 요구하는 것은 CSP 위반 0건) | NFR2.13 |
| 성능 | 서버 로그·지표 없음. 대신 node 성능 시험(그래프·간트 중앙값)과 Playwright 확대 다시 그리기 시험이 `npm run verify`마다 돈다 | performance-design 1~3절 |
| 접근성 | axe 공용 도우미로 탭 넷·상태 목록을 매번 검사 | security-design 6절 |

서버 요청 로그는 지난 http-boundary 규칙(라우트 틀만, 값 없음) 그대로이고 이 단위가 바꾸지 않는다.
