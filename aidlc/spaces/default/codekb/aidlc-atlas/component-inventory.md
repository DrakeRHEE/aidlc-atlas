# 구성 요소 목록 — AIDLC Atlas

> 기준: 커밋 `431132612904fb096babcba007cd110281d1d578`, 2026-11-09 차분 갱신(U15~U21; 2026-11-07 전체 스캔 위에 바뀐 절만 고침). 아래 `###` 제목이 구성 요소 이름이다. `reverse-engineering-timestamp.md`의 Scope of Analysis `components`는 **이번 차분 런이 깊게 본 부분집합**만 담는다. "깊이"는 2026-11-07 전체 스캔 기준이고, 이번 런은 U15~U21이 더한 새 파일들을 깊게 읽었다(각 절의 U15~U21 표기 참조).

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
- **위치**: `src/server/record-reader/` (19파일 — U15가 `plugins.ts`·`harness-plugins.ts` 추가)
- **책임**: AI-DLC 2.x 기록 해석의 유일한 곳(C14, C18). 출처마다 10초·동시 파일 작업 2개, 읽기 전용 fs(`safe-fs.ts`, 루트 밖 실제 경로 거부), 바뀐 파일만 다시 읽는 커서, 감사 기록 바이트 단위 이어 읽기, 상태 파일(State Version 8만, 체크리스트와 페이즈 묶음), `intents.json`(기록 폴더 이름 안전 검사), 단계 파일 이름 목록, `source-manifest.json` `writes` 길이, 규칙 줄, DocumentKB 색인, 하니스 폴더 5종의 `aidlc-stamp.json`·`settings.json` `enabledPlugins`(켜짐/꺼짐/모양 오류)·`harness.json` `plugins`(→ `HarnessPluginSelection`: absent-file/no-key/list/unreadable, U15), `.claude`만 `tools/data/plugin-compose-*.json`(200개·16KB)·`stage-graph.json`(2MB, `plugin` 필드 노드만; `harness-plugins.ts`, U15), `~/.claude/plugins/installed_plugins.json`(로컬 출처), 표식·origin·`repos.json`, Git 첫 커밋 작성자·표식 이력(isomorphic-git, 5초). U9용 `readIntentTrace`(traceability.json, Target Verification Matrix, 한도 4가지, 출처마다 4개 한정기). U15의 `plugins.ts` `readPluginSource`는 **플러그인 폴더 출처**(워크스페이스 아님)를 읽는다: 1단계 자식의 `.aidlc-plugin/plugin.json`(64KB, `__proto__` 무해화된 스키마 필드 복사), `stages/<phase>/*.md`·`contributions/<phase>/*.md` frontmatter 머리 16KB(slug는 없으면 파일 이름), 후보 1,000·매니페스트 200·종류별 파일 200 한도, 루트 밖 심링크 거부, 반복 문자열 공유 테이블(NFR1.155), 깨진 파일은 자기 기록만 떨어뜨리고 이유 코드(`PluginReadIssueReason`)로 남긴다.
- **읽지 않는 것**: 산출물 본문(manifest·추적 파일 빼고), 플러그인 stage/overlay 파일의 frontmatter 밖 본문.
- **깊이**: 깊게(git-history·remote·repos-json·limit·trace-limit은 훑음; 이번 런은 `plugins.ts`·`harness-plugins.ts`를 깊게).

