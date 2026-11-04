# 코드 생성 계획 — U1 걷는 뼈대

## Summary

- Builds: 명령 하나(`npm start`)로 뜨는 로컬 앱의 뼈대 — 데모 기록 읽기 → 조직·프로젝트·팀·인텐트 계층 → `127.0.0.1` JSON API → Cloudscape 탐색 트리·인텐트 목록·상세 머리
- Touches: 새로 `package.json`, 설정 파일들, `src/server/**`, `src/web/**`, `src/shared/**`, `demo/workspaces/**`, `tests/u1-walking-skeleton/**`, `tests/e2e/u1-walking-skeleton/**`, `README.md`; 기존 `.gitignore`에 빌드 산출물 줄 추가
- Tests: Vitest 단위·통합 약 85개(구성 요소 13개 × 5~8개) + Playwright 끝-끝 6개(접근성·CSP·시간 포함)

## 입력과 방식

> 입력: `construction/u1-walking-skeleton/functional-design/`(entities.md, rules.md BR1.1~BR5.7, functional-spec.md W1~W5), `construction/u1-walking-skeleton/nfr-requirements/`(tech-stack-decisions.md 등), `construction/u1-walking-skeleton/nfr-design/`(logical-components.md, security-design.md, performance-design.md, reliability-design.md, observability-design.md), `construction/u1-walking-skeleton/infrastructure-design/`(infrastructure-specification.md, cicd-pipeline.md), `inception/contract-design/contract-summary.md`(C1, C2, C9, C13, C14), `inception/units-generation/unit-of-work.md`, `inception/requirements-analysis/requirements.md`.
>
> 방식: 테스트 후작성(test-after). 층마다 구현한 뒤 같은 단계 안에서 그 층의 테스트를 쓰고 돌린다. GitHub Actions 파일은 뒤의 CI Pipeline 단계가 만든다.

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "team",
  "ordering": "테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.",
  "scope": "mvp",
  "test_strategy": "standard",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra`, `classic` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    },
    {
      "layer": "team",
      "text": "- **Methodology**: test-after\n- **Methodology evidence**: 요청자가 \"기능을 만든 뒤 같은 작업 단위 안에서 테스트 작성\"을 골랐다(Q4 = A). 1인 + AI로 약 한 달이라는 일정과, 화면·데이터 형식이 요구사항·설계 단계에서 아직 바뀔 수 있다는 점에서 구현 뒤 테스트가 부담이 가장 적다. TDD와 섞어 쓰는 방식은 선택하지 않았다.\n- **Ordering**: 테스트 가능한 각 층(수집·해석, 집계, 화면)을 먼저 구현한 뒤, 같은 작업 단위(Bolt) 안에서 그 층의 테스트를 작성하고 실행한다.\n- 테스트는 매 Bolt의 정식 산출물이다. 테스트 없는 Bolt는 완료로 보지 않는다.\n- **줄 커버리지 80% 이상**을 지킨다. 이 기준은 단계를 통과시키려고 낮추지 않는다. (Q5)\n- 검사는 두 겹이다: (1) Bolt를 `main`에 병합하기 전에 로컬에서 린트·테스트·커버리지 검사를 돌리고, (2) `main`을 GitHub에 푸시하면 GitHub Actions에서 같은 검사를 다시 돌린다. (Q5)\n- 현재 테스트 전략(Test Strategy)은 `Standard`이며, 테스트의 양과 종류는 이 전략을 따른다. 범위 기준은 여기에 더해질 뿐 줄이지 않는다.\n- 데모 데이터는 실제 AI-DLC 기록 형식으로 만들어 수집 기능의 테스트 데이터로도 쓴다. 실제 사내 데이터는 테스트 데이터로도 저장소에 넣지 않는다(`discovered-rules.md`의 Forbidden 규칙, Q10).\n- 테스트·커버리지 도구는 기술 스택이 정해지는 단계에서 그 언어의 표준 도구로 정한다."
    }
  ],
  "obligations": {
    "strategy": "standard",
    "strategy_volume": [
      "Five to eight tests per component.",
      "Unit tests plus integration tests for key boundaries.",
      "Add E2E, performance, or security tests when requirements demand them."
    ],
    "scope_floor": [
      "Meet an 80% line-coverage floor.",
      "Run the selected tests in CI before merge."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:e8035f40ac69659d050516d32264c57494c60a7a35f607150d87bce8356aebdc",
  "contract_sha256": "sha256:a9bf2f001b3b78e9cee0ff656fbd6e631dea2b2136e1b9421bbdd5e1b7955ca0"
}
```

## 단계

