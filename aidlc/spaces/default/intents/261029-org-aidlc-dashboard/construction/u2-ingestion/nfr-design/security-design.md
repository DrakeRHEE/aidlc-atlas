# 보안 설계 — U2 수집 완성

> 입력: `construction/u2-ingestion/nfr-requirements/security-requirements.md`(NFR2.9~NFR2.15, NFR3.1, NFR3.2, NFR4.2, NFR5.2~NFR5.4), `construction/u2-ingestion/functional-design/rules.md`(BR6, BR8, BR12, BR15.5), `logical-components.md`, U1 `nfr-design/security-design.md`.

## U1에서 이어받는 것

| 요구 | U2에서 |
|---|---|
| NFR2.1 바인딩 | 그대로 `127.0.0.1`. U2는 바인딩을 바꾸는 설정을 더하지 않는다. `settings.json`에 그런 키가 있어도 읽지 않는다 |
| NFR2.3 Origin 검사 | U1의 `onRequest` 훅이 U2의 상태 변경 경로에도 그대로 걸린다(NFR2.11) |
| NFR2.7 경로 안전 | `readInsideRoot`(realpath + 루트 접두사)를 `createSafeFs(root)` 안으로 옮겨, 감사 기록·규칙·색인·설치 기록 읽기 모두 같은 검사를 쓴다 |
| NFR2.8 Git 미실행 | **`git` 프로그램은 여전히 실행하지 않는다.** U2의 Git 읽기·동기화는 프로세스 안의 isomorphic-git(JavaScript)로만 한다. `child_process` 금지 린트 규칙은 그대로다 |
| NFR4.1 데모 데이터 | 데모 감사 기록 생성기도 지어낸 이름과 `example.com`·`example.org`·`.test` 이메일만 쓴다. U1의 데모 폴더 검사 시험이 생성 결과까지 훑는다 |
| NFR5.1 출처 폴더 무변경 | 로컬 출처는 읽기 전용 fs로만 연다(NFR5.2) |

## U2 요구별 설계

