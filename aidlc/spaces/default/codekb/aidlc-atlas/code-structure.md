# 코드 구조 — AIDLC Atlas

> 기준: 커밋 `b4cb37940b37b5c6bff4e3844ded7fcf42c8e57e`. 추적되는 파일은 514개(AI-DLC 설치·기록 제외), 소스 약 34,700줄, 시험 약 29,000줄.

## 최상위 배치

```text
aidlc-atlas/
├─ src/
│  ├─ server/        Fastify 서버 (Node, NodeNext ESM, tsc → dist/server)
│  ├─ web/           React + Cloudscape 화면 (Vite root, → dist/web)
│  └─ shared/        서버와 화면이 함께 쓰는 계약(contracts)과 시간 규칙(time-rules)
├─ tests/            Vitest 단위·통합 시험 (단위별 폴더) + tests/e2e Playwright
├─ demo/             고정 샘플 기록 (지어낸 이름, example.com, github.com/demo-*)
├─ scripts/          build, dev, check-bundle, make-demo-audit
├─ .github/workflows/ci.yml
├─ package.json, tsconfig*.json, vite.config.ts, vitest.config.ts, playwright.config.ts
├─ eslint.config.js, .prettierrc, .prettierignore, .gitignore
└─ README.md         (한국어 사용 안내)
```

## src/server

| 폴더 / 파일 | 분류 | 내용 |
|---|---|---|
| `main.ts` | Configuration / 조립 | 시작 순서(W6), 단위 U3~U8 조립, 시간대 결정, 종료 신호 |
| `config.ts` | Configuration | `BIND_HOST` 상수, `ATLAS_PORT`·`ATLAS_DEMO_SELF`·`ATLAS_DEV`·`ATLAS_GIT_MAX_BYTES` |
| `log.ts` | Utility | pino 로거(대화형이면 pino-pretty) |
| `http/app.ts`, `http/errors.ts` | Middleware | Host/Origin 검사, 보안 머리(CSP), C1 오류 모양, SPA 대체, 정적 파일, 요청 로그(라우트 틀만) |
| `record-reader/` (15) | Repository/DAO | C14 기록 해석의 유일한 곳. `index.ts`(진입, 출처별 한도), `types.ts`, `context.ts`, `safe-fs.ts`(읽기 전용 fs, 루트 밖 거부), `limit.ts`(동시 2개, 10초), `cursor.ts`(바뀐 파일만), `workspace.ts`, `intents.ts`, `state.ts`, `audit.ts`, `intent-extras.ts`, `extras.ts`, `git-history.ts`, `remote.ts`, `repos-json.ts` |
| `snapshot/` | Model + Service | `index.ts`(불변 스냅샷, 4단계 색인), `load.ts`(읽기 결과 → 스냅샷) |
| `reread/manager.ts` | Service | 다시 읽기 상태 기계, 유일한 스냅샷 교체 지점 |
| `app-settings/` | Repository | 앱 데이터 폴더(`data-dir.ts`), 구역 파일 원자 쓰기(`sections.ts`), 토큰 값 차단(`secret-guard.ts`) |
| `source-registry/` | Service | 프로젝트 키 정규화(`normalize.ts`), 출처 등록·역할(`register.ts`), Git 호스팅 동기화(`git/sync.ts`, `git/http.ts`) |
| `u1-walking-skeleton/` | Controller | `/health`, 샘플 출처 목록 |
| `u2-ingestion/routes.ts` | Controller | `/status`, `/reload`, `/sources`, `/settings` |
| `u3-hierarchy-people/` (12) | Service + Controller | 계층(`directory/base.ts`, `build.ts`, `query.ts`, `assignments.ts`, `text.ts`), 사람(`people/resolve.ts`, `mapping-store.ts`), 캐시(`cache.ts`), C11 문(`directory.ts`), 라우트 |
| `u4-decisions-time/` (12) | Service + Controller | 타임라인(`timeline/build.ts`, `runs.ts`, `events.ts`, `placement.ts`, `merge.ts`, `options.ts`, `dispositions.ts`, `types.ts`), 색인(`index.ts`), 산출물 내용(`content.ts`), 라우트 |
| `u5-cost/` (8) | Service + Controller | 장부(`ledger/fields.ts`, `money.ts`, `period.ts`, `stage-costs.ts`, `summary.ts`), 문(`index.ts`), 라우트 |
| `u6-governance/` (12) | Service + Controller | 카탈로그(`catalog/store.ts`, `validate.ts`, `demo.ts`), 판정 규칙(`rules/status.ts`, `match.ts`, `representative.ts`, `versions.ts`, `documents.ts`, `text.ts`), 문(`index.ts`), 라우트 |
| `u7-demo/` (4) | Service + Controller | 대표 대상(`featured.ts`), 문(`index.ts`), 라우트 |
| `u8-reports-analytics/` (10) | Service + Controller | 계산(`calc/summary.ts`, `period.ts`, `bottleneck.ts`, `quality.ts`, `org-comparison.ts`, `rule-spread.ts`, `inputs.ts`), 문(`index.ts`), 라우트 |

