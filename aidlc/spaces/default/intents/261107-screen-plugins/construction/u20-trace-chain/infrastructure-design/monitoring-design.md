# 관측 설계 — U20 추적 사슬 트리

> 입력: 이 단위의 `nfr-design/observability-design.md`, team.md Deployment(로컬 실행만).

| 무엇 | 어디서 보나 | 값 |
|---|---|---|
| 서버 로그 | 변경 없음 | 판정은 로그를 더하지 않는다 |
| 화면 오류 | 기존 콘솔 오류 0건 검사(끝-끝) | 펼침 흐름 포함 |
| 펼침 요청 실패 | 펼침 영역 안 오류 + 다시 시도 | 목록 유지(NFR6.202) |
| 경보·대시보드·SLO | 없음 | 로컬 단일 사용자 앱 |

## Assumptions & Open Questions

- 없음.
