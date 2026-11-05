# 개발자 코드 스캔 — AIDLC Atlas (인텐트 261104-value-visualization)

- 스캔 대상: 저장소 `aidlc-atlas` 전체 (스냅샷 경로 `./`), 기준 커밋 `b4cb37940b37b5c6bff4e3844ded7fcf42c8e57e`, 2026-11-05
- 깊이: Standard. 이 인텐트가 손대는 영역(화면 틀, 단위별 화면, 기록 읽기, 계약, 시간 규칙, 테스트 관례, 설정)은 파일을 열어 읽었고, 나머지는 파일 머리 주석과 내보내는 이름으로 훑었다.
- 프로그램·테스트·빌드는 실행하지 않았다. 아래 "추정"이라고 적은 것은 코드만 보고 판단한 것이다.

## Developer Code Scan Results

### Scan Coverage
- **Analyzed deeply**:
  - `src/server/record-reader/` (index, types, context, workspace, intents, intent-extras, state, extras, audit, cursor, safe-fs, limit 전부; git-history·remote·repos-json은 머리와 내보내는 이름)
  - `src/shared/contracts/` (index, records, common, status-group, decisions, hierarchy 전부; cost·reports·demo·sources·governance·people은 내보내는 이름과 필드)
  - `src/shared/time-rules/` (index, format, lanes 전부; segments·totals는 함수 목록과 주석)
  - `src/web/app-shell/` (App, router, registry, messages, shell-context, ShellLayout, top-bar.css 전부)
  - `src/web/api/client.ts`, `src/web/index.html`, `src/web/main.tsx`
  - `src/web/u1-walking-skeleton/` (register, format, scope, IntentList, IntentDetailHeader, StatusLabel)
  - `src/web/u3-hierarchy-people/` (register, Dashboard, IntentTable, slots, use-request, paths, IntentListPage 앞부분)
  - `src/web/u4-decisions-time/` (register, IntentDetailPage, detail-context, format, timeline/rows, timeline/StageTimeline, graph/layout 시간축·배치 부분, graph/DecisionGraph 앞부분, feed/DecisionFeed 상태 부분, u4.css)
  - `src/server/main.ts`, `src/server/http/app.ts`, `src/server/config.ts`, `src/server/u4-decisions-time/routes.ts`(라우트 본문), `src/server/u4-decisions-time/index.ts`(집계 부분)
  - 설정: `package.json`, `tsconfig*.json`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `.prettierrc`, `.prettierignore`, `.gitignore`, `.github/workflows/ci.yml`, `README.md`
- **Skimmed only**:
  - `src/server/u1-walking-skeleton/`, `src/server/u2-ingestion/`, `src/server/u3-hierarchy-people/`, `src/server/u5-cost/`, `src/server/u6-governance/`, `src/server/u7-demo/`, `src/server/u8-reports-analytics/` (머리 주석, 내보내는 이름, 라우트 목록)
  - `src/server/u4-decisions-time/timeline/`, `src/server/u4-decisions-time/content.ts`, `register.ts`
  - `src/server/snapshot/`, `src/server/reread/`, `src/server/app-settings/`, `src/server/source-registry/`, `src/server/log.ts`, `src/server/http/errors.ts`
  - `src/web/u2-ingestion/`, `src/web/u5-cost/`, `src/web/u6-governance/`, `src/web/u7-demo/`, `src/web/u8-reports-analytics/`, U1·U3·U4 웹의 나머지 파일
  - `tests/` (디렉터리 구조, 설정·헬퍼, 표본 테스트 몇 개, e2e의 axe 사용 방식)
  - `scripts/` (build, dev, check-bundle, make-demo-audit 머리 부분)
  - `demo/` (파일 목록, `demo-guide.json`)
  - `eslint.config.js` (규칙 블록과 메시지)
- **Left out**:
  - `node_modules/` (설치된 의존, `.gitignore`)
  - `dist/` (빌드 결과, `.gitignore`)
  - `coverage/` (커버리지 보고서, `.gitignore`)
  - `playwright-report/`, `test-results/` (끝-끝 시험 결과, `.gitignore`)
  - `.atlas-build-stamp` (빌드 표식, `.gitignore`)
  - `package-lock.json` (자동 생성 잠금 파일, 내용은 열지 않음)
  - AI-DLC 설치와 작업 기록: `.claude/`, `aidlc/`(이전 인텐트의 `contract-summary.md` C14 절 한 파일만 맥락으로 읽음), `.mcp.json`, `aidlc.settings.json`, `aidlc.settings.local.json`, `.gitignore`의 AI-DLC 표시 구역