각 단위 서버 폴더의 공통 모양: `register.ts`(createU<n>: 의존을 받아 `{ routes: RoutePlugin, … }` 반환, `main.ts`만 가져옴) + `routes.ts`(JSON 스키마로 질의 값 제한, 오류는 `details.fields`만) + `index.ts`(다른 단위가 쓰는 유일한 문, snapshotId 키 캐시 슬롯) + 순수 계산 폴더(`ledger/`, `rules/`, `calc/`, `timeline/`: 시계·파일 없음, ESLint로 강제).

## src/web

| 폴더 / 파일 | 분류 | 내용 |
|---|---|---|
| `index.html`, `main.tsx` | Static / 진입 | `<html lang="ko">`, 제목 "AIDLC Atlas" 고정, 파비콘 없음; 전역 Cloudscape 스타일, 등록 불러오기 |
| `app-shell/` | 틀 | `App.tsx`(I18nProvider, 문구 카탈로그, 단위 provider, 라우트 출구), `router.ts`(history 기반, `navigate`, `matchesRoute`, `routeParam`, `followHandler`), `registry.ts`(C13 `UnitRegistration`, `import.meta.glob('../u*/register.ts')`, 메시지 키 접두 검사), `messages.ts`(`u1.shell.*`, `useT`, `{name}` 치환), `shell-context.tsx`(상태 폴링, dataVersion, 오류 알림, 언어·테마, 분할 패널), `ShellLayout.tsx`(상단 표시줄 + AppLayout + SideNavigation + Breadcrumb + Flashbar), `top-bar.css` |
| `api/client.ts` | Utility | `apiGet`, `apiFetch`, `apiSend`, `ApiClientError`(messageKey, requestId), 10초 한도, 재시도 없음 |
| `u1-walking-skeleton/` (11) | 화면 | 탐색 화면(`ExplorerPage`, `ExplorerTree`, `IntentList`, `IntentDetailHeader`), `format.ts`(ko-KR 고정 날짜), `scope.ts`(`/explore?orgKey…`), `StatusLabel` |
| `u2-ingestion/` (8) | 화면 | 설정 화면, 상단 표시줄 컨트롤(모드·언어·테마·마지막 읽기·다시 읽기, 네이티브 버튼), 알림, 외부 store |
| `u3-hierarchy-people/` (18) | 화면 | 대시보드, 프로젝트·팀 상세, 인텐트 목록(필터), 사람, 조직 지정, 상단 검색(Autosuggest), `slots.tsx`(C13 숫자 자리 20개), `use-request.ts`, `IntentTable.tsx`(열 + 자리 열) |
| `u4-decisions-time/` (21) | 화면 | 인텐트 상세(`IntentDetailPage`, `detail-context`), 단계 타임라인(`timeline/`), 의사결정 그래프(`graph/` 직접 SVG), 피드(`feed/`), 산출물(`outputs/`), 마크다운 보기(`markdown/`, 지연 묶음), 의사결정 찾기, 숫자 자리(`slots/`) |
| `u5-cost/` (14) | 화면 | 비용 화면(기간·범위·합계 표·순위·비중 막대), 숫자 자리 4개, 일괄 로더 |
| `u6-governance/` (15) | 화면 | 플러그인(카탈로그·적용 현황·버전 탭), 사내 문서, 숫자 자리 4개 |
| `u7-demo/` (13) | 화면 | 시연 가이드(분할 패널, provider, 장면 8개, 강조), 역할 선택, 샘플 안내 |
| `u8-reports-analytics/` (21) | 화면 | 보고(5개 탭), 기간 선택, 내보내기(`export/` csv·markdown·escape·pages·filename·download·render) |

