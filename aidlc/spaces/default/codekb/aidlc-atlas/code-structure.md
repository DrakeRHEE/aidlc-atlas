# 코드 구조 — AIDLC Atlas

> 기준: 커밋 `6efaec8`, 2026-11-12 전체 재스캔. AI-DLC 설치물(`.claude/`, `aidlc/` 등)과 빌드·시험 산출물(`node_modules/`, `dist/`, `coverage/`, `playwright-report/`, `test-results/`)은 다루지 않는다.

## 1. 최상위 배치

```
aidlc-atlas/
├── package.json · package-lock.json      단일 npm 패키지 (ESM, Node >= 22)
├── tsconfig.json                          기준 설정 + tests/·설정 파일 타입 검사
├── tsconfig.server.json                   src/server + src/shared → dist/ (NodeNext)
├── tsconfig.web.json                      src/web + src/shared (noEmit, DOM)
├── vite.config.ts                         웹 빌드 (root src/web → dist/web, 청크 그룹 11개)
├── vitest.config.ts                       시험 프로젝트 5개, 커버리지, PATH_TARGETS 48곳
├── playwright.config.ts                   끝-끝 시험 (chromium, 127.0.0.1:4781)
├── eslint.config.js                       lint + 모듈 경계 규칙 (1,166줄)
├── .prettierrc · .prettierignore          형식
├── .github/workflows/ci.yml               GitHub Actions (Node 22·24 verify + npm audit)
├── README.md                              사용·운영 안내 (한국어)
├── scripts/                               build · dev · check-bundle · make-demo-audit
├── demo/                                  샘플 기록 (AI-DLC 형식, 지어낸 데이터)
├── src/
│   ├── server/                            Fastify 서버 (14개 폴더 + 파일 3개)
│   ├── shared/                            contracts/ (17) · time-rules/ (6)
│   └── web/                               SPA (api/ · app-shell/ · u1~u10)
└── tests/                                 단위 폴더별 시험 + e2e/
```

## 2. `src/server/` (서버, 약 25,000줄)

| 경로 | 분류 | 역할 |
|---|---|---|
| `main.ts` | 설정·조립 | 시작 순서(W6), 단위 생성, listen, 종료 신호 |
| `config.ts` | 설정 | `ATLAS_PORT`(1024~65535, 기본 4780), `ATLAS_DEMO_SELF`, `ATLAS_DEV`, `ATLAS_GIT_MAX_BYTES`, `BIND_HOST='127.0.0.1'` |
| `log.ts` | 유틸리티 | pino 로거(동기, TTY면 pretty), `REDACT_PATHS` |
| `http/` | 미들웨어 | `app.ts`: Host/Origin 허용 목록, CSP·보안 헤더, 404/오류 처리, 정적 파일, 라우트 등록. `errors.ts`: `HttpError`, C1 오류 본문 |
| `record-reader/` | 저장소(읽기 전용) | AI-DLC 기록 해석의 유일한 곳(19개 파일). 아래 3절 |
| `snapshot/` | 모델·서비스 | `buildSnapshot`(얼린 스냅샷 + 4단계 색인), `load.ts`(결과 → 프로젝트 키 → 역할 → 계층 → 스냅샷) |
| `reread/manager.ts` | 서비스 | 다시 읽기 상태 기계, 자동 일정, 스냅샷 교체 |
| `app-settings/` | 저장소(쓰기) | 앱 데이터 폴더(`data-dir.ts`), 섹션 파일 원자적 쓰기(`sections.ts`), 설정·출처(`index.ts`), 비밀 값 차단(`secret-guard.ts`) |
| `source-registry/` | 서비스 | 출처 등록 검증·id(`register.ts`), 프로젝트 키(`normalize.ts`), Git 호스팅 동기화(`git/sync.ts`, `git/http.ts`) |
| `u1-walking-skeleton/` | 컨트롤러 | 데모 출처 목록, `GET /health` |
| `u2-ingestion/routes.ts` | 컨트롤러 | 상태·다시 읽기·출처·설정 API |
| `u3-hierarchy-people/` | 서비스 + 컨트롤러 | 계층(조직 자동 판정·관리자 지정), 사람 해석·매핑표, 진행률, C11 `directory.ts`, 결과 캐시 `cache.ts` |
| `u4-decisions-time/` | 서비스 + 컨트롤러 | 타임라인(단계 실행·의사결정·산출물) `timeline/`, 색인 `index.ts`(DecisionIndex), 산출물 본문 `content.ts` |
| `u5-cost/` | 서비스 + 컨트롤러 | 비용 원장 `ledger/`(센트 계산, 기간·주·일), 문 `index.ts`(CostLedger) |
| `u6-governance/` | 서비스 + 컨트롤러 | 카탈로그 저장·검증 `catalog/`, AI-DLC 플러그인 채택 판정 `adoption/`, 적용 상태·버전·문서 규칙 `rules/`, 문 `index.ts`(1,242줄) |
| `u7-demo/` | 서비스 + 컨트롤러 | 시연 대상 선택(`featured.ts`), 보고 기준 기간 |
| `u8-reports-analytics/` | 서비스 + 컨트롤러 | 보고 계산 `calc/`, 히어로·추이·히트맵 `value-metrics/`, 플러그인 확산 `plugin-spread.ts` |
| `u9-traceability/` | 서비스 + 컨트롤러 | 추적 사슬 계산 `chain/`, 지연 읽기·LRU `index.ts`(TraceIndex), 상태 판정 `trace-state.ts` |
| `u10-value-insights/` | 서비스 + 컨트롤러 | 가치 지표 조립 `index.ts`, 순수 계산 5개(leverage·scale·lead·assurance·savings), 기준선 `baseline-store.ts` |

