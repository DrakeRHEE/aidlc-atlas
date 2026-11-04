## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-02T13:46:19Z
**Iteration:** 2

**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/security-design.md > 입력 검사 (경로 매개변수 2048자 이하) | 보안 설계는 경로 매개변수를 2048자까지 받는다고 하지만, C2 경로(`/projects/{projectKey}/spaces`, `/spaces/{spaceKey}/intents`, `/intents/{intentKey}`)의 키는 `/`를 포함해 `%2F`로 인코딩되고 한글 이름은 글자당 9자로 늘어난다. 예: `path:`로 시작하는 원격 없는 프로젝트 키나 한글 팀 이름이 든 `intentKey`. Fastify(find-my-way)의 `maxParamLength` 기본값은 100자이고 넘으면 처리기에 닿기 전에 404가 된다. 설계는 이 옵션을 어디서도 올리지 않으므로 긴 키의 인텐트 상세·스페이스 목록이 404(BR4.4 `NOT_FOUND`로 오인됨)가 되어 상세 머리 화면(W4)이 깨진다. | Fastify 생성 옵션 `maxParamLength`를 2048 이상으로 명시하고, 인코딩된 긴 키(한글 이름, `path:` 키, `%2F` 포함)로 `inject` 시험을 한다는 확인 방법을 설계에 넣는다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/reliability-design.md > NFR6.8 출처 10초 제한 (AbortController) | `AbortController`로 "남은 파일 읽기를 멈추게 한다"고 했지만 Node의 `fs.promises.readdir`·`stat`·`realpath`는 `signal` 옵션이 없고, `readFile`의 `signal`도 이미 커널에서 멈춘 읽기를 끊지 못한다. 네트워크 드라이브처럼 멈춘 읽기는 libuv 스레드 풀(기본 4개)을 계속 붙잡는다. 출처 안 동시성이 16이고 출처가 동시에 읽히므로, 멈춘 출처 하나가 풀을 모두 차지해 다른 출처 읽기와 정적 파일 서빙까지 막을 수 있다. 이는 "한 출처의 멈춤은 그 출처에 갇힘"(logical-components.md)과 NFR6.1·NFR6.8의 "나머지로 앱을 띄운다"를 설계가 보장하지 못한다는 뜻이다. 멈춘 출처를 만드는 시험 접점(어디서 읽기를 멈추게 하는지)도 정해져 있지 않다. | 취소는 최선 노력일 뿐임을 명시하고, 스레드 풀 고갈을 막을 방법(예: 출처당 동시성 상한을 풀 크기 이하로 두거나 `UV_THREADPOOL_SIZE` 상향, 또는 출처 읽기를 별도 작업자로 분리)을 하나 고른다. 멈춘 출처를 흉내 내는 시험 접점(읽기 함수 주입)과 타이머 정리도 적는다. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/security-design.md > NFR2.6 의존 취약점 | 요구 NFR2.6과 tech-stack-decisions.md는 `npm run audit` = `npm audit --audit-level=high`(개발 의존 포함)에서 높음 이상이 없어야 한다고 정했다. 설계는 개발 의존을 `critical`에서만 실패하도록 낮추고 실행 의존만 `high`로 둔다. 근거나 승인된 요구 변경 없이 기준이 약해졌고, 같은 파일의 요구 표와도 어긋난다. 팀 규칙도 기준을 통과시키려고 낮추지 말라고 한다. | 요구대로 개발 의존까지 `high` 기준으로 맞추거나, 완화가 필요하면 근거와 함께 nfr-requirements를 먼저 고쳐 요청자 승인을 받는다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/observability-design.md > Q1 로그 모양 | 사람이 읽는 글 출력은 pino 기본 기능이 아니라 `pino-pretty`가 필요한데 tech-stack-decisions.md의 의존 목록에 없다. `npm start`가 쓰는 실행 의존이면 NFR2.6 `--omit=dev` 검사 범위도 달라진다. 또 pino 전송(transport)은 작업자 스레드에서 돌아 `uncaughtException` 뒤 종료나 시작 실패(NFR10.2) 때 마지막 오류 줄이 유실될 수 있다. | `pino-pretty` 의존의 분류(실행/개발)를 정하고, 같은 스레드의 동기 스트림을 쓸지 종료 전 flush를 어떻게 할지 적는다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/observability-design.md > NFR6.4 로그 수준 | "요청마다의 기록은 debug"라고 했으나 Fastify의 기본 요청 로그(`incoming request`·`request completed`)는 info 수준이다. 이를 debug로 내리는 방법(`disableRequestLogging`과 직접 훅 등)이 없어 info에서도 요청 줄이 나온다. | 요청 로그를 debug로만 남기는 구체 방법을 적는다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/security-design.md > NFR5.1 읽기만 / NFR2.8 Git 미실행 | `no-restricted-imports`의 `importNames`로 쓰기 API 6개만 막으면 `createWriteStream`, `copyFile`, `unlink`, `rmdir`, `truncate`, `chmod`, `utimes`, `cp`, `symlink`가 빠지고, `import fs from 'node:fs'`의 기본 가져오기와 `fs`·`fs/promises`·`child_process`(`node:` 없는 표기)도 별도 지정이 필요하다. 동적 `import()`는 이 규칙이 검사하지 않는다. 방어가 사실상 마지막 해시 비교 시험에 기댄다. | 거부 목록 대신 읽기 전용 감싸개 모듈 하나만 `node:fs`를 가져오게 허용 목록으로 바꾸거나, 규칙 대상(모든 표기·기본 가져오기·네임스페이스)을 명시한다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/security-design.md > NFR2.8 | 요구는 따라간 경로가 "`.git` 폴더 안의 `config` 파일 하나"여야 한다고 했으나 설계는 "파일 이름이 `config`인지"만 확인한다. `gitdir:` 대상이 임의 폴더면 그 안의 `config`(예: 다른 도구의 설정 파일)를 열게 된다. 상대 경로 `gitdir:`·`commondir`를 어디 기준으로 푸는지도 없다. | 실제 경로가 `.git` 폴더(또는 `.git/worktrees/<이름>`) 아래인지 확인하는 규칙과 상대 경로 해석 기준을 적는다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/reliability-design.md > 처리기 오류 | `setErrorHandler`만 정의되어 있다. 없는 API 경로(Fastify 기본 404 본문)와 Fastify가 만드는 4xx 오류(URL 길이 초과 등, "그 밖은 500"으로 처리됨)는 C1 오류 모양을 따르지 못하고 오분류된다. | `setNotFoundHandler`로 C1 `NOT_FOUND`를 주고, 오류의 `statusCode`가 4xx면 그 상태와 코드를 유지한다고 적는다. | Resolved (reviewer) |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/security-design.md > NFR2.2 Host 검사 / NFR2.5 CSP | `npm run dev`는 문서화된 명령인데, Vite 프록시가 기본 설정이면 Host가 `127.0.0.1:5173`으로 가서 모든 API가 `FORBIDDEN_ORIGIN`이 된다. 또 Vite의 `assetsInlineLimit` 기본값은 작은 자원을 `data:`로 넣는데 CSP `default-src 'self'`는 이를 막으며, 완화 허용은 `style-src`뿐이다. | 개발 프록시의 `changeOrigin` 처리와 `assetsInlineLimit: 0`(또는 허용할 CSP 항목)을 설계에 적는다. | Resolved (reviewer) |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/performance-design.md > NFR1.3·NFR1.4 색인 | 색인이 `orgKey → 프로젝트`, `projectKey → 팀`, `spaceKey → 인텐트`와 전체 정렬 배열뿐인데, 조직·프로젝트 단위의 인텐트 목록(`/intents?orgKey=`)과 BR4.6의 `total`을 "상수 시간으로 자른다"고 한 부분은 이 색인으로 설명되지 않는다. 또 `ATLAS_LOG_FORMAT`이 logical-components.md의 설정 목록에 없다. | 조직·프로젝트별 정렬된 인텐트 색인(또는 전체 배열 필터)을 명시하고 설정 목록을 맞춘다. | Resolved (reviewer) |
| R-11 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/security-design.md > NFR2.5 글자 그리기·헤더 | `assetsInlineLimit: 0`은 Vite가 새로 인라인하는 자원만 막는다. 이미 `url(data:...)`가 들어 있는 Cloudscape 배포 CSS에는 효과가 없어서 `default-src 'self'` 아래 `img-src`가 막힐 수 있다. 그런데 허용하는 완화는 `style-src` 하나뿐이라고 못박아 두어, 구현 중 위반이 나면 설계와 충돌한다. | 끝-끝 시험에서 `data:` 이미지 위반이 나면 `img-src 'self' data:`를 두 번째 허용 완화로 쓸 수 있다고 적는다. 판정은 위반 0건이라는 기존 기준을 유지한다. | New |
| R-12 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/reliability-design.md > 처리기 오류 (`setNotFoundHandler`) | `/api` 밖 모든 경로에 `index.html`을 돌려주면 없는 정적 자원(`/assets/x.js`)도 HTML과 200으로 응답한다. 배포 후 오래된 해시 파일을 요청하면 스크립트 구문 오류로 나타나 원인 찾기가 어렵다. | 파일 확장자가 있거나 `/assets/` 아래인 경로는 404 `NOT_FOUND`로 두고, 확장자 없는 화면 경로만 `index.html`로 돌려준다고 명시한다. | New |
| R-13 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/security-design.md > NFR2.8 Git 미실행 | 서브모듈의 `.git` 파일은 `gitdir: ../.git/modules/<이름>`을 가리키고 `commondir`가 없다. 최종 폴더 이름이 `.git`이 아니라서 규칙대로면 원격 없음으로 처리되어, 원격 주소 기반 프로젝트 키(BR2.3)가 조용히 달라진다. | 서브모듈 형태를 허용할지(예: 경로에 `.git/modules/`가 든 경우) 아니면 원격 없음으로 보는 것이 의도인지 한 줄로 명시하고, 후자면 `ReadIssue`로 남기게 한다. | New |

