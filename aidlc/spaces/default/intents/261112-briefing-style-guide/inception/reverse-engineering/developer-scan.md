# 개발자 코드 스캔 — aidlc-atlas (전체 재스캔)

- 인텐트: `261112-briefing-style-guide`
- 스냅샷 기준 커밋: `6efaec825859a346bd99a467ef7acf0b678516d7`
- 스캔 날짜: 2026-11-12
- 방식: 파일 도구로 폴더 하나씩 열람. 프로젝트의 시험·빌드·프로그램은 하나도 실행하지 않았다. `.gitignore`가 무시하는 경로와 빌드 산출물은 열지 않았다.

## Developer Code Scan Results

### Scan Coverage

- **Analyzed deeply**:
  - `package.json`, `tsconfig.json`, `tsconfig.server.json`, `tsconfig.web.json`
  - `vite.config.ts` (청크 그룹 11개 전부)
  - `vitest.config.ts` (프로젝트 5개, `PATH_TARGETS` 48곳 전부)
  - `playwright.config.ts`, `.prettierrc`, `.prettierignore`
  - `.github/workflows/ci.yml`
  - `scripts/check-bundle.mjs`, `scripts/build.mjs`, `scripts/dev.mjs`
  - `src/server/main.ts`, `src/server/config.ts`, `src/server/log.ts`
  - `src/server/http/` (app.ts, errors.ts)
  - `src/server/record-reader/` (19개 파일 전부: index, types, safe-fs, limit, context, cursor, audit, intents, state, intent-extras, extras, workspace, remote, repos-json, git-history, plugins, harness-plugins, trace, trace-limit)
  - `src/server/snapshot/` (index.ts, load.ts)
  - `src/server/reread/manager.ts`
  - `src/server/u1-walking-skeleton/` (demo-sources.ts, routes.ts)
  - `src/server/u2-ingestion/routes.ts`
  - `src/server/app-settings/index.ts`, `src/server/app-settings/secret-guard.ts`
  - `src/server/source-registry/normalize.ts`
  - `src/server/u3-hierarchy-people/cache.ts`, `src/server/u3-hierarchy-people/register.ts`
  - `src/server/u4-decisions-time/index.ts`, `routes.ts`, `content.ts`
  - `src/server/u5-cost/index.ts`
  - `src/shared/contracts/common.ts`, `src/shared/contracts/index.ts`, `src/shared/time-rules/index.ts`
  - `src/web/main.tsx`, `src/web/index.html`, `src/web/api/client.ts`
  - `src/web/app-shell/` 중: App.tsx, registry.ts, router.ts, ShellLayout.tsx, shell-context.tsx, top-bar.css
  - `src/web/app-shell/visual/` 중: colors.ts, theme-values.ts, semantic-colors.css, index.ts, EmptyStateKit.tsx
  - `src/web/app-shell/empty-states/` 중: LazyEmptyState.tsx, EmptyStates.tsx
  - `src/web/u*/register.ts` 10개 전부 (경로·메뉴·슬롯·상단 표시줄·분할 패널 등록)
  - 순수 판정·등록 파일 9개(조정자 요청으로 추가 확인): `src/server/u6-governance/adoption/judge.ts`, `src/server/u4-decisions-time/timeline/plugin-attribution.ts`, `src/web/u4-decisions-time/timeline/gantt-groups.ts`, `src/server/u9-traceability/trace-state.ts`, `src/server/u8-reports-analytics/plugin-spread.ts`, `src/web/u1-walking-skeleton/explorer-panel-state.ts`, `src/web/app-shell/split-panel-owner.ts`, `src/web/u3-hierarchy-people/slots.tsx`, `src/shared/contracts/records.ts`
  - 웹 데이터 불러오기 훅 7개: `u4-decisions-time/slots/use-load.ts`, `u6-governance/slots/use-load.ts`, `u3-hierarchy-people/use-request.ts`, `u9-traceability/api.ts`, `u5-cost/charts/use-chart-request.ts`, `u8-reports-analytics/chart-request.ts`, `u8-reports-analytics/use-report-request.ts`