각 단위의 공통 모양: `register.ts`(조립, `main.ts`만 가져옴) → `index.ts`(다른 단위가 쓰는 문, 캐시 슬롯) → `routes.ts`(Fastify 플러그인, JSON 스키마, `metaOf`) → 순수 하위 폴더(`calc/`, `ledger/`, `rules/`, `chain/`, `timeline/`, 시계와 파일을 읽지 않음, ESLint).

## 3. `src/server/record-reader/` 자세히

| 파일 | 줄 | 하는 일 |
|---|---|---|
| `index.ts` | 381 | `readSources()` 진입점. 출처마다 `limitFs`(동시 2개) + `withTimeout`(10초) + 중지 신호. 워크스페이스/플러그인 폴더 분기, Git 이력 첨부, 결과·커서·통계 반환. 공개 내보내기 목록 |
| `types.ts` | 225 | `SourceKind`(6종), `SourceInput`, `SourceFailureReason`(6종), `ReadIssueReason`(11종), `IntentRecord`, `SpaceRecord`, `WorkspaceRecord`, `SourceReadResult`(3갈래), `ReaderState` |
| `safe-fs.ts` | 177 | 유일한 fs 접근. `nodeSafeFs`(open은 `'r'`만), `rootedFs`(`readInside`/`openInside`가 realpath로 루트 확인), `OutsideRootError`, isomorphic-git용 `gitReadOps` |
| `limit.ts` | 104 | `limitFs`(동시 작업 수 제한, `stop()` 뒤 새 작업 거부), `withTimeout`, `SourceStoppedError` |
| `context.ts` | 47 | `SourceContext`, `addIssue`, `readInsideRoot`, `isOutsideRoot`, `isStopped` |
| `cursor.ts` | 180 | `cachedFile`(크기·mtime 같으면 재사용), `readAuditFile`(접두 SHA-256로 이어 읽기) |
| `audit.ts` | 180 | 감사 기록 바이트 해석. `STAGED_EVENTS`(14), `UNIT_EVENTS`(2), `UNSTAGED_EVENTS`(4), BOM·CRLF 처리, 깨진 묶음 처리, 1,000개마다 이벤트 루프 양보 |
| `intents.ts` | 214 | `intents.json` 해석, 기록 폴더 해결(안전한 이름, 레거시 `<slug>-<hex>`), 중복 제거 |
| `state.ts` | 151 | `aidlc-state.md` 해석(State Version 8만), Phase/Stage Progress, `toUtcIso`(시간대 필수) |
| `intent-extras.ts` | 126 | 감사 파일 목록·읽기·정렬, 단계 산출물, `source-manifest.json`의 `writes` 수(256KB 제한) |
| `extras.ts` | 338 | 단계 산출물·리뷰 사본 목록, 메모리 규칙 줄, DocumentKB 색인, 하니스 스탬프·`settings.json`·`harness.json`, 이 컴퓨터의 `~/.claude/plugins/installed_plugins.json` |
| `workspace.ts` | 42 | 워크스페이스 판정, 하니스 폴더(`.claude`, `.kiro`, `.codex`, `.cursor`, `.aidlc`), 스페이스 목록 |
| `remote.ts` | 168 | `atlas-workspace.json` 표식 → 루트 `.git/config`의 origin → 없음. 사용자 정보 제거 |
| `repos-json.ts` | 201 | JSONC `repos.json`(1MB, 1,000개), 저장소별 `.git/config`(256KB) |
| `git-history.ts` | 303 | isomorphic-git 한 번의 이력 순회로 감사 파일 첫 커밋 작성자와 스탬프 변경 이력. 5초 예산, 쓰기 함수는 `ReadOnlyFsError` |
| `plugins.ts` | 611 | 플러그인 폴더 출처: 매니페스트 64KB, 앞머리 16KB, 폴더당 200개, 후보 1,000개, 제어 문자 제거, 문자열 공유 표 |
| `harness-plugins.ts` | 219 | `.claude/tools/data/`의 compose 스탬프(200개, 16KB), `harness.json` 선택, `stage-graph.json`(2MB) |
| `trace.ts` | 537 | U9 추적 지연 읽기: `traceability.json`(1MB), Build and Test 요약(2MB), 200개, 인텐트당 16MB, 10초. 목표 검증 표 해석 |
| `trace-limit.ts` | 105 | 추적 작업 제한기(출처당 4개, 작업별 AbortSignal) |