### Step 1: 프로젝트 틀과 운영 설정
- [x] `package.json`: `"type": "module"`, `"engines": { "node": ">=22" }`, 스크립트 `start`, `build`, `serve`(`UV_THREADPOOL_SIZE=16`을 설정하고 `dist/server/main.js` 실행), `dev`, `lint`, `typecheck`, `test`, `test:e2e`, `verify`, `audit`(tech-stack-decisions.md 명령 표). 실행 의존: fastify, @fastify/static, pino, pino-pretty, react, react-dom, @cloudscape-design/components, @cloudscape-design/global-styles. 개발 의존: typescript, vite, @vitejs/plugin-react, vitest, @vitest/coverage-v8, @testing-library/react, @testing-library/user-event, jsdom, @playwright/test, @axe-core/playwright, eslint, typescript-eslint, eslint-plugin-react, eslint-plugin-react-hooks, prettier, eslint-config-prettier. 설치 뒤 `package-lock.json` 커밋
- [x] `tsconfig.json`(strict, 공유 기본), `tsconfig.server.json`(`src/server`, `src/shared` → `dist/server`), `tsconfig.web.json`(`src/web`, `src/shared`, DOM)
- [x] `.prettierrc`, `eslint.config.js`: typescript-eslint 권장, react·react-hooks, `react/no-danger` 오류, `no-restricted-imports` 경계 규칙(NFR11.1: `src/server/record-reader/` 밖에서 내부 파일 금지 / NFR5.1: record-reader 안에서 `safe-fs.ts` 말고 `fs`·`node:fs`·`fs/promises`·`node:fs/promises` 금지 / NFR2.8: `src/server/` 전체에서 `child_process`·`node:child_process`·`worker_threads` 금지), 같은 이름의 동적 `import()`·`require()`를 막는 `no-restricted-syntax`
- [x] 기존 `.gitignore`에 `node_modules/`, `dist/`, `coverage/`, `playwright-report/`, `test-results/`, `.atlas-build-stamp` 줄을 더한다(사람의 파일이지만 빌드 산출물이 커밋되지 않게 하려면 필요함. 기존 줄은 그대로 둠)
- [x] 폴더 틀: `src/server/{main.ts,log.ts,config.ts,http/,record-reader/,source-registry/,org-directory/,snapshot/,u1-walking-skeleton/}`, `src/web/{main.tsx,app-shell/,u1-walking-skeleton/,api/}`, `src/shared/contracts/`(logical-components.md)

### Step 2: 시험 도구 준비와 단위 범위 명령
- [x] `vitest.config.ts`: 두 프로젝트 — `server`(node 환경, `tests/u1-walking-skeleton/server/**`), `web`(jsdom, `tests/u1-walking-skeleton/web/**`). 커버리지 v8, `include: src/**`, 기준값 `lines: 80`(전체 기준, 낮추지 않음)
- [x] `playwright.config.ts`: `testDir: tests/e2e`, chromium 하나, `webServer`가 `npm run build && ATLAS_DEMO_SELF=off ATLAS_PORT=4781 npm run serve`를 띄우고 `/api/v1/health`를 기다림, `CI=true`면 시간 판정 2배
- [x] 빈 시험 한 개로 `npx vitest run tests/u1-walking-skeleton`이 도는지 확인(unit-test-instructions.md의 명령)

### Step 3: 데이터 층 — 고정 데모 기록 구현 (US1.4, BR3.1~BR3.4)
- [x] `demo/workspaces/orders/`: `atlas-workspace.json`(`remote: https://github.com/demo-platform/orders`), `.claude/tools/data/aidlc-stamp.json`(데모 값), `aidlc/spaces/default/intents/intents.json` + 인텐트 2개(in-flight 1, complete 1)의 `aidlc-state.md`(State Version 8) + 빈 `audit/`, `aidlc/spaces/payments/` 인텐트 1개(in-flight)
- [x] `demo/workspaces/insights/`: 표식 `https://github.com/demo-data/insights`, `default` 인텐트 2개(complete 1, in-flight 1)
- [x] `demo/workspaces/sandbox/`: 표식·Git 없음, `default` 인텐트 1개(in-flight), `experiments`는 `intents.json` 없음(인텐트 없는 팀)
- [x] 이름은 지어낸 것, 이메일은 `example.com`만(BR3.2)

### Step 4: 데이터 층 — 시험
- [x] `tests/u1-walking-skeleton/server/demo-data.test.ts`: 데모 파일 전체에서 허용되지 않은 이메일·URL이 없음(NFR4.1), 합계(조직 2 + 미분류, 프로젝트 3, 팀 5, 인텐트 6 = in-flight 4·complete 2), 모든 `intents.json`이 JSON 배열, 모든 상태 파일이 State Version 8, 표식 파일 형식, sandbox에 `.git`·표식 없음 — 6개

