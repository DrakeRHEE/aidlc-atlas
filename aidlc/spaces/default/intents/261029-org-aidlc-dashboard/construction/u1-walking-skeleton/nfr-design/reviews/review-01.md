## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-02T13:41:02Z
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/security-design.md > 입력 검사 (경로 매개변수 2048자 이하) | 보안 설계는 경로 매개변수를 2048자까지 받는다고 하지만, C2 경로(`/projects/{projectKey}/spaces`, `/spaces/{spaceKey}/intents`, `/intents/{intentKey}`)의 키는 `/`를 포함해 `%2F`로 인코딩되고 한글 이름은 글자당 9자로 늘어난다. 예: `path:`로 시작하는 원격 없는 프로젝트 키나 한글 팀 이름이 든 `intentKey`. Fastify(find-my-way)의 `maxParamLength` 기본값은 100자이고 넘으면 처리기에 닿기 전에 404가 된다. 설계는 이 옵션을 어디서도 올리지 않으므로 긴 키의 인텐트 상세·스페이스 목록이 404(BR4.4 `NOT_FOUND`로 오인됨)가 되어 상세 머리 화면(W4)이 깨진다. | Fastify 생성 옵션 `maxParamLength`를 2048 이상으로 명시하고, 인코딩된 긴 키(한글 이름, `path:` 키, `%2F` 포함)로 `inject` 시험을 한다는 확인 방법을 설계에 넣는다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/reliability-design.md > NFR6.8 출처 10초 제한 (AbortController) | `AbortController`로 "남은 파일 읽기를 멈추게 한다"고 했지만 Node의 `fs.promises.readdir`·`stat`·`realpath`는 `signal` 옵션이 없고, `readFile`의 `signal`도 이미 커널에서 멈춘 읽기를 끊지 못한다. 네트워크 드라이브처럼 멈춘 읽기는 libuv 스레드 풀(기본 4개)을 계속 붙잡는다. 출처 안 동시성이 16이고 출처가 동시에 읽히므로, 멈춘 출처 하나가 풀을 모두 차지해 다른 출처 읽기와 정적 파일 서빙까지 막을 수 있다. 이는 "한 출처의 멈춤은 그 출처에 갇힘"(logical-components.md)과 NFR6.1·NFR6.8의 "나머지로 앱을 띄운다"를 설계가 보장하지 못한다는 뜻이다. 멈춘 출처를 만드는 시험 접점(어디서 읽기를 멈추게 하는지)도 정해져 있지 않다. | 취소는 최선 노력일 뿐임을 명시하고, 스레드 풀 고갈을 막을 방법(예: 출처당 동시성 상한을 풀 크기 이하로 두거나 `UV_THREADPOOL_SIZE` 상향, 또는 출처 읽기를 별도 작업자로 분리)을 하나 고른다. 멈춘 출처를 흉내 내는 시험 접점(읽기 함수 주입)과 타이머 정리도 적는다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/security-design.md > NFR2.6 의존 취약점 | 요구 NFR2.6과 tech-stack-decisions.md는 `npm run audit` = `npm audit --audit-level=high`(개발 의존 포함)에서 높음 이상이 없어야 한다고 정했다. 설계는 개발 의존을 `critical`에서만 실패하도록 낮추고 실행 의존만 `high`로 둔다. 근거나 승인된 요구 변경 없이 기준이 약해졌고, 같은 파일의 요구 표와도 어긋난다. 팀 규칙도 기준을 통과시키려고 낮추지 말라고 한다. | 요구대로 개발 의존까지 `high` 기준으로 맞추거나, 완화가 필요하면 근거와 함께 nfr-requirements를 먼저 고쳐 요청자 승인을 받는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/observability-design.md > Q1 로그 모양 | 사람이 읽는 글 출력은 pino 기본 기능이 아니라 `pino-pretty`가 필요한데 tech-stack-decisions.md의 의존 목록에 없다. `npm start`가 쓰는 실행 의존이면 NFR2.6 `--omit=dev` 검사 범위도 달라진다. 또 pino 전송(transport)은 작업자 스레드에서 돌아 `uncaughtException` 뒤 종료나 시작 실패(NFR10.2) 때 마지막 오류 줄이 유실될 수 있다. | `pino-pretty` 의존의 분류(실행/개발)를 정하고, 같은 스레드의 동기 스트림을 쓸지 종료 전 flush를 어떻게 할지 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/observability-design.md > NFR6.4 로그 수준 | "요청마다의 기록은 debug"라고 했으나 Fastify의 기본 요청 로그(`incoming request`·`request completed`)는 info 수준이다. 이를 debug로 내리는 방법(`disableRequestLogging`과 직접 훅 등)이 없어 info에서도 요청 줄이 나온다. | 요청 로그를 debug로만 남기는 구체 방법을 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/security-design.md > NFR5.1 읽기만 / NFR2.8 Git 미실행 | `no-restricted-imports`의 `importNames`로 쓰기 API 6개만 막으면 `createWriteStream`, `copyFile`, `unlink`, `rmdir`, `truncate`, `chmod`, `utimes`, `cp`, `symlink`가 빠지고, `import fs from 'node:fs'`의 기본 가져오기와 `fs`·`fs/promises`·`child_process`(`node:` 없는 표기)도 별도 지정이 필요하다. 동적 `import()`는 이 규칙이 검사하지 않는다. 방어가 사실상 마지막 해시 비교 시험에 기댄다. | 거부 목록 대신 읽기 전용 감싸개 모듈 하나만 `node:fs`를 가져오게 허용 목록으로 바꾸거나, 규칙 대상(모든 표기·기본 가져오기·네임스페이스)을 명시한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/security-design.md > NFR2.8 | 요구는 따라간 경로가 "`.git` 폴더 안의 `config` 파일 하나"여야 한다고 했으나 설계는 "파일 이름이 `config`인지"만 확인한다. `gitdir:` 대상이 임의 폴더면 그 안의 `config`(예: 다른 도구의 설정 파일)를 열게 된다. 상대 경로 `gitdir:`·`commondir`를 어디 기준으로 푸는지도 없다. | 실제 경로가 `.git` 폴더(또는 `.git/worktrees/<이름>`) 아래인지 확인하는 규칙과 상대 경로 해석 기준을 적는다. | New |
| R-08 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/reliability-design.md > 처리기 오류 | `setErrorHandler`만 정의되어 있다. 없는 API 경로(Fastify 기본 404 본문)와 Fastify가 만드는 4xx 오류(URL 길이 초과 등, "그 밖은 500"으로 처리됨)는 C1 오류 모양을 따르지 못하고 오분류된다. | `setNotFoundHandler`로 C1 `NOT_FOUND`를 주고, 오류의 `statusCode`가 4xx면 그 상태와 코드를 유지한다고 적는다. | New |
| R-09 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/security-design.md > NFR2.2 Host 검사 / NFR2.5 CSP | `npm run dev`는 문서화된 명령인데, Vite 프록시가 기본 설정이면 Host가 `127.0.0.1:5173`으로 가서 모든 API가 `FORBIDDEN_ORIGIN`이 된다. 또 Vite의 `assetsInlineLimit` 기본값은 작은 자원을 `data:`로 넣는데 CSP `default-src 'self'`는 이를 막으며, 완화 허용은 `style-src`뿐이다. | 개발 프록시의 `changeOrigin` 처리와 `assetsInlineLimit: 0`(또는 허용할 CSP 항목)을 설계에 적는다. | New |
| R-10 | Minor | aidlc/spaces/default/intents/261029-org-aidlc-dashboard/construction/u1-walking-skeleton/nfr-design/performance-design.md > NFR1.3·NFR1.4 색인 | 색인이 `orgKey → 프로젝트`, `projectKey → 팀`, `spaceKey → 인텐트`와 전체 정렬 배열뿐인데, 조직·프로젝트 단위의 인텐트 목록(`/intents?orgKey=`)과 BR4.6의 `total`을 "상수 시간으로 자른다"고 한 부분은 이 색인으로 설명되지 않는다. 또 `ATLAS_LOG_FORMAT`이 logical-components.md의 설정 목록에 없다. | 조직·프로젝트별 정렬된 인텐트 색인(또는 전체 배열 필터)을 명시하고 설정 목록을 맞춘다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| aidlc engine sensor-traceability --stage nfr-design | `{"pass":true,"gaps":[],"orphans":[],"missing_from_table":[],"missing_from_upstream_ids":[],"invalid_entries":[],"invalid_targets":[],"findings_count":0}` | 추적 표는 구조상 통과한다. 위 지적은 구조가 아니라 도구·API 가정의 정확성에 관한 것이다. |

### Summary

NFR 대응 표는 요구 ID를 빠짐없이 덮지만, Fastify `maxParamLength` 기본값(100자)이 C2의 긴 경로 키를 404로 만들고, 멈춘 읽기를 `AbortController`로 끊을 수 없어 스레드 풀 고갈로 출처 격리가 깨질 수 있으며, 감사 기준이 요구보다 약해졌다. 세 가지 Major를 고치기 전에는 구현 쪽에서 추측 없이 만들 수 없다.
