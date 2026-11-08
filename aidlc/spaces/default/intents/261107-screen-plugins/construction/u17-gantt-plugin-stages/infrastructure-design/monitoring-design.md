# 관측 설계 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: 이 단위의 `nfr-design/observability-design.md`, `nfr-requirements/observability-requirements.md`(NFR6.175), team.md Deployment(로컬 실행만).

| 무엇 | 어디서 보나 | 값 |
|---|---|---|
| 서버 로그 | 변경 없음 | 귀속·묶기는 로그를 더하지 않는다(플러그인 이름·슬러그·경로 로그 금지) |
| 화면 오류 | 기존 콘솔 오류 0건 검사(끝-끝) | 묶음 접기·펼치기·배지 포함(NFR6.175) |
| 간트 요청 실패 | 탭 안 오류 알림 + 다시 시도(불변) | 묶음과 무관 |
| 그래프 읽기 실패 | 배지가 사라질 뿐 화면은 그대로 | 읽기 문제는 U15가 센 하나(C30) — U17은 다시 세지 않는다 |
| 경보·대시보드·SLO | 없음 | 로컬 단일 사용자 앱 |

## Assumptions & Open Questions

- 없음.
