# 코드 구조 — AIDLC Atlas

> 기준: 커밋 `431132612904fb096babcba007cd110281d1d578`, 2026-11-09 차분 갱신(U15~U21). `src/` 아래 TypeScript 파일 343개, 약 52,300줄. 시험 파일 306개(`tests/`), e2e 명세 21개.

## 최상위 배치

| 경로 | 내용 | 분류 |
|---|---|---|
| `src/server/` | Fastify 서버(시작, HTTP 경계, 기록 읽기, 스냅샷, 다시 읽기, 앱 설정, 출처, 단위 U1~U9) | 서버 |
| `src/web/` | React + Cloudscape 화면(앱 틀, api 클라이언트, 단위 U1~U9 화면) | 화면 |
| `src/shared/contracts/` | 서버와 화면이 함께 쓰는 API 모양과 상수(16파일) | 모델 |
| `src/shared/time-rules/` | C12 경과·대기·참여 구간·주 나누기(6파일, 순수 함수) | 서비스(순수) |
| `demo/` | 샘플 워크스페이스 5개(U15가 `studio` 추가), 샘플 플러그인 폴더 `demo/plugins/`(prd-doc·design-handoff·review-kit·broken-plugin), 샘플 매핑표·카탈로그·시연 가이드 | 정적 데이터 |
| `scripts/` | 빌드, 개발 서버, 묶음 크기 검사, 샘플 감사 기록 생성 | 설정/도구 |
| `tests/` | 단위별 Vitest(`server/`, `web/`, `fixtures/`), `tests/e2e/<unit>/` Playwright | 시험 |
| `.github/workflows/ci.yml` | GitHub Actions | 설정 |
| 루트 설정 | `package.json`, `tsconfig*.json`, `vite.config.ts`, `vitest.config.ts`, `playwright.config.ts`, `eslint.config.js`, `.prettierrc`, `.prettierignore` | 설정 |

## 서버 (`src/server/`)