> R-01 Reviewer note: security-design.md 경로 매개변수 길이 행이 `maxParamLength: 20000`(디코딩 전)과 디코딩 뒤 2048자 초과 400 `INVALID_INPUT`을 정의했다. 2048자 x 9자 = 18432 < 20000이라 산식이 맞다.

> R-02 Reviewer note: reliability-design.md NFR6.8이 취소 불가를 인정하고, 제한 뒤 새 읽기 중단, 출처당 동시 읽기 2개, `UV_THREADPOOL_SIZE=16`로 출처 하나가 붙잡는 자리를 2개로 묶었다. 멈춘 출처 1개 + 정상 출처 시험도 명시됐다. U1 규모(출처 몇 개, 로컬 디스크)에서 성립한다.

> R-03 Reviewer note: NFR2.6 행이 실행·개발 의존 모두 `--audit-level=high`로 요구와 일치한다.

> R-04 Reviewer note: observability-design.md Q1 행이 `pino-pretty`를 같은 스레드 스트림으로, JSON은 `pino.destination({ sync: true })`로 쓰고, tech-stack-decisions.md에도 `pino-pretty`가 실려 있다.

> R-05 Reviewer note: `disableRequestLogging: true` + `onResponse` 훅 debug 한 줄로 정리됐다.