### Packages Found
- `aidlc-atlas` 0.1.0 — 단일 npm 패키지(모노레포 아님, `private: true`) — TypeScript(ESM) — 조직 안 AI-DLC 2.x 워크스페이스 기록을 읽기만 하는 로컬 대시보드. 한 패키지 안에 서버(`src/server`, Fastify), 화면(`src/web`, React + Cloudscape), 공유 계약(`src/shared`)이 있다.

### Build System
- **Type**: npm 스크립트 + Node 스크립트(`scripts/build.mjs`) — 화면은 Vite 8(Rolldown), 서버는 `tsc -p tsconfig.server.json`로 `dist/server`에 낸다. 입력 해시가 같으면 빌드를 건너뛴다.
- **Config Files**: `package.json`, `tsconfig.json`(테스트·설정 파일용 기본), `tsconfig.server.json`(NodeNext, `rewriteRelativeImportExtensions`), `tsconfig.web.json`, `vite.config.ts`(root `src/web`, `markdown`·`report-export` 묶음 분리, 개발 서버 127.0.0.1:5173 → `/api` 프록시), `vitest.config.ts`(프로젝트 4개, 커버리지 기준), `playwright.config.ts`, `eslint.config.js`, `.prettierrc`, `.github/workflows/ci.yml`
- **Build Dependencies**: `npm run verify` = lint → typecheck → `demo:audit:check` → `test`(커버리지) → `test:e2e`(빌드 후 실제 서버) → `check:bundle`(빌드 매니페스트). `npm start` = build → serve(`dist/server/main.js`).

### APIs Discovered
- REST(JSON, `/api/v1` 아래, Fastify) — `src/server/*/routes.ts` 8곳 — GET 37개, POST 3개, PUT 4개, DELETE 5개 (모두 C1 봉투 `{ data, meta }`, 오류는 `{ error: { code, message, details } }`)
- 정적 파일 + SPA 대체 — `src/server/http/app.ts` — `dist/web` 제공, 확장자 없는 경로는 `index.html`
- 내부 계약(모듈 경계) — `src/server/u3-hierarchy-people/directory.ts`(C11), `src/server/u4-decisions-time/index.ts`, `src/server/u5-cost/index.ts`, `src/server/u6-governance/index.ts`, `src/server/u7-demo/index.ts`, `src/server/record-reader/index.ts`, `src/shared/time-rules/index.ts`(C12) — ESLint `no-restricted-imports`로 강제
- 화면 확장점(C13) — `src/web/app-shell/registry.ts` — `UnitRegistration`(routes, menu, messages, topBar, useNotices, slots, splitPanel, provider), 숫자 자리 20개(`src/web/u3-hierarchy-people/slots.tsx`)

### Frameworks & Libraries
- Node.js — `>=22` (CI는 22, 24) — 실행 환경
- TypeScript — `~6.0.3` — 언어 (strict, `noUncheckedIndexedAccess`, `erasableSyntaxOnly`)
- Fastify — `^5.12.8` — HTTP 서버; `@fastify/static` `^10.1.8` — 화면 파일
- pino `^10.4.0` / pino-pretty `^13.2.0` — 로그
- isomorphic-git — `^1.44.10` — Git 이력 읽기·Git 호스팅 복제(git 프로그램을 쓰지 않음)
- React / react-dom — `^19.3.1` — 화면
- `@cloudscape-design/components` `^3.0.1407`, `@cloudscape-design/global-styles` `^1.0.71` — UI 부품과 라이트/다크 모드
- react-markdown `^10.1.0`, remark-gfm `^4.0.1` — 산출물 마크다운 보기(지연 묶음)
- html-to-image `~1.11.13`, jspdf `~4.2.1` — 보고 PDF·PNG 내보내기(지연 묶음)
- Vite `^8.3.5` + `@vitejs/plugin-react` `^6.2.1` — 화면 빌드
- Vitest `^5.0.5` + `@vitest/coverage-v8` — 단위·통합 시험; jsdom `^30.1.3`, Testing Library(react 16, dom 10, user-event 14)
- Playwright `^1.64.1` + `@axe-core/playwright` `^4.14.0` — 끝-끝·접근성 시험
- ESLint `^9.39.5` + typescript-eslint `^8.72.1` + react/react-hooks 플러그인, Prettier `^3.9.10`
- selfsigned `^5.5.0` — 시험용 가짜 HTTPS Git 서버 인증서

