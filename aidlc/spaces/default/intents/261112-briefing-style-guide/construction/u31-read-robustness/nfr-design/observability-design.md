# 관측 설계 — U31 u31-read-robustness

> 입력: `nfr-requirements/observability-requirements.md`(NFR6.319~6.322), `security-design.md`(SC-9·SC-10), `frontend-components.md`, 지금 로그(`src/server/log.ts` pino, `reread/manager.ts`의 다시 읽기 줄).

## 1. 로그 줄 (NFR6.320·6.321)

| 줄 이름(`event`) | 수준 | 필드 | 언제 |
|---|---|---|---|
| `reread-on-time` | info | doneSources, continuingSources, ms | 제때 시점 |
| `reread-continuation-done` | info | sourceId, result(ok/failed), ms | 이어 읽기 끝(반영 또는 버림) |
| `reread-continuation-dropped` | info | sourceId, why(generation, removed) | 버린 이어 읽기 |
| `source-stalled` | warn | sourceId, sinceProgressMs | 10초 진척 없음 |
| `large-file-skipped` | warn | sourceId, bytes | 64 MiB 넘는 파일 하나마다 |
| `read-cache-loaded` | info | sources, bytes, ms | 시작 때 불러오기 끝 |
| `read-cache-discarded` | warn | sourceId, reason(version-mismatch, invalid, path-mismatch, cache-too-large, orphan, temp) | 버림·정리 |
| `read-cache-written` | info | sourceId, bytes, ms | 쓰기 끝 |
| `read-cache-write-failed` | warn | sourceId, ...errorFields | 쓰기 실패 |
| `read-cache-cleared` | info | files | 지우기 |
| `unhandled-rejection`, `uncaught-exception`, `reread-error`, `server-start-failed` | error | ...errorFields(name, code, kind) | 지금 줄의 필드를 바꿈(메시지 뺌) |

- 줄 이름과 필드는 상수 표 하나(`reread/log-events.ts`)에 둔다. 시험은 이 표로 로그 줄을 맞춘다.
- 진행 값은 로그에 쓰지 않는다. 파일마다 남는 줄은 `large-file-skipped`뿐이다. 파일 1,000개 출처 한 번 읽기의 로그 줄은 다섯 줄 안이다(64 MiB 넘는 파일이 없을 때).

## 2. 화면 신호 (NFR6.319)

| 신호 | 출처 | 사라질 때 |
|---|---|---|
| 실패 알림 줄 + 시각 | `meta.failedSources` + `meta.staleSources`(cause failed) | 그 출처가 다시 ok |
| 읽는 중 알림 + 진행 막대 + 시각 | `ReadStatus.progress`, `meta.staleSources`(cause reading·cached) | 진행이 사라지고 cause reading·cached가 없음 |
| 특이점 오래됨 배지 | `anomaly.stale` | 그 출처가 다시 ok |
| 설정의 큰 파일 목록 | `Source.largeFiles` | 허락 뒤 읽힘 |

## 3. 시험 설계

| 시험 | 확인 | 요구 |
|---|---|---|
| O1 | 로그 줄 이름·필드가 상수 표와 같음, 값에 표본 글자·경로 없음 | NFR6.320, NFR2.313 |
| O2 | 파일 1,000개 출처 한 번 읽기 → 로그 줄 수 ≤ 5 | NFR6.321 |
| O3 | 화면 신호 네 개가 나타나고 사라짐(화면 시험) | NFR6.319 |
| O4 | 오류 줄 넷이 `errorFields`만 씀 | NFR6.322, NFR2.316 |
