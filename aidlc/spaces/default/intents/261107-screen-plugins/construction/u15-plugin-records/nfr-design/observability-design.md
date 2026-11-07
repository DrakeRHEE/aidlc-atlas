# 관측 설계 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `nfr-requirements/observability-requirements.md`(NFR6.155, NFR6.156, NFR2.157), 지금 코드 `src/server/main.ts`(읽기 끝 로그 한 줄), `src/server/log.ts`.

## 1. 로그 (NFR6.155, NFR2.157)

- 지금 읽기 끝 로그 한 줄 끝에 `pluginFolders=<수> plugins=<수>`를 더한다. 수는 `snapshot.pluginFolders.length`와 그 `plugins` 개수의 합이다.
- 플러그인 이름, 경로, 작성자, 매니페스트 글자는 로그에 쓰지 않는다. 오류 메시지도 쓰지 않는다(security-design.md 4절).

## 2. 읽기 문제 보이기 (NFR6.156)

- `/status`의 읽지 못한 기록 수는 reliability-design.md 3절의 계산식으로 늘어난다. 응답 모양은 그대로다.
- 화면별 자세한 목록은 U16이 `pluginFolders[].issues`·`pluginRecordIssues`로 만든다(C32·C33).

## 3. 운영 관측

- 로컬 실행만 하므로 경보·대시보드·SLO는 두지 않는다(team.md Deployment).

## Assumptions & Open Questions

- [assumption] 로그 대역 시험은 지난 단위처럼 `log.ts`의 출력 함수를 갈아끼워 한 줄을 확인한다.