### snapshot
- **위치**: `src/server/snapshot/index.ts`, `src/server/snapshot/load.ts`
- **책임**: 읽기 결과 → 깊게 얼린 스냅샷(`snapshotId`, 데이터 모드, 출처 요약·역할, 조직·프로젝트·팀·인텐트, U15 `pluginFolders`(플러그인 폴더 출처의 기록, 역할·프로젝트 키 없음), 읽기 문제, 읽지 못한 줄 수, 프로젝트 키마다 primary 워크스페이스 하나, 4단계 인텐트 색인), 변화 없을 때 다시 도장 찍기, 빈 스냅샷.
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
- **책임**: 원격 주소 → 프로젝트 키, 출처 등록 검사(로컬은 `aidlc/spaces/` 필수, Git은 https, U15 플러그인 폴더는 절대 경로 + 토큰 금지), 출처 id, 역할(로컬 먼저 → 먼저 등록; 플러그인 폴더는 역할 없음 — `register.ts`의 종류 → 그룹 표), 모드별 활성 출처, Git 호스팅 복제·가져오기(같은 출처로만 토큰, 이동 응답 검사, 30초 무응답·5분 전체·120MB, 동시 3개). 출처 종류(C31): `demo-fixture | demo-self | local | git-hosting | plugin-folder | demo-plugin-folder`(`record-reader/types.ts` `SourceKind`).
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
- **책임**: 감사 기록 → 단계 실행(StageRun, Construction은 단계 × 단위, 페이즈는 체크리스트에서, 없으면 `CONSTRUCTION_STAGES` 고정 목록) · 의사결정 사건 · 산출물 묶음, `(snapshotId, 매핑 버전)` 키 색인, 검색·최근·합계, 산출물 내용 읽기(목록에 있는 경로만, 1MB). U12가 `scopeRuns`/`scopeEvents`를 더함. U17: `buildTimeline` 안에서 그 인텐트의 `.claude` stage-graph 플러그인 노드를 slug로만 이어(`timeline/plugin-attribution.ts` — 전역 순수, 중복 slug는 첫 노드, 빈 slug 제외) `StageRun.pluginAttribution`과 `meta.pluginStages`(C35, 매치된 노드만)를 채운다. `/events`·`/outputs`는 바이트 단위 불변.
- **깊이**: 훑음(timeline/runs·types·placement 머리와 index 머리; 이번 런은 `plugin-attribution.ts`를 깊게).

### server-u5-cost
- **위치**: `src/server/u5-cost/`
- **책임**: STAGE_COMPLETED 비용 필드 해석, 센트 정수 합, 기간(서버 시간대), 범위 × 기간 합, 모델·에이전트 비중, 인텐트 순위, 주별(U12)·날짜별(U13) 비용.
- **깊이**: 훑음.

### server-u6-governance
- **위치**: `src/server/u6-governance/`
- **책임**: 사내 도구 플러그인 카탈로그 저장·검증(모드별 구역, 샘플 기본값 `demo/plugin-catalog.json`, 항목 500개, 겹친 저장 409), 프로젝트 × 항목 × 하니스 적용 판정(대표 클론 선택, Claude Code만, `enabledPlugins`/`disabledPlugins`, 이 컴퓨터 설치 여부 덧붙임, `Uint8Array` 슬롯, 키 `snapshotId|카탈로그 updatedAt|모드`), "켜짐 n/m" 요약, AI-DLC 버전(현재·최신보다 낮음·인텐트 추정), DocumentKB 문서 색인. U16: AI-DLC 플러그인 카탈로그(`GET /aidlc-plugins`, C32 — `Snapshot.pluginFolders`에서)와 채택 판정(`adoption/judge.ts` — 6행 첫-일치 표: 판정 불가 → unknown, 도장 없음+카탈로그 있음 → not-applied, 도장 없음+카탈로그 없음 → 칸 없음, 도장+plugins 키 없음 → enabled, 리스트에 있음 → enabled, 없음 → composed-disabled; 이름 정확 일치, `harness.json`이 권위, stage-graph 반대 증언은 records-disagree 1회), 같은 슬롯의 지연 메모 필드(첫 aidlc 요청 때 계산, 거부는 슬롯에 남지 않음), C33 `kind=aidlc` 답, C34 `aidlcAdoption` 요약. `index.ts`가 1,242줄.
- **깊이**: 깊게(versions·documents·match는 머리; 이번 런은 `adoption/judge.ts`를 깊게).

### server-u7-demo
- **위치**: `src/server/u7-demo/`
- **책임**: 시연 대표 프로젝트·인텐트(샘플은 `demo/demo-guide.json`, 실제는 사람 결정 수 + 비용 점수), 보고 샘플 기준 기간.
- **깊이**: 훑음.

### server-u8-reports-analytics
- **위치**: `src/server/u8-reports-analytics/`
- **책임**: 기간 요약, 분석 5종(병목·품질·조직 비교·규칙 확산·U21 플러그인 확산), 핵심 지표(U12 `value-metrics/`: 8주), 추이·활동 히트맵(U13). U21 `plugin-spread.ts`: C34 요약을 한 번 접어 조직 × 플러그인 행(adopted·judgeable·unknownCount 정수 3개, 조직이 실제 쓰는 짝 + 전부-unknown 조직은 카탈로그 열마다 한 행), 서버는 나누지 않는다. `takesPeriod` 식은 그대로라 어떤 from/to도 400.
- **깊이**: 훑음(이번 런은 `plugin-spread.ts`를 깊게).

