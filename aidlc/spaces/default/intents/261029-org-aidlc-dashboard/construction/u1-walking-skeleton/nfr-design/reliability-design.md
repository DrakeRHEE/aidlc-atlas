# 신뢰성 설계 — U1 걷는 뼈대

> 입력: `construction/u1-walking-skeleton/nfr-requirements/reliability-requirements.md`(NFR6.1, NFR6.2, NFR6.8, NFR8.1, NFR10.1~NFR10.3, NFR11.1), `logical-components.md`, `construction/u1-walking-skeleton/functional-design/rules.md`.

## 실패 격리

| 요구 | 설계 |
|---|---|
| NFR6.1 출처 하나의 실패 | `readOne(source)`는 예외를 던지지 않고 결과 값을 돌려준다: `{ status: 'ok', workspace }` 또는 `{ status: 'failed', reason }`. 예상하지 못한 예외도 이 함수 안에서 잡아 `read-error`로 바꾸고 오류 로그 한 줄을 남긴다(조용히 삼키지 않음). 스냅샷의 `failedSources`가 응답 `meta.partial`이 된다 |
| NFR6.2 깨진 파일 | 파일 단위 해석 함수도 같은 결과 값 방식. 깨진 `intents.json`·표식·상태 파일은 그 부분만 빠지고 `ReadIssue`가 쌓인다 |
| NFR6.8 출처 10초 제한 | `withTimeout(10s, readOne(s))`: 제한 시간에 먼저 닿으면 `{ status: 'failed', reason: 'timeout' }`을 돌려준다. Node의 `readdir`·`stat`·`realpath`는 진행 중 호출을 끊을 수 없으므로, 제한 뒤에는 그 출처의 **새** 파일 읽기를 시작하지 않고(출처마다 멈춤 표시를 확인), 이미 걸린 호출은 끝날 때까지 두되 결과는 버린다. 멈춘 호출이 다른 출처를 막지 않게 파일 읽기 자리를 나눈다: libuv 스레드 풀을 `UV_THREADPOOL_SIZE=16`으로 키우고(`npm run serve` 스크립트가 프로세스 시작 전에 설정), 출처 하나가 동시에 쓰는 파일 읽기는 최대 2개로 묶는다. 그래서 출처 하나가 멈춰도 많아야 2자리만 붙잡고, 나머지 출처와 정적 파일 서빙은 남은 자리로 돈다. 시험은 읽기를 일부러 멈추게 한 가짜 출처 하나와 정상 출처 여럿으로 이를 확인한다. U1의 출처는 이 컴퓨터 디스크의 데모 폴더뿐이라 실제로 멈출 일은 드물다. 네트워크 드라이브 같은 출처를 등록하는 U2는 출처를 별도 프로세스로 읽어 강제로 끝낼 수 있게 할지 자기 설계에서 정한다 |
| NFR10.1 명령 하나 | `npm start` = 빌드(최신이면 건너뜀) + `serve`. 설정 파일이 없어도 기본값(포트 4780, 데모 모드)으로 뜬다 |
| NFR10.2 시작 실패 | 포트 값 검사 실패와 `EADDRINUSE`는 안내 문장(BR4.1, BR4.2)을 오류 수준으로 남기고 `process.exitCode = 1`로 끝낸다. 그 밖의 시작 오류도 종료 코드 1과 원인 한 줄 |
| NFR10.3 데모 없음 | 출처가 모두 실패해도 서버는 뜬다. 화면이 "데모 기록을 찾지 못했습니다"를 보인다 |
| NFR8.1 시간 | 스냅샷과 API는 UTC ISO 8601 문자열만 쓴다. 화면은 `Intl.DateTimeFormat`(브라우저 시간대)으로만 바꾼다. 시험은 `TZ` 환경을 바꿔 서버 결과가 같음을 확인 |
| NFR11.1 형식 격리 | 기록 형식 해석은 `src/server/record-reader/` 안에만. 입구 `index.ts`가 내보내는 것은 `readSources()`와 스냅샷 타입뿐 (logical-components.md 경계 규칙) |

## 처리기 오류

- `setNotFoundHandler`: 등록되지 않은 경로는 404 `NOT_FOUND`(C1 오류 모양). `/api` 밖의 화면 경로는 `index.html`을 돌려줘 화면 라우터가 처리한다. 단, `/assets/` 아래이거나 마지막 조각에 확장자가 있는 경로(없는 정적 파일)는 404로 둔다.
- `setErrorHandler`: 오류의 `statusCode`가 4xx면 그 코드를 유지한다(400·413·415 → `INVALID_INPUT`, 404 → `NOT_FOUND`, 403 → `FORBIDDEN_ORIGIN`). 5xx이거나 코드가 없으면 500 `INTERNAL`과 오류 로그 한 줄(요청 경로, 오류 이름)을 남긴다. 응답 본문에 스택을 넣지 않는다.

## 재시도·백업

재시도는 없다(U1은 시작 때 한 번 읽음, C1 Q5). 저장하는 데이터가 없어 백업도 없다. 되돌리기는 직전 태그·커밋 체크아웃(team.md Deployment).

## Assumptions & Open Questions

None.
