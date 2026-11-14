# 보안·개인정보 설계 — U31 u31-read-robustness

> 입력: `nfr-requirements/security-requirements.md`(NFR2.311~2.318, 2절 개인정보 판단, 3절 위협), `reliability-requirements.md`(NFR6.316·6.323·6.324), `functional-design/{functional-spec,rules}.md`(BR314, BR315, BR318), 지금 코드(`eslint.config.js` NFR5.1·5.2·11.1 경계, `app-settings/data-dir.ts:78-104` `prepareDataDir`·`isInsideRepo`, `app-settings/sections.ts` 원자 쓰기·깨진 파일 처리, `src/server/http/` 쓰기 경로의 Host·Origin 검사, `main.ts:232·275-281·295`, `source-registry/register.ts:47-51` sourceId).

## 1. 통제 목록

| ID | 통제 | 어디서 | 요구 |
|---|---|---|---|
| SC-1 | 출처 폴더 쓰기 없음. record-reader는 지금처럼 `safe-fs.ts`만 파일 시스템을 만지고 쓰기 함수를 가져오지 않는다(NFR5.1·5.2 경계 그대로) | record-reader | NFR2.311 |
| SC-2 | 캐시 파일 입출력은 `src/server/app-settings/read-cache.ts`에만 둔다. 지금 경계 NFR5.2("쓰기 가능한 fs 함수는 app-settings와 source-registry/git만")를 고치지 않고 따르기 위해서다. 다시 읽기 관리자는 이 모듈의 함수(load, write, remove, clear, sweep)만 부른다 | app-settings | NFR2.311·2.312, NFR11.311 |
| SC-3 | 폴더 `read-cache/` 0700, 파일 0600, 쓰기는 `sections.ts`와 같은 순서(임시 `<이름>.json.tmp-<무작위>` 'wx' 0600 → fsync → 이름 바꾸기 → 폴더 fsync). 폴더가 이미 있으면 `prepareDataDir`처럼 모드를 보고 넓으면 0700으로 좁히고 경고 한 줄을 남긴다. `read-cache` 자체가 심볼릭 링크면 쓰지 않고 캐시를 끈다(경고 한 줄). 앱 데이터 폴더 자체는 `prepareDataDir`가 저장소 안이면 거부한다 | read-cache.ts | NFR2.312 |
| SC-4 | 캐시 형식·검증은 순수 모듈 `src/server/reread/cache-codec.ts`다. 입력은 글자, 출력은 검증된 새 객체 또는 실패 이유다. `JSON.parse`는 reviver 없이 쓴다(검토 Major — 키 검사 reviver는 64 MiB에서 1.1~1.8초로 한도를 넘음). 검증기는 알려진 필드만 골라 새 객체로 복사하고, 자유 키를 갖는 곳(커서 표처럼 키가 경로인 것)은 Map으로 다시 만들며 키 이름에 `__proto__`·`constructor`·`prototype`이 있으면 invalid다. 그래서 알 수 없는 키는 결과 객체에 들어가지 않고, 원형 오염이 생길 자리가 없다. 해석 전 `read-cache.ts`가 lstat으로 일반 파일인지, 64 MiB 이하인지 본다 | cache-codec.ts, read-cache.ts | NFR2.314, NFR2.317 |
| SC-5 | 버림·지우기는 파일 삭제다. 앱 설정처럼 `.broken-*`로 이름을 바꿔 남기지 않는다. 시작 sweep은 `read-cache/`의 항목을 lstat으로 본다. `^[0-9a-f]{16}\.json\.tmp-`인 일반 파일은 지우고, `^[0-9a-f]{16}\.json$`인 일반 파일 가운데 지금 설정의 sourceId 해시에 없는 것(고아)은 지운다. 그 밖의 이름과 심볼릭 링크는 읽지도 지우지도 않고 무시한다(앱이 만든 것이 아님) | read-cache.ts `sweep` | NFR2.314, NFR6.316·6.324 |
| SC-6 | 캐시 쓰기와 지우기의 겹침. 출처마다 쓰기 줄 하나(약속 사슬)와 출처별 표식(토큰)이 있다. 쓰기 계약은 `write(sourceId, text, isCurrent: () => boolean)`이고, `read-cache.ts`는 이름 바꾸기 바로 앞에 `isCurrent()`를 불러 거짓이면 임시 파일을 지우고 끝낸다. 관리자가 넘기는 `isCurrent`는 "쓰기를 예약할 때의 전체 세대 = 지금 세대, 그 출처의 표식 = 지금 표식"이다. [읽기 캐시 지우기]는 전체 세대를 올리고, 출처 삭제는 그 출처의 표식만 새로 발급한다(다른 출처의 쓰기는 버려지지 않음). 같은 sourceId를 지웠다가 다시 더해도 표식이 달라 늦은 쓰기가 통과하지 못한다. 지우기·삭제는 해당 줄이 빌 때까지 기다린 뒤 파일을 지운다 | 관리자 + read-cache.ts | NFR6.323 |
| SC-7 | 새 경로 둘은 지금 쓰기 경로와 같은 Host·Origin 검사, `bodyLimit` 1 KiB, `application/json`만(다른 형식 415). large-files는 `relPath`가 그 출처의 LargeFile 목록에 글자 단위로 같은 값이 있을 때만 받고, 읽기는 목록의 값으로 한다 | u2 라우트 | NFR2.315 |
| SC-8 | 큰 파일 허락은 앱 설정의 새 부분 `large-files`(`sections.ts` 방식, schemaVersion 1, secret-guard 통과)에 둔다. 값은 sourceId(해시), relPath, size, allowedAt이다 | app-settings | NFR2.315, BR314.3 |
| SC-9 | 오류 로그 필드는 순수 함수 `src/server/error-fields.ts` `errorFields(x)` → `{ name, code, kind }` 하나에서 만든다. `unhandledRejection`, `uncaughtException`, 관리자 `logError`, `main.ts`의 시작·종료 오류 줄, 새 읽기·이어 읽기·캐시 경로가 이 함수만 쓴다 | server-entry, reread, read-cache | NFR2.316 |
| SC-10 | 캐시 관련 로그 값은 출처 id(종류 접두사 + 해시), 이유 이름, 바이트·파일 수, ms뿐이다. 파일 경로와 기록 글자는 없다 | 관리자, read-cache.ts | NFR2.313 |
| SC-11 | 자원 상한: 기록 파일 64 MiB(허락 없음), 통째 해석 256 MiB(허락 있음), 조각 4 MiB, 줄 4 MiB, 캐시 64 MiB. 상한 값은 한 곳(`record-reader/limits.ts`, `reread/cache-codec.ts`의 상수)에 둔다 | record-reader, reread | NFR2.317 |
| SC-12 | 127.0.0.1 바인딩, CSP, 토큰 값 미저장, 의존 그대로 | — | NFR2.318 |