### Test Coverage
- **Test Directories**: `tests/u1-walking-skeleton/` … `tests/u8-reports-analytics/` (단위마다 `server/`, `web/`, `fixtures/`, 일부 `server/git/`·`server/memory/`), `tests/e2e/<unit>/*.spec.ts` + `tests/e2e/helpers/csp.ts`. 시험 파일 142개(`*.test.ts(x)`), 끝-끝 명세 8개, 시험 코드 약 29,000줄(소스 약 34,700줄).
- **Test Frameworks**: Vitest(프로젝트 `server` node, `git` forks + 가짜 HTTPS, `memory` forks + `--expose-gc`, `web` jsdom), React Testing Library, Playwright(chromium, ko-KR, 1280×720, workers 1), axe(serious·critical 위반만 실패로 거름)
- **Coverage Config**: present — `vitest.config.ts` v8, `src/**/*.{ts,tsx}`, 전체 줄 80%, 경로별 95%(`src/shared/time-rules/**`, `src/server/u5-cost/ledger/**`, `src/server/u6-governance/rules/**`, `src/server/u8-reports-analytics/calc/**`, `src/web/u8-reports-analytics/export/{csv,markdown,escape,pages}.ts`), `export/render.ts`는 제외. 단위 범위 실행은 그 단위의 경로 기준만 검사한다.

### Code Quality Indicators
- **Linting**: `eslint.config.js`(약 26KB) — 타입 인식 규칙 + 모듈 경계 규칙(record-reader는 index.ts로만, time-rules는 index.ts로만, 웹은 server를 못 가져옴, 앞 단위는 뒤 단위를 못 가져옴, 쓰기용 fs는 app-settings·source-registry/git에서만, 동적 RegExp 금지, 단위별 시계·전역 금지), Prettier(`singleQuote`, `printWidth 100`, `demo/`·실제 형식 fixture 제외). 경계 규칙 자체를 시험하는 `lint-boundaries.test.ts`가 있다.
- **CI/CD**: `.github/workflows/ci.yml` — `main` 푸시와 수동 실행, Node 22·24 행렬로 `npm run verify`, 별도 작업으로 `npm audit --audit-level=high`, 실패 시 Playwright 보고서 보관. 병합 전 검사는 로컬 `npm run verify`가 맡는다.
- **Documentation**: `README.md`(한국어, 약 43KB: 실행, 데이터 폴더, 화면별 동작, 비용·시간 규칙, 보안 규칙, 환경 변수, 검사 명령, 폴더, 한계, 되돌리기). 소스 파일마다 머리 주석이 업무 규칙 ID(BR·NFR·AC)와 설계 근거를 적는다. 주석과 식별자는 영어다.

