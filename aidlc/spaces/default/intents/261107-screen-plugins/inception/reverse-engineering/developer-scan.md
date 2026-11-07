# 개발자 코드 스캔 — aidlc-atlas (인텐트 261107-screen-plugins)

> 기준 커밋 `b4c9bec7905b79d70bd2d6aab6a88e6a4e7414b8`, 스냅샷 경로 `./`, 2026-11-07. 전체 다시 스캔(full rescan), Standard 깊이. 프로그램·시험·빌드는 실행하지 않았고 파일만 읽었다. AI-DLC 자체 설치(`.claude/`, `aidlc/`, `.mcp.json`의 AI-DLC MCP 서버, `aidlc.settings*.json`, `.gitignore`의 AI-DLC 구역)는 스캔·기록하지 않았다.

## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - `package.json`, `tsconfig.json`, `tsconfig.server.json`, `tsconfig.web.json`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `.prettierrc`, `.prettierignore`, `.github/workflows/ci.yml`
  - `eslint.config.js` (머리 주석의 경계 규칙 목록과 블록 구조)
  - `src/server/main.ts`, `src/server/config.ts`, `src/server/log.ts`, `src/server/http/`
  - `src/server/record-reader/` (index, types, workspace, context, extras, intent-extras, intents, state, audit, cursor, safe-fs 읽음; trace는 머리와 상수·형식; git-history·remote·repos-json·limit·trace-limit은 머리와 내보내는 이름)
  - `src/server/snapshot/`
  - `src/server/source-registry/register.ts`, `src/server/source-registry/normalize.ts`
  - `src/server/u1-walking-skeleton/`
  - `src/server/u6-governance/` (index의 캐시·판정 조립, register, routes 머리, catalog/demo, catalog/store 머리, catalog/validate 머리, rules/status, rules/representative, rules/match 머리, rules/versions 머리, rules/documents 머리)
  - `src/shared/contracts/governance.ts`, `src/shared/contracts/records.ts`, `src/shared/contracts/index.ts`
  - `src/web/main.tsx`, `src/web/index.html`, `src/web/app-shell/` (App, registry, router, ShellLayout, shell-context, title, messages, visual/index, visual/MetricCard, visual/HeroMetricCard; 나머지 visual 부품은 머리)
  - `src/web/u1-walking-skeleton/` (register, ExplorerPage, ExplorerTree, use-explorer-data, scope, api; IntentList·IntentDetailHeader는 머리)
  - `src/web/u3-hierarchy-people/` (register, slots, Dashboard, paths; ProjectDetailPage·IntentListPage는 머리와 사용 부품)
  - `src/web/u4-decisions-time/` (register, IntentDetailPage 앞부분, DetailTabs, detail-query, timeline/gantt-rows, timeline/GanttTimeline 앞부분, timeline/rows 앞부분)
  - `src/web/u6-governance/` (register, PluginsPage, paths, api; StatusTab·CatalogTab·GovernanceSlots는 머리)
  - `src/web/u7-demo/` (register, scenes, GuidePanel; guide-state·highlight는 머리)
  - `demo/plugin-catalog.json`, `demo/demo-guide.json`, `demo/workspaces/orders/` (설정·표식·intents.json·상태 파일·감사 기록 앞부분), `demo/workspaces/*/` 폴더 모양
  - `README.md` (플러그인 카탈로그·버전·폴더·알려진 한계 절)
- **Skimmed only**:
  - `src/server/reread/`
  - `src/server/app-settings/`
  - `src/server/source-registry/git/`
  - `src/server/u2-ingestion/`
  - `src/server/u3-hierarchy-people/`
  - `src/server/u4-decisions-time/`
  - `src/server/u5-cost/`
  - `src/server/u7-demo/`
  - `src/server/u8-reports-analytics/`
  - `src/server/u9-traceability/`
  - `src/shared/contracts/` (governance·records·index 외)
  - `src/shared/time-rules/`
  - `src/web/api/`
  - `src/web/u2-ingestion/`
  - `src/web/u5-cost/`
  - `src/web/u8-reports-analytics/`
  - `src/web/u9-traceability/`
  - `scripts/`
  - `tests/` (폴더 구조, 시험 파일 수, e2e 명세 목록)
  - `demo/people-mapping.json`, `demo/workspaces/{billing,insights,sandbox}/`
