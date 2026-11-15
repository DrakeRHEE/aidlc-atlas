# 신뢰성 설계 — U33 u33-briefing-thread

> 입력: `nfr-requirements/reliability-requirements.md`(NFR6.331~6.337), `functional-design/functional-spec.md`(4.3절 상태 기계), `rules.md`(BR335.3~335.6, BR336.2·336.5), U30 `withStableSnapshot`, U31 `read-cache.ts`(쓰기 줄, `isCurrent`), `playwright.config.ts`.

## 1. 실패 격리 (NFR6.331)

- 두 자리는 각자 U30 `LazyPlace`다(지금 그대로). 청크 실패나 그리기 실패는 그 자리에만 실패 문구와 [다시 시도]가 보인다.
- `BriefingSlot`의 상태 조회는 U30 `useResource`다. 조회가 실패하면 그 자리에만 실패 줄이 보인다. 꺼짐이면 지금처럼 특이점 목록이다.
- 생성 실패 다섯(refusal·timeout·credentials·invalid-output·service-error)은 카드 안의 코드별 한 줄과 [다시 시도]다. 특이점 목록과 화면의 나머지는 그대로다.
- POST 응답이 409 `pack-changed`면 상태를 다시 읽고 안내 한 줄을 보인다. 409 `regenerate-not-needed`는 상태를 다시 읽기만 한다.

## 2. 작업 수명 (NFR6.332, NFR6.333)

```
// illustrative
job = { keyId, dataMode, token, startedAt, controller: AbortController, timer }
```

- 작업은 POST 처리 안에서 **동기로** 작업 색인에 넣은 뒤 202를 돌려준다. 그래서 바로 뒤의 같은 (범위, 언어) 요청은 합류한다. 포트 호출은 `setImmediate`로 응답 뒤에 시작한다.
- **등록 직전에 다시 찾는다(검토 Major 1).** POST는 4단계(도는 작업 찾기)와 등록 사이에 재료 모으기의 await가 있다. 그래서 같은 (범위, 언어)의 POST 둘이 함께 4단계를 지날 수 있다. 등록은 마지막 비교 뒤 await 없는 한 구간에서 "작업 색인 찾기 → 있으면 합류해 202 → 없으면 등록"으로 한다(performance-design.md 1절 7단계). 시험: 재료 문을 늦춘 채 같은 (범위, 언어) POST 둘을 함께 보냄 → 202 둘, 가짜 호출 1, `briefing-job-started` 1줄과 `briefing-job-joined` 1줄. 데이터가 바뀐 POST(다른 키)가 같이 와도 같다.
- 감시 시간은 `timeoutMs + 5초`다. `BRIEFING_TIMEOUT_MS = 60_000`을 시작값으로 두고 U35가 Bedrock 실측으로 다시 정한다. 시간이 지나면 `controller.abort()`를 부르고 작업을 `failed(timeout)`으로 끝낸다.
- 작업 끝맺기는 동기 함수 `finish(job, result)` 하나뿐이다. 이 함수는 색인의 작업이 아직 `job.token`일 때만 결과를 반영한다. 늦게 온 응답과 이미 끝난 작업의 두 번째 결과는 버린다. 성공은 검증(동기 순수) → 메모리 색인 넣기 → 실패 기록 지움 → 작업 색인에서 빼기 순서이고, 그 사이에 await가 없다. 디스크 쓰기는 그 뒤에 시작한다(4절).
- 포트가 예외를 던지면 `service-error`다. 서비스는 `errorFields`의 이름만 남긴다.
- 시계와 타이머는 주입한다(`now`, `setTimer`, `clearTimer`). 시험은 가짜 시계로 감시 시간과 15분 정리를 돌린다. 감시 타이머는 `unref()`해 앱 종료를 붙잡지 않는다.
- **앱을 닫을 때(검토 Minor).** main.ts의 닫기 순서에서 `briefings.close()`를 부른다. 도는 작업마다 타이머를 지우고 `controller.abort()`를 부른다. 그 작업들은 결과를 남기지 않는다(색인에서 지우고 로그도 없음). 그다음 쓰기 줄이 빌 때까지 최대 2초 기다린다. 쓰다 만 임시 파일은 다음 시작 때 지워진다(5절).

## 3. 스냅샷이 바뀔 때 (NFR6.336)

- 재료 모으기는 U30 `withStableSnapshot`(5회) 안이다. 다섯 번 모두 바뀌면 `BriefingRetryError`(409 `READ_IN_PROGRESS`)다.
- 작업은 시작할 때 만든 묶음으로 끝난다. 그동안 스냅샷이 바뀌어도 작업은 계속된다. 끝난 결과는 작업의 keyId로 저장된다. 지금 묶음이 다르면 다음 GET이 `done` + `dataChanged`다.
- 작업은 시작 때의 데이터 모드를 들고 있다. 모드가 그사이 바뀌어도 샘플 작업의 결과는 메모리 칸에만 들어간다(디스크에 쓰지 않음).

## 4. 캐시 쓰기와 실패 (NFR6.334)

