# 관측 설계 — U33 u33-briefing-thread

> 입력: `nfr-requirements/observability-requirements.md`(NFR6.338~6.340), `security-requirements.md`(NFR2.334), `security-design.md`(SC-4), U32 `AnomaliesLog`(닫힌 로그 타입, `debug`·`warn`), U31 `errorFields`, `src/server/http/app.ts`(`request` debug 줄).

## 1. 로그 줄 (NFR6.338)

로그는 닫힌 유니온 타입 `BriefingLog` 하나로만 쓴다. 로거 모양은 구조 타입 `{ info, warn, debug }`(pino 호환)다. 메시지 글자는 줄 이름과 같다.

| 줄 이름 | 수준 | 필드 | 언제 |
|---|---|---|---|
| `briefing-job-started` | info | `scopeKind`, `lang`, `facts`, `key`(keyId 앞 8자) | POST가 작업을 시작할 때 |
| `briefing-job-done` | info(done) · warn(failed) | `scopeKind`, `lang`, `key`(시작 줄과 같은 앞 8자), `result`(`done`·`failed`), `code`(실패 코드 또는 null), `dropped`, `ms` | 작업이 끝날 때(감시 시간 초과 포함). 시작 줄과는 `key`로 짝짓는다 |
| `briefing-job-joined` | debug | `scopeKind`, `lang` | POST가 도는 작업에 합류할 때 |
| `briefing-cache-discarded` | warn | `reason`(reliability-design.md 5절의 이유 이름) | 캐시 파일을 지울 때(시작 검사, 정리의 `expired`·`over-limit`은 debug) |
| `briefing-cache-write-failed` | warn | `errorName`, `errorCode` | 디스크 쓰기 실패 |
| `briefing-fake-enabled` | warn | (없음) | 시작 때 한 번, 가짜 포트가 켜졌을 때 |

- 값은 NFR2.334의 목록뿐이다. 범위 키·라벨·묶음·지시문·출력 글자는 없다.
- 감시 시간으로 끝난 작업의 `briefing-job-done`은 `code: 'timeout'`이다. 늦게 온 응답은 줄을 남기지 않는다.

## 2. 조용한 경로 (NFR6.339)

- GET은 `briefing-*` 줄을 남기지 않는다. 상태 조회, 작업 중 조회, 캐시 적중, 404, 409가 모두 그렇다. 화면이 1초마다 부르기 때문이다.
- POST의 캐시 적중(200 done), 꺼짐(200 off), 409 두 가지도 `briefing-*` 줄이 없다. 작업을 만들거나 합류할 때만 줄이 있다.
- 앱 전체의 `request` debug 줄(`http/app.ts`)은 지금 규칙 그대로다. 그 줄의 필드는 메서드·경로 이름·코드·ms뿐이라 질의 값이 없다.

## 3. 화면 상태 (NFR6.340)

| 상태 | 보이는 것 | 시험 id |
|---|---|---|
| generating | 이름 있는 진행 표시("브리핑을 만드는 중입니다") | `briefing-generating` |
| failed | 코드별 한 줄 + [다시 시도] | `briefing-failed-<code>` |
| done | 버린 수 줄(0이면 없음), 생성 시각·모델(가짜는 `fake`) | `briefing-dropped`, `briefing-meta` |
| done + dataChanged | "데이터가 바뀌었습니다" 줄 + [만들기] | `briefing-data-changed` |
| done + allDropped | "만들지 못함 — 버린 문장 N개" + 특이점 목록 | `briefing-all-dropped` |

## 4. 시험 (관측)

| ID | 시험 |
|---|---|
| O1 | 줄 이름·수준·필드 표가 위와 같음(메모리 로거, 생성 성공·실패·합류·감시 시간·캐시 쓰기 실패·깨진 캐시) |
| O2 | 표본 글자를 묶음 라벨·가짜 출력·범위 키에 담음 → 모든 줄의 JSON에 0건(S5와 함께) |
| O3 | GET 10번(작업 전·중·뒤) + POST 캐시 적중 → `briefing-*` 줄 0개 |
| O4 | 가짜 켬 → 시작 때 `briefing-fake-enabled` 한 줄. 끔 → 0줄 |
| O5 | 화면 상태 다섯의 글자와 시험 id(화면 시험) |
