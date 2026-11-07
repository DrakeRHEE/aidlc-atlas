# 관측 요구사항 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `functional-design/`(BR111), `inception/requirements-analysis/requirements.md`(NFR2 로그에 개인정보·원문 없음), team.md Deployment(로컬 실행만, 운영 관측 단계 없음), `src/server/log.ts`·`src/server/main.ts`(읽기 끝 로그 한 줄).

| ID | 요구사항 | 확인 방법 |
|---|---|---|
| NFR6.155 | 읽기 끝 로그 한 줄(지금 `main.ts`의 `workspaces=… spaces=…`)에 `pluginFolders=<수> plugins=<수>`를 더한다. 이름·경로는 쓰지 않는다 | 로그 대역 시험 |
| NFR6.156 | 읽기 문제는 지금처럼 스냅샷 `issues`와 `/status`의 읽지 못한 기록 수로 보인다. 화면별 자세한 목록은 U16(C32·C33 `meta.readIssues`)이 보인다 | 읽기 시험(문제 수), U16 시험 |
| NFR2.157 | 로그·응답에 매니페스트 글자, 플러그인 작성자 이름, 절대 경로가 없다 | 로그 대역 시험, 경로 시험 |

## Assumptions & Open Questions

- [assumption] 로컬 실행만 하므로 경보·대시보드·SLO 같은 운영 관측은 두지 않는다(team.md Deployment).