- 저장은 메모리 먼저, 디스크 나중이다. 메모리 색인에 넣은 순간부터 결과가 보인다.
- 디스크 쓰기는 쓰기 줄 하나(`Promise` 사슬)로 차례로 한다. 정리(scalability-design.md 3절)와 `clear()`는 그 줄이 빌 때까지 기다린다(U31 BR315.5와 같은 방식). 이름을 바꾸기 직전에 `isCurrent()`로 그 항목이 아직 메모리 색인에 있는지 묻는다. 그사이 지워졌으면 임시 파일을 지운다.
- 쓰기가 실패하면(디스크 가득, 권한) 임시 파일을 지우고 `briefing-cache-write-failed`(오류 이름·코드) 한 줄을 남긴다. 그 항목은 메모리에 `persisted: false`로 남아 계속 보인다. 다음에 다른 항목의 쓰기가 성공하면 같은 줄에서 `persisted: false` 항목을 최대 20개 다시 쓴다.
- 쓰기 실패가 POST·GET 응답을 바꾸지 않는다.

## 5. 시작과 정리 (NFR6.335)

- 앱이 듣기 시작한 **바로 다음 줄에서, 다른 await보다 먼저** `briefings.startLoading()`을 부른다(await하지 않음). 이 함수는 `loadAll()`을 시작하고 그 Promise를 서비스 안에 둔다. U31 읽기 캐시를 올리는 await보다 앞이라, 그 사이 들어온 요청도 같은 Promise를 기다린다. 폴더가 없으면 아무것도 하지 않는다(폴더는 첫 쓰기 때 만든다).
  1. 남은 임시 파일(`^[0-9a-f]{32}\.json\.tmp-`)을 지운다.
  2. 항목 파일을 하나씩 lstat → 읽기 → 디코딩한다(security-design.md SC-6). 진 파일은 지우고 `briefing-cache-discarded`(이유 이름) 한 줄을 남긴다.
  3. 보관·개수·크기 정리를 한다.
- 이유 이름: `corrupt`, `unknown-field`, `version`, `key-mismatch`, `too-large`, `expired`, `over-limit`, `unreadable`.
- GET·POST는 꺼짐 판단 뒤, 메모리 색인을 보기 전에 그 Promise를 기다린다. 보통은 시작 직후 짧은 순간(200ms 안)만 해당한다. 그래서 디스크 캐시가 있는 키를 모르고 새 작업을 시작하는 일이 없다. **기다림에는 상한이 있다(`LOAD_WAIT_MS = 2_000`).** 그 시간이 지나면 그 요청은 지금 메모리 색인만으로 답한다. 나중에 올리기가 끝나면 항목을 색인에 합친다. 이미 메모리에 같은 keyId가 있으면 메모리 쪽을 남긴다.
- `loadAll()`이 폴더를 읽지 못하면(권한 등) 디스크 캐시를 끄고 메모리만 쓴다. 경고 한 줄(`unreadable`)을 남기고 시작은 계속된다.
- **데이터 모드가 실행 중에 바뀌어도 다시 올리지 않는다.** 디스크 항목은 실제 모드 칸의 것이고, 시작 때 한 번 올린 그 칸은 모드와 상관없이 메모리에 있다. 서비스는 요청의 스냅샷 데이터 모드로 칸을 고를 뿐이다. 모드가 바뀌어 실제 모드가 되면 이미 올린 칸을 쓴다.

## 6. 되돌리기 (NFR6.337)

- 지금 `prepareDataDir`는 앱 데이터 폴더의 하위 폴더를 보지 않는다. 옛 버전은 `briefings/`를 무시한다. 시험 하나로 고정한다(폴더와 파일이 있는 앱 데이터 폴더 → 지금 `prepareDataDir`가 통과하고 폴더를 남김).
- 새 실행 의존이 없어 되돌릴 때 `npm ci`를 다시 돌릴 필요가 없다(NFR7.331).
- U32 서비스의 목록 두 칸은 메모리 안의 변화라 되돌리기에 영향이 없다.

## 7. e2e 서버 둘 (BR337.2, AC3.1.1·3.1.2)

- 지금 e2e 서버(4781)는 그대로다. 변수가 없어 브리핑이 꺼져 있고, 기존 U32 e2e가 보는 특이점 목록이 그대로 보인다.
- `playwright.config.ts`의 `webServer`를 배열로 바꾸고 두 번째 서버(4782, 자기 임시 앱 데이터 폴더, `ATLAS_E2E_FAKE_BRIEFING=1`)를 더한다. 이 서버는 빌드하지 않고 첫 서버가 만든 `dist/`를 쓴다. U33 e2e 명세만 `test.use({ baseURL })`로 이 서버를 부른다.
- Playwright가 배열의 서버를 차례로 띄우는지 코드 생성 첫머리에 확인한다. 차례가 아니면 두 번째 명령이 첫 서버의 health를 기다린 뒤 시작하게 한다.
- CI 시간 증가는 서버 하나 시작(수 초)과 U33 명세다. NFR9.332의 1분 안에 든다.