| 요구 | 설계 |
|---|---|
| NFR2.9 토큰 미기록 | 저장 형식에 토큰 칸이 없다(`tokenEnvVar`만, `^AIDLC_ATLAS_[A-Z0-9_]+$`). 저장 직전 검사: 등록된 출처들의 `process.env[tokenEnvVar]` 가운데 8자 이상인 값이 직렬화한 JSON 글자 안에 있으면 저장을 거부한다. 오류 문장은 `redactSecrets(msg)`를 거친다(알려진 토큰 값과 `user:pass@`를 `***`로). 로거 `redact`에 `*.token`, `*.authorization`, `headers.authorization`을 더한다. API 응답의 출처에는 계약 C3대로 `tokenEnvVar`(변수 이름)만 있다 |
| NFR2.10 같은 출처만 | 동기화마다 `createGitHttp({ origin, signal, maxBytes })`로 새 클라이언트를 만든다(출처 사이에 상태를 나누지 않음). isomorphic-git의 `http.request({ url, method, headers, body })`를 아래 규칙으로 구현한다(아래 "리디렉션 규칙") |
| NFR2.11 상태 변경 API | 위 Origin 훅. 시험이 `POST`·`DELETE /sources`, `PUT /settings`, `POST /reload` 각각에 다른 Origin과 Origin 없음을 보내 403을 확인한다 |
| NFR2.12 입력 검사 | Fastify JSON 스키마(형식·길이) + 검사 함수. Git 주소: `new URL()`로 풀어 `protocol === 'https:'`, `username`·`password`·`search`·`hash`가 비어 있음, 2048자 이하. 로컬 경로: `path.isAbsolute`, NUL 글자 없음, 2048자 이하. 거부 사유는 C3 `reason`(`invalid-url`, `invalid-path` 등)으로 돌려준다 |
| NFR2.13 TLS | `fetch` 기본값(인증서 검증 켜짐)만 쓴다. 앱은 `NODE_TLS_REJECT_UNAUTHORIZED`나 dispatcher의 `rejectUnauthorized`를 건드리지 않는다. 오류의 `cause.code`가 `UNABLE_TO_VERIFY_LEAF_SIGNATURE`·`SELF_SIGNED_CERT_IN_CHAIN`·`DEPTH_ZERO_SELF_SIGNED_CERT`·`CERT_HAS_EXPIRED`·`ERR_TLS_CERT_ALTNAME_INVALID`이면 "인증서를 확인할 수 없음", `ECONNREFUSED`·`ENOTFOUND`·`ECONNRESET`이면 "연결 실패". 계약 C3의 `failureReason` 값은 늘리지 않는다: 이 둘과 "다른 호스트로 이동", "저장소가 너무 큼"은 모두 `read-error`이고, 구분 문장은 `SourceFailure.message`에 담아 설정 화면이 보인다. README에 `NODE_EXTRA_CA_CERTS` 사용법과 "프록시 미지원"을 적는다 |
| NFR2.14 로컬 .git 명령 미실행 | isomorphic-git은 외부 프로그램을 부르지 않고 hook·`core.fsmonitor`·별칭·`includeIf`를 해석하지 않는다. 대화형 인증도 없다(`onAuth`는 환경 변수만 읽음, 없으면 인증 없이 시도). 시험 저장소: `core.fsmonitor`와 `hooks/post-checkout`에 표식 파일을 만드는 명령을 넣고, 이력을 읽은 뒤 표식 파일이 없음을 확인 |
| NFR2.15 로컬 이력 한도 | 출처마다 `AbortController`(5초 타이머). 이력용 읽기 전용 fs가 **매 호출 시작에** `signal.aborted`를 확인해 `GitReadAborted`를 던진다. 그래서 isomorphic-git 호출이 다음 파일 접근에서 끝나고 뒤에서 계속 돌지 않는다. 최초 작성자 모으기는 이 오류를 잡아 남은 값을 `null + git-timeout`으로 두고 출처는 정상으로 남긴다. 손상된 pack·객체 오류는 `null + git-unreadable` |
| NFR3.1 권한 | 폴더는 `mkdir(path, { recursive: true, mode: 0o700 })`. 이미 있으면 `stat`으로 `mode & 0o077`이 0이 아니면 `chmod 0o700` + warn 한 줄(NFR6.20). 구역 파일은 `open(tmp, 'wx', 0o600)`. 복제본 폴더 `repos/`도 700 |
| NFR3.2 원자적·직렬화 | 구역마다 Promise 큐 하나(`writeSection(name, fn)`이 앞 쓰기가 끝난 뒤 실행). 임시 파일 이름은 `<구역>.json.tmp-<pid>-<무작위 8자>`라 이전 비정상 종료의 잔여 파일과 겹치지 않는다. 앱 시작 때 데이터 폴더의 `*.json.tmp-*`를 지운다. 순서: `tmp` 파일 쓰기 → `fsync` → `rename(tmp, 파일)` → 폴더 `fsync`. 어느 단계든 실패하면 `unlink(tmp)`를 시도하고 오류를 호출자에게 올린다. 이전 파일은 `rename` 전까지 그대로다 |
| NFR4.2 저장소 밖 | `assertOutsideRepo(dir)`: 상대 경로면 거부. 경로에서 가장 가까운 **있는** 상위 폴더를 `realpath`하고 남은 부분을 붙여 실제 경로를 만든다. 앱 루트 `realpath` + `sep`로 시작하거나 같으면 거부. 이 검사는 `mkdir`보다 **먼저** 하며, 거부하면 종료 코드 1과 error 한 줄 |
| NFR5.2 로컬 .git 읽기만 | `createReadOnlyGitFs(root, signal)`: isomorphic-git의 fs 인터페이스 중 `readFile`·`readdir`·`stat`·`lstat`·`readlink`만 실제로 넘기고, `writeFile`·`mkdir`·`rmdir`·`unlink`·`rename`·`symlink`·`chmod`는 `ReadOnlyFsError`를 던진다. 쓰는 함수를 부르는 isomorphic-git API(`checkout`, `fetch` 등)는 로컬 출처에 쓰지 않는다(`log`, `readCommit`, `walk`, `resolveRef`만) |
| NFR5.3 복제본만 지움 | `sourceId`는 `^(local|git)-[0-9a-f]{12}$`만 받는다. 지우기 전 `realpath(<데이터 폴더>/repos/<sourceId>)`가 `realpath(<데이터 폴더>/repos)` + `sep`로 시작하는지 확인하고, 아니면 지우지 않고 warn. `rm(..., { recursive: true })`는 링크를 따라가지 않으므로 복제본 안의 링크가 가리키는 바깥 파일은 남는다. `local-` 출처는 복제본이 없어 지울 것이 없다. 다시 읽기·동기화가 진행 중이면 삭제를 미룬다(BR8.4, 신뢰성 설계 "진행 중 출처 제거") |
| NFR5.4 설치 기록 | `createSafeFs(join(homedir(), '.claude'))`로 만든 fs로 `plugins/installed_plugins.json`만 읽는다. 루트 밖을 가리키는 링크는 `OutsideRootError` → 읽지 않고 읽기 문제(`unsafe-path`)로 센다 |