### Step 5: 저장소 층 — 기록 읽기 구현 (US1.1, BR1.1~BR1.8, BR2.1, BR2.2, BR2.8, NFR2.7, NFR2.8, NFR5.1, NFR6.8)
- [x] `record-reader/safe-fs.ts`: `readFile`·`readdir`·`stat`·`lstat`·`realpath`만 감쌈
- [x] `record-reader/workspace.ts`: 워크스페이스 판정(`aidlc/spaces/`), 하니스 폴더, 스페이스 목록(숨김 제외)
- [x] `record-reader/remote.ts`: 표식 파일 → `.git/config`(gitdir·commondir, 최종 폴더 `.git` 조건) 글자 읽기, 사용자 정보 제거
- [x] `record-reader/intents.ts`: `intents.json` 해석, 이전 형식 항목 폴더 찾기, 중복 항목, `dirName` 경로 안전
- [x] `record-reader/state.ts`: 상태 파일 해석(Start Date, Phase Progress, Stage Progress의 현재 단계, State Version 8)
- [x] `record-reader/limit.ts`: 출처당 동시 읽기 2개 묶음, 10초 제한 뒤 새 읽기 중단·늦은 결과 버림
- [x] `record-reader/index.ts`: `readSources(sources)` → 출처별 결과 값(`ok`/`failed`)과 `ReadIssue`

### Step 6: 저장소 층 — 시험
- [x] `tests/u1-walking-skeleton/server/record-reader.test.ts`(시험마다 임시 폴더에 작은 워크스페이스를 만듦): 데모 읽기 성공(AC1.1.1), 폴더 없음·기록 없음 실패, 깨진 `intents.json` → `unreadable-file`, 다른 State Version → `unsupported`, `dirName: "../../etc"` → `unsafe-path`, 이전 형식 항목 폴더 찾기, 중복 항목 → `duplicate-intent`, 읽기 전후 파일 목록·`mtime`·내용 해시 동일(AC1.1.4) — 8개
- [x] `tests/u1-walking-skeleton/server/remote.test.ts`: 표식 우선, 깨진 표식 → `invalid-marker` + Git으로, `.git/config` origin, worktree(gitdir + commondir), `core.fsmonitor`에 표식 파일을 남기는 명령을 넣어도 실행되지 않음(NFR2.8), 토큰이 든 주소의 사용자 정보 제거(NFR2.4), 상위 폴더 저장소를 물려받지 않음 — 7개
- [x] `tests/u1-walking-skeleton/server/limit.test.ts`: 멈춘 가짜 출처가 10초 뒤 `timeout`(가짜 시계), 다른 출처는 정상, 늦게 끝난 결과는 스냅샷에 없음, 동시 읽기가 2개를 넘지 않음, 합성 인텐트 100개를 2초 안에 읽음(NFR1.5) — 5개

### Step 7: 업무 논리 층 — 출처 등록부·계층·스냅샷 구현 (BR2.3~BR2.7, BR3.1, BR4.6, BR5.6)
- [x] `source-registry/normalize.ts`: https·http·ssh·scp 형식 정규화, 호스트 없는 원격은 원격 없음, `path:` 키
- [x] `source-registry/demo-sources.ts`(U1 폴더에서 등록): 앱 루트 기준 `demo/workspaces/*` 이름순 + 저장소 자신, `ATLAS_DEMO_SELF=off`
- [x] `org-directory/build.ts`: 같은 키 건너뛰기(`duplicate-project`), 조직 자동 매핑(host/owner, 미분류), 프로젝트 이름, 팀·인텐트 키, 상태 묶음, 수(모든 상태 포함)
- [x] `snapshot/index.ts`: 스냅샷 한 벌(얼림), 네 수준 정렬 색인(BR4.6: 시작일 최신순, 없음은 뒤, 같으면 `intentKey`)

### Step 8: 업무 논리 층 — 시험
- [x] `tests/u1-walking-skeleton/server/normalize.test.ts`: https·http·ssh(포트)·scp 형식이 같은 키, 끝 `.git`·`/` 제거, 호스트만 소문자, `file://`·로컬 경로 → 원격 없음, `path:` 키 — 6개
- [x] `tests/u1-walking-skeleton/server/org-directory.test.ts`: 데모로 조직 2 + 미분류, 미분류 포함 합 = 전체(AC2.2.3 기반), 같은 이름 다른 호스트 조직 분리, 같은 키 두 번 → 하나 + `duplicate-project`, 이름 규칙(표식 → 저장소 → 폴더), 상태 묶음(in-flight·complete·archived·기타, 공백·대소문자 정리), 하니스 판정 — 7개
- [x] `tests/u1-walking-skeleton/server/snapshot.test.ts`: 정렬과 동점 처리, 수준별 색인, 거르기 교집합, 얼린 객체 — 5개