### server-u9-traceability
- **위치**: `src/server/u9-traceability/`
- **책임**: `TraceIndex`(인텐트 사슬은 첫 요청 때 읽고 LRU 20개·5만 줄, 스냅샷이 바뀌면 신호로 멈춤, 1초 감시, 쉬는 5초 뒤 목록 요약), 사슬 계산(`chain/`: FR → 스토리 → 구성 요소·단위 → AC → BR·파일, NFR → 검증 표, 게이지), C15~C17 라우트. U20 `trace-state.ts`: `construction/<단위>/code-generation/traceability.json` 경로 술어(문자열 비교만) + `none`/`not-yet`/`traced` 순수 판정(완료 여부는 답 시점의 스냅샷에서) — C15·C17에 선택 필드 `traceState`로 실려 네 경로(요약·캐시·재사용·목록)가 같은 값을 준다.
- **깊이**: 훑음(이번 런은 `trace-state.ts`를 깊게).

## 공유

### shared-contracts
- **위치**: `src/shared/contracts/` (16파일: charts, common, cost, decisions, demo, governance, hierarchy, index, people, progress, records, reports, sources, status-group, trace, value-metrics)
- **책임**: 서버와 화면의 API 모양, 상수(페이지 크기, 한도), 응답 필수 필드 목록(`*_REQUIRED_FIELDS`). 실행 의존 없음. U15~U21 추가: records.ts의 C30 플러그인 기록 모양(`PluginFolderRecord`·`PluginManifestRecord`·`PluginComposeStamp`·`HarnessPluginSelection`·`PluginStageNode`·`PluginReadIssue`와 `HarnessRecord` 선택 필드 4개), sources.ts의 `plugin-folder`(C31), governance.ts의 C32~C34 모양(`composed-disabled`, aidlc 칸 필드, `AidlcAdoptionSummary`), decisions.ts의 C35(`PluginAttribution`, `StageRun.pluginAttribution`, `meta.pluginStages`), trace.ts의 `traceState`(C38), reports.ts의 `ANALYTICS_KINDS`에 `plugin-spread`(C39, 끝에 추가). demo.ts의 `RoleId`·`ROLE_IDS`는 U19가 삭제.
- **깊이**: governance·records·index는 깊게(이번 런은 records.ts의 C30 절을 깊게), 나머지는 훑음.

### shared-time-rules
- **위치**: `src/shared/time-rules/` (index, calendar, format, lanes, segments, totals)
- **책임**: C12 경과·대기·참여 구간·주 나누기·벽시계 칸 계산의 유일한 곳(순수, 시계 없음, 95% 경로 목표). `index.ts`로만 가져온다.
- **깊이**: 훑음.

## 화면

### app-shell
- **위치**: `src/web/app-shell/` (visual/ 제외), `src/web/main.tsx`, `src/web/index.html`, `src/web/favicon.svg`
- **책임**: C13 등록 수집(문구 접두·중복 검사), 라우터(history, `navigate`, `replaceLocation`, 앱 안 경로 검사), 문구 카탈로그(ko 기본), 상태 폴링(10초/1초)과 `dataVersion`, 오류 알림, 언어·테마(`applyMode`), 분 단위 공유 시계, 문서 제목, 상단 표시줄(앱 이름 링크 + 데이터 모드 + 단위 자리, `topBarOrder` 순서), AppLayout(SideNavigation, Breadcrumb, Flashbar; U21: 폭 1600px 미만이면 사이드바 접힌 채 시작 — matchMedia 1회, 없으면 열림), **분할 패널(U19 C36, 여러 등록)**: `SplitPanelRegistration`에 선택 필드 `id`·`useAvailable`·`switchLabel`, `useSplitPanel().open(owner?)`·`activeOwner`, owner 판정·인계·닫기는 순수 `split-panel-owner.ts`(마지막에 연 쪽이 사용, 비문자열/미등록 id는 첫 등록, 활성 주인이 비가용해지면 다른 가용한 쪽에 인계 또는 닫기), 전환 버튼은 내용 맨 위 `shell-panel-switch`, polite live 한 줄은 App의 `PanelLiveRegion`. 크기·위치 상태는 `SplitPanelState { open, size, position }` 하나 그대로.
- **깊이**: 깊게(이번 런은 `registry.ts`·`split-panel-owner.ts`를 깊게).

