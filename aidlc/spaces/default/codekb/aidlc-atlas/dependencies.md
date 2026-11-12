# 의존성 — AIDLC Atlas

> 기준: 커밋 `6efaec8`, 2026-11-12 전체 재스캔. 외부 버전은 `package-lock.json` 설치 값이다. 내부 의존은 `main.ts`·각 `register.ts`·`index.ts`의 가져오기와 `eslint.config.js` 경계 규칙에서 확인했다.

## 1. 외부 의존성

### 런타임 (`dependencies`, 13개)

| 패키지 | 범위 | 설치 | 쓰는 곳 | 비고 |
|---|---|---|---|---|
| fastify | ^5.12.8 | 5.12.8 | `src/server/http/app.ts`, 모든 `routes.ts` | |
| @fastify/static | ^10.1.8 | 10.1.8 | `http/app.ts` | |
| pino | ^10.4.0 | 10.4.0 | `log.ts` | |
| pino-pretty | ^13.2.0 | 13.2.0 | `log.ts` | 런타임에도 필요(TTY 출력) |
| isomorphic-git | ^1.44.10 | 1.44.10 | `record-reader/git-history.ts`, `source-registry/git/sync.ts` | |
| react, react-dom | ^19.3.1 | 19.3.1 | 웹 전체 | |
| @cloudscape-design/components | ^3.0.1407 | 3.0.1407 | 웹 전체 | 색 토큰 값은 이 버전의 테마에서 복사됨(`theme-values.ts`). 올리면 토큰 일치 시험이 다시 읽는다 |
| @cloudscape-design/global-styles | ^1.0.71 | 1.0.71 | `main.tsx`, `shell-context.tsx` | |
| react-markdown | ^10.1.0 | 10.1.0 | `web/u4-decisions-time/markdown/`만 | `markdown` 청크. 의존 트리는 `vite.config.ts`가 lock 파일에서 따라감 |
| remark-gfm | ^4.0.1 | 4.0.1 | 같음 | |
| html-to-image | ~1.11.13 | 1.11.13 | `web/u8-reports-analytics/export/render.ts`만 | `report-export` 청크, 마커 문자열로 검사 |
| jspdf | ~4.2.1 | 4.2.1 | 같음 | 선택적 의존(html2canvas, dompurify, canvg)은 아무도 불러오지 않는 별도 청크 |

`pino-pretty`·`react` 계열이 `dependencies`에 함께 있다. 웹 라이브러리는 빌드 때 번들된다.

### 개발 (`devDependencies`, 23개)

| 패키지 | 설치 | 쓰임 |
|---|---|---|
| typescript | 6.0.3(`~`) | 타입 검사·서버 빌드 |
| vite, @vitejs/plugin-react | 8.3.5, 6.2.1 | 웹 빌드·개발 서버 |
| vitest, @vitest/coverage-v8 | 5.0.5, 5.0.5 | 단위·통합 시험 |
| jsdom | 30.1.3 | web 시험 환경 |
| @testing-library/react · dom · user-event | 16.3.3 · 10.4.2 · 14.6.8 | 화면 시험 |
| @playwright/test, @axe-core/playwright | 1.64.1, 4.14.0 | 끝-끝·접근성 |
| eslint, typescript-eslint, eslint-plugin-react, eslint-plugin-react-hooks, eslint-config-prettier | 9.39.5, 8.72.1, 7.37.5, 7.1.1, 10.1.8 | lint |
| prettier | 3.9.10 | 형식 |
| selfsigned | 5.5.0 | git 시험 인증서 |
| @types/node, @types/react, @types/react-dom | 22.20.5, 19.3.0, 19.3.0 | 타입 |

### 간접 의존 중 눈여겨볼 것

| 패키지 | 설치 | 이유 |
|---|---|---|
| rolldown | 1.2.16 | Vite 8 번들러. `codeSplitting.groups` 동작이 묶음 한도에 직접 영향 |
| ajv | 8.20.0 | Fastify 스키마 검증. `removeAdditional`·`coerceTypes` 때문에 u6는 필드를 직접 검증한다 |
| d3-shape, d3-path | 1.3.7, 1.0.9 | Cloudscape 차트, `cost-charts` 청크 |

`npm audit --audit-level=high`가 CI에서 따로 돈다(직전 Build and Test 기록 기준 high 이상 0건). 패키지 수는 lock 기준 677개다.

## 2. 내부 의존 (모듈 간)