### Step 9: API 층 구현 (US1.8, BR4.1~BR4.6, C1, C2, NFR2.1~NFR2.5, NFR6.3~NFR6.7, NFR10.2)
- [x] `src/shared/contracts/`: C1 `Meta`·`Error`·`ReadStatus`, C2 `OrgSummary`·`ProjectSummary`·`SpaceSummary`·`IntentSummary`·`IntentDetail` 타입
- [x] `http/app.ts`: Fastify(`maxParamLength: 20000`, `disableRequestLogging: true`, 공유 로거), Host·Origin `onRequest` 훅(`ATLAS_DEV=1`일 때만 Vite 주소 허용), 보안 헤더 `onSend` 훅, `setNotFoundHandler`, `setErrorHandler`(4xx 유지), debug 요청 로그 `onResponse`, `@fastify/static`(해시 파일 1년 캐시, `index.html` no-cache, `/assets/`·확장자 경로 없음은 404, 나머지 화면 경로는 `index.html`)
- [x] `u1-walking-skeleton/routes.ts`: `/api/v1/health`, `/api/v1/status`, `/orgs`, `/orgs/:orgKey/projects`, `/projects/:projectKey/spaces`, `/spaces/:spaceKey/intents`, `/intents`(orgKey·projectKey·spaceKey·page), `/intents/:intentKey`. 키 디코딩 뒤 2048자 검사, 없는 키 404, 쪽 나눔 `meta.page`, `meta.partial`·`failedSources`
- [x] `log.ts`: pino, 대화형 터미널이면 `pino-pretty` 같은 스레드 스트림, 아니면 `pino.destination({ sync: true })` JSON, `ATLAS_LOG_LEVEL`·`ATLAS_LOG_FORMAT`, `redact`
- [x] `config.ts` + `main.ts`: 포트 검사(1024~65535), 출처 → 스냅샷 → `listen({ host: '127.0.0.1' })`, `EADDRINUSE` 안내 + 종료 코드 1, 시작 로그 줄(출처별·합계·주소), `unhandledRejection`·`uncaughtException` 처리

### Step 10: API 층 — 시험
- [x] `tests/u1-walking-skeleton/server/http.test.ts`(Fastify `inject`): `Host: evil.example` → 403(NFR2.2), 다른 Origin·Origin 없는 POST → 403(NFR2.3), 보안 헤더 3종(NFR2.5), 없는 경로 404 C1 모양, 처리기 오류 500 + 오류 로그 한 줄(NFR6.7), 요청 로그는 debug에서만(NFR6.4) — 6개
- [x] `tests/u1-walking-skeleton/server/routes.test.ts`: `/orgs`가 미분류를 맨 끝에, `/intents` 20개씩과 `total`(인텐트 48개 합성 스냅샷, NFR1.7), `page=0` → 400, 모르는 매개변수 무시, 인코딩된 `path:`·한글 키가 404 아님, 없는 키 404, 일부 실패 `meta.partial`, 응답 200ms 안(NFR1.4), 동시 요청 10개 모두 200(NFR1.8) — 8개
- [x] `tests/u1-walking-skeleton/server/main.test.ts`: 포트 값 오류 → 안내 + 종료 코드 1, 포트 사용 중 → 안내 + 종료 코드 1(NFR10.2), 바인딩 주소가 127.0.0.1(NFR2.1), 시작 로그 줄 형식(NFR6.3), 로그에 시험 토큰 없음(NFR6.5), `TZ` 바꿔도 같은 UTC(NFR8.1) — 6개

### Step 11: 화면 층 구현 (US2.2, BR5.1~BR5.7, C13)
- [x] `src/web/app-shell/`: Cloudscape `AppLayout`, 상단 표시줄(앱 이름, "데이터: 데모" 글자, 언어·모드 자리), 경로 표시(`BreadcrumbGroup`), 등록 파일 모으기(`import.meta.glob('../u*/register.ts')`), 문구 묶음 틀(`ko` 채움, `en` 빈 틀), 화면 오류 알림(`requestId` 표시)
- [x] `src/web/api/client.ts`: C1 껍데기 해석, 10초 시간 초과, 오류 → 사람이 읽는 문장
- [x] `src/web/u1-walking-skeleton/`: `register.ts`(경로, 메뉴, 문구 `u1.*`), 탐색 트리(조직 → 프로젝트 → 팀, 이름순, 미분류 맨 아래), 인텐트 목록(`Table` + `Pagination`, 상태 아이콘 + 글자, 시작일 이 컴퓨터 시간대), 인텐트 상세 머리(이름, 플랜, 상태, 현재 단계, 시작일, 단계 진행), 빈 상태·일부 실패 알림, 모든 상호작용 요소에 `data-testid`
- [x] 기록 글자는 React 글자 자식으로만(BR5.5)