### 크기 제한 현황(읽기 견고성 관련)

| 대상 | 제한 | 읽기 방식 |
|---|---|---|
| `aidlc-state.md`, `intents.json` | 없음 | `readInside` 통째 |
| 감사 기록 `audit/*.md` | 없음(이어 읽기만 함) | 핸들로 `size - startAt` 바이트 |
| 메모리 규칙, `documentkb/index.json`, `settings.json`, `aidlc-stamp.json`, `harness.json`, `atlas-workspace.json` | 없음 | `readInside` 통째 |
| 루트 `.git/config`, `.git` 파일 | 없음(루트 확인도 없음) | `fs.readFile` |
| `repos.json` / 저장소별 `.git/config` | 1MB·1,000개 / 256KB | stat 후 거부 |
| `source-manifest.json` | 256KB | 핸들 |
| 플러그인 매니페스트 / 앞머리 / compose / stage-graph | 64KB / 16KB / 16KB / 2MB | `readLimitedJson`(`min(size, limit+1)`) |
| `traceability.json` / 요약 / 인텐트 합계 | 1MB / 2MB / 16MB, 파일 200개 | `readLimited`(`min(size, limit+1)`) |
| 산출물 본문(U4) | 1MB에서 UTF-8 경계로 자름 | `content.ts` |

## 4. `src/shared/`

- `contracts/` — 서버·화면 공통 타입과 상수. `index.ts`가 17개 파일을 다시 내보낸다: `common`(C1 봉투·오류·상태, `API_PREFIX`, `MAX_KEY_LENGTH=4096`, `UNREADABLE_REASONS`), `hierarchy`(C2), `sources`(C3), `people`(C4), `decisions`(C5), `cost`(C6), `governance`(C7), `reports`·`demo`(C8), `records`(C9), `trace`(C15~C17), `value-metrics`(C19), `charts`(C21~C23), `progress`(C29), `value-insights`(C40·C41), `status-group`.
- `time-rules/` — 경과·대기 시간 계산의 유일한 곳(C12). `index.ts`로만 가져오고(ESLint), 시계를 읽지 않는다. `calendar`, `format`, `segments`, `totals`, `lanes`.

