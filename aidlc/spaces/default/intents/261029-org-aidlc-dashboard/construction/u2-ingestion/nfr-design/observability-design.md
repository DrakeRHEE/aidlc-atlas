# 관측 설계 — U2 수집 완성

> 입력: `construction/u2-ingestion/nfr-requirements/observability-requirements.md`(NFR6.16~NFR6.20), `construction/u2-ingestion/functional-design/rules.md`(BR7.3, BR11, BR12.3, BR13.1), U1 `nfr-design/observability-design.md`(pino, 자동 로그 형식, 요청 로그 끔).

U1의 로거(pino, 터미널이면 pino-pretty, `redact`)를 그대로 쓰고 아래 줄을 더한다. 모든 줄에 `event` 필드를 둬 시험이 줄을 찾을 수 있게 한다.

| 요구 | 로그·상태 설계 |
|---|---|
| NFR6.16 다시 읽기 한 줄 | `info { event: 'reread', trigger, mode, durationMs, sources: [{ sourceId, status, reason?, role }], files: { reused, appended, full }, unreadable, discarded? }`. `discarded: true`는 모드 변경으로 버린 읽기. 경로는 넣지 않는다(sourceId만) |
| NFR6.17 Git 동기화 한 줄 | `info { event: 'git-sync', sourceId, host, result: 'clone'|'fetch'|'failed', reason?, bytes, durationMs }`. `host`는 `new URL(url).host`만(경로·사용자 정보·토큰 없음). `reason` 문장은 `redactSecrets`를 거친다 |
| NFR6.18 `/status` | 계약 C1 그대로: `data`는 `ReadStatus` — `state`(`idle`·`reading`·`failed`, 내부 `stopping`은 `reading`으로), `lastStartedAt`, `lastSuccessAt`, `lastFailureAt`, `autoIntervalMinutes`, `unreadableLines`(스냅샷의 `broken-line`·`unsupported-format`·`unreadable-file` 수), `settingsDataMode`(저장된 모드). `snapshotId`·`dataMode`(스냅샷 모드)·`partial`은 `ReadStatus`가 아니라 공통 `meta`에 있다. `ReadStatus`는 `RereadManager`가 들고, `meta`는 현재 스냅샷에서 만든다 |
| NFR6.19 화면 상단 | 상단 표시줄 구성 요소가 10초마다 `/status`를 묻고 글자로 보인다: "데이터: 데모/실제", "마지막 읽기 HH:MM", "읽지 못한 기록 N개"(0이면 숨김), `lastFailureAt`이 `lastSuccessAt`보다 뒤면 "자동 읽기 실패 — 마지막 성공: HH:MM", `data.settingsDataMode !== meta.dataMode`면 "전환 중"(`reading`) 또는 "전환 실패"(`failed`). Cloudscape `StatusIndicator`에 글자를 함께 둔다(아이콘만 쓰지 않음) |
| NFR6.20 warn 줄 | `warn { event: 'settings-recovered', section, movedTo }`, `warn { event: 'data-dir-permissions-narrowed', from, to }`(모드 8진수), `warn { event: 'too-many-sources', count }` |

## 시험 방법

- 로거를 메모리 스트림으로 바꿔 `event`별로 줄을 모은다.
- NFR6.17·NFR2.9: 가짜 Git 서버 + 토큰 변수로 동기화 성공·실패를 거친 뒤 모든 줄에서 토큰 문자열·URL 경로 0건.
- NFR6.19: Playwright 끝-끝 시험이 상단 글자를 확인한다(실패는 대역 출처로 만듦).

## Assumptions & Open Questions

None.
