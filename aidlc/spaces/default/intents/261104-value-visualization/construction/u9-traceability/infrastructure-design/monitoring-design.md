# 관측 설계 — U9 요구사항 추적

> 입력: `construction/u9-traceability/nfr-design/{observability-design.md, performance-design.md, reliability-design.md, security-design.md, scalability-design.md, logical-components.md}`, `construction/u9-traceability/functional-design/functional-spec.md`, `inception/domain-design/components.md`, `inception/contract-design/contract-summary.md`, team.md Deployment(로컬 실행만 — 운영 관측 단계 없음).
>
> 서버 환경이 없어 지표 수집·경보는 두지 않는다. 관측은 로그 줄, 화면이 문제를 보이는 방식, 시험이다.

| 무엇 | 어떻게 보이나 | 근거 |
|---|---|---|
| 서버 로그 | `trace-built`(debug), `trace-slow`(warn, 1초 넘음), `trace-list-built`(debug), `trace-list-slow`(warn, 미리 만들기 5초 넘음 — 미리 만들기 한도에 맞춤), `trace-invalid-input`(warn), `trace-retry-exhausted`(info) — 수와 시간만 | observability-design |
| 읽지 못한 기록 | 추적 탭 "⚠ 읽기 문제 n" + 자세히(상대 경로·정해진 이유) | security-design 3절, BR93.1 |
| 요청 실패 | 탭·줄·목록 자리 안 오류 + [다시 시도] | reliability-design 4절 |
| CSP 위반 | 끝-끝이 기존 `watchCsp`로 추적 탭·목록에서 0건 | security-design 4절 |
| 성능 | node 규모 시험과 끝-끝 시간 시험이 `npm run verify`마다 | performance-design 7절 |
| 접근성 | axe 공용 도우미로 추적 탭 상태 목록·목록 화면, 라이트·다크 | logical-components 5절 |

- `trace-list-slow` 기본 한도 5초의 단일 출처는 observability-design 로그 표다.