각 웹 단위 폴더의 공통 모양: `register.ts`(기본 내보내기 `UnitRegistration`), `messages.ts`(`ko`·`en` 같은 키, `u<n>.` 접두), `api.ts`(그 단위의 요청), `paths.ts`(주소 만들기), 화면 컴포넌트, 선택적으로 `slots/`, `<unit>.css`.

## src/shared

| 폴더 | 내용 |
|---|---|
| `contracts/` (12) | `common.ts`(C1 봉투·오류·상태, `API_PREFIX`, `PAGE_SIZE`), `records.ts`(C9 기록 모양: AuditEntry, StageOutputFile, StageChecklistItem, CodeChangeCount, RuleLine, CatalogDocument, HarnessRecord), `hierarchy.ts`(C2), `decisions.ts`(C5), `cost.ts`(C6), `governance.ts`(C7), `reports.ts`·`demo.ts`(C8), `people.ts`(C4), `sources.ts`(C3), `status-group.ts`. 각 응답 모양마다 `*_REQUIRED_FIELDS`가 있어 통합 시험이 확인한다 |
| `time-rules/` (5) | C12. `index.ts`만 진입. `format.ts`(시간 글자), `segments.ts`(참여·대기 구간, 대기 병합), `totals.ts`(실행·단계·인텐트·기간 합), `lanes.ts`(레인 요약). 시계 없음 |

## 코드 패턴

- **BR/NFR 추적 주석**: 거의 모든 파일 머리에 업무 규칙(BR), 비기능 요구(NFR), 수용 기준(AC), 계약(C<n>) 번호와 이유가 영어로 적혀 있다.
- **순수 계산 + 문 분리**: 계산 폴더는 `now`·시간대를 인자로 받고, 문(`index.ts`)만 시계를 읽는다.
- **실패를 값으로**: record-reader는 출처 하나가 실패해도 던지지 않고 `ok`/`failed` 결과와 `ReadIssue`로 센다.
- **기록 글자는 글자로만**: 화면은 기록 원문을 React 글자 자식이나 SVG `<text>`로만 그린다. `\n` 두 글자는 `<br/>`로 바꾼다(`MultilineText`).
- **주소가 상태**: 화면 선택(필터, 탭, 단계, 이벤트, 산출물)은 URL 질의에 남는다.
- **시험 id**: 화면 요소에 `data-testid`가 촘촘히 있고 U7 시연 장면이 그것을 강조 선택자로 쓴다(`u7-demo/scenes.ts`).

## 이번 인텐트가 닿는 파일 지도

| 우선순위 | 지금 있는 곳 |
|---|---|
| 1 추적 뷰 | `record-reader/extras.ts`(`listStageFiles`), `intent-extras.ts`(`readCodeChanges` 패턴), `types.ts`(`IntentRecord`), `shared/contracts/records.ts`, 새 서버·웹 단위 또는 U4 확장 |
| 2 대시보드 히어로 | `web/u3-hierarchy-people/Dashboard.tsx`, `slots.tsx`, `web/u4-decisions-time/slots/NumberSlots.tsx`, `server/u4-decisions-time/index.ts`(`aggregateOf`, `sumAggregates`), `shared/contracts/decisions.ts`(`Totals`) |
| 3 수평 간트 | `web/u4-decisions-time/timeline/StageTimeline.tsx`, `rows.ts`, `shared/time-rules`(`runWaits`, `stageTotals`) |
| 4 그래프 판독성 | `web/u4-decisions-time/graph/DecisionGraph.tsx`, `layout.ts` |
| 5 상세 탭·피드 기본값 | `web/u4-decisions-time/IntentDetailPage.tsx`, `feed/DecisionFeed.tsx` |
| 6 비용·보고 차트 | `web/u5-cost/CostPage.tsx`, `ShareBars.tsx`, `web/u8-reports-analytics/SummaryTab.tsx`, `server/u5-cost/ledger/summary.ts`, `server/u8-reports-analytics/calc/` |
| 7 UI 다듬기 | `web/app-shell/ShellLayout.tsx`, `top-bar.css`, `web/u2-ingestion/TopBar.tsx`, `web/u7-demo/TopBarControls.tsx`, `web/index.html`, 단위별 `format.ts` |
| 8 동작 수정 | `web/u1-walking-skeleton/IntentList.tsx`(`intentHref`), `web/u3-hierarchy-people/IntentTable.tsx`, `IntentListPage.tsx`, `web/u4-decisions-time/DecisionSearchPage.tsx`, `server/record-reader/state.ts`(`currentStage`) |
