# 관측 설계 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `nfr-design/observability-design.md`(NFR6.155, NFR6.156, NFR2.157), team.md Deployment(로컬 실행만, 운영 관측 없음).

| 무엇 | 어디서 보나 | 값 |
|---|---|---|
| 읽은 플러그인 폴더·플러그인 수 | 서버 표준 출력, 읽기 끝 로그 한 줄 | `pluginFolders=<n> plugins=<n>`(이름·경로 없음) |
| 읽기 문제 수 | `GET /status`의 읽지 못한 기록 수, 설정 메뉴 | reliability-design.md 3절 계산식 |
| 출처 상태 | `GET /sources`(설정 화면 출처 표) | `ok`·`failed`·`not-read-yet`, 실패 이유 |
| 경보·대시보드·SLO | 없음 | 로컬 단일 사용자 앱(team.md) |

## Assumptions & Open Questions

- [assumption] 로그는 지금 `log.ts` 형식(한 줄, 사람 읽는 글자)을 그대로 쓴다.