## 5. `src/web/` (화면, CSS 포함 약 30,000줄)

| 경로 | 역할 |
|---|---|
| `index.html`, `main.tsx`, `favicon.svg` | 진입: Cloudscape 전역 CSS → `semantic-colors.css` → `App` |
| `api/client.ts` | `apiFetch`/`apiGet`/`apiSend`, 10초, `ApiClientError`(messageKey, requestId), `ApiAbortedError` |
| `app-shell/` | `App.tsx`(i18n·카탈로그·셸·now·문서 제목·공급자·경로 출구), `registry.ts`(C13 등록 수집·검증), `router.ts`(history 기반, `isAppPath`), `ShellLayout.tsx`(상단 표시줄 + Cloudscape `AppLayout` + 메뉴 + 알림 + 분할 패널), `shell-context.tsx`(상태 폴링·dataVersion·오류 알림·언어·테마·분할 패널), `messages.ts`, `title.ts`·`document-title.tsx`, `now.tsx`, `split-panel-owner.ts`, `top-bar.css` |
| `app-shell/visual/` | VisualKit(C25·C43): `colors.ts`(의미·var 이름), `theme-values.ts`(값, 시험 전용), `semantic-colors.css`, 부품(MetricCard, HeroMetricCard, StatusBadge, DecisionKindBadge, AdoptionBadge, PluginStageBadge, Avatar, Skeleton, Sparkline, TraceGauge, RelativeTime, DeltaChip, EmptyStateKit), 형식(`format`, `delta-format`, `value-format`), `visual-kit.css`, 문 `index.ts` |
| `app-shell/empty-states/` | U28 지연 빈 상태: `LazyEmptyState.tsx`(진입 쪽), `EmptyStates.tsx`·`empty-state-places.ts`(11곳)·`empty-state-messages.ts`(지연 청크) |
| `u1-walking-skeleton/` | 탐색기 `/explore`(트리·목록·분할 패널 상세) |
| `u2-ingestion/` | 설정 화면, 상단 표시줄 설정 메뉴, 알림, 외부 저장소(`store.ts`) |
| `u3-hierarchy-people/` | 대시보드, 인텐트 목록, 프로젝트·팀 상세, 사람, 조직 지정, 검색 상자, 슬롯 틀(`slots.tsx`) |
| `u4-decisions-time/` | 인텐트 상세(탭 5개), 의사결정 그래프 `graph/`, 피드 `feed/`, 간트 `timeline/`, 산출물 `outputs/`, 안전한 마크다운 `markdown/`, 의사결정 검색, 숫자 슬롯 |
| `u5-cost/` | 비용 화면, 차트 `charts/`(지연), 슬롯·일괄 로더 `slots/` |
| `u6-governance/` | 플러그인 화면 틀 + 탭 본문 `plugins-tabs/`(지연), 사내 문서, 슬롯 |
| `u7-demo/` | 시연 가이드(장면 8개, 공급자, 분할 패널, 강조) |
| `u8-reports-analytics/` | 보고 화면(탭 5개), 히어로 슬롯, 차트(지연), 히트맵, 내보내기 `export/`(지연), 플러그인 확산 `spread/`(지연) |
| `u9-traceability/` | 추적 탭, 요약 줄, 추적 목록 `/trace`(모두 지연) |
| `u10-value-insights/` | 가치 지표 자리(boundary.tsx)와 지연 부품 6개, 요청 훅 |

### 웹 데이터 불러오기 훅(같은 모양 여러 벌)

