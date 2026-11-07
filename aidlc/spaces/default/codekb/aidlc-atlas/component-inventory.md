# 구성 요소 목록 — AIDLC Atlas

> 기준: 커밋 `b4c9bec7905b79d70bd2d6aab6a88e6a4e7414b8`, 2026-11-07 전체 다시 스캔. 아래 `###` 제목이 구성 요소 이름이며 `reverse-engineering-timestamp.md`의 Scope of Analysis `components` 목록과 글자 그대로 같다. "깊이"는 이번 스캔에서 파일을 열어 읽었는지(깊게), 머리 주석·내보내는 이름·라우트 목록만 봤는지(훑음)를 뜻한다.

## 서버 기반

### server-main
- **위치**: `src/server/main.ts`, `src/server/config.ts`, `src/server/log.ts`
- **책임**: 환경 변수 읽기, 앱 데이터 폴더 확인·열기, Git 임시 폴더 정리, 첫 읽기 완료 뒤 `127.0.0.1` 바인딩, 시간대 하나를 정해 U4·U5·U8에 전달, U3~U9 조립과 라우트 목록, U9 감시 시작·종료, 실제 모드 Git 호스팅 출처가 있으면 바인딩 뒤 두 번째 읽기, 종료 신호.
- **의존**: app-settings, reread-manager, source-registry, http-boundary, server-u1 ~ server-u9.
- **깊이**: 깊게.

### http-boundary
- **위치**: `src/server/http/app.ts`, `src/server/http/errors.ts`
- **책임**: Host/Origin 허용 목록, 보안 머리(CSP 두 예외), C1 오류 모양, 404·오류 처리(500은 이름·코드만 로그), SPA 대체, `/assets` 장기 캐시, 요청 로그(라우트 틀만), 단위 라우트 플러그인을 `/api/v1`에 등록.
- **의존**: Fastify, `@fastify/static`, shared-contracts.
- **깊이**: 깊게.

### record-reader
- **위치**: `src/server/record-reader/` (17파일)
- **책임**: AI-DLC 2.x 기록 해석의 유일한 곳(C14, C18). 출처마다 10초·동시 파일 작업 2개, 읽기 전용 fs(`safe-fs.ts`, 루트 밖 실제 경로 거부), 바뀐 파일만 다시 읽는 커서, 감사 기록 바이트 단위 이어 읽기, 상태 파일(State Version 8만, 체크리스트와 페이즈 묶음), `intents.json`(기록 폴더 이름 안전 검사), 단계 파일 이름 목록, `source-manifest.json` `writes` 길이, 규칙 줄, DocumentKB 색인, 하니스 폴더 5종의 `aidlc-stamp.json`·`settings.json` `enabledPlugins`(켜짐/꺼짐/모양 오류)·`harness.json` `plugins`, `~/.claude/plugins/installed_plugins.json`(로컬 출처), 표식·origin·`repos.json`, Git 첫 커밋 작성자·표식 이력(isomorphic-git, 5초). U9용 `readIntentTrace`(traceability.json, Target Verification Matrix, 한도 4가지, 출처마다 4개 한정기).
- **읽지 않는 것**: `plugin-compose-*.json`, `stage-graph.json`, 플러그인 폴더, 산출물 본문(manifest·추적 파일 빼고).
- **이번 인텐트**: 플러그인 채택 근거(compose·stage-graph)와 플러그인 폴더 해석을 더할 유일한 곳. 패턴은 `extras.ts` `readJsonFile`/`readHarnessFields`와 `intent-extras.ts` `readManifestWrites`.
- **깊이**: 깊게(git-history·remote·repos-json·limit·trace-limit은 훑음).