### Technical Debt Signals
- 코드 안 TODO/FIXME/HACK 없음. `eslint-disable`는 1곳(`src/server/http/app.ts:50`, 라우트 플러그인 옵션의 `any`).
- 차트 부품을 하나도 쓰지 않는다: `src/web/**`의 Cloudscape import 목록에 bar-chart·pie-chart·line-chart·area-chart·mixed-line-bar-chart가 없다. 비용 비중은 표 안의 직접 그린 막대(`src/web/u5-cost/ShareBars.tsx`), 품질은 직접 그린 막대(`src/web/u8-reports-analytics/QualityTab.tsx`), 의사결정 그래프는 직접 그린 SVG(`src/web/u4-decisions-time/graph/DecisionGraph.tsx`)다.
- 날짜 형식이 단위마다 다르다: `src/web/u1-walking-skeleton/format.ts:3` 'ko-KR' 고정(목록·상세 머리의 시작 시각), `src/web/u4-decisions-time/format.ts:22` 브라우저 기본(`undefined`), `src/web/u2-ingestion/store.ts:88` 'en-GB'/'ko-KR', `src/web/u6-governance/format.ts:90` 'en-US'/'ko-KR', `src/web/u8-reports-analytics/format.ts:28` 'en-CA'. 상대 시간 표시는 없다.
- 색이 곳곳에 하드코딩되어 있다(`#RRGGBB` 47곳: top-bar.css 5, u2.css 10, DecisionGraph.tsx 13, u5-cost/format.ts 4, u7.css 7, QualityTab.tsx 6 등). 디자인 토큰 패키지는 쓰지 않고, 페이즈·모델·에이전트 의미 색 체계가 없다. 사람 색 8개(`PERSON_COLORS`)만 그래프에 있다.
- 파비콘이 없다: `src/web/index.html`에 `<link rel="icon">`이 없고, 서버는 `/favicon.ico`에 404를 준다(`tests/u1-walking-skeleton/server/http.test.ts:112`가 이를 확인). 브라우저가 첫 화면에서 `/favicon.ico`를 요청해 404 콘솔 오류를 남길 가능성이 크다(추정, 실행하지 않음).
- 문서 제목이 늘 "AIDLC Atlas" 하나다(`document.title`을 바꾸는 코드 없음).
- 앱 이름이 두 번 보인다: 상단 표시줄 제목(`ShellLayout.tsx`의 `atlas-top-bar__title`)과 `SideNavigation` 머리(`header={{ text: t('u1.shell.appName') }}`).
- 인텐트 목록의 이름 링크가 상세가 아니라 탐색 화면으로 간다: `src/web/u1-walking-skeleton/IntentList.tsx`의 `intentHref()` = `scopeHref({...intentKey})` → `/explore?…`; U3 `IntentTable.tsx`도 같은 함수를 쓴다.
- 완료 인텐트는 현재 단계가 "—"다: `state.ts`의 `currentStage`는 표식 `-`·`?`·`R`인 줄만 잡고, 목록·머리는 `currentStage ?? dash`로 그린다. 진행률 계산은 없다(`IntentSummary`에 단계 목록이 없음).
- 의사결정 피드의 기본 필터는 "전체"(`DecisionFeed.tsx:156` `useState(ALL)`). "사람 결정만" 같은 묶음 필터는 없다(`HUMAN_DECISION_LETTERS`는 계약에 있음).
- 의사결정 그래프는 같은 레인에서 16px보다 가까운 점을 오른쪽으로 민다(`graph/layout.ts` `POINT_GAP`). 점이 수백 개면 실제 시각과 그려진 위치가 크게 벌어진다(추정). 확대·브러시·묶음이 없다.
- 단계 타임라인은 막대 없는 목록(ToggleButton + 상태 + "경과 x (대기 y)" 글자)이다(`timeline/StageTimeline.tsx`).
- 인텐트 상세는 한 장에 슬롯 6개를 세로로 쌓는다(`IntentDetailPage.tsx` `SLOT_ORDER`). 탭·접이식 묶음이 없다.
- 로딩은 "불러오는 중" 글자뿐이다(스켈레톤 없음).
- 필터 영역(인텐트 목록, 의사결정 찾기)은 늘 펼쳐진 Container + ColumnLayout이다.
- 큰 파일: `src/server/u6-governance/index.ts` 653줄, `src/web/u3-hierarchy-people/PeoplePage.tsx` 550줄, `src/server/u3-hierarchy-people/directory/build.ts` 492줄, `src/server/u5-cost/ledger/summary.ts` 482줄, `src/web/u4-decisions-time/graph/DecisionGraph.tsx` 463줄. 책임은 주석으로 나뉘어 있다.
- 접근성 시험은 axe의 serious·critical만 실패로 센다(e2e 8개 명세 모두 같은 거르기). "axe 0건"이 minor·moderate까지 뜻한다면 지금 시험과 기준이 다르다.
- 샘플 데이터(`demo/workspaces/`)에는 `aidlc-state.md`와 감사 기록만 있고 단계 산출물(`traceability.json`, build-and-test 결과)이 하나도 없다.