- **Left out**:
  - `node_modules/` (의존 설치물, `.gitignore`)
  - `dist/` (빌드 결과, `.gitignore`)
  - `coverage/` (커버리지 결과, `.gitignore`)
  - `playwright-report/` (e2e 보고서, `.gitignore`)
  - `test-results/` (e2e 결과, `.gitignore`)
  - `package-lock.json` (자동 생성 잠금 파일; 열지 않음)
  - `.DS_Store` (macOS 폴더 메타데이터, 추적되지 않음)
  - `.claude/`, `aidlc/`, `aidlc.settings.json`, `aidlc.settings.local.json`, `.mcp.json`의 AI-DLC MCP 서버, `.gitignore`의 AI-DLC 구역 (AI-DLC 자체 설치·작업 기록)

### Packages Found
- `aidlc-atlas` — 단일 npm 애플리케이션(비공개, `"type": "module"`, 버전 0.1.0) — TypeScript — 로컬·읽기 전용 AI-DLC 2.x 기록 대시보드. 한 패키지 안에 서버(`src/server`), 화면(`src/web`), 공유 계약(`src/shared`)이 있다. 작업 공간(workspaces)이나 하위 패키지는 없다.

### Build System
- **Type**: npm 스크립트 + Vite 8(Rolldown) 화면 묶음 + `tsc` 서버 컴파일. Node `>=22`.
- **Config Files**: `package.json`, `tsconfig.json`(시험·설정용), `tsconfig.server.json`(NodeNext, `src/server`+`src/shared` → `dist`), `tsconfig.web.json`(DOM, noEmit), `vite.config.ts`(root `src/web`, `dist/web`, 지연 묶음 그룹 `markdown`·`report-export`·`cost-charts`·`report-charts`·`initial`), `vitest.config.ts`, `playwright.config.ts`, `eslint.config.js`, `.prettierrc`, `scripts/build.mjs`(입력 해시로 건너뛰기), `scripts/check-bundle.mjs`.
- **Build Dependencies**: `npm start` = `build` → `serve`(`node dist/server/main.js`, `UV_THREADPOOL_SIZE=16`). `verify` = lint → typecheck(3개 tsconfig) → `demo:audit:check` → `test`(Vitest + 커버리지) → `test:e2e`(Playwright가 빌드 후 서버를 띄움) → `check:bundle`.

### APIs Discovered
- REST(Fastify 5) — `src/server/u*/routes.ts`, 접두 `/api/v1` — 앱에 등록되는 경로·메서드 조합 57개(GET 45, POST 3, PUT 4, DELETE 5). U1 1(`/health`; U1의 `/status`는 `serveStatus: false`라 U2가 대신 냄), U2 7, U3 19, U4 7, U5 3, U6 11, U7 1, U8 5, U9 3.
- 정적 파일 + SPA 대체 — `src/server/http/app.ts` — `dist/web` 제공, 확장자 없는 경로는 `index.html`.
- 화면 내부 확장점(C13) — `src/web/app-shell/registry.ts` — `UnitRegistration`(routes, menu, messages, topBar, topBarOrder, useNotices, slots, splitPanel, provider), 숫자 자리 25개(`src/web/u3-hierarchy-people/slots.tsx` `SLOT_OWNERS`).
- 서버 내부 문(door) — U3 `directory.ts`(C11 `DirectoryQuery`), U4/U5/U6/U7 `index.ts`, record-reader `index.ts`(C14/C18).

### Frameworks & Libraries
- `fastify` — 5.12.8 — HTTP 서버
- `@fastify/static` — 10.1.8 — 빌드된 화면 제공
- `react` / `react-dom` — 19.3.1 — 화면
- `@cloudscape-design/components` — 3.0.1407 — 화면 부품(AppLayout, SplitPanel, Table, Tabs, TreeView, PieChart, LineChart 등 46종 사용)
- `@cloudscape-design/global-styles` — 1.0.71 — 전역 스타일, 밝은·어두운 테마(`applyMode`)
- `isomorphic-git` — 1.44.10 — Git 이력 읽기·Git 호스팅 복제(git 프로그램 실행 없음)
- `pino` 10.4.0 / `pino-pretty` 13.2.0 — 로그
- `react-markdown` 10.1.0 / `remark-gfm` 4.0.1 — 산출물 마크다운(지연 묶음)
- `jspdf` 4.2.1 / `html-to-image` 1.11.13 — 보고 내보내기(지연 묶음)
- 개발: `vite` 8.3.5, `@vitejs/plugin-react` ^6.2.1, `typescript` 6.0.3, `vitest` 5.0.5, `@vitest/coverage-v8` ^5.0.5, `jsdom` ^30.1.3, Testing Library(react ^16.3.3, dom ^10.4.2, user-event ^14.6.8), `@playwright/test` 1.64.1, `@axe-core/playwright` ^4.14.0, `eslint` 9.39.5 + `typescript-eslint` ^8.72.1 + react·react-hooks 플러그인, `prettier` ^3.9.10, `selfsigned` ^5.5.0(시험용 HTTPS 인증서)