### 서버

```mermaid
flowchart LR
  main["main.ts"] --> cfg["config · log"]
  main --> settings["app-settings"]
  main --> reread["reread/manager"]
  main --> http["http/app"]
  main --> gitsync["source-registry/git/sync"]
  main --> regs["u1~u10 register/routes"]
  reread --> reader["record-reader/index"]
  reread --> snap["snapshot"]
  reread --> srcreg["source-registry/register"]
  snap --> reader
  snap --> u3base["u3 directory/base"]
  snap --> norm["source-registry/normalize"]
  regs --> u3dir["u3 directory.ts (C11)"]
  regs --> doors["u4·u5·u6·u8·u9 index.ts"]
  regs --> snap
  regs --> settings
  regs --> shared["shared/contracts · time-rules"]
  doors --> u3dir
  doors --> reader
  gitsync --> secret["app-settings/secret-guard"]
```

텍스트 대체: `main.ts`는 설정·로그, 앱 설정, 다시 읽기 관리자, HTTP 앱, Git 동기화, 각 단위의 등록과 라우트를 가져온다. 다시 읽기 관리자는 기록 읽기 문, 스냅샷, 출처 등록을 쓴다. 스냅샷은 기록 읽기, U3의 기본 계층, 프로젝트 키 정규화를 쓴다. 단위들은 U3의 C11 문과 U4·U5·U6·U8·U9의 index 문, 스냅샷, 앱 설정, 공유 계약을 쓴다. Git 동기화는 비밀 값 차단 모듈을 쓴다.

| 쓰는 쪽 | 쓰는 대상(허용된 문만) | 강제 |
|---|---|---|
| record-reader 바깥 전부 | `record-reader/index.ts` | ESLint NFR11.1 |
| record-reader 내부 | fs는 `safe-fs.ts`만 | ESLint NFR5.1 |
| 서버 전체 | 프로세스·스레드 모듈 금지, 내보내기 라이브러리 금지 | ESLint NFR2.8, NFR11.10 |
| fs 쓰기 함수 | `app-settings/`, `source-registry/git/`만 | ESLint NFR5.2 |
| U4~U8 | U3는 `directory.ts`만 | ESLint BR25.1 |
| U4~U8 | U5는 `u5-cost/index.ts`만, U1~U3는 U5를 아예 못 씀 | ESLint NFR11.7 |
| U7·U8 | U6는 `u6-governance/index.ts`만, U1~U5와 웹은 U6를 못 씀 | ESLint NFR11.8 |
| U7 | U4·U5 index만 | ESLint NFR5.9 |
| U8 | U3~U7 문만, 파일·네트워크·정규식 금지, `calc/` 시계 금지 | ESLint NFR5.10 |
| U9 | 기록은 record-reader index, U3는 directory.ts, U4~U8 금지, `chain/` 시계·fs 금지 | ESLint NFR11.31 |
| U10 | U3 directory, U4·U5·U8·U9 index만(U6·U7 금지), 순수 파일 시계 금지 | ESLint NFR11.231 |
| U1~U9·웹 | U10 서버 파일 금지 | ESLint NFR11.231 |
| 서버 전체 | `time-rules/index.ts`만 | ESLint NFR11.5 |

서버 단위 생성 순서와 넘겨받는 문(`main.ts`):

| 단위 | 받는 것 |
|---|---|
| U3 | store(manager), settings, appRoot, logger |
| U4 | store, U3 directory, timeZone |
| U5 | store, U3 directory, timeZone |
| U6 | store, settings, U3 directory, env, appRoot |
| U9 | store, U3 directory, (시험용 fsFor) |
| U8 | store, U4 index, U5 ledger, U6 governance, U3 directory, 보고 기준 기간, U5 시간대 |
| U10 | store, U4 index, U5 ledger, U3 directory, U8 hero(core), U9 index, BaselineStore(settings) |
| U7(라우트 생성 때) | store, U4 index, U5 ledger, appRoot |

### 웹