- **Skimmed only**:
  - `src/server/` 나머지 단위 폴더(u3 directory/·people/·routes, u4 timeline/의 나머지, u5 ledger/·routes, u6의 adoption/judge.ts 외, u7 전부, u8의 plugin-spread.ts 외, u9의 trace-state.ts 외, u10 전부): 파일 머리 주석·경계 규칙·캐시 키만 읽음
  - `src/server/app-settings/data-dir.ts`, `sections.ts`, `src/server/source-registry/register.ts`, `git/sync.ts`, `git/http.ts`: 머리 부분만
  - `src/shared/contracts/` 나머지 14개 파일: 머리 주석과 상수만
  - `src/shared/time-rules/` 나머지 5개 파일: index의 내보내기만
  - `src/web/app-shell/` 나머지(document-title, now, title, messages, visual 부품들, visual-kit.css, empty-state-places·messages)
  - `src/web/u1-*` ~ `src/web/u10-*` 화면 파일(위에 적은 깊이 확인 파일 제외): 머리 주석, 하드코딩 색 값 위치만
  - `eslint.config.js`: 머리 주석(경계 규칙 목록), 상수 정의, 서버·웹 블록 일부
  - `tests/` (Vitest 358개 파일, 끝-끝 명세 26개, 헬퍼): 폴더 구조와 개수만
  - `README.md`: 제목 구조, 환경 변수 표, 알려진 한계
  - `demo/`: 폴더 구조와 `demo-guide.json`, `people-mapping.json` 머리만
  - `scripts/make-demo-audit.mjs`, `scripts/*.d.mts`: 머리 부분만
- **Left out**:
  - `node_modules/` (설치된 의존성)
  - `dist/` (빌드 산출물)
  - `coverage/` (커버리지 보고서)
  - `playwright-report/`, `test-results/` (시험 산출물)
  - `.claude/`, `aidlc/`, `.mcp.json`의 AI-DLC 항목, `aidlc.settings*.json` (AI-DLC 설치물, 지시에 따라 제외)
  - `.DS_Store` (운영체제 파일)

### Packages Found

- `aidlc-atlas` (v0.1.0, private) — 단일 npm 패키지(모노레포 아님) — TypeScript(ESM) — AI-DLC 2.x 워크스페이스 기록을 읽기 전용으로 보여주는 로컬 대시보드. 한 저장소 안에 세 갈래 소스 트리가 있다:
  - `src/server/` — Node 22+ Fastify 서버 (`tsc -p tsconfig.server.json` → `dist/server/`)
  - `src/web/` — React 19 + Cloudscape 단일 페이지 앱 (Vite → `dist/web/`)
  - `src/shared/` — 서버와 화면이 함께 쓰는 계약 타입(`contracts/`)과 시간 규칙(`time-rules/`), 런타임 의존성 없음
- 소스 규모: `src/` 393개 파일, `src`+`scripts`의 TS/TSX/MJS 약 58,800줄

### Build System