### snapshot
- **위치**: `src/server/snapshot/index.ts`, `src/server/snapshot/load.ts`
- **책임**: 읽기 결과 → 깊게 얼린 스냅샷(`snapshotId`, 데이터 모드, 출처 요약·역할, 조직·프로젝트·팀·인텐트, 읽기 문제, 읽지 못한 줄 수, 프로젝트 키마다 primary 워크스페이스 하나, 4단계 인텐트 색인), 변화 없을 때 다시 도장 찍기, 빈 스냅샷.
- **의존**: record-reader(형식), source-registry(프로젝트 키·역할), server-u3-hierarchy-people(`directory/base.ts`).
- **깊이**: 깊게.

### reread-manager
- **위치**: `src/server/reread/manager.ts`
- **책임**: 다시 읽기 상태 기계(한 번에 하나, 버튼은 busy, 자동은 건너뜀, 출처 변경은 한 번 더, 모드 변경은 멈춤 신호), Git 동기화 순서, 실패 시 직전 스냅샷 유지, 스냅샷 교체의 유일한 지점, `/status` 값.
- **의존**: record-reader, snapshot, source-registry, app-settings.
- **깊이**: 훑음.

### app-settings
- **위치**: `src/server/app-settings/` (data-dir, index, sections, secret-guard)
- **책임**: 앱 데이터 폴더(저장소 밖, 700/600 권한, 저장소 안이면 시작 거부), 구역 파일 원자 쓰기·직렬화, 깨진 파일 이름 바꾸기, 토큰 값 차단, 구역 소유자 표(settings·sources: U2, org-assignments·people-mapping(+demo): U3, catalog·catalog-demo: U6).
- **깊이**: 훑음.

### source-registry
- **위치**: `src/server/source-registry/` (normalize, register, git/sync, git/http)
- **책임**: 원격 주소 → 프로젝트 키, 출처 등록 검사(로컬은 `aidlc/spaces/` 필수, Git은 https), 출처 id, 역할(로컬 먼저 → 먼저 등록), 모드별 활성 출처, Git 호스팅 복제·가져오기(같은 출처로만 토큰, 이동 응답 검사, 30초 무응답·5분 전체·120MB, 동시 3개).
- **이번 인텐트**: 출처 종류는 `demo-fixture | demo-self | local | git-hosting`뿐이다. 플러그인 폴더 출처는 여기서 종류·검사를 새로 정해야 한다.
- **깊이**: normalize·register는 깊게, git/은 훑음.

## 서버 단위

### server-u1-walking-skeleton
- **위치**: `src/server/u1-walking-skeleton/`
- **책임**: `/health`, 샘플 출처 목록(`demo/workspaces/*` 이름순 + 이 저장소 자신 `demo:self`, `ATLAS_DEMO_SELF=off`면 뺌), `APP_ROOT`.
- **깊이**: 깊게.

### server-u2-ingestion
- **위치**: `src/server/u2-ingestion/routes.ts`
- **책임**: `/status`, `/reload`, `/sources`(GET·POST·DELETE), `/settings`(GET·PUT).
- **깊이**: 훑음.

### server-u3-hierarchy-people
- **위치**: `src/server/u3-hierarchy-people/`
- **책임**: 조직 매핑(자동·관리자·미분류), 계층·대시보드 개수·검색·목록 필터·facets, C29 인텐트 진행도, 사람 연결(매핑표 → Git 첫 작성자 → 미확인, 봇 제외), 조직 지정·매핑표 저장, C11 `DirectoryQuery`(`listProjects`는 프로젝트·조직·출처 종류를 U6에 준다).
- **깊이**: 훑음(directory.ts는 깊게).

### server-u4-decisions-time
- **위치**: `src/server/u4-decisions-time/`
- **책임**: 감사 기록 → 단계 실행(StageRun, Construction은 단계 × 단위, 페이즈는 체크리스트에서, 없으면 `CONSTRUCTION_STAGES` 고정 목록) · 의사결정 사건 · 산출물 묶음, `(snapshotId, 매핑 버전)` 키 색인, 검색·최근·합계, 산출물 내용 읽기(목록에 있는 경로만, 1MB). U12가 `scopeRuns`/`scopeEvents`를 더함.
- **이번 인텐트**: 플러그인 단계를 간트에 따로 보이려면 StageRun 또는 체크리스트 옆에 "플러그인 단계" 근거가 필요하다(지금 없음).
- **깊이**: 훑음(timeline/runs·types·placement 머리와 index 머리).

