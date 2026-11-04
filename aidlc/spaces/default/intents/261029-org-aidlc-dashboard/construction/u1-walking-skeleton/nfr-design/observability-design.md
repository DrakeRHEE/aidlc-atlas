# 관측 설계 — U1 걷는 뼈대

> 입력: `construction/u1-walking-skeleton/nfr-requirements/observability-requirements.md`(NFR6.3~NFR6.7), 이 단계의 `nfr-design-questions.md`(Q1 로그 모양), `logical-components.md`.

| 요구 | 설계 |
|---|---|
| NFR6.3 시작 기록 | 시작기가 출처마다 `info` 한 줄(`source=demo:orders status=ok spaces=2 intents=3 ms=41` 또는 `status=failed reason=folder-missing`), 마지막에 합계 한 줄(워크스페이스·스페이스·인텐트·읽기 문제 수, 전체 ms)과 `AIDLC Atlas: http://127.0.0.1:<port>` |
| NFR6.4 로그 수준 | pino 로거 하나를 Fastify와 시작기가 함께 쓴다. 수준은 `ATLAS_LOG_LEVEL`(기본 `info`, 잘못된 값이면 `info`와 경고 한 줄). Fastify 기본 요청 로그는 `info`라서 `disableRequestLogging: true`로 끄고, `onResponse` 훅이 요청마다 `debug` 한 줄(`reqId`, 메서드, 경로, 상태 코드, ms)을 남긴다 |
| Q1 로그 모양 | 표준 출력이 대화형 터미널(`process.stdout.isTTY`)이면 사람이 읽는 한 줄 글(시각 `HH:MM:SS`, 수준, 메시지), 아니면 pino 기본 JSON 한 줄. `ATLAS_LOG_FORMAT=json\|pretty`로 강제할 수 있다. 글 모양은 `pino-pretty`를 **같은 스레드의 스트림**으로 쓰고(작업자 스레드 transport를 쓰지 않음), JSON은 `pino.destination({ sync: true })`로 바로 쓴다. 그래서 비정상 종료 직전의 마지막 오류 줄도 잃지 않는다. `pino-pretty`는 실행 의존으로 더한다(tech-stack-decisions.md 보충) |
| NFR6.5 남기지 않는 것 | 로거 `redact`로 `req.headers.authorization`, `req.headers.cookie`를 가린다. 기록 원문(질문·답변)과 원격 주소의 사용자 정보는 로그 필드에 넣지 않는다(이미 지운 주소만 씀). 시험이 로그 출력에서 시험용 토큰 문자열이 없음을 확인 |
| NFR6.6 상태 확인 | `/api/v1/health` → `{ ok: true, appVersion }`(package.json 버전), `/api/v1/status` → C1 `ReadStatus`(BR4.4). 둘 다 스냅샷만 읽는다 |
| NFR6.7 처리 못 한 오류 | 처리기 오류는 `error` 수준 한 줄(`reqId`, 경로, 오류 이름·메시지)과 500 `INTERNAL`. `process.on('unhandledRejection')`·`uncaughtException`도 `error` 한 줄을 남기고, 예외는 종료 코드 1로 끝낸다 |

지표 수집기·경보·분산 추적은 두지 않는다(로컬 단일 사용자, observability-requirements.md). 요청 상관 ID는 Fastify의 `reqId`를 로그와 오류 응답 `details.requestId`에 함께 넣어 화면의 오류와 터미널 로그를 잇는다.

## Assumptions & Open Questions

None.