| 쓰는 쪽 | 쓰는 대상 | 강제 |
|---|---|---|
| 웹 전체 | `src/shared`만 공유(서버 금지), `time-rules/index.ts`만 | ESLint |
| 화면 단위 | 셸(`app-shell/*`), VisualKit `visual/index.ts`, `api/client.ts` | 관례 + ESLint 화면 경계 |
| 화면 단위끼리 | 서로 가져오기 금지. 슬롯 등록(`register.ts`)으로만 협력 | ESLint(u4 NFR11.11, u9, u10 화면 경계, u13 report-charts 경계 등) |
| VisualKit | 셸에서는 `messages.ts`, `shell-context.tsx`만. fetch 등 금지 | ESLint BR83.2 |
| markdown 패키지 | `web/u4-decisions-time/markdown/`만, 그 폴더는 `import()`로만 | ESLint NFR2.28 |
| 지연 청크 | 진입 묶음에서 정적으로 닿으면 안 됨 | `check-bundle.mjs` |

화면 간 경계 때문에 생긴 복사본: `u5-cost/charts/use-chart-request.ts` ↔ `u8-reports-analytics/chart-request.ts`, `u5-cost/LazyCostCharts.tsx` ↔ `u8-reports-analytics/ReportChartsSlot.tsx`.

### 순환 의존

ESLint 경계가 한 방향만 허용하므로 서버 단위 사이에 순환은 없다(예: U5 → U3는 허용되고 U3 → U5는 금지). 예외로 `snapshot/index.ts`가 `u3-hierarchy-people/directory/base.ts`의 **타입**을, `snapshot/load.ts`가 `buildBaseDirectory`를 가져온다. U3도 snapshot을 쓰므로 폴더 수준에서는 양방향이지만, 파일 수준에서는 순환이 아니다. `directory/base.ts`가 가져오는 것은 shared-contracts, `record-reader/index.ts`(타입), `source-registry/normalize.ts`뿐이고 snapshot은 가져오지 않는다(가져오기 줄만 확인).

## 3. 데이터 의존(파일 형식)

앱은 AI-DLC 2.x의 디스크 형식에 기댄다. 형식이 바뀌면 `record-reader`만 고치면 되도록 설계됐다.

| 형식 | 읽는 곳 | 형식 가정 |
|---|---|---|
| `aidlc/spaces/<space>/intents/intents.json` | `intents.ts` | 배열, 항목에 `slug`·`status` 필수, `dirName`(없으면 레거시 `<slug>-<hex>`) |
| `<record>/aidlc-state.md` | `state.ts` | `## Project Information`의 `**State Version**: 8`, `**Start Date**`(시간대 포함), `**Scope**`. `## Phase Progress`, `## Stage Progress`(`- [x] slug — EXECUTE`) |
| `<record>/audit/*.md` | `audit.ts`, `cursor.ts` | `## ` 제목 … `---`, 필드 `**Event**`, `**Timestamp**`(시간대 포함), `**Stage**`(정해진 이벤트), `**Unit**`(UNIT_* 이벤트) |
| `<record>/<phase>/<stage>/…`, `construction/<unit>/<stage>/…`, `reviews/review-N.md` | `extras.ts` | 이름만 목록화 |
| `construction/<unit>/code-generation/source-manifest.json` | `intent-extras.ts` | `writes` 배열 길이만 |
| `*/traceability.json`, `construction/build-and-test/build-and-test-summary.md` | `trace.ts` | `upstream_ids`, `coverage[{id,status,target}]`, `ids`(requirements-analysis만), `## Target Verification Matrix` 7열 표 |
| `aidlc/spaces/<space>/memory/{org,team,project}.md`, `phases/*.md` | `extras.ts` `parseRules` | `## ` 제목 아래 `- ` 줄, `(learned YYYY-MM-DD)` 표시 |
| `aidlc/spaces/<space>/knowledge/documentkb/index.json` | `extras.ts` | `documents[{id, source.path, related_intent_ids, indexed_at, removed_at?}]` |
| `<harness>/tools/data/aidlc-stamp.json`, `<harness>/settings.json`, `.claude/tools/data/{harness.json, stage-graph.json, plugin-compose-*.json}` | `extras.ts`, `harness-plugins.ts` | `frameworkVersion`, `enabledPlugins`(객체 또는 배열), `plugins`, 노드 배열 |
| `atlas-workspace.json` | `remote.ts` | `schemaVersion: 1`, `remote`(≤2,048), `displayName?`(≤100) |
| `repos.json`(JSONC) | `repos-json.ts` | `{ org?, repos: [{ name, url?, branch? }] }` |
| 플러그인 폴더 `<child>/.aidlc-plugin/plugin.json`, `stages/<phase>/*.md`, `contributions/<phase>/*.md` | `plugins.ts` | `name`·`version` 필수, 앞머리 `slug:`/`target:` |