| 훅 | 위치 | 이전 값 유지 | 취소 | 실패 처리 |
|---|---|---|---|---|
| `useSlotLoad` (+ `sharedRequest` 200개) | `u4-decisions-time/slots/use-load.ts` | 안 함 | 활성 플래그 | 슬롯 안 표시 |
| `useGovernanceLoad` | `u6-governance/slots/use-load.ts` | 안 함 | 활성 플래그 | 슬롯 안 표시 |
| `useCostLoad` | `u5-cost/slots/CostSlots.tsx` | 안 함 | 활성 플래그 | 슬롯 안 표시 |
| `useRequest` | `u3-hierarchy-people/use-request.ts` | `stale` | 활성 플래그 | 404는 `notFound`, 나머지는 셸 알림 |
| `useLoad` | `u9-traceability/api.ts` | 함 | 활성 플래그 | 탭 안 오류 + 다시 시도 |
| `useReportRequest` | `u8-reports-analytics/use-report-request.ts` | 안 함 | AbortController | 400은 `invalid`, 나머지는 셸 알림 |
| `useChartRequest` (쌍둥이) | `u5-cost/charts/use-chart-request.ts` = `u8-reports-analytics/chart-request.ts` | 안 함 | AbortController | 자리 안 표시 + console.error |

모두 `key#dataVersion(#tick)`을 요청 키로 쓴다. 쌍둥이 파일은 이 한 쌍 말고 `u5-cost/LazyCostCharts.tsx` ↔ `u8-reports-analytics/ReportChartsSlot.tsx`가 더 있다.

## 6. `scripts/`

| 파일 | 역할 |
|---|---|
| `build.mjs` | 입력(`src`, package*, tsconfig*, `vite.config.ts`) 해시가 스탬프와 같고 산출물이 있으면 건너뜀. 아니면 `vite build` → `dist/server`·`dist/shared` 지우기 → `tsc -p tsconfig.server.json` |
| `dev.mjs` | `node --watch src/server/main.ts`(`ATLAS_DEV=1`, `UV_THREADPOOL_SIZE=16`) + Vite 개발 서버 |
| `check-bundle.mjs` (+ `.d.mts`) | Vite manifest 검사: markdown·report-export 청크 150KB, 진입 gzip 709,610B, 지연 청크 8개 경로 한도, 진입 금지 문자열 |
| `make-demo-audit.mjs` (+ `.d.mts`) | 고정 시드로 `demo/workspaces/**/audit/<cloneId>.md`를 만들고 `--check`로 차이 검사 |

## 7. `tests/`

- 단위 폴더 `tests/u<n>-<이름>/` 아래 `server/`(node), `web/`(`.test.tsx`는 jsdom, 순수 `.test.ts`는 server 프로젝트), `fixtures/`, `helpers/`. `server/memory/`, `server/perf/`, `server/git/`은 별도 프로젝트.
- 끝-끝: `tests/e2e/<단위>/*.spec.ts` 26개와 공용 헬퍼 `tests/e2e/helpers/`(`axe.ts`, `csp.ts`, `navigation.ts`, `problems.ts`, `settings.ts`).
- Vitest 시험 파일 358개.

## 8. `demo/`

앱이 읽는 샘플 기록이다(실제 AI-DLC 디스크 형식, 지어낸 사람·이메일은 `example.com`). `workspaces/`(billing, insights, orders, sandbox, studio: 각자 `aidlc/spaces/...`와 일부는 `atlas-workspace.json`·`.claude/tools/data/`), `plugins/`(broken-plugin, design-handoff, prd-doc, review-kit), `demo-guide.json`(대표 프로젝트·인텐트, 보고 기준 기간), `people-mapping.json`(샘플 매핑표), `plugin-catalog.json`(샘플 카탈로그). 감사 파일은 `make-demo-audit.mjs`가 만든다. Prettier와 ESLint는 이 폴더를 건드리지 않는다.

## 9. 깊이 확인한 순수 판정 파일

이전 저장소가 깊이 확인했던 파일로, 이번 실행에서도 본문까지 다시 읽었다. 모두 파일·시계를 읽지 않고 어떤 입력에도 던지지 않는 순수 함수이며, 각각 `PATH_TARGETS`의 경로별 95% 목표를 갖는다(괄호 안은 소유 단위).