### server-u5-cost
- **위치**: `src/server/u5-cost/`
- **책임**: STAGE_COMPLETED 비용 필드 해석, 센트 정수 합, 기간(서버 시간대), 범위 × 기간 합, 모델·에이전트 비중, 인텐트 순위, 주별(U12)·날짜별(U13) 비용.
- **깊이**: 훑음.

### server-u6-governance
- **위치**: `src/server/u6-governance/`
- **책임**: 플러그인 카탈로그 저장·검증(모드별 구역, 샘플 기본값 `demo/plugin-catalog.json`, 항목 500개, 겹친 저장 409), 프로젝트 × 항목 × 하니스 적용 판정(대표 클론 선택, Claude Code만, `enabledPlugins`/`disabledPlugins`, 이 컴퓨터 설치 여부 덧붙임, `Uint8Array` 슬롯, 키 `snapshotId|카탈로그 updatedAt|모드`), "켜짐 n/m" 요약, AI-DLC 버전(현재·최신보다 낮음·인텐트 추정), DocumentKB 문서 색인.
- **이번 인텐트**: 채택 현황 근거를 넓힐 곳(`rules/status.ts`, `rules/representative.ts`), 카탈로그를 플러그인 폴더에서 채울 곳(`catalog/store.ts`, `catalog/demo.ts`). `selectedPlugins`는 지금 쓰지 않는다.
- **깊이**: 깊게(versions·documents·match는 머리).

### server-u7-demo
- **위치**: `src/server/u7-demo/`
- **책임**: 시연 대표 프로젝트·인텐트(샘플은 `demo/demo-guide.json`, 실제는 사람 결정 수 + 비용 점수), 보고 샘플 기준 기간.
- **깊이**: 훑음.

### server-u8-reports-analytics
- **위치**: `src/server/u8-reports-analytics/`
- **책임**: 기간 요약, 분석 4종(병목·품질·조직 비교·규칙 확산), 핵심 지표(U12 `value-metrics/`: 8주), 추이·활동 히트맵(U13).
- **깊이**: 훑음.

### server-u9-traceability
- **위치**: `src/server/u9-traceability/`
- **책임**: `TraceIndex`(인텐트 사슬은 첫 요청 때 읽고 LRU 20개·5만 줄, 스냅샷이 바뀌면 신호로 멈춤, 1초 감시, 쉬는 5초 뒤 목록 요약), 사슬 계산(`chain/`: FR → 스토리 → 구성 요소·단위 → AC → BR·파일, NFR → 검증 표, 게이지), C15~C17 라우트.
- **이번 인텐트**: "추적 사슬 보기"의 원천. 지금 화면은 트리 + 게이지다.
- **깊이**: 훑음.

## 공유

### shared-contracts
- **위치**: `src/shared/contracts/` (16파일: charts, common, cost, decisions, demo, governance, hierarchy, index, people, progress, records, reports, sources, status-group, trace, value-metrics)
- **책임**: 서버와 화면의 API 모양, 상수(페이지 크기, 한도), 응답 필수 필드 목록(`*_REQUIRED_FIELDS`). 실행 의존 없음.
- **깊이**: governance·records·index는 깊게, 나머지는 훑음.

### shared-time-rules
- **위치**: `src/shared/time-rules/` (index, calendar, format, lanes, segments, totals)
- **책임**: C12 경과·대기·참여 구간·주 나누기·벽시계 칸 계산의 유일한 곳(순수, 시계 없음, 95% 경로 목표). `index.ts`로만 가져온다.
- **깊이**: 훑음.

