# 보안 설계 — U15 플러그인 기록 읽기

> 입력: 이 단위의 `nfr-requirements/security-requirements.md`(NFR2.151~NFR2.156, NFR4.151, NFR5.151, NFR11.151), `observability-requirements.md`(NFR2.157), `functional-design/rules.md`(BR107~BR114), `inception/contract-design/contract-summary.md`(C30·C31), 지금 코드 `src/server/record-reader/{safe-fs.ts, context.ts, extras.ts, trace.ts}`(`createSafeFs`, `openInside`, `OutsideRootError`, 한도 읽기 방식), `src/server/source-registry/register.ts`, `src/server/u2-ingestion/routes.ts`, `eslint.config.js`.

## 1. 읽기 경로 (NFR2.151)

- 플러그인 폴더 출처의 읽기는 `readOneSource` 안에서 `readWorkspace`(그리고 `aidlc/spaces`를 요구하는 `probeWorkspace`)를 부르기 **전에** 갈라진다. 그 출처의 `run.fs`(동시 2개 제한·멈춤 신호·시험용 `fsFor`가 걸린 fs)를 `rootedFs(run.fs, location, await run.fs.realpath(location))`로 감싸 `SourceContext`(`cursors: run.ctxCursors`)를 만든다. `createSafeFs`로 새 fs를 만들지 않는다. 이 출처의 모든 읽기(목록, `lstat`, `realpath`, 파일 열기)는 이 rooted fs로만 한다.
- 하위 항목을 훑는 순서:
  1. `readdir(root)`로 목록을 얻는다.
  2. 이름이 `.`으로 시작하거나 `dist`인 항목은 버린다.
  3. 나머지 항목마다 `lstat`을 한다. 디렉터리도 링크도 아니면 버린다.
  4. `realpath`를 구한다. 루트 밖이면 `unsafe-path`, 루트 자신이면 건너뛴다. 이미 본 실제 경로면 건너뛴다(고리 방지, `Set<realPath>`).
  5. 그 실제 경로 아래 고정 이름만 이어 붙여 읽는다: `.aidlc-plugin/plugin.json`, `stages/<phase>/*.md`, `contributions/<phase>/*.md`.
  6. `stages/`, `contributions/`, 각 `<phase>/` 폴더도 들어가기 전에 `realpath`로 루트 안인지 한 번 확인한다(지금 `trace.ts`의 `insideRoot`와 같음). 밖이면 `unsafe-path` 하나를 더하고 그 폴더를 통째로 건너뛴다.
  7. `readdir` 항목 중 `isFile`인 것만 연다(FIFO·장치 파일이 막히지 않게). `plugin.json` 자리가 폴더이면 `unreadable-file` 하나다.
- 페이즈 폴더 이름과 파일 이름은 `readdir` 결과에서만 온다. `/`·`..`·빈 이름·숨김 이름은 버린다.
- 하니스 세 파일(`tools/data/plugin-compose-*.json`, `harness.json`, `stage-graph.json`)은 지금 워크스페이스 `SourceContext.fs`로 읽는다. `.claude`일 때만 읽는다.

## 2. 한도 읽기 (NFR2.152, NFR2.156)

`plugins.ts` 안의 함수 둘이 모든 새 읽기를 맡는다. 지금 `trace.ts`와 같은 방식이다.

| 함수 | 하는 일 |
|---|---|
| `readLimitedJson(fs, path, limit)` | `openInside` → `handle.stat().size`가 한도보다 크면 `too-large` → `handle.read(0, min(size, limit + 1))` → 읽은 길이가 한도를 넘으면 `too-large` → UTF-8 해석 → `JSON.parse` 실패면 `invalid-json` → finally close |
| `readFrontmatterHead(fs, path)` | `openInside` → `read(0, 16 * 1024)`(파일 크기와 상관없이) → 첫 줄이 `---`이고 그 뒤 16KB 안에 닫는 `---` 줄이 있으면 그 사이 블록, 없으면 `too-large` → finally close |