## 2. ESLint 경계 (더함)

| 경계 | 내용 | 메시지 |
|---|---|---|
| B1 | `src/server/record-reader/**`는 `app-settings`·`reread`·`snapshot`을 가져오지 않는다(읽기 계층이 캐시나 상태를 모름) | 'record-reader reads records only; it does not import app-settings, reread or snapshot (U31 NFR11.311).' |
| B2 | `src/server/reread/cache-codec.ts`·`src/server/snapshot/freshness.ts`·`src/server/record-reader/audit-chunks.ts`·`src/server/record-reader/progress.ts`·`src/server/error-fields.ts`는 `node:fs`·`fs/promises`·`node:net`을 가져오지 않고, 시계를 직접 읽지 않는다(`Date.now()`·`new Date()`·`performance.now()`, 기존 `clockSelectorsWith` 선택자) | 'U31 pure files take no fs or network imports (NFR9.311).' (시계 선택자는 기존 메시지를 씀) |
| B3 | `src/web/u2-ingestion/read-settings/**`는 정적으로 가져오지 않는다. `no-restricted-imports`는 동적 `import()`를 보지 않으므로 `load.ts`의 동적 import 하나만 통과한다 | 'Load u2 read-settings only through its lazy loader (U31 NFR8.311).' |

`eslint.config.js`는 flat config라, 같은 파일에 걸리는 뒤쪽 블록의 `no-restricted-imports`·`no-restricted-syntax`가 앞쪽 값을 통째로 바꾼다(합쳐지지 않음). 그래서 이렇게 넣는다(검토 Major).