### visual-kit
- **위치**: `src/web/app-shell/visual/`
- **책임**: C25 공유 부품. 의미 색 28개(페이즈 5, 추적 9, 판정 5, 결정 종류 6, series, neutral, U17 `plugin.stage` — Categorical25, ⬢ 배지 부품; CSS 변수 `--atlas-g-*`·`--atlas-t-*`, 밝은·어두운 값), `MetricCard`(U18: **숫자 카드 한 규격** — `unit` prop, 컨테이너 쿼리 글자 단계 28/24/20px·문턱 185/158px·바닥 133px, 라벨 링크 선택; `awsui-value-large`는 VisualKit 밖에서 ESLint로 금지), `HeroMetricCard`(MetricCard 틀 공유 + 스파크라인 + 뜻, 7가지 상태), `Sparkline`, `TraceGauge`, `StatusBadge`, `DecisionKindBadge`, `AdoptionBadge`(U16: AI-DLC 채택 상태), `PluginStageBadge`(U17: 플러그인 단계 배지), `Avatar`, `Skeleton`, `RelativeTime`, 날짜 형식(`formatDateTime`, `formatRelative`).
- U18이 직접 그리던 마지막 카드들을 `MetricCard`로 교체해 "쓰지 않는 다섯 곳" 목록은 해소됐다.
- **경계**: 앱 틀의 messages·shell-context만 가져온다(ESLint BR83.2).
- **깊이**: index·MetricCard·HeroMetricCard·colors 머리는 깊게, 나머지는 머리.

### api-client
- **위치**: `src/web/api/client.ts`
- **책임**: `/api/v1` 요청, 봉투 풀기, 10초 한도, 오류 → `ApiClientError(code, messageKey, requestId, details)`, 취소 신호, 쓰기는 `apiSend`.
- **깊이**: 머리.

### web-u1-walking-skeleton
- **위치**: `src/web/u1-walking-skeleton/`
- **책임**: 탐색 마스터-디테일 `/explore`(U19, 메뉴 순서 20, 지연 라우트): 본문 좌측 트리 페인(기본 280px, CSS resize)의 `ExplorerTree`(조직 → 프로젝트 → 팀), 본문은 범위의 인텐트 목록(20개씩) 또는 고른 인텐트의 `IntentDetailHeader`, 수준별 디테일은 공유 분할 패널(owner `u1-explorer`): `ExplorerPanelBoundary`(Suspense+오류 경계+다시 시도, F6 포커스 앵커) → 지연 `ExplorerDetailPanel`(`explorer-panel` 청크). 검증된 선택과 데이터 조각은 `explorer-panel-state.ts`(useSyncExternalStore; 언마운트·범위 변경 시 비움, 로딩 중에도 available 유지)에 있고, 패널은 페이지가 받은 답을 재사용한다(진행 중 수만 기존 `/intents?…&status=in-flight`의 total). 주소 복원·이력 이동은 열린 패널의 다른 주인을 빼앗지 않는다(`shouldOpenOnRestore`). F6은 페이지 수준 keydown 하나. 범위는 주소 질의(`orgKey`, `projectKey`, `spaceKey`, `intentKey`, `page`). 트리는 조직·프로젝트마다 요청(`loadTree`).
- **의존**: app-shell, api-client, web-u3(`ProgressCell`, `project.summary.pluginsEnabled` 자리 재사용).
- **깊이**: 깊게(이번 런은 `explorer-panel-state.ts`를 깊게).

### web-u2-ingestion
- **위치**: `src/web/u2-ingestion/`
- **책임**: 설정 화면(출처 표·추가 양식·자동 주기; U15: 출처 종류에 플러그인 폴더, 삭제 없는 읽기 전용 샘플 폴더 행), 상단 `[⚙ 설정]` 메뉴(데이터 모드, 언어, 테마, 다시 읽기 — U21: 마지막 읽기 시각을 다시 읽기 항목의 secondaryText로)와 읽지 못한 기록 수, 알림, 외부 저장소 훅(`store.ts`).
- **깊이**: 훑음.