### Test Coverage
- **Test Directories**: `tests/u1-walking-skeleton/` … `tests/u14-polish-fixes/`(각각 `server/`, `web/`, 일부 `fixtures/`·`helpers/`), `tests/e2e/<unit>/*.spec.ts`(14개)와 `tests/e2e/helpers/`. 시험 파일 257개(`*.test.ts(x)`).
- **Test Frameworks**: Vitest 4개 프로젝트(server: node, git: forks + 가짜 HTTPS, memory: forks + `--expose-gc`, web: jsdom + Testing Library), Playwright(chromium 1개, 작업자 1, 실제 빌드 + `ATLAS_DEMO_SELF=off` 서버, 임시 앱 데이터 폴더), `@axe-core/playwright`.
- **Coverage Config**: 있음. `vitest.config.ts` v8, `src/**/*.{ts,tsx}`, 전체 줄 80%, 경로별 95% 목표 22개(`PATH_TARGETS`, 소유 단위 목록, 단위 범위 실행 시 그 단위 소유만). `src/web/u8-reports-analytics/export/render.ts`는 제외.

### Code Quality Indicators
- **Linting**: ESLint flat config(`eslint.config.js`, 약 37KB) — typescript-eslint, react, react-hooks, prettier 호환. 모듈 경계·읽기 전용·보안 규칙 33개 메시지(`no-restricted-imports`, `no-restricted-syntax`: 런타임 RegExp 금지, 시계 금지, 프로세스 금지, 쓰기 fs 금지 등). Prettier `--check`.
- **CI/CD**: `.github/workflows/ci.yml` — `main` 푸시 때 Node 22·24 매트릭스로 `npm run verify`, 실패 시 Playwright 보고서 업로드, 별도 작업으로 `npm audit --audit-level=high`. 배포 단계 없음.
- **Documentation**: `README.md`(약 43KB, 한국어) — 준비·실행·앱 데이터 폴더·화면·플러그인·버전·비용·출처·환경 변수·검사 명령·폴더·알려진 한계·되돌리기. 소스 파일마다 영어 머리 주석이 있고 BR/NFR 번호로 설계 문서를 가리킨다.