### Step 12: 화면 층 — 시험
- [x] `tests/u1-walking-skeleton/web/tree.test.tsx`: 정렬과 미분류 맨 아래, 선택 시 경로 표시가 한 단계씩 늘고 목록 범위가 좁아짐(AC2.2.1), 경로 앞 단계 누르면 돌아감 — 5개
- [x] `tests/u1-walking-skeleton/web/intent-list.test.tsx`: 칸 표시, 상태 4묶음의 아이콘 + 글자(NFR7.2), 20개 넘으면 쪽 나눔 문구, 빈 팀 문구, `<script>`가 든 이름이 글자로 보임(NFR2.5) — 6개
- [x] `tests/u1-walking-skeleton/web/app-shell.test.tsx`: 등록 파일 모으기, "데이터: 데모" 상시 표시, 일부 실패 알림, 데모 기록 없음 문구, API 오류 알림의 `requestId` — 5개

### Step 13: 환경·빌드 설정과 끝-끝 시험
- [x] `vite.config.ts`: React 플러그인, `build.assetsInlineLimit: 0`, 해시 파일 이름, 개발 서버 `127.0.0.1:5173`에서 `/api`를 Fastify로 넘김(`changeOrigin: false`)
- [x] `scripts/build.mjs`: 소스 해시로 `.atlas-build-stamp`를 비교해 같으면 건너뜀(NFR1.9), 아니면 `vite build` + `tsc -p tsconfig.server.json`
- [x] `tests/e2e/u1-walking-skeleton/skeleton.spec.ts`(Playwright): 첫 화면에 데모 인텐트 6개(NFR1.2 3초), 트리 조직 → 프로젝트 → 팀 → 인텐트로 경로가 늘고 목록·상세가 바뀜(AC2.2.1, NFR1.3 1초), 키보드만으로 트리·목록·경로 사용(NFR7.2), axe 심각·중대 0(NFR7.1), 콘솔 CSP 위반 0(NFR2.5), `serve` 시작 3초 안(NFR1.1, CI 2배) — 6개
- [x] CSP 위반이 나면 security-design.md가 허용한 세 완화(`style-src 'unsafe-inline'`, `img-src data:`, `font-src data:`)만 필요한 것을 더한다

### Step 14: 문서와 추적
- [x] `README.md`(새 파일): 준비(Node 22 이상), `npm install`, `npm start`, 접속 주소, 환경 변수 표(`ATLAS_PORT`, `ATLAS_DEMO_SELF`, `ATLAS_LOG_LEVEL`, `ATLAS_LOG_FORMAT`), 검사 명령(`npm run verify`, `npm run audit`), `127.0.0.1` 전용 안내
- [x] `npm run verify`를 한 번 끝까지 돌려 통과 확인(린트, 타입, 시험, 커버리지 80%, 끝-끝)
- [x] `code-summary.md`, `source-manifest.json`, `traceability.json` 작성

## 스토리·인수 기준 → 단계

| Story / AC | 단계 |
|---|---|
| US1.1 AC1.1.1 (스페이스·인텐트가 목록에) | Step 5, 6, 13 |
| US1.1 AC1.1.4 (출처 파일 안 바뀜) | Step 5, 6 |
| US1.4 AC1.4.2 (데모를 실제처럼 등록해도 같은 화면 — 같은 읽기 기능, 표식 파일) | Step 3, 5, 6 |
| US1.4 AC1.4.3 (실제 이름·이메일·주소 없음) | Step 3, 4 |
| US1.8 AC1.8.2 (`127.0.0.1` 전용) | Step 9, 10 |
| US1.8 (명령 한 번으로 뜸) | Step 1, 9, 13, 14 |
| US2.2 AC2.2.1 (트리 → 경로 한 단계씩, 1초) | Step 11, 12, 13 |
| 넘기는 기준: AC1.1.2·1.1.3·1.1.5·1.8.1 → U2, AC1.4.1 → U7, AC2.2.2·2.2.3 → U3 | — |