### web-u3-hierarchy-people
- **위치**: `src/web/u3-hierarchy-people/`
- **책임**: 대시보드 `/`(U18 재배치: 제목 → `dashboard.hero` 자리(히어로 4개, 900~1599px은 2열 — U21 CI 수정 minColumnWidth 300) → 시작 안내 카드 → 요약 줄(`SummaryLine.tsx`, 탐색 링크) → 접힌 "자세한 숫자"(`DetailedNumbers.tsx`: 개수 카드 6개 + 카드 자리 3개, test id·링크 유지) → 최근 의사결정 자리 → 조직 표), 프로젝트·팀 상세, 인텐트 목록(필터 7개 접기, 진행도), 사람, 조직 지정, 상단 검색, 숫자 자리 정의(`slots.tsx`, 25개 그대로), 요청 훅(`use-request.ts`), 주소(`paths.ts`).
- **의존**: app-shell, visual-kit, api-client, web-u1(`scope.ts`), web-u2(`store.ts`).
- **깊이**: register·slots·Dashboard·paths는 깊게(이번 런은 `slots.tsx`를 깊게), 나머지는 머리.

### web-u4-decisions-time
- **위치**: `src/web/u4-decisions-time/`
- **책임**: 인텐트 상세(`IntentDetailHeader` + 탭 5개 `summary|timeline|decisions|outputs|trace`, `?tab=`, 네 요청 한 번), 간트(`timeline/gantt-rows.ts` 순수 함수 + U17 `gantt-groups.ts`(다섯 페이즈 순서 + 마지막 "기타" 묶음, stage·head 행만 세고 단위 행은 중복 집계 안 함) + `GanttTimeline.tsx`: 묶음 머리 접기/펼치기, 단계 행, Construction 머리 행 + 단위 행, 플러그인 행은 ⬢·플러그인 색 테두리·배지·"(지금 꺼짐)", 체크리스트 전용 플러그인 단계는 막대 없는 행(축·키보드 이동이 건너뜀), 대기 빗금, 키보드 이동, [표로 보기] — 행별 페이즈 칩은 U17이 제거), 의사결정 그래프(직접 SVG, 확대·미니맵·묶음), 피드, 산출물(마크다운 지연), 의사결정 찾기, 숫자 자리 11개.
- **경계**: U5·U6·U9 화면 파일을 가져오지 않는다(숫자 자리로만, ESLint NFR11.11).
- **깊이**: register·tabs·detail-query·gantt-rows는 깊게(이번 런은 `gantt-groups.ts`를 깊게), 나머지는 머리.

### web-u5-cost
- **위치**: `src/web/u5-cost/`
- **책임**: 비용 화면 `/cost`(기간·범위, 합계·추정, 합계 표, 인텐트 순위, 비중 막대, 지연 묶음 `cost-charts`의 도넛 2개와 날짜별 선), 숫자 자리 5개.
- **깊이**: 훑음.

### web-u6-governance
- **위치**: `src/web/u6-governance/`
- **책임**: 플러그인 화면 `/plugins`(U16: 탭 4개, 주소 유지, 옛 `?tab=catalog` → internal; 탭 본문은 `PluginsTabsBoundary`의 지연 `governance-plugins` 청크): AI-DLC 카탈로그 카드(기본, `plugins-tabs/AidlcCatalogTab`), AI-DLC 적용 현황 2축 표(`AidlcStatusTab`+`AdoptionCell`, 기존 `u6-status-table` 선택자 유지), 사내 도구 탭(옛 카탈로그 양식+표 통째 이동, `u6-internal-status-table`), 버전 표. 사내 문서 화면 `/documents`. 숫자 자리 4개.
- **깊이**: register·PluginsPage·paths·api는 깊게, 나머지는 머리.

### web-u7-demo
- **위치**: `src/web/u7-demo/`
- **책임**: 시연 가이드(장면 8개, 3막, 분할 패널 내용 `GuidePanel` — owner `u7-demo`, 시작과 장면 이동마다 `open('u7-demo')`, 강조 테두리 3초 찾기, provider로 라우트 변경에도 유지), 샘플 모드 안내, 자기 저장소 배지, 대시보드 [시연 시작] 자리. U19: 시연 진행(`running`)을 패널 열림과 분리(✕/Esc/[닫기]는 패널만, [끝내기]·마지막 장면만 종료), 청중 역할(`role.ts`·`RoleSelect`) 삭제 — `/`는 늘 대시보드.
- 장면 선택자가 다른 화면 test id(`dashboard-card-orgs`, `project-space-table`, `u4-graph-point[data-letter="A"]`, `u4-timeline`, `u5-share-model`, `u4-outputs`, `u6-status-table`, `u6-documents-table`)에 기댄다. U18부터 장면 1은 대시보드 요약 줄에 앵커.
- **깊이**: register·scenes·GuidePanel은 깊게, 나머지는 머리.