- 읽은 길이 확인: `handle.read`는 `min(size, limit + 1)`만큼만 읽으므로 과다 읽기는 없다. "읽은 길이가 한도를 넘으면 `too-large`" 분기는 `stat` 뒤 파일이 커진 경우를 위한 방어용이고, 크기를 거짓말하는 fs 대역 시험으로 덮는다.
- 한도 상수: `MAX_PLUGIN_MANIFEST_BYTES = 64KB`, `FRONTMATTER_HEAD_BYTES = 16KB`, `MAX_COMPOSE_STAMP_BYTES = 16KB`, `MAX_STAGE_GRAPH_BYTES = 2MB`, `MAX_PLUGINS_PER_FOLDER = 200`, `MAX_FILES_PER_PLUGIN_KIND = 200`, `MAX_COMPOSE_STAMPS = 200`. 모두 `plugins.ts`에서 내보내고, 시험이 경계 값을 이 상수로 만든다.
- frontmatter에서는 `slug:`와 `target:` 두 줄만 찾는다. 값의 앞뒤 공백과 따옴표 한 쌍만 걷는다. 다른 YAML 문법은 해석하지 않는다.
- JSON 결과는 필요한 필드만 새 객체에 복사한다. `__proto__`·`constructor` 같은 키는 복사하지 않으므로 오염이 없다. 글자 값에서는 제어 문자(U+0000~U+001F, U+007F)를 뺀다.

## 3. 등록 입력 (NFR2.153)

- `registerBody.kind` 열거에 `plugin-folder`를 더하고, 라우트 body 타입과 `RegisteredSourceKind`에도 더한다.
- 저장 구역 파서: `src/server/app-settings/index.ts`의 `parseRegistration`은 지금 `local`·`git-hosting`이 아니면 `null`을 돌려주고, `parseSources`는 항목 하나가 `null`이면 구역 전체를 깨진 것으로 본다. 그래서 `parseRegistration`이 `plugin-folder`도 받게 고친다. 이를 고치지 않으면 플러그인 폴더를 한 번 저장한 뒤 다음 등록·삭제·재시작에서 모든 등록이 복구 경로로 빠진다. 시험: 저장 → 재시작(다시 읽기) → 같은 등록이 남음.
- `kind`로 갈라지는 다른 곳도 고친다(영향 목록, logical-components.md 3절): `reread/manager.ts`의 Git 분기(플러그인 폴더는 Git 동기화 대상이 아님), `register.ts`의 `kindRank`·`assignRoles`(플러그인 폴더는 역할 후보에서 뺌), `u3-hierarchy-people/directory.ts`의 `ProjectSourceKind`(플러그인 폴더는 프로젝트 출처가 아님).
- `validateRegistration`에 `plugin-folder` 분기를 둔다. 검사 순서는 지금 `local` 분기와 같다(절대 경로, 2,048자, NUL, 디렉터리 존재). `aidlc/spaces` 검사만 뺀다. 비어 있지 않은 `tokenEnvVar`는 `invalid-token-var`로 거절한다.
- `sourceIdFor`는 종류 → 접두어 표(`local` → `local`, `git-hosting` → `git`, `plugin-folder` → `plugin`)로 바꾼다. `SOURCE_ID_PATTERN`도 `plugin`을 받게 넓힌다.

## 4. 응답·로그 (NFR2.154, NFR2.157)

- 샘플 줄의 `location`은 `demo/plugins` 고정 글자다(앱 루트 절대 경로를 넣지 않음).
- `ReadIssue.filePath`는 출처 루트 기준 POSIX 상대 경로만 쓴다. 지금 `relPath` 규칙과 같다.
- 새 코드는 `catch`에서 오류를 이유 코드로만 바꾼다. 오류 메시지와 스택은 로그·응답·이슈에 넣지 않는다. 지금 `OutsideRootError`의 메시지에는 절대 경로가 들어 있기 때문이다.
- 읽기 끝 로그 한 줄에는 수만 더한다(observability-design.md).

## 5. 조회 전용·경계 (NFR5.151, NFR11.151)

- 새 파일 둘(`plugins.ts`, `harness-plugins.ts`)은 `src/server/record-reader/` 안에 둔다. 그래서 지금 ESLint record-reader 블록(쓰기 fs 금지, fs는 `safe-fs.ts`로만)이 그대로 걸린다.
- 다른 단위는 `record-reader/index.ts`와 `src/shared/contracts/records.ts` 모양만 본다.

## 6. 샘플 데이터 (NFR4.151)

- 샘플 플러그인 폴더(`demo/plugins/`), 하니스 파일, studio 워크스페이스는 지어낸 값만 쓴다. 작성자는 `Demo Author`류, 이메일은 `@example.com`, URL은 `https://github.com/demo-*`다.
- 지금 저장소 검사 시험의 검사 대상 경로에 `demo/plugins/`를 더한다.

## Assumptions & Open Questions

- [assumption] frontmatter의 `slug:`·`target:`는 한 줄 값이다(실측 플러그인 그대로). 여러 줄 값은 읽지 않고 건너뛴다(`unreadable-file`).
