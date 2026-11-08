# 관측 설계 — U16 플러그인 카탈로그·적용 현황

> 입력: 이 단위의 `nfr-design/observability-design.md`, `nfr-requirements/observability-requirements.md`(NFR6.164), team.md Deployment(로컬 실행만).

| 무엇 | 어디서 보나 | 값 |
|---|---|---|
| 서버 로그 | 변경 없음 | 판정은 로그를 더하지 않는다(플러그인 이름·경로 로그 금지 — U15 규칙 유지, security-design 2절) |
| 화면 오류 | 기존 콘솔 오류 0건 검사(끝-끝) | 탭 넷·설정 양식 포함(NFR6.164) |
| 탭 요청 실패 | 탭 안 오류 알림 + 다시 시도 | 다른 탭·화면 유지(FD 3절) |
| 읽기 문제 | 카탈로그 탭의 읽기 문제 상자(50개 상한) | 오류가 아니라 표시 — 나머지 폴더는 그대로 |
| 경보·대시보드·SLO | 없음 | 로컬 단일 사용자 앱 |

## Assumptions & Open Questions

- 없음.