| 파일 | 하는 일 |
|---|---|
| `src/server/u6-governance/adoption/judge.ts` (u16) | AI-DLC 플러그인 채택 칸 판정(FR5.3 표 6줄, 처음 맞는 줄이 이김), 버전 표시 same/diff/unknown, 종류(stages/overlays/both/other), 그래프 불일치·클론 차이 표시 |
| `src/server/u4-decisions-time/timeline/plugin-attribution.ts` (u17) | 단계 실행·체크리스트 줄 ↔ stage-graph 노드를 slug로 잇기(첫 노드가 이김), C35 `pluginStages` |
| `src/web/u4-decisions-time/timeline/gantt-groups.ts` (u17) | 간트 행을 다섯 단계 + `other`로 묶고, 묶음별 단계 수와 경과 시간을 셈 |
| `src/server/u9-traceability/trace-state.ts` (u20) | 추적 상태 `none`/`not-yet`/`before-tracing`/`traced`, 코드 생성 추적 경로 판별, 읽기 문제로 가려졌는지 판단 |
| `src/server/u8-reports-analytics/plugin-spread.ts` (u21) | C34 채택 요약 → C39 조직 × 플러그인 확산 행(정수만, 나눗셈은 화면에서) |
| `src/web/u1-walking-skeleton/explorer-panel-state.ts` (u19) | 탐색기 분할 패널 외부 저장소, 선택 검증, 복원 시 열지 판단 |
| `src/web/app-shell/split-panel-owner.ts` (u19) | 분할 패널 주인 선택·넘기기·닫기 규칙 |

여기에 슬롯 틀 `src/web/u3-hierarchy-people/slots.tsx`(슬롯 id 29개의 주인 표 `SLOT_OWNERS`, `NumberSlot`·`ListSlot`·`useSlotColumns`)와 기록 모양 계약 `src/shared/contracts/records.ts`(C9·C30)도 깊이 확인했다.

### 슬롯 id 표 (`SLOT_OWNERS`)

| 채우는 단위 | 슬롯 id |
|---|---|
| u4-decisions-time (11) | `dashboard.card.elapsed`, `dashboard.card.decisions`, `dashboard.recentDecisions`, `project.summary.elapsed`, `space.intentList.elapsed`, `space.intentList.participants`, `intent.detail.timeline`, `intent.detail.graph`, `intent.detail.outputs`, `intent.detail.feed`, `search.footer.decisionSearch` |
| u5-cost (5) | `dashboard.card.cost`, `project.summary.cost`, `space.intentList.cost`, `intentList.cost`, `intent.detail.cost` |
| u6-governance (4) | `project.summary.pluginsEnabled`, `project.summary.versions`, `intent.detail.documents`, `intent.detail.version` |
| u7-demo (2) | `project.header.badges`, `dashboard.onboarding.demo` |
| u8-reports-analytics (1) | `dashboard.hero` |
| u9-traceability (2) | `intent.detail.trace`, `intent.detail.traceSummary` |
| u10-value-insights (4) | `dashboard.lead`(블록, 채우는 단위 하나만), `dashboard.right-column`(카드 목록), `intent-summary.extra-line`, `dashboard.detailed.scale-row` |

## 10. 코드 패턴

- **문(door) + 슬롯 캐시**: 단위마다 `{ snapshotId(, version) } → 결과` 슬롯 하나(U9·U10은 LRU 추가). 새 키가 오면 슬롯을 통째로 바꾼다.
- **같은 스냅샷 확인 루프**: `for attempt < 5 { id = store.get().snapshotId; await 문; if 같음 → 동기 계산 }` → 409.
- **결과값으로 실패 표현**: 기록 읽기는 `ReadIssue`, 출처는 `failed` 결과, 계산은 `ShapeProblem`·`Result` 같은 값. 던지는 것은 중지(`SourceStoppedError`, `AbortError`)뿐.
- **로그에 값 대신 개수·코드**: 단위 로그 줄은 개수·시간·이유 코드만 남긴다.
- **지연 경계**: 웹은 `lazy`/`import()` + 자리별 오류 경계 + 진입 쪽 대체 화면.
- **이름**: 파일 kebab-case, 컴포넌트 PascalCase `.tsx`, 식별자·주석은 영어, 메시지 키는 `u<n>.` 접두사(등록 수집 때 검사).