## 화면

### app-shell
- **위치**: `src/web/app-shell/` (visual/ 제외), `src/web/main.tsx`, `src/web/index.html`, `src/web/favicon.svg`
- **책임**: C13 등록 수집(문구 접두·중복 검사), 라우터(history, `navigate`, `replaceLocation`, 앱 안 경로 검사), 문구 카탈로그(ko 기본), 상태 폴링(10초/1초)과 `dataVersion`, 오류 알림, 언어·테마(`applyMode`), 분 단위 공유 시계, 문서 제목, 상단 표시줄(앱 이름 링크 + 데이터 모드 + 단위 자리, `topBarOrder` 순서), AppLayout(SideNavigation, Breadcrumb, Flashbar), **분할 패널 하나**(`useSplitPanelProps`: 첫 `splitPanel` 등록만, 닫혀 있으면 요소를 넘기지 않음, 상태는 `ShellProvider`의 `SplitPanelState { open, size, position }` 하나).
- **이번 인텐트**: 마스터-디테일에 SplitPanel을 쓰려면 여기 계약(`SplitPanelRegistration`, `useSplitPanel`)을 넓혀야 한다.
- **깊이**: 깊게.

### visual-kit
- **위치**: `src/web/app-shell/visual/`
- **책임**: C25 공유 부품. 의미 색 27개(페이즈 5, 추적 9, 판정 5, 결정 종류 6, series, neutral; CSS 변수 `--atlas-g-*`·`--atlas-t-*`, 밝은·어두운 값), `MetricCard`(라벨·큰 숫자·보조 줄, 라벨 링크 선택), `HeroMetricCard`(MetricCard + 스파크라인 + 뜻, 7가지 상태), `Sparkline`, `TraceGauge`, `StatusBadge`, `DecisionKindBadge`, `Avatar`, `Skeleton`, `RelativeTime`, 날짜 형식(`formatDateTime`, `formatRelative`).
- **이번 인텐트**: "KPI 카드 규격 하나"의 기준 부품은 `MetricCard`. 지금 쓰는 곳: U3 대시보드 카드, U4 요약 탭·숫자 자리, U5 비용 화면·비용 자리, U8 보고 요약. 쓰지 않고 `Box`로 직접 그리는 곳: `u5-cost/IntentCostSlot.tsx`, `u6-governance/slots/GovernanceSlots.tsx`, `u9-traceability/TraceSummaryLine.tsx`, `u8-reports-analytics/TrendLine.tsx`, `u4-decisions-time/slots/NumberSlots.tsx` 일부.
- **경계**: 앱 틀의 messages·shell-context만 가져온다(ESLint BR83.2).
- **깊이**: index·MetricCard·HeroMetricCard·colors 머리는 깊게, 나머지는 머리.

### api-client
- **위치**: `src/web/api/client.ts`
- **책임**: `/api/v1` 요청, 봉투 풀기, 10초 한도, 오류 → `ApiClientError(code, messageKey, requestId, details)`, 취소 신호, 쓰기는 `apiSend`.
- **깊이**: 머리.

### web-u1-walking-skeleton
- **위치**: `src/web/u1-walking-skeleton/`
- **책임**: 탐색 화면 `/explore`(메뉴 순서 20): AppLayout 메뉴 영역의 `ExplorerTree`(Cloudscape TreeView, 조직 → 프로젝트 → 팀, Space 키로 선택), 이동 경로(대시보드 > 전체 > 조직 > 프로젝트 > 팀 > 인텐트), 본문은 범위의 인텐트 목록(20개씩) 또는 고른 인텐트의 `IntentDetailHeader` + "인텐트 상세" 링크, 프로젝트·팀 상세 링크. 범위는 주소 질의(`orgKey`, `projectKey`, `spaceKey`, `intentKey`, `page`). 트리는 조직·프로젝트마다 요청(`loadTree`).
- **의존**: app-shell, api-client, web-u3(`ProgressCell`).
- **이번 인텐트**: 마스터-디테일 탐색 화면으로 다시 짤 대상.
- **깊이**: 깊게.