## 리디렉션 규칙 (NFR2.10, BR12.4)

1. **보내기 전 검사**: 요청 URL의 `origin`(스킴 + 호스트 + 포트)이 등록 주소의 `origin`과 다르면 요청을 보내지 않고 `read-error('다른 호스트로 이동')`. 라이브러리가 만든 `Authorization` 머리글이 있어도 다른 출처로는 아무 요청도 가지 않으므로 머리글을 떼어 보낼 일이 없다.
2. **본문**: 라이브러리가 넘기는 `body`(바이트 조각의 비동기 반복자)는 한 번만 읽히므로, 보내기 전에 하나의 `Uint8Array`로 모은다. upload-pack 요청 본문은 원하는 참조 목록이라 작다. 상한 1MB를 넘으면 `read-error`. 모은 본문은 `fetch(url, { method, headers, body, redirect: 'manual', signal })`로 보낸다(본문이 스트림이 아니라 `duplex` 설정이 필요 없음).
3. **3xx 처리**: `Location`을 `new URL(location, 현재 URL)`로 풀어 1번 검사를 다시 한다. 307·308은 같은 메서드와 같은 본문(모아 둔 바이트)으로 다시 보낸다. 301·302·303은 GET이면 GET으로 따라가고, POST면 따라가지 않고 `read-error`(upload-pack POST를 GET으로 바꾸면 Git 요청이 깨지므로). 최대 5번, 넘으면 `read-error`.
4. **응답**: `{ url: 최종 URL, method, statusCode, statusMessage, headers, body }`를 돌려준다. `url`은 마지막으로 따라간 주소다(isomorphic-git이 이후 요청 기준 주소로 씀). `body`는 응답 스트림을 그대로 넘기는 비동기 반복자이고, 바이트를 세어 상한(NFR6.22)과 무응답 타이머(NFR6.9)에 쓴다.
5. **인증(`onAuth`)**: `process.env[tokenEnvVar]`가 비었으면 `undefined`(인증 없이 시도). 있으면 `{ username, password: 토큰 }`. `username`은 등록 주소의 호스트에 `gitlab`이 들어 있으면 `oauth2`, 그 밖(github.com, GitHub Enterprise 등)은 `x-access-token`(BR12.4). isomorphic-git이 이를 Basic `Authorization` 머리글로 만든다. `onAuthFailure`는 다시 묻지 않고 `cancel`을 돌려 `auth-failed`로 끝낸다.

## 데이터 흐름

```mermaid
flowchart LR
  UI[설정 화면] -->|POST /sources: 변수 이름만| API[U2 API]
  API --> REG[출처 등록부]
  REG -->|sources.json: 토큰 없음| STORE[(앱 데이터 폴더 700/600)]
  SYNC[Git 동기화] -->|onAuth: env에서만 읽음| HTTP[동기화별 HTTP 클라이언트]
  HTTP -->|같은 출처만, TLS 검증| HOST[(Git 호스팅)]
  SYNC --> CLONE[(repos/ 복제본)]
  READ[기록 읽기: 읽기 전용 fs] --> CLONE
  READ --> LOCAL[(로컬 출처)]
```

<!-- Text fallback: 설정 화면에서 출처를 등록하면 변수 이름만 API로 가고, 등록부가 토큰 없는 sources.json을 권한 700/600인 앱 데이터 폴더에 저장한다. Git 동기화는 인증 콜백에서만 환경 변수로 토큰을 읽어, 동기화마다 만든 HTTP 클라이언트로 같은 출처에만 TLS 검증을 켠 채 보낸다. 받은 복제본과 로컬 출처는 기록 읽기가 읽기 전용 fs로만 읽는다. -->

## Assumptions & Open Questions

None.