## Handoff Summary
- **Intent-relevant finding**: 요구사항 구현 추적 뷰에 필요한 파일은 이미 목록으로는 읽히지만 내용은 읽히지 않는다. `src/server/record-reader/extras.ts`의 `listStageFiles()`가 `<phase>/<stage>/*`와 `construction/<unit>/<stage>/*`의 모든 파일 이름을 `stageOutputs`(stage, unit, path, name)로 모으므로 `*/traceability.json`과 `construction/build-and-test/*`의 경로는 스냅샷에 들어 있다. 내용을 읽는 예외는 `intent-extras.ts`의 `source-manifest.json`(`writes` 길이만, 256KB 한도, `cachedFile` 커서) 하나뿐이고, 이 패턴을 따라 `traceability.json` 해석기와 Target Verification Matrix 해석기를 record-reader 안에 더하고 `IntentRecord`에 선택 필드로 더하는 것이 C14·C9 "더하는 변경" 규칙에 맞는다. 화면 쪽은 `src/web/u*/register.ts`를 하나 더 만들면 `import.meta.glob`으로 자동 등록되고(메시지 키는 `u<n>.` 접두), 인텐트 상세·대시보드에는 C13 숫자 자리로 끼울 수 있다.
- **Risks / follow-up**:
  - 샘플 데이터에 `traceability.json`·build-and-test 산출물이 없다. 시연·시험용으로 실제 형식의 지어낸 파일을 `demo/workspaces/`에 더해야 한다(실제 사내 데이터 커밋 금지 규칙). `scripts/make-demo-audit.mjs`는 감사 기록만 만든다.
  - Target Verification Matrix의 실제 파일 이름과 표 모양은 이 스캔 범위(앱 저장소)에서 확인할 수 없다. `traceability.json` 모양은 AI-DLC 공유 지식(`stage`, `unit`, `upstream_ids`, `coverage[{id,status,target}]`, `reverse`, 상태 `OK|GAP|ORPHAN|Deferred|N/A`)만 근거다. 요구사항 분석 단계에서 실제 기록 표본으로 형식을 확정해야 한다.
  - 히어로 지표의 데이터가 서버에 없다: `/decisions/totals`(`Totals`)는 경과·대기·사람 결정·AI 리뷰·참여자 수만 준다. "사람이 붙잡힌 시간"(참여 구간 합)은 `participationSegments`로 인텐트 상세 화면에서만 계산하고, 자동 승인 수(`subkind: 'autonomous'`)와 시간 추이(스파크라인·비용 일별 추이·요일×시간 히트맵·전주 대비)를 주는 API는 없다. `/reports/summary`를 기간 둘로 두 번 부르면 전주 대비는 만들 수 있다. "사람 의사결정 추적률"은 코드에 대응하는 정의가 없어 요구사항에서 정의해야 한다.
  - 기존 숫자 의미를 지켜야 한다: 경과·대기는 `src/shared/time-rules/`(C12) 한 곳에서만 계산하고 ESLint가 내부 파일 직접 import를 막는다. 사람 결정은 `isHumanDecision`(A·R·a, 자동 승인 제외), 비용은 (클론, 단계)마다 마지막 STAGE_COMPLETED 한 개만 센다.
  - 보안 경계: CSP는 `script-src 'self'`, `img-src 'self' data:`, `font-src 'self' data:`만 연다. 새 차트·SVG·파비콘은 외부 자원 없이 같은 출처 파일이어야 한다(인라인 `data:` 파비콘은 img-src 예외에 기대게 되므로 `dist/web` 정적 파일이 안전하다). 바인딩은 상수 `BIND_HOST = '127.0.0.1'`.
  - 메모리·시간 예산: 스냅샷은 메모리에 통째로 있고(`memory` 시험 프로젝트가 rss 예산을 잰다), 출처마다 10초·동시 파일 작업 2개 한도가 있다. 인텐트마다 `traceability.json` 여러 개(NFR 수백 줄)를 더 읽으면 이 예산과 커서 재사용을 함께 확인해야 한다.
  - Cloudscape 차트 부품은 `@cloudscape-design/components` 안에 들어 있어 새 의존은 없지만, 지금 하나도 쓰지 않으므로 첫 사용 때 묶음 크기·다크 모드·axe를 새로 확인해야 한다(인텐트 설명의 "이미 쓰는 차트 컴포넌트"는 사실과 다름).
  - 웹 단위 경계 규칙은 단위 번호로 묶여 있다(`U1-U7 never import U8` 등). 새 단위(u9 등)를 더하면 `eslint.config.js`와 `vitest.config.ts`의 include 목록에 그 단위를 더해야 시험·경계가 적용된다.