### web-u2-ingestion
- **위치**: `src/web/u2-ingestion/`
- **책임**: 설정 화면(출처 표·추가 양식·자동 주기), 상단 `[⚙ 설정]` 메뉴(데이터 모드, 언어, 테마, 다시 읽기)와 마지막 읽기·읽지 못한 기록 수, 알림, 외부 저장소 훅(`store.ts`).
- **깊이**: 훑음.

### web-u3-hierarchy-people
- **위치**: `src/web/u3-hierarchy-people/`
- **책임**: 대시보드 `/`(제목 → `dashboard.hero` 자리 → 시작 안내 카드 → 개수 카드 6개(`MetricCard`, 4열 `ColumnLayout`) + 카드 자리 3개 → 최근 의사결정 자리 → 조직 표), 프로젝트·팀 상세, 인텐트 목록(필터 7개 접기, 진행도), 사람, 조직 지정, 상단 검색, 숫자 자리 정의(`slots.tsx`), 요청 훅(`use-request.ts`), 주소(`paths.ts`).
- **의존**: app-shell, visual-kit, api-client, web-u1(`scope.ts`), web-u2(`store.ts`).
- **이번 인텐트**: 대시보드 재배치, 카드 규격, 탐색과의 연결(조직·카드 링크가 `/explore?…`로 감).
- **깊이**: register·slots·Dashboard·paths는 깊게, 나머지는 머리.

### web-u4-decisions-time
- **위치**: `src/web/u4-decisions-time/`
- **책임**: 인텐트 상세(`IntentDetailHeader` + 탭 5개 `summary|timeline|decisions|outputs|trace`, `?tab=`, 네 요청 한 번), 간트(`timeline/gantt-rows.ts` 순수 함수 + `GanttTimeline.tsx`: 단계 행, Construction 머리 행 + 단위 행, 페이즈 색 칩, 대기 빗금, 키보드 이동, [표로 보기]), 의사결정 그래프(직접 SVG, 확대·미니맵·묶음), 피드, 산출물(마크다운 지연), 의사결정 찾기, 숫자 자리 11개.
- **경계**: U5·U6·U9 화면 파일을 가져오지 않는다(숫자 자리로만, ESLint NFR11.11).
- **이번 인텐트**: 간트 행 묶기(페이즈·플러그인 단계).
- **깊이**: register·tabs·detail-query·gantt-rows는 깊게, 나머지는 머리.

### web-u5-cost
- **위치**: `src/web/u5-cost/`
- **책임**: 비용 화면 `/cost`(기간·범위, 합계·추정, 합계 표, 인텐트 순위, 비중 막대, 지연 묶음 `cost-charts`의 도넛 2개와 날짜별 선), 숫자 자리 5개.
- **깊이**: 훑음.

### web-u6-governance
- **위치**: `src/web/u6-governance/`
- **책임**: 플러그인 화면 `/plugins`(탭 `catalog|status|versions`, 주소 유지): 카탈로그 표 + 양식 + 삭제 확인 + 샘플 되돌리기, 적용 현황 표(50개씩, 조직·프로젝트 필터, 항목 이름 필터, 확인 불가 요약 줄, 칸 펼침), 버전 표. 사내 문서 화면 `/documents`. 숫자 자리 4개.
- **이번 인텐트**: 플러그인 카탈로그 화면과 채택 현황 화면을 바꿀 곳.
- **깊이**: register·PluginsPage·paths·api는 깊게, 나머지는 머리.