| 폴더·파일 | 역할 | 분류 |
|---|---|---|
| `main.ts` | 시작 순서, 단위 U3~U9 조립, 라우트 목록, 종료 | 설정/조립 |
| `config.ts` | 환경 변수(포트 1024~65535, `ATLAS_DEMO_SELF`, `ATLAS_DEV`, `ATLAS_GIT_MAX_BYTES`), `BIND_HOST` 상수 | 설정 |
| `log.ts` | pino 로거(같은 스레드, 머리·사람 필드 가림) | 유틸 |
| `http/app.ts`, `http/errors.ts` | Host/Origin 검사, 보안 머리(CSP), C1 오류 모양, SPA 대체, 정적 파일 캐시 | 미들웨어 |
| `record-reader/` (19파일) | 기록 해석 유일한 곳. `index.ts`(진입·`readSources`), `types.ts`, `context.ts`(출처별 읽기 문맥), `workspace.ts`(워크스페이스·하니스·스페이스 찾기), `intents.ts`, `state.ts`, `audit.ts`, `intent-extras.ts`, `extras.ts`(단계 파일 목록, 규칙, 문서 색인, 하니스 필드, 설치 목록), `plugins.ts`(U15: 플러그인 폴더 출처 `readPluginSource` — 매니페스트·stages/contributions frontmatter, 한도·심링크 검사), `harness-plugins.ts`(U15: `.claude`의 합성 도장·`harness.json` plugins 선택·stage-graph 플러그인 노드), `cursor.ts`, `safe-fs.ts`, `limit.ts`, `git-history.ts`, `remote.ts`, `repos-json.ts`, `trace.ts`·`trace-limit.ts`(U9) | 저장소(DAO, 읽기 전용) |
| `snapshot/index.ts`, `snapshot/load.ts` | 불변 스냅샷, 4단계 인텐트 색인, 읽기 결과 → 스냅샷 | 모델/서비스 |
| `reread/manager.ts` | 다시 읽기 상태 기계, 스냅샷 교체 | 서비스 |
| `app-settings/` | 앱 데이터 폴더(권한, 위치 검사), 구역 파일 원자 쓰기, 비밀 값 차단, 구역 소유자 표(`SECTION_OWNERS`) | 저장소(쓰기) |
| `source-registry/` | `normalize.ts`(원격 → 프로젝트 키), `register.ts`(출처 검사·id·역할·활성 출처), `git/sync.ts`·`git/http.ts`(Git 호스팅 복제) | 서비스 |
| `u1-walking-skeleton/` | `/health`, 샘플 출처 목록(`demo-sources.ts`, `APP_ROOT`) | 컨트롤러 |
| `u2-ingestion/routes.ts` | `/status`, `/reload`, `/sources`, `/settings` | 컨트롤러 |
| `u3-hierarchy-people/` | `register.ts`, `routes.ts`, `cache.ts`, `directory.ts`(C11 문), `directory/`(base, build, query, assignments, progress, text), `people/`(mapping-store, resolve), `settings-port.ts` | 컨트롤러 + 서비스 |
| `u4-decisions-time/` | `register.ts`, `routes.ts`, `index.ts`(DecisionIndex 문), `content.ts`(산출물 내용 읽기), `timeline/`(build, runs, events, placement, merge, dispositions, options, types, U17 `plugin-attribution.ts` — slug로만 잇는 전역 순수 함수, C35) | 컨트롤러 + 서비스 |
| `u5-cost/` | `register.ts`, `routes.ts`, `index.ts`(문), `ledger/`(fields, money, stage-costs, period, scope, summary, daily, weekly) | 컨트롤러 + 서비스 |
| `u6-governance/` | `register.ts`, `routes.ts`(U16 `GET /aidlc-plugins` 포함), `index.ts`(Governance 문, 판정 슬롯 + U16 AI-DLC 지연 판정 필드, 1,242줄), `catalog/`(store, validate, demo), `rules/`(status, match, representative, versions, documents, text), `adoption/judge.ts`(U16: AI-DLC 채택 순수 판정 — 6행 첫-일치 표, rules/** 커버리지 glob 밖) | 컨트롤러 + 서비스 + 저장소 |
| `u7-demo/` | `register.ts`, `routes.ts`, `index.ts`(문), `featured.ts`(시연 대표 대상, `demo-guide.json` 읽기) | 컨트롤러 + 서비스 |
| `u8-reports-analytics/` | `register.ts`, `routes.ts`, `index.ts`(ReportsAnalytics), `calc/`(inputs, period, summary, bottleneck, quality, org-comparison, rule-spread), `value-metrics/`(index, metrics, weeks, trend, activity), `plugin-spread.ts`(U21: C34 요약 → 조직별 플러그인 확산 행, calc/** 밖, 서버는 나누기 없이 정수 3개) | 컨트롤러 + 서비스 |
| `u9-traceability/` | `register.ts`, `routes.ts`, `index.ts`(TraceIndex, LRU, 목록 요약), `chain/`(index, links, merge, gauges, nfr, node-path, stage-state), `trace-state.ts`(U20: `none`/`not-yet`/`traced` 순수 판정 + code-generation traceability 경로 술어, chain/ 밖) | 컨트롤러 + 서비스 |

## 화면 (`src/web/`)

| 폴더·파일 | 역할 | 분류 |
|---|---|---|
| `index.html`, `main.tsx`, `favicon.svg` | 진입, 전역 스타일·의미 색 CSS, 등록 수집 | 설정 |
| `api/client.ts` | `apiGet`/`apiSend`, 봉투 풀기, 10초, `ApiClientError` | 유틸 |
| `app-shell/` | `App.tsx`(provider 묶음, 라우트 출구, U19 `PanelLiveRegion`), `registry.ts`(C13 형식·수집, U19 C36 분할 패널 여러 등록), `split-panel-owner.ts`(U19: owner 판정·인계 순수 함수), `router.ts`(history, `navigate`, `replaceLocation`, `routeParam`), `title.ts`·`document-title.tsx`(문서 제목), `messages.ts`(문구 카탈로그), `shell-context.tsx`(상태 폴링, 언어·테마, 오류, 분할 패널 상태 + activeOwner), `ShellLayout.tsx`(상단 표시줄 + AppLayout, U21 폭 1600px 미만 사이드바 초기 접힘 — matchMedia 1회), `now.tsx`(분 단위 공유 시계), `top-bar.css` | 컨트롤러/레이아웃 |
| `app-shell/visual/` | VisualKit(C25): `colors.ts`+`semantic-colors.css`(의미 색 28개 — U17 `plugin.stage` 추가), `MetricCard`(U18: 한 규격, `unit` prop + 컨테이너 쿼리 글자 단계 28/24/20px), `HeroMetricCard`, `Sparkline`, `TraceGauge`, `StatusBadge`, `DecisionKindBadge`, `AdoptionBadge`(U16), `PluginStageBadge`(U17: ⬢ + 배지), `Avatar`, `Skeleton`, `RelativeTime`, `format.ts`, `messages.ts`, `visual-kit.css`, `index.ts`(문) | 정적/부품 |
| `u1-walking-skeleton/` | 탐색 마스터-디테일(U19): `ExplorerPage`(지연 라우트, 본문 좌측 트리 페인), `ExplorerTree`, `IntentList`, `IntentDetailHeader`, `StatusLabel`, `ExplorerPanelBoundary`(Suspense+오류 경계) → 지연 `ExplorerDetailPanel`(`explorer-panel` 청크), `explorer-panel-state.ts`(공유 저장·선택 검증), `panel-request.ts`(패널 전용 질의 훅 — 오류를 패널 안에만), `scope.ts`(주소 질의 ↔ 범위), `use-explorer-data.ts`, `api.ts`, `format.ts`, `messages.ts`, `register.ts`, `u1.css` | 화면 |
| `u2-ingestion/` | `SettingsPage`(U15: 출처 종류에 플러그인 폴더, 읽기 전용 샘플 폴더 행), `TopBar`(설정 메뉴; U21: 마지막 읽기 시각을 다시 읽기 항목의 secondaryText로), `notices.tsx`, `store.ts`(외부 저장소 훅), `api.ts`, `u2.css` | 화면 |
| `u3-hierarchy-people/` | `Dashboard`(U18 재배치: 히어로 → 요약 줄 → 접힌 자세한 숫자), `SummaryLine.tsx`+`DetailedNumbers.tsx`(U18), `OnboardingCard`+`onboarding.ts`, `ProjectDetailPage`, `SpaceDetailPage`, `IntentListPage`+`IntentTable`+`list-model.ts`, `PeoplePage`, `OrgAssignmentsPage`, `OrgChangeModal`, `SearchBox`, `ProgressCell`, `Evidence`, `slots.tsx`(숫자 자리), `use-request.ts`, `paths.ts`, `mapping-edit.ts` | 화면 |
| `u4-decisions-time/` | `IntentDetailPage`, `DetailTabs`+`detail-query.ts`, `SummaryTab`, `detail-context.tsx`, `timeline/`(GanttTimeline — U17 페이즈 묶음 접기/펼치기·플러그인 행, gantt-rows, `gantt-groups.ts`(U17 순수), StageTimeline, rows), `graph/`(DecisionGraph, layout, cluster, viewport, GraphMinimap, GraphParts, GraphToolbar, point-times), `feed/DecisionFeed`, `outputs/`(StageOutputs, OutputPanel), `markdown/`(SafeMarkdown, safe-url; 지연), `DecisionSearchPage`, `slots/`(NumberSlots, use-load), `DecisionKind`, `format.ts`, `paths.ts`, `u4.css` | 화면 |
| `u5-cost/` | `CostPage`, `CostTable`, `Ranking`, `ShareBars`, `share-colors.ts`, `PeriodPicker`, `ScopePicker`, `EstimateAmount`, `IntentCostSlot`, `slots/`(CostSlots, intent-cost-loader), `LazyCostCharts` + `charts/`(CostCharts, CostShareDonut, DailyCostLine, donut-slices; 지연) | 화면 |
| `u6-governance/` | `PluginsPage`(탭 4개, U16) + `PluginsTabsBoundary`(탭 본문 지연 — `governance-plugins` 청크), `plugins-tabs/`(AidlcCatalogTab, AidlcStatusTab, AdoptionCell, InternalTab, InternalCatalogSection, InternalStatusTable, CatalogForm, DeleteConfirm, VersionsTab, index), `StatusCell`, `DocumentsPage`, `slots/`(GovernanceSlots, use-load), `api.ts`, `paths.ts`, `format.ts` | 화면 |
| `u7-demo/` | `guide-state.tsx`(provider; U19: `running`을 패널 열림과 분리), `GuidePanel`(분할 패널 내용, `open('u7-demo')`), `scenes.ts`(장면 8개), `highlight.ts`, `TopBarControls`, `SampleNotice`, `slots/`(DemoStartButton, SelfRepoBadge), `u7.css`. U19가 `role.ts`·`RoleSelect`를 삭제 | 화면 |
| `u8-reports-analytics/` | `ReportsPage`(탭 5개), `SummaryTab`, `BottleneckTab`, `QualityTab`, `OrgComparisonTab`, `RuleSpreadTab`, `SpreadTabBoundary`(U21: 플러그인 확산 탭 지연 — `plugin-spread` 청크) + `spread/index.tsx`, `PeriodPicker`, `HeroSlot`+`hero-format.ts`, `ReportChartsSlot`+`ReportCharts`+`TrendLine`+`trend-format.ts`, `heatmap/`(ActivityHeatmap, heat-model), `export/`(csv, markdown, escape, filename, pages, download, render) | 화면 |
| `u9-traceability/` | `register.ts`(지연 감싸기), `TraceTab`(U20: not-yet 배지 줄), `TraceTree`+`tree-model.ts`, `TraceSummaryLine`, `TraceListPage`(U20: 줄 펼침 — 게이지 3개 + 전체 링크), `status-meaning.ts`, `api.ts` | 화면 |

## 코드 패턴

- **단위 등록 패턴(화면)**: 단위 폴더마다 `register.ts` 기본 내보내기 하나(`UnitRegistration`). 문구 키는 단위 짧은 id 접두(`u3.` 등)로 시작해야 하고 겹치면 시작 때 예외(`collectRegistrations`).
- **숫자 자리 패턴**: U3 화면이 `NumberSlot id=…`/`useSlotColumns`로 자리를 두고 다른 단위가 `slots`로 채운다. 채우지 않은 자리는 그리지 않는다. 자리 id와 소유 단위 표는 `slots.tsx` `SLOT_OWNERS`(25개).
- **문(door) 패턴(서버)**: 다른 단위가 쓸 것은 `index.ts`(U4~U7) 또는 `directory.ts`(U3)에만 두고, 라우트는 `register.ts`의 `createU<n>()`이 `RoutePlugin`으로 돌려준다. `main.ts`만 `register.ts`를 가져온다.
- **캐시 슬롯 + 재시도**: `snapshotId`(+ 매핑·카탈로그 버전) 키 슬롯 하나, 같은 키의 동시 첫 요청은 Promise 하나를 나눔, 5번 실패하면 409.
- **순수 계산 폴더·파일**: `ledger/`, `rules/`, `adoption/`(U16), `calc/`, `value-metrics/{weeks,metrics,trend,activity}.ts`, `plugin-spread.ts`(U21), `chain/`, `trace-state.ts`(U20), `timeline/plugin-attribution.ts`(U17), 화면의 `gantt-groups.ts`·`split-panel-owner.ts`, `shared/time-rules/`는 시계·파일을 쓰지 않는다(ESLint). 시계는 각 단위 `index.ts`가 한 번 읽어 넘긴다.
- **주소가 상태의 원천**: 탐색 범위, 목록 필터, 상세 탭(`?tab=`), 선택 단계(`?stage=&unit=`), 열린 사건·산출물, 플러그인 탭·필터, 보고 탭·기간이 모두 주소 질의에 있다. 탭 이동은 `replaceLocation`.
- **화면 텍스트 안전**: 기록 값은 React 텍스트 자식이나 속성 값으로만 그린다. 색은 `var(--atlas-*)`만.
- **지연 묶음**: `React.lazy` + `import()`(U9 화면, U5 차트, U8 차트, U8 내보내기, U4 마크다운, U19 탐색 화면·디테일 패널(`explorer-panel`), U16 플러그인 탭 본문(`governance-plugins`), U21 플러그인 확산 탭(`plugin-spread`)). 청크는 `vite.config.ts` `codeSplitting.groups`와 `scripts/check-bundle.mjs`에 함께 등록한다.

## 파일 분류 요약

| 분류 | 대표 위치 |
|---|---|
| Model/Entity | `src/shared/contracts/*.ts`, `record-reader/types.ts`, `snapshot/index.ts`, `u4-decisions-time/timeline/types.ts` |
| Controller/Handler | `src/server/u*/routes.ts`, `src/web/u*/*Page.tsx` |
| Service/UseCase | `u3/directory/`, `u4/timeline/`, `u5/ledger/`, `u6/rules/`, `u6/adoption/`, `u8/calc/`, `u8/value-metrics/`, `u8/plugin-spread.ts`, `u9/chain/`, `u9/trace-state.ts`, `reread/manager.ts`, `source-registry/` |
| Repository/DAO | `record-reader/`(읽기), `app-settings/sections.ts`(쓰기), `u6/catalog/store.ts`, `u3/people/mapping-store.ts`, `u3/directory/assignments.ts` |
| Utility/Helper | `log.ts`, `api/client.ts`, `*/format.ts`, `app-shell/router.ts`, `u6/rules/text.ts`, `u3/directory/text.ts` |
| Configuration | 루트 설정 파일, `config.ts`, `main.ts`, `*/register.ts` |
| Middleware | `http/app.ts`(onRequest·onSend·onResponse 훅, 오류·404 처리) |
| Test | `tests/**` |
| Migration | 없음(데이터베이스 없음) |
| Static/Asset | `src/web/index.html`, `favicon.svg`, `*.css`, `demo/**` |
