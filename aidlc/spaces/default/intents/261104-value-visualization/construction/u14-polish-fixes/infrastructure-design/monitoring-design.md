# 관측 설계 — U14 화면 다듬기·동작 수정

> 입력: `construction/u14-polish-fixes/nfr-design/{performance-design.md, security-design.md, logical-components.md}`, `construction/u14-polish-fixes/functional-design/functional-spec.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`(C29), team.md Deployment(로컬 실행만 — 운영 관측 단계 없음).
>
> 서버 환경이 없어 지표 수집·경보는 두지 않는다. 관측은 로그 줄, 화면이 문제를 보이는 방식, 시험이다.

| 무엇 | 어떻게 보이나 | 근거 |
|---|---|---|
| 서버 로그 | `/intents/progress`는 지난 http 경계 줄만(경로 틀·상태·ms) — key 값 없음 | security-design 1절 |
| 진행률 실패 | 목록·상세의 완료 줄이 "✓ 완료"만 보임(숫자 없음), 앱 알림 없음 — 나머지 화면 그대로 | security-design 5절 |
| 첫 화면 콘솔 | 끝-끝이 샘플 모드 대시보드의 console error·pageerror·응답 4xx/5xx 0건을 지킴 | functional-spec 1.3절, BR99.3 |
| 파비콘 | 끝-끝이 파비콘 응답 200, 빌드 index.html에 해시 이름 링크 | security-design 2절 |
| CSP 위반 | 끝-끝이 기존 `watchCsp`로 U14가 바꾼 화면에서 0건 | security-design 2·3절 |
| 성능 | node 규모 시험(진행률)과 화면·끝-끝 시간 시험이 `npm run verify`마다 | performance-design 7절 |
| 접근성 | axe 공용 도우미로 U14 상태 목록, 라이트·다크 | logical-components 4절 |
| 진입 묶음 | `check:bundle`의 전체 한도 + 코드 요약의 U14 증가분·남은 여유 | performance-design 6절 |