> R-06 Reviewer note: `no-restricted-imports`(`child_process`, `node:child_process`, `worker_threads`)와 동적 `import()`·`require()`용 `no-restricted-syntax`로 보강됐고, `fs` 쓰기 금지는 `safe-fs.ts` 단일 입구로 바뀌었다.

> R-07 Reviewer note: gitdir 상대 경로 기준(워크스페이스 루트), commondir 기준(gitdir), 최종 폴더 이름이 `.git`일 때만 `config`를 읽는 범위가 정의됐다. 다만 아래 새 지적 3을 참고한다.

> R-08 Reviewer note: reliability-design.md 처리기 오류 절이 `setNotFoundHandler`와 4xx 코드 유지 `setErrorHandler`를 정의했다.

> R-09 Reviewer note: 개발 모드(`ATLAS_DEV=1`일 때만 Vite 주소 허용, `changeOrigin: false`)와 `assetsInlineLimit: 0`이 정의됐다. 남은 위험은 아래 새 지적 1이다.

> R-10 Reviewer note: 색인이 네 수준 정렬 배열이고 `total`은 거른 배열의 길이로 명시됐으며, `ATLAS_LOG_FORMAT`이 logical-components.md 설정 목록에 들어갔다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage nfr-design | `{"pass":true,"gaps":[],"orphans":[],"missing_from_table":[],"missing_from_upstream_ids":[],"invalid_entries":[],"invalid_targets":[],"findings_count":0}` | 추적성 누락·고아 항목 없음. |

### Summary

열린 이전 지적 10건은 모두 반영되었고, 고친 내용에서 새로 생긴 Critical·Major 결함은 찾지 못했다. 남은 것은 Minor 3건(CSP `data:` 이미지, SPA 대체 응답 범위, 서브모듈 gitdir)이며 구현 단계에서 처리할 수 있어 READY로 본다.
