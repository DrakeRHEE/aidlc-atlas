# 모니터링 설계 — U32 u32-anomalies

> 입력: `construction/u32-anomalies/nfr-design/observability-design.md`(로그 넷, 콘솔 둘), `security-design.md`(SC-5), `reliability-design.md`(실패 영역), 팀 관행 Deployment(운영 환경 없음, 관측 단계 건너뜀 — `aidlc-state.md` Stages to Skip 4.x).

## 1. 무엇을 보나

운영 환경이 없으므로 지표 수집·알림·대시보드는 없다. 로컬 진단은 서버 로그와 브라우저 콘솔 두 곳이다.

| 신호 | 어디 | 볼 때 |
|---|---|---|
| `anomalies-computed { intents, items, high, ms, readState }` (debug) | 서버 로그 | 판정 시간이 늘었는지(`ms`), 목록 크기 |
| `anomalies-retry-exhausted { attempts }` (warn) | 서버 로그 | 다시 읽기 중 409가 났을 때 |
| `anomalies-asof-fallback` (warn) | 서버 로그 | 샘플 모드인데 고정 시각이 안 먹을 때 |
| `demo-guide-unreadable { reason: 'invalid-anomaly-as-of' }` (warn) | 서버 로그(시작 때) | demo-guide.json을 잘못 고쳤을 때 |
| 읽기 문제 `too-large`·`unsafe-path`·`unreadable-file`(경로) | 기존 읽기 문제 화면(U2) | deferred-backlog를 건너뛰었을 때 |
| `u11-anomalies-failed`, `u11-anomalies-place-failed` + 오류 이름 | 브라우저 콘솔 | 자리 하나가 실패했을 때 |

## 2. 경고 기준 (사람이 보는 기준)

- `ms`가 2,000 인텐트 규모에서 100ms를 넘으면 perf 시험이 먼저 잡는다(NFR1.322). 로그는 그 뒤 실제 데이터에서 같은지 보는 용도다.
- `readState`가 `partial`이면 화면 맨 위의 "일부 출처를 읽지 못함 — 읽기 문제 보기"로 이어진다. 로그와 화면이 같은 값을 쓴다.

## 3. 남기지 않는 것

기록 글자(행 제목, 인텐트 라벨, 범위 키, 경로)와 사람 이름은 어떤 로그에도 남기지 않는다(project.md Forbidden, SC-5). 이것은 로그 감시 시험(S7·O5)이 강제한다.

## 4. 수준 설정

서버 로거 수준은 지금 설정 그대로다. `debug` 줄은 개발 모드나 로그 수준을 낮췄을 때만 보인다(U23 `insights-built`와 같음).