### web-u7-demo
- **위치**: `src/web/u7-demo/`
- **책임**: 시연 가이드(장면 8개, 3막, 분할 패널 내용 `GuidePanel`, 강조 테두리 3초 찾기, provider로 라우트 변경에도 유지), 청중 역할, 샘플 모드 안내, 자기 저장소 배지, 대시보드 [시연 시작] 자리.
- **이번 인텐트**: 분할 패널의 유일한 사용자이고, 장면 선택자가 `dashboard-card-orgs`, `project-space-table`, `u4-graph-point[data-letter="A"]`, `u4-timeline`, `u5-share-model`, `u4-outputs`, `u6-status-table`, `u6-documents-table`에 기댄다.
- **깊이**: register·scenes·GuidePanel은 깊게, 나머지는 머리.

### web-u8-reports-analytics
- **위치**: `src/web/u8-reports-analytics/`
- **책임**: 보고 화면 `/reports`(탭 5개, 기간, 내보내기 PDF·PNG·Markdown·CSV), 대시보드 핵심 지표 자리(`HeroSlot`: `HeroMetricCard` 4개), 추이·히트맵 지연 묶음.
- **깊이**: 훑음.

### web-u9-traceability
- **위치**: `src/web/u9-traceability/`
- **책임**: 추적 탭(게이지 3개, 배지 줄, 읽기 문제, `TraceTree` WAI-ARIA 트리, 자식 100개씩), 요약 탭 한 줄, `/trace` 목록(50개씩). 모두 지연 묶음.
- **경계**: 다른 단위 화면 파일을 가져오지 않는다.
- **이번 인텐트**: "추적 사슬 보기"를 다시 짤 곳.
- **깊이**: 훑음.

## 데이터·도구·시험

### demo-data
- **위치**: `demo/`
- **책임**: 샘플 워크스페이스 4개(billing: `.kiro` 표식만, insights, orders: `.claude/settings.json`(`jira-sync@demo-market: true`, `figma-handoff@demo-market: false`)·`aidlc-stamp.json`(2.11.2)·`default`·`payments` 두 스페이스, sandbox: 하니스 없음), 인텐트 9개(상태 파일 + 감사 기록, 일부 `traceability.json`·`build-and-test-summary.md`·DocumentKB 색인·규칙 파일), `atlas-workspace.json` 표식, 샘플 매핑표·카탈로그(항목 4개)·시연 가이드.
- **없는 것**: `harness.json`, `plugin-compose-*.json`, `stage-graph.json`, 플러그인 폴더.
- **깊이**: orders·카탈로그·가이드는 깊게, 나머지는 목록.

### build-scripts
- **위치**: `scripts/`
- **책임**: `build.mjs`(입력 해시로 건너뛰기, vite build + tsc), `dev.mjs`(서버 `--watch` + Vite), `check-bundle.mjs`(지연 묶음 `markdown`·`report-export` 150KB gzip, 첫 화면 한도, `cost-charts`·`report-charts` 하나씩·동적 도달만), `make-demo-audit.mjs`(고정 시드 샘플 감사 기록 생성·검사).
- **깊이**: 훑음.

### test-suites
- **위치**: `tests/`
- **책임**: 단위별 `server/`·`web/`·`fixtures/` 시험 257개(Vitest 4개 프로젝트), `tests/e2e/<unit>/*.spec.ts` 14개(Playwright, 실제 빌드 + 서버, axe 밝은·어두운, CSP 위반 수집), 경계 린트 시험, 성능·메모리 시험, 실제 형식을 줄인 지어낸 fixture(`real-shape/`).
- **깊이**: 구조와 목록만.

### ci-workflow
- **위치**: `.github/workflows/ci.yml`
- **책임**: `main` 푸시·수동 실행 때 Node 22·24로 `npm run verify`(Playwright 브라우저 캐시), 실패 시 보고서 7일 보관, `npm audit --audit-level=high` 별도 작업. 권한 `contents: read`, 같은 ref 동시 실행 취소.
- **깊이**: 깊게.