### Technical Debt Signals
- `TODO`/`FIXME`/`HACK` 0건. `eslint-disable` 3건: `src/server/http/app.ts:50`(라우트 플러그인 옵션 `any`), `src/web/u4-decisions-time/graph/DecisionGraph.tsx:193`, `src/web/u9-traceability/api.ts:67`(둘 다 `react-hooks/exhaustive-deps`).
- 큰 파일(450줄 넘음): `src/server/u6-governance/index.ts` 653, `src/server/u9-traceability/index.ts` 602, `src/web/u4-decisions-time/graph/DecisionGraph.tsx` 568, `src/web/u4-decisions-time/graph/layout.ts` 566, `src/web/u3-hierarchy-people/PeoplePage.tsx` 559, `src/server/u8-reports-analytics/value-metrics/index.ts` 538, `src/server/record-reader/trace.ts` 537.
- 분할 패널은 등록 하나만 그린다: `src/web/app-shell/ShellLayout.tsx` `useSplitPanelProps`가 `registrations.find((r) => r.splitPanel)`로 첫 등록(U7 시연 가이드)만 쓰고, 열림·크기·위치 상태(`SplitPanelState`)도 앱 전체에 하나다(`shell-context.tsx`).
- 탐색 트리 적재가 조직 수 + 프로젝트 수만큼 요청을 낸다(`src/web/u1-walking-skeleton/use-explorer-data.ts` `loadTree`: `/orgs` → 조직마다 `/orgs/:orgKey/projects` → 프로젝트마다 `/projects/:projectKey/spaces`).
- 화면 단위 사이 가져오기가 번호 순서와 어긋나는 곳: U1 `IntentDetailHeader.tsx` → U3 `ProgressCell.tsx`(낮은 번호가 높은 번호를 가져옴), U3 → U1 `scope.ts`·U2 `store.ts`. 서버 쪽 단위 순서 규칙은 ESLint가 강제하지만 화면 쪽 U1↔U3는 서로 가져온다.
- 숫자 카드 모양이 아직 두 갈래다: `MetricCard`(대시보드·비용·보고 요약·인텐트 요약 탭·U4 숫자 자리)와 직접 `Box variant="awsui-key-label"`/`awsui-value-large`로 그리는 곳(`u5-cost/IntentCostSlot.tsx`, `u6-governance/slots/GovernanceSlots.tsx`, `u9-traceability/TraceSummaryLine.tsx`, `u8-reports-analytics/TrendLine.tsx`, `u4-decisions-time/slots/NumberSlots.tsx` 일부).
- 플러그인 적용 판정은 Claude Code만 한다(`rules/status.ts`: 다른 하니스는 `harness-unsupported`). `harness.json`의 `plugins`(`selectedPlugins`)는 읽지만 판정에 쓰지 않는다. README가 적은 대로 "출처마다 다름"은 스냅샷이 대표 출처 하나만 남겨 아직 나타나지 않는다.
- 저장소 루트에 추적되지 않는 `.DS_Store`가 있고 `.gitignore`가 무시하지 않는다.

## Handoff Summary
- **Intent-relevant finding**:
  1. **플러그인 채택 현황이 지금 읽는 것은 세 가지뿐이다.** `src/server/record-reader/extras.ts` `readHarnessFields`(약 236~270행)가 하니스 폴더마다 `tools/data/aidlc-stamp.json`, `settings.json`의 `enabledPlugins`(true → `enabledPlugins`, false → `disabledPlugins`, 모양이 틀리면 `unreadable-file`), `tools/data/harness.json`의 `plugins`(→ `selectedPlugins`)를 읽는다. 로컬 출처면 `~/.claude/plugins/installed_plugins.json`도 읽는다(`readInstalledPlugins`). `plugin-compose-*.json`과 `stage-graph.json`은 어디서도 읽지 않는다(`src` 전체 검색 0건). 판정(`src/server/u6-governance/rules/status.ts`)은 Claude Code의 `enabledPlugins`/`disabledPlugins`만 쓰고, `selectedPlugins`는 주석에 "AI-DLC's own plugin choice and is never used here"라고 적힌 채 쓰이지 않는다. 새 채택 근거를 더하려면 record-reader `extras.ts`(C14 읽기), `shared/contracts/records.ts` `HarnessRecord`, U6 `rules/` 판정을 함께 넓혀야 한다.
  2. **플러그인 카탈로그는 지금 사람이 손으로 쓰는 앱 데이터 구역이다.** `src/server/u6-governance/catalog/store.ts`가 모드별 구역(`catalog`, `catalog-demo`)에 저장하고, 샘플 모드 기본값만 `demo/plugin-catalog.json`(`catalog/demo.ts`, 2MB 한도)을 읽는다. 항목 모양은 `shared/contracts/governance.ts` `CatalogEntry`(이름·도구·하니스별 제공·하니스별 plugin id·설명·문서 링크). "플러그인 폴더 출처"라는 출처 종류는 없다: `record-reader/types.ts` `SourceKind`는 `demo-fixture | demo-self | local | git-hosting`이고, `source-registry/register.ts` `validateRegistration`은 `aidlc/spaces/`가 없는 로컬 폴더를 `no-aidlc-records`로 거부한다. 플러그인 폴더를 읽으려면 새 출처 종류(또는 별도 설정)와 record-reader 안의 새 해석 함수가 필요하고, ESLint 규칙상 해석은 record-reader 안에만 둘 수 있다.
  3. **Cloudscape SplitPanel은 지금 U7 시연 가이드 하나가 독점한다.** `src/web/app-shell/ShellLayout.tsx` `useSplitPanelProps`는 첫 `splitPanel` 등록만 그리고, 열림 상태는 `shell-context.tsx`의 앱 전체 `SplitPanelState` 하나다. 패널이 닫혀 있으면 요소를 넘기지 않아 Cloudscape 토글이 없다. 탐색 화면의 마스터-디테일을 이 패널로 만들려면 앱 틀의 C13 계약(등록 하나 → 여럿, 또는 화면별 패널)과 시연 가이드의 공존 규칙을 먼저 정해야 한다.
  4. **탐색 화면(`/explore`)은 트리 + 목록/머리 두 갈래다.** 트리는 AppLayout `navigation`에 들어가고(`ExplorerPage.tsx`), 선택은 주소 질의(`orgKey`, `projectKey`, `spaceKey`, `intentKey`, `page`)에 있다. 인텐트를 고르면 같은 화면에 `IntentDetailHeader`와 상세 링크만 보인다.
  5. **간트 행은 단계 하나 = 행 하나이고, 페이즈로 묶지 않는다.** `src/web/u4-decisions-time/timeline/gantt-rows.ts` `buildGanttRows`는 상태 파일 체크리스트 순서로 행을 만들고, Construction 단계는 머리 행 + 단위 행이다. 페이즈는 체크리스트의 `### <PHASE> PHASE` 묶음에서 오며(`record-reader/state.ts` `parseStageChecklist`), 다섯 페이즈 밖이면 `neutral`("기타")로 그린다. 서버 단계 실행(`server/u4-decisions-time/timeline/runs.ts`)은 상태 파일에 페이즈가 없으면 `CONSTRUCTION_STAGES` 고정 목록으로만 Construction을 알아본다. 플러그인이 더한 단계라는 표시는 기록에서 읽지 않는다.
  6. **KPI 카드 규격(`MetricCard`)은 있지만 모든 카드가 쓰지는 않는다.** 위 기술 부채 목록의 다섯 곳이 직접 `Box`로 그린다.
  7. **시연 장면 8개가 다른 화면의 `data-testid`에 기댄다**(`src/web/u7-demo/scenes.ts`): `dashboard-card-orgs`, `project-space-table`, `u4-graph-point[data-letter="A"]`, `u4-timeline`, `u5-share-model`, `u4-outputs`, `u6-status-table`, `u6-documents-table`. 화면을 다시 짜면 이 선택자와 `tests/e2e/u7-demo/demo.spec.ts`를 함께 맞춰야 한다.