- **Type**: npm (lockfileVersion 3, 패키지 677개) + Vite 8.3.5(Rolldown 1.2.16) + TypeScript 6.0.3 `tsc`
- **Config Files**: `package.json`, `package-lock.json`, `tsconfig.json`(기준·시험·설정 파일), `tsconfig.server.json`(NodeNext, `rewriteRelativeImportExtensions`, `src`→`dist`), `tsconfig.web.json`(noEmit, DOM), `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `scripts/build.mjs`(입력 해시 스탬프 `dist/.atlas-build-stamp`로 변경 없으면 건너뜀), `scripts/dev.mjs`(Node `--watch` + Vite 개발 서버, `ATLAS_DEV=1`)
- **Build Dependencies**: `src/web` → `src/shared`; `src/server` → `src/shared`; `src/web`과 `src/server`는 서로 가져오지 않는다(ESLint `webServerImports`). `npm start` = `build` → `serve`(`UV_THREADPOOL_SIZE=16 node dist/server/main.js`). `npm run verify` = lint(ESLint+Prettier) → typecheck(3개 tsconfig) → `demo:audit:check` → `vitest run --coverage` → `playwright test` → `check:bundle`.

### APIs Discovered

- REST (Fastify 5, 접두사 `/api/v1`) — `src/server/*/routes.ts` 10개 파일 — 실제 등록 61개(GET 48, 쓰기 13). `u1` 라우트 파일에는 `/status`도 있지만 `main.ts`가 `serveStatus: false`로 끄고 U2의 `/status`를 쓴다.
  - u1: `GET /health`
  - u2: `GET /status`, `POST /reload`, `GET|POST /sources`, `DELETE /sources/:sourceId`, `GET|PUT /settings`
  - u3: `GET /dashboard`, `/orgs`, `/orgs/:orgKey/projects`, `/projects/:projectKey`, `/projects/:projectKey/spaces`, `/spaces/:spaceKey`, `/spaces/:spaceKey/intents`, `/intents`, `/intents/facets`, `/intents/progress`, `/intents/:intentKey`, `/search`, `/people`, `GET|PUT|DELETE /people/mapping`, `GET|PUT /org-assignments`, `DELETE /org-assignments/:projectKey`
  - u4: `GET /intents/:intentKey/stages|events|outputs|outputs/content`, `/decisions/search|recent|totals`
  - u5: `GET /cost/summary|daily|intents`
  - u6: `GET|POST|DELETE /catalog`, `PUT|DELETE /catalog/:catalogId`, `GET /plugin-status`, `/plugin-status/cell`, `/aidlc-plugins`, `/versions/summary`, `/projects/:projectKey/versions`, `/intents/:intentKey/version`, `/documents`
  - u7: `GET /demo/featured`
  - u8: `GET /reports/summary`, `/analytics/:kind`(bottleneck·quality·org-comparison·rule-spread·plugin-spread), `/reports/trend`, `/reports/activity`, `/metrics/hero`
  - u9: `GET /intents/:intentKey/trace`, `/intents/:intentKey/trace/nodes`, `/trace/intents`
  - u10: `GET /value/insights`, `GET|PUT /value/baseline`
- 공유 계약 — `src/shared/contracts/` 17개 파일(C1~C47 계약명 주석) — 봉투 `{ data, meta }`, 오류 `{ error: { code, message, details.requestId } }`, `ErrorCode` 6종
- 웹 클라이언트 — `src/web/api/client.ts` — `apiFetch`/`apiGet`/`apiSend`, 요청당 10초 제한, 자동 재시도 없음
- 내부 "문" API(ESLint로 강제되는 모듈 경계) — U3 `directory.ts`(C11 DirectoryQuery), U4/U5/U6/U7/U8/U9 `index.ts`, 기록 읽기 `record-reader/index.ts`, 시간 규칙 `time-rules/index.ts`, VisualKit `app-shell/visual/index.ts`

### Frameworks & Libraries

- fastify — 5.12.8 — HTTP 서버, JSON 스키마 검증
- @fastify/static — 10.1.8 — `dist/web` 정적 파일
- pino — 10.4.0 / pino-pretty — 13.2.0 — 동기식 구조화 로그
- isomorphic-git — 1.44.10 — Git 이력 읽기(읽기 전용 fs)와 Git 호스팅 복제
- react / react-dom — 19.3.1 — 화면
- @cloudscape-design/components — 3.0.1407, @cloudscape-design/global-styles — 1.0.71 — 디자인 시스템, 테마 토큰
- react-markdown — 10.1.0, remark-gfm — 4.0.1 — 산출물 보기(지연 `markdown` 청크)
- html-to-image — 1.11.13(`~`), jspdf — 4.2.1(`~`) — 보고서 PNG/PDF 내보내기(지연 `report-export` 청크)
- d3-shape 1.3.7 / d3-path 1.0.9 — Cloudscape 차트의 간접 의존성(`cost-charts` 청크로 분리)
- typescript — 6.0.3, vite — 8.3.5, @vitejs/plugin-react — 6.2.1
- vitest — 5.0.5, @vitest/coverage-v8 — 5.0.5, jsdom — 30.1.3, @testing-library/react 16.3.3 · dom 10.4.2 · user-event 14.6.8
- @playwright/test — 1.64.1, @axe-core/playwright — 4.14.0
- eslint — 9.39.5, typescript-eslint — 8.72.1, eslint-plugin-react 7.37.5, eslint-plugin-react-hooks 7.1.1, eslint-config-prettier 10.1.8, prettier — 3.9.10
- selfsigned — 5.5.0 — Git 시험용 가짜 HTTPS 서버 인증서

### Test Coverage

- **Test Directories**: `tests/u1-*` ~ `tests/u28-*`(단위 폴더별 `server/`·`web/`·`fixtures/`·`helpers/`), `tests/e2e/<단위>/`(명세 26개), `tests/e2e/helpers/`(axe, csp, navigation, problems, settings). Vitest 시험 파일 358개.
- **Test Frameworks**: Vitest 프로젝트 5개 — `server`(node), `perf`(node, `groupOrder: 1`, `fileParallelism: false`, 실측 6파일), `git`(forks, 가짜 HTTPS 서버), `memory`(forks, `--expose-gc`, 120초), `web`(jsdom + Testing Library, setup `tests/u1-walking-skeleton/web/setup.ts`). Playwright: chromium 1개 프로젝트, 작업자 1, 재시도 0, 실제 빌드 후 `127.0.0.1:4781`에서 `ATLAS_DEMO_SELF=off`로 서버를 띄워 시험.
- **Coverage Config**: 있음 — v8, `src/**/*.{ts,tsx}`(제외: `src/web/u8-reports-analytics/export/render.ts`), 전체 줄 80% + `PATH_TARGETS` 48곳 각 95%. 명령행에 `tests/<단위>`가 있으면 그 단위가 소유한 경로만 검사(`scopedUnits`).

### Code Quality Indicators

- **Linting**: ESLint flat config `eslint.config.js`(1,166줄) — typescript-eslint recommended, react, react-hooks, prettier 끄기. 모듈 경계·읽기 전용·보안 규칙이 `no-restricted-imports`/`no-restricted-syntax`/`no-restricted-globals`로 강제된다(`message:` 41곳). 형식은 Prettier(`.prettierrc`: 작은따옴표, 쉼표 all, 폭 100).
- **CI/CD**: `.github/workflows/ci.yml` — `main` 푸시와 수동 실행. `verify` 작업이 Node 22·24 행렬로 `npm ci` → Playwright Chromium 캐시/설치 → `npm run verify`, 실패 시 보고서 업로드(7일). 별도 `dependencies` 작업이 Node 24에서 `npm audit --audit-level=high`. 권한 `contents: read`, 같은 ref 동시 실행 취소.
- **Documentation**: `README.md`(한국어, 300줄 남짓) — 준비·실행·환경 변수·검사 명령·알려진 한계·되돌리기. 소스 파일마다 영어 머리 주석이 요구사항 ID(BR/NFR/C 계약)와 설계 문서 위치를 적고, 이유를 길게 설명한다. 주석 품질은 높지만 장황하다.

### Technical Debt Signals

- **기록 읽기의 크기 제한이 파일 종류마다 다르다** — `aidlc-state.md`, `intents.json`, 감사 기록(`audit/*.md`), 메모리 규칙 파일, `documentkb/index.json`, 하니스 `settings.json`·`aidlc-stamp.json`·`harness.json`, `atlas-workspace.json`은 크기 제한 없이 통째로 읽는다(`extras.ts` `readOptionalText`, `state.ts`, `intents.ts`, `cursor.ts` `readAuditFile`의 `handle.read(startAt, size - startAt)`). 반면 `repos.json`(1MB), `source-manifest.json`(256KB), 플러그인 파일(64KB/16KB/2MB), 추적 파일(1MB/2MB/인텐트 16MB)에는 제한이 있다.
- **폴더 하나를 못 읽으면 출처 전체가 실패한다** — `intents.ts` `checkRecordDir`(realpath의 ENOENT 외 오류), `intent-extras.ts` `auditFileNames`, `extras.ts` `listDir`, `cursor.ts` `cachedFile`의 stat이 ENOENT/ENOTDIR 말고는 오류를 다시 던진다. `index.ts` `readOneSource`가 이를 `read-error`로 바꾸므로, 한 인텐트 폴더의 EACCES가 그 워크스페이스의 모든 기록을 화면에서 지운다.
- **출처 시간 제한이 부분 결과를 남기지 않는다** — 출처당 10초(`limit.ts`)가 지나면 그때까지 읽은 것도 버리고 `timeout` 실패가 된다. 감사 파일·단계 산출물 목록 수에는 상한이 없다.
- **감사 기록 해석의 형식 가정** — `audit.ts`: 필드는 `**이름**: 값` 한 줄만 읽고(여러 줄 값은 첫 줄만), 시간대가 없는 Timestamp는 깨진 줄, 목록에 없는 이벤트는 문제 기록 없이 무시한다. `state.ts`는 State Version 8만 받는다.
- **로그에 경로가 남을 수 있다** — `readOneSource`의 `source read failed` 줄은 `err.message`를 그대로 남긴다. `OutsideRootError` 메시지에는 절대 경로가 들어간다(`safe-fs.ts` 117행). 다른 곳은 이유 코드만 남기도록 공들였는데 이 한 곳이 다르다.
- **루트 `.git/config` 읽기에 크기 제한·루트 확인이 없다** — `remote.ts` `readTextOrNull`은 `ctx.fs.readFile`(readInside 아님)로 읽는다. worktree의 `gitdir` 추적 때문에 의도된 것이지만 `repos-json.ts`의 256KB 제한과 맞지 않는다.
- **모든 다시 읽기가 새 snapshotId를 만든다** — `reread/manager.ts` `execute`는 바뀐 것이 없어도 `randomUUID()`로 새 스냅샷을 넣는다(주석: "Always swap in the snapshot just built"). `snapshot/index.ts`의 `restampSnapshot`·`createSnapshotStore`는 어디서도 쓰지 않는 죽은 코드다. 결과: 자동 다시 읽기(기본 5분)마다 U3·U4·U5·U6·U8·U9·U10 서버 캐시가 모두 비고, 화면의 `dataVersion`이 올라 모든 화면이 다시 요청한다.
- **화면 데이터 훅이 거의 같은 코드로 여러 벌 있다** — `useSlotLoad`(u4), `useGovernanceLoad`(u6), `useCostLoad`(u5 `CostSlots.tsx`)는 사실상 같고, `useRequest`(u3), `useLoad`(u9), `useReportRequest`(u8), `useChartRequest`(u5·u8)는 실패 처리·취소·이전 값 유지 방식이 조금씩 다르다. 슬롯 훅 셋은 새 `dataVersion`에서 값을 `null`로 비우므로 다시 읽을 때마다 해골 화면이 깜빡일 수 있다(u3 `useRequest`와 u9 `useLoad`는 이전 값을 유지).
- **쌍둥이 파일 두 쌍** — `u5-cost/charts/use-chart-request.ts` ↔ `u8-reports-analytics/chart-request.ts`(가져오기 경로와 주석만 다름), `u5-cost/LazyCostCharts.tsx` ↔ `u8-reports-analytics/ReportChartsSlot.tsx`. 화면 간 ESLint 경계 때문에 공유 파일 대신 복사본을 두고 "함께 바꿀 것" 주석에 의존한다.
- **`metaOf` 중복** — 같은 C1 meta 생성 함수가 서버 라우트 파일 10곳에 따로 있다.
- **하드코딩 색 값** — `u4-decisions-time/graph/GraphParts.tsx`(11), `u2-ingestion/u2.css`(10), `u7-demo/u7.css`(7), `u8-reports-analytics/QualityTab.tsx`(6), `app-shell/top-bar.css`(6, 상단 표시줄 `#0f141a` 고정), `u4-decisions-time/u4.css`(5), `u5-cost/format.ts`(4), `DecisionGraph.tsx`(4) 등. 공용 의미 색(`semantic-colors.css`) 밖에 있다(직전 인텐트 미룬 항목 표와 같음).
- **큰 파일** — `server/u6-governance/index.ts` 1,242줄, `u8 value-metrics/index.ts` 690, `u9-traceability/index.ts` 687, `web/u4 graph/DecisionGraph.tsx` 673, `record-reader/plugins.ts` 611, `contracts/governance.ts` 604, `web/u3 PeoplePage.tsx` 569, `eslint.config.js` 1,166.
- **진입 묶음 여유가 거의 없다** — `check-bundle.mjs` `ENTRY_GZIP_LIMIT` = 709,610B. 직전 커밋 기록상 로컬 708,244B / CI 708,832B(여유 약 780B). Node 22·24와 Node 26의 gzip 결과 차이가 약 570~590B다.
- **설정 파일에 손으로 맞추는 목록** — `vitest.config.ts`의 `include`/`exclude`와 `PATH_TARGETS`, `vite.config.ts`의 지연 청크 파일 목록, `check-bundle.mjs`의 `CHART_CHUNKS`는 새 단위나 파일마다 손으로 늘려야 한다.
- **슬롯 id 표를 손으로 관리한다** — `src/web/u3-hierarchy-people/slots.tsx`의 `SLOT_OWNERS`(29개)가 슬롯 id와 채우는 단위 이름을 직접 적는다. 새 슬롯을 만들려면 이 표, 채우는 단위의 `register.ts`, 그리고 화면의 `NumberSlot`/`ListSlot`/`useSlotColumns` 호출을 함께 고쳐야 한다. 슬롯은 처음 등록한 단위의 것이 이긴다(`useSlot`). 블록 슬롯 중복 검사는 `dashboard.lead`에만 있다.
- **README가 오래됐다** — 마지막 변경이 `c7ae2cc`(2026-11-04, v0.1.0)다. `demo/workspaces/studio`, 추적(`/trace`), 가치 지표(`/value/*`, 기준선 설정) 같은 이후 기능이 빠져 있다.
- **억제 주석·TODO** — `eslint-disable` 6곳(`react-hooks/exhaustive-deps` 5, `no-explicit-any` 1), TODO/FIXME/HACK 0곳. 화면의 `console.error/warn` 10곳은 오류 이름만 남기는 의도된 것이다.
- **인증 없음(의도)** — 인증·속도 제한이 없다. 보호는 `127.0.0.1` 고정 바인딩, Host 허용 목록, 쓰기 요청의 Origin 허용 목록, CSP 헤더뿐이다.

## Handoff Summary

- **Intent-relevant finding**:
  - **기록 읽기 견고성.** 크기 제한이 없는 읽기가 여러 곳 있다: `src/server/record-reader/state.ts` 137행 `readInsideRoot`, `intents.ts` 87행, `extras.ts` 103행 `readOptionalText`, `cursor.ts` 141행 감사 청크 통째 읽기. 또 ENOENT가 아닌 폴더 오류가 출처 전체를 `read-error`로 만든다(`intents.ts` 116행 `throw err`, `intent-extras.ts` 48행, `extras.ts` 21행, `cursor.ts` 85행). 반면 `trace.ts`의 `readLimited`(245~265행)와 `plugins.ts`의 `readLimitedJson`(59~84행)에는 "열기 → stat → `min(size, limit+1)` 읽기 → finally 닫기" 형태와 문제를 ReadIssue로 바꾸는 규칙이 이미 있어 재사용할 수 있다.
  - **서버 이상 감지와 Bedrock 브리핑.** 이 기능이 기댈 "같은 스냅샷 확인" 방식이 이미 있다. U4·U5·U6·U8·U9·U10이 모두 "id 읽기 → await → id 다시 비교 → 최대 5번 → 409 `READ_IN_PROGRESS`"를 쓴다(`u5-cost/index.ts` 144~154행, `u4-decisions-time/index.ts` 289~309행). 다만 `reread/manager.ts` 321행이 다시 읽을 때마다 새 snapshotId를 넣으므로, 스냅샷 단위 캐시(예: 브리핑 결과)는 5분마다 무효가 된다. 서버의 외부 네트워크 호출은 지금 Git 동기화(`source-registry/git/`)뿐이다. 그 외 서버 단위 폴더는 ESLint가 네트워크 모듈과 `fetch`를 막는다(NFR5.7~5.10, NFR11.231). Bedrock 호출 모듈을 만들려면 경계 규칙을 새로 세워야 한다.
  - **스타일 가이드 적용.** 공용 색은 `app-shell/visual/colors.ts`(의미와 `var()` 이름) / `theme-values.ts`(값, 시험 전용) / `semantic-colors.css`(`:root`와 `body.awsui-dark-mode`)의 세 갈래로 맞물리고, 시험이 셋이 같은지 확인한다. 상단 표시줄은 `top-bar.css`에 고정 색을 쓴다. 화면은 단위마다 `register.ts`로 등록되고(경로 15개, 메뉴 11개, 슬롯 등록 28개 + 카드 목록 슬롯 1개), 셸은 `ShellLayout.tsx`(Cloudscape `AppLayout` + 자체 `<header id="atlas-top-bar">`)다. 진입 묶음 여유가 약 780B라, 모든 화면에 손대는 변경은 새 지연 청크(`vite.config.ts` 그룹 + `check-bundle.mjs` `CHART_CHUNKS`) 없이는 한도를 넘기 쉽다.
- **Risks / follow-up**:
  - 진입 묶음 한도 709,610B는 CI(Node 22·24)의 gzip 수치로 판단해야 한다. 로컬 Node 26은 약 590B 작게 나온다.
  - `theme-values.ts`는 진입 경로에서 가져오면 안 된다(`checkEntryTexts`가 `colorChartsPaletteCategorical` 문자열을 찾으면 실패).
  - 슬롯 훅 셋(`useSlotLoad`·`useGovernanceLoad`·`useCostLoad`)과 쌍둥이 파일 두 쌍은 바꿀 때 함께 바꿔야 한다.
  - 새 Vitest 시험 폴더는 `vitest.config.ts`의 `include`에 직접 넣어야 돈다. 새 순수 파일의 경로별 95% 목표는 `PATH_TARGETS`에 소유 단위와 함께 등록하는 관례가 있다.
  - 기록 읽기를 고칠 때 출처 하나는 `ok` 또는 `failed`로만 끝난다는 계약(`readSources`는 출처 하나 때문에 던지지 않음)과, ReadIssue 이유 코드 목록(`types.ts` `ReadIssueReason`, `contracts/common.ts` `UNREADABLE_REASONS`)이 화면의 "읽지 못한 기록" 수와 이어진다는 점을 지켜야 한다.
  - 로컬 바인딩(`config.ts` `BIND_HOST`)과 Host/Origin 검사(`http/app.ts`)는 서버 망 노출에 걸린 코드다. 바꾸면 노출 규칙 검토가 필요하다.