### web-u8-reports-analytics
- **위치**: `src/web/u8-reports-analytics/`
- **책임**: 보고 화면 `/reports`(U21: 탭 6개 — 요약·병목·품질·조직 비교·규칙 확산·플러그인 확산, 기간, 내보내기 PDF·PNG·Markdown·CSV), 플러그인 확산 탭은 `SpreadTabBoundary` → 지연 `spread/index.tsx`(`plugin-spread` 청크; 화면이 "3/4 (75%)"·"— (분모 0)"을 만든다), 대시보드 핵심 지표 자리(`HeroSlot`: `HeroMetricCard` 4개), 추이·히트맵 지연 묶음.
- **깊이**: 훑음.

### web-u9-traceability
- **위치**: `src/web/u9-traceability/`
- **책임**: 추적 탭(게이지 3개, 배지 줄 — U20: not-yet 배지, 읽기 문제, `TraceTree` WAI-ARIA 트리, 자식 100개씩), 요약 탭 한 줄(U20: not-yet 문구), `/trace` 목록(50개씩; U20: 행 토글로 표 아래 라벨 영역 펼침 — 게이지 3개 + 전체 링크 + 기존 TraceTree, 펼침당 C15 한 요청; not-yet 행은 비율 열·끊김 수 숨김, 행 클릭 이동은 링크로). 모두 지연 묶음.
- **경계**: 다른 단위 화면 파일을 가져오지 않는다.
- **깊이**: 훑음.

## 데이터·도구·시험

### demo-data
- **위치**: `demo/`
- **책임**: 샘플 워크스페이스 5개(billing: `.kiro` 표식만, insights, orders: `.claude/settings.json`(`jira-sync@demo-market: true`, `figma-handoff@demo-market: false`)·`aidlc-stamp.json`(2.11.2)·`default`·`payments` 두 스페이스, sandbox: 하니스 없음, U15 `studio`: 플러그인 합성 기록으로 일곱 가지 채택 상태를 전부 보이는 워크스페이스), 샘플 플러그인 폴더 `demo/plugins/`(U15: prd-doc, design-handoff, review-kit, broken-plugin — 매니페스트·stages·contributions), 인텐트 기록(상태 파일 + 감사 기록, 일부 `traceability.json`·`build-and-test-summary.md`·DocumentKB 색인·규칙 파일; U20용 not-yet 샘플 인텐트 포함), `atlas-workspace.json` 표식, 샘플 매핑표·카탈로그(항목 4개)·시연 가이드.
- **깊이**: orders·카탈로그·가이드는 깊게, plugins·studio는 목록, 나머지는 목록.

### build-scripts
- **위치**: `scripts/`
- **책임**: `build.mjs`(입력 해시로 건너뛰기, vite build + tsc), `dev.mjs`(서버 `--watch` + Vite), `check-bundle.mjs`(지연 묶음 `markdown`·`report-export` 150KB gzip, 첫 화면 한도, `cost-charts`·`report-charts` 하나씩·동적 도달만), `make-demo-audit.mjs`(고정 시드 샘플 감사 기록 생성·검사).
- **깊이**: 훑음.

### test-suites
- **위치**: `tests/`
- **책임**: 단위별 `server/`·`web/`·`fixtures/` 시험 306파일 1,787개(Vitest 4개 프로젝트; U15~U21이 49파일 326개 추가), `tests/e2e/<unit>/*.spec.ts` 21개 명세 133시험(Playwright, 실제 빌드 + 서버, axe 밝은·어두운, CSP 위반 수집), U21 공용 헬퍼 `tests/e2e/helpers/`(`navigation.ts` `ensureNavigationOpen` — 기본 1280px 뷰포트가 접힌 사이드바로 시작하므로 링크 사용 전 호출, `problems.ts` `watchProblems` — 콘솔 오류·페이지 오류·4xx/5xx 0 단언, 그 외 axe·csp·settings), 경계 린트 시험, 성능·메모리 시험, 실제 형식을 줄인 지어낸 fixture(`real-shape/`).
- **깊이**: 구조와 목록만(이번 런은 `vitest.config.ts`·`vite.config.ts`를 깊게).

### ci-workflow
- **위치**: `.github/workflows/ci.yml`
- **책임**: `main` 푸시·수동 실행 때 Node 22·24로 `npm run verify`(Playwright 브라우저 캐시), 실패 시 보고서 7일 보관, `npm audit --audit-level=high` 별도 작업. 권한 `contents: read`, 같은 ref 동시 실행 취소.
- **깊이**: 깊게.