- **B1**: 새 블록을 만들지 않는다. 지금 `src/server/record-reader/**` 블록(1064행 부근, `paths: [...serverPaths(), ...asPaths(FS_MODULES, fsMessage)]`)의 `patterns`에 세 폴더를 더한다. `safe-fs.ts` 블록(1082행 부근)에도 같은 패턴을 더한다.
- **B2**: 다섯 파일만 고르는 새 블록 하나를 둔다. 이 블록은 그 파일들에 앞서 걸리는 모든 블록의 값을 되풀이해 넣는다. 서버 공통 `serverPaths()`·이동한 폴더 메시지, record-reader 두 파일에는 record-reader 블록의 `paths`·`patterns`(B1 포함), 그리고 기존 `clockSelectorsWith(...)`가 여기에 든다. 기존 U4 time-rules·U9·U10 순수 파일 블록과 같은 방식이다.
- **B3**: 지금 `src/web/**` 블록의 `patterns`에 `{ group: ['**/read-settings/*', '!**/read-settings/load.ts'], message }`를 더한다. 그래서 설정 화면은 `./read-settings/load.ts`만 정적으로 가져오고, `load.ts`는 `import('./ReadSettings.tsx')`(동적, 규칙 밖)로 청크를 연다. `read-settings/` 안의 파일끼리는 `./messages.ts`처럼 폴더 이름이 없는 상대 경로라 패턴에 걸리지 않는다. U32 `u11-briefing`의 지연 자리 등록과 같은 방식이다.
- 경계 메시지는 47개에서 50개가 된다. 코드 생성이 `grep -c "message:" eslint.config.js`로 다시 센다. 메시지 개수를 기대하는 시험이 있으면 바꾼다(단언 수 유지).
- `reread/`에는 지금 쓰기 금지 경계가 따로 없다. NFR5.2가 쓰기 함수 가져오기를 app-settings·source-registry/git으로만 묶으므로, 캐시 쓰기를 app-settings에 둔 것(SC-2)으로 경계를 고치지 않는다.

## 3. 시험 설계

| 시험 | 확인하는 것 | 통제 |
|---|---|---|
| S1 | 읽기·캐시·허락 흐름 뒤 출처 폴더의 파일 목록·크기·mtime 그대로 | SC-1 |
| S2 | `read-cache/` 0700, 파일 0600, 이름 모양, 샘플 모드에서 폴더 없음, 쓰기 중 실패 주입 → 이전 파일 그대로 | SC-3 |
| S3 | 캐시 해석: 정상, 버전 다름, 잘린 JSON, 필드 타입 틀림, 범위 밖 숫자, 자유 키 맵의 금지 키 셋, 알 수 없는 필드(결과에 없음), 64 MiB 넘는 stat, 심볼릭 링크 → 각각 이유, 파일 삭제(링크는 무시) | SC-4, SC-5 |
| S4 | 시작: 남은 임시 파일·고아 파일 → 없음, 정상 파일 → 남음, 다른 이름·심볼릭 링크 → 그대로, 넓은 모드의 폴더 → 0700 | SC-3, SC-5 |
| S5 | 쓰기 중 지우기 → 파일 없음, 쓰기 중 출처 삭제 → 그 파일 없음·다른 출처 파일 그대로, 삭제 뒤 같은 sourceId 다시 더함 + 늦은 쓰기 → 파일 없음(가짜 파일 시스템으로 이름 바꾸기 직전에 멈춤) | SC-6 |
| S6 | 두 경로: 다른 Origin 403, 다른 Host 403, 1 KiB 넘음 413, `text/plain` 415, 목록 밖·`..`·절대·NFC/NFD만 다름 → 400, 알 수 없는 출처 404, 읽는 중 지우기 409 | SC-7 |
| S7 | 허락 부분: 저장 0600, schemaVersion, secret-guard 통과, 다시 켜도 남음, 출처 삭제로 지워짐 | SC-8 |
| S8 | 표본 글자를 담은 Error·문자열·일반 객체를 각 로그 경로에 주입 → 로그 전체에 표본 0건, `{ name, code, kind }`만 | SC-9 |
| S9 | 표본 글자를 담은 기록으로 캐시를 만들고 깨뜨리고 지운 뒤 로그 전체에 표본·파일 경로 0건 | SC-10 |
| S10 | 상한 경계(가짜 stat·가짜 핸들): 64 MiB와 +1, 256 MiB와 +1, 줄 4 MiB와 +1, 캐시 64 MiB와 +1 | SC-11 |
| S11 | ESLint 경계 B1~B3(규칙 시험 또는 픽스처), 그리고 같은 파일에 기존 경계(NFR5.1 fs, NFR11.1 index.ts만, 서버 공통 경로)가 그대로 걸리는지 | 2절 |

## 4. 되돌리기 확인 (reliability-requirements.md 되돌리기)

- 지금 `prepareDataDir`(`data-dir.ts:84-104`)는 앱 데이터 폴더 맨 위의 `*.json.tmp-*` 파일만 지운다. 하위 폴더는 보지 않으므로, 옛 버전으로 돌아가도 `read-cache/`는 그대로 남고 읽히지도 지워지지도 않는다.
- 앱 설정 부분은 이름으로 하나씩 읽으므로(`sections.ts`), 옛 버전은 `large-files` 부분 파일을 읽지 않는다.
- 코드 생성에서 시험 하나로 고정한다. 지금 `prepareDataDir`에 `read-cache/`(파일 하나)와 `large-files` 부분 파일이 있는 폴더를 주고, 둘 다 남는지 본다.