- **Risks / follow-up**:
  - 샘플 데이터(`demo/workspaces/`)에는 `tools/data/harness.json`, `plugin-compose-*.json`, `stage-graph.json`이 하나도 없다(orders에 `.claude/settings.json`·`aidlc-stamp.json`, billing에 `.kiro/tools/data/aidlc-stamp.json`만 있음). 새 채택 근거와 플러그인 단계 표시를 시험·시연하려면 지어낸 데모 파일을 실제 AI-DLC 형식으로 더해야 하고(team.md Testing Posture, project.md Forbidden), 감사 기록은 `scripts/make-demo-audit.mjs`로 만든다(`demo:audit:check`).
  - 새 기록 파일 해석은 record-reader 안에만 둘 수 있고(NFR11.1), fs는 `safe-fs.ts`로만, 크기 한도 + `cachedFile` 커서 + `ReadIssue` 패턴(`intent-extras.ts` `readManifestWrites`, `trace.ts`)을 따른다. 출처마다 10초·동시 파일 작업 2개 예산 안에서 읽힌다.
  - 화면 경계 규칙: VisualKit(`app-shell/visual/`)은 앱 틀의 messages·shell-context만 가져올 수 있고, U4 화면은 U5·U6·U9 화면 파일을 가져올 수 없다(숫자 자리로만). U9 화면은 다른 단위 화면을 가져올 수 없다. 서버 U6는 U1~U5가 가져올 수 없고 U7·U8은 `index.ts`로만 가져온다.
  - 경로별 95% 커버리지 목표 22개(`vitest.config.ts` `PATH_TARGETS`)와 접근성 axe 0건(밝은·어두운 테마), 묶음 크기 검사(`scripts/check-bundle.mjs`: 첫 화면 gzip 한도, 지연 묶음 150KB)가 화면 재배치에도 그대로 걸린다.
  - CSP는 `font-src data:`와 `img-src data:` 두 예외뿐이다(`http/app.ts`). 새 시각화는 같은 출처 자원·SVG만 써야 한다.
