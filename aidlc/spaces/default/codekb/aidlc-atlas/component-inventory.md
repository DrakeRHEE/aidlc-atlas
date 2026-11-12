# 구성 요소 목록 — AIDLC Atlas

> 기준: 커밋 `6efaec8`, 2026-11-12 전체 재스캔. 각 항목의 "확인 깊이"는 이번 실행에서 본 수준이다. **깊이**는 파일 본문을 읽고 이해한 것, **훑음**은 머리 주석·구조·경계만 본 것이다. 아래 제목(### 뒤 이름)은 `reverse-engineering-timestamp.md`의 `analyzed.components`와 글자 그대로 맞춘다.

## 서버

### server-entry
- **위치**: `src/server/main.ts`, `src/server/config.ts`, `src/server/log.ts`
- **책임**: 시작 순서(설정 → 앱 데이터 폴더 → 섹션 → 시작 읽기 → 단위 생성 → `127.0.0.1` 바인딩 → Git 출처가 있으면 후속 읽기), 읽기 요약 로그, 종료 신호 처리, 마지막 수단 오류 처리기. 환경 변수: `ATLAS_PORT`, `ATLAS_DATA_DIR`, `ATLAS_DEMO_SELF`, `ATLAS_DEV`, `ATLAS_LOG_LEVEL`, `ATLAS_LOG_FORMAT`, `ATLAS_GIT_MAX_BYTES`
- **의존**: app-settings, http-boundary, reread-manager, source-registry, 모든 서버 단위의 `register.ts`
- **확인 깊이**: 깊이

### http-boundary
- **위치**: `src/server/http/app.ts`, `src/server/http/errors.ts`
- **책임**: Host·Origin 허용 목록, CSP와 보안 헤더, C1 오류 본문, 404 및 UI 경로 대체, 500 로그(이름·코드만), 정적 파일(`@fastify/static`, 해시 자산 1년 캐시), 단위 라우트를 `/api/v1`에 등록
- **의존**: fastify, @fastify/static, shared-contracts
- **확인 깊이**: 깊이

### record-reader
- **위치**: `src/server/record-reader/`(19개 파일)
- **책임**: AI-DLC 기록 해석의 유일한 곳이고 읽기 전용이다. 출처별 격리(동시 작업 2개, 10초, 중지 신호), 워크스페이스·스페이스·인텐트·상태·감사 기록·단계 산출물·규칙·문서 색인·하니스 필드·원격 주소·`repos.json`·Git 이력·플러그인 폴더·하니스 플러그인 파일을 읽고, 파일 커서로 바뀐 부분만 읽는다. U9 추적 지연 읽기(`trace.ts`)도 맡는다. 문제는 `ReadIssue`(11종 이유)로 남긴다.
- **의존**: node fs(`safe-fs.ts`만), isomorphic-git(`git-history.ts`), shared-contracts
- **쓰는 곳**: snapshot, reread-manager, server-u4-decisions-time(산출물 본문), server-u9-traceability, source-registry(타입)
- **확인 깊이**: 깊이(19개 파일 전부)

### snapshot
- **위치**: `src/server/snapshot/index.ts`, `src/server/snapshot/load.ts`
- **책임**: 읽기 결과 → 프로젝트 키 → 역할(primary/standby) → 기본 계층 → 얼린 스냅샷(4단계 색인, 읽지 못한 기록 수, 플러그인 폴더). `selectIntents`, `lookupKey`, `emptySnapshot`. `restampSnapshot`과 `createSnapshotStore`는 쓰는 곳이 없다.
- **의존**: record-reader, source-registry(normalize, assignRoles), server-u3-hierarchy-people(`directory/base.ts`)
- **확인 깊이**: 깊이

### reread-manager
- **위치**: `src/server/reread/manager.ts`
- **책임**: 다시 읽기 상태 기계(한 번에 하나, 계기 6종), 자동 일정(기본 5분), 모드 전환 중지, 출처 삭제 처리, Git 동기화 호출, 스냅샷 교체(유일한 교체 지점), 출처별 상태, `reread` 로그 줄. `SnapshotStore`를 구현한다.
- **의존**: record-reader, snapshot, source-registry, app-settings(타입)
- **확인 깊이**: 깊이

### app-settings
- **위치**: `src/server/app-settings/`
- **책임**: 앱 데이터 폴더 결정(저장소 안이면 거부, 권한 700), 섹션 파일 원자적 쓰기(권한 600, 섹션마다 직렬화, 깨진 파일은 `.broken-<시각>.json`으로 바꿔 이름 짓기), `settings`·`sources` 섹션, 다른 단위용 섹션 창, 토큰 값이 들어간 저장 거부(`secret-guard.ts`). 섹션 주인: u2(settings, sources), u3(org-assignments*, people-mapping*), u6(catalog*), u10(baseline*)
- **의존**: node fs(쓰기 허용 폴더), shared-contracts
- **확인 깊이**: `index.ts`·`secret-guard.ts`는 깊이, `data-dir.ts`·`sections.ts`는 훑음

### source-registry
- **위치**: `src/server/source-registry/`
- **책임**: 출처 등록 검증과 id(`local-`/`git-`/`plugin-` + SHA-256 12자리), Git URL 정규화(https만), 프로젝트 키(`normalize.ts`), 활성 출처 목록과 역할 배정, Git 호스팅 복제·fetch(`git/sync.ts`: 임시 폴더 → 완료 표식 → 이름 바꾸기, 동시 3개), HTTP 클라이언트(`git/http.ts`)
- **의존**: isomorphic-git, node fs(쓰기, `git/`만), app-settings(secret-guard), record-reader(타입)
- **확인 깊이**: `normalize.ts`는 깊이, 나머지는 훑음

### server-u1-walking-skeleton
- **위치**: `src/server/u1-walking-skeleton/`
- **책임**: 데모 출처 목록(`demo/workspaces/*` → `demo/plugins` → 앱 저장소 자신 `demo:self`), `APP_ROOT`, `GET /health`
- **확인 깊이**: 깊이

### server-u2-ingestion
- **위치**: `src/server/u2-ingestion/routes.ts`
- **책임**: `/status`, `/reload`, `/sources`, `/settings` 라우트. 저장 뒤 다시 읽기는 응답 다음에 예약한다(`setImmediate`)
- **확인 깊이**: 깊이

### server-u3-hierarchy-people
- **위치**: `src/server/u3-hierarchy-people/`
- **책임**: 조직 자동 판정(repos.json 묶음 또는 원격 주소의 host/owner)과 관리자 지정, 이름 접미사, 사람 해석(매핑표 연결 → 감사 파일 첫 커밋 작성자, 봇 제외), 매핑표 저장(낙관적 동시성), 인텐트 진행률(C29), 검색. C11 `directory.ts`가 다른 단위의 유일한 문이다. 결과 캐시는 (snapshotId, 지정/매핑 버전) 키 슬롯 둘이다.
- **확인 깊이**: `cache.ts`·`register.ts`는 깊이, 나머지는 훑음

### server-u4-decisions-time
- **위치**: `src/server/u4-decisions-time/`
- **책임**: 감사 기록 → 단계 실행(대기 구간, 단위별 실행), 의사결정 이벤트(A·R·a·D·RV, 자율 승인 구분, 답 병합, 지적 처리), 산출물 목록, 플러그인 단계 귀속(U17). `DecisionIndex` 슬롯(snapshotId + 매핑 버전), 검색(NFKC 소문자 `includes`, 정규식 없음), 합계, 산출물 본문(1MB 자르기)
- **플러그인 단계 귀속**(`timeline/plugin-attribution.ts`, U17): 그 인텐트 워크스페이스의 `.claude` stage-graph 노드와 단계 실행·체크리스트 줄을 **slug만으로** 잇는다. 같은 slug가 여러 번 나오면 첫 노드가 이기고, slug가 빈 노드는 뺀다. 조회는 실행·줄마다 `Map.get` 한 번이다. `pluginStages`(C35)에는 이 인텐트에서 맞은 노드만 그래프 파일 순서로 담고, `enabledNow`는 노드가 `false`라고 적었을 때만 false다. 던지지 않고 파일을 읽지 않는다.
- **확인 깊이**: `index.ts`·`routes.ts`·`content.ts`·`timeline/plugin-attribution.ts`는 깊이, `timeline/`의 나머지는 훑음

### server-u5-cost
- **위치**: `src/server/u5-cost/`
- **책임**: `STAGE_COMPLETED`의 비용 필드 해석(정수 센트), (클론, 단계)별 마지막 값, 기간·범위 합계, 모델·에이전트 몫, 주별(히어로)·일별(차트) 합계. 슬롯 하나(snapshotId). 파일·네트워크·정규식 금지(ESLint)
- **확인 깊이**: `index.ts`는 깊이, `ledger/`·`routes.ts`는 훑음

### server-u6-governance
- **위치**: `src/server/u6-governance/`
- **책임**: 사내 플러그인 카탈로그(모드별 섹션, 검증, 샘플 기반), 플러그인 적용 상태(프로젝트 × 항목 × 하니스), AI-DLC 플러그인 채택 판정(U16), 버전 추정·이력, 문서 목록. 판정 캐시는 Uint8Array 두 개(키 `snapshotId|catalog updatedAt|mode`). `index.ts`가 1,242줄이다.
- **AI-DLC 플러그인 채택 판정**(`adoption/judge.ts`, U16): 프로젝트 × 플러그인 이름 × 하니스 한 칸을 FR5.3 표 순서대로 판정한다(처음 맞는 줄이 이김). (1) 하니스 줄을 판정할 수 없으면(하니스 폴더 없음, 모르는 하니스, Claude Code가 아님, `harness.json`이나 compose 스탬프를 읽지 못함) `unknown`과 이유. `stage-graph.json` 문제는 상태를 바꾸지 않는다. (2) 스탬프가 없고 카탈로그에 이름이 있으면 `not-applied`. (3) 둘 다 없으면 칸 없음(`null`, 화면은 '—'). (4) 스탬프가 있고 `harness.json`이 없거나 `plugins` 키가 없으면 `enabled`. (5) 목록에 이름이 있으면 `enabled`. (6) 목록에 없으면 `composed-disabled`(빈 목록은 모두 끔). 이름은 정확히 같아야 맞는다. 버전 표시는 카탈로그에 그 이름이 꼭 하나일 때만 `same`/`diff`이고 아니면 `unknown`이다. 그래프 노드의 `enabled`가 판정과 어긋나면 `disagrees`(records-disagree)로 표시한다. 다른 클론과 스탬프·선택이 다르면 `clonesDiffer`. 플러그인 종류는 매니페스트의 기여 키(`stages`/`overlays`/둘 다/기타)로 정하고, 매니페스트가 없고 그래프 노드가 있으면 `stages`로 본다. 파일과 시계를 읽지 않으며 어떤 입력에도 던지지 않는다.
- **확인 깊이**: `adoption/judge.ts`는 깊이, 나머지는 훑음

### server-u7-demo
- **위치**: `src/server/u7-demo/`
- **책임**: 시연 대표 대상(샘플 모드는 `demo/demo-guide.json`, 아니면 점수: 사람 결정 수 + 비용 기록 5점), 보고 기준 기간 로드
- **확인 깊이**: 훑음

### server-u8-reports-analytics
- **위치**: `src/server/u8-reports-analytics/`
- **책임**: 기간 요약, 병목·품질·조직 비교·규칙 확산·플러그인 확산 분석(최근 8개 캐시), 히어로 지표(`value-metrics/`: 8주 + 직전 8주 delta, 좋은 방향), 추이·활동 히트맵, `AuditTimeSlot`(WeakMap). `calc/`는 시계를 읽지 않는다.
- **플러그인 확산**(`plugin-spread.ts`, U21, C39): U16의 프로젝트별 채택 요약(C34)을 한 번 훑어, 조직별로 판정 가능한 프로젝트 수와 `unknown` 수를, (조직, 플러그인)별로 채택 수를 센다. 행을 만드는 갈래는 둘이다. (a) 채택 수가 1 이상인 쌍(아무도 켜지 않은 플러그인은 행이 없음). (b) 판정 가능 0, unknown 1 이상인 조직은 C34 `plugins` 열 이름마다 0/0 행. 서버는 나눗셈을 하지 않고 정수 셋만 보낸다(화면이 '3/4 (75%)', '— (분모 0)'을 만듦). 디렉터리에 없는 조직은 서버 고정 문자열 `조직 없음`이다. 정렬은 조직 이름 → 조직 키 → 플러그인(코드 단위 비교)이다.
- **확인 깊이**: `plugin-spread.ts`는 깊이, 나머지는 훑음

### server-u9-traceability
- **위치**: `src/server/u9-traceability/`
- **책임**: 인텐트 추적 사슬(첫 요청 때 읽음, LRU 20사슬·커버리지 50,000줄), 목록 요약(유휴 5초 뒤 생성), 1초 스냅샷 감시, 출처별 제한기 4개, 인텐트당 10초, 상태 판정(`trace-state.ts`)
- **추적 상태 판정**(`trace-state.ts`, U20·U26, C38·C46): `decideTraceState`가 순서대로 판정한다. 추적 파일이 없으면 `none`, 완료 전이고 코드 생성 추적 파일이 없으면 `not-yet`, 완료됐고 그 파일이 없으며 읽기 문제로 가려졌을 수도 없으면 `before-tracing`, 나머지는 `traced`다. `isCodeGenTraceabilityPath`는 정확히 `construction/<한 조각>/code-generation/traceability.json`만 참으로 보는 문자열 비교다. `deriveCodeGenReadUncertain`은 읽기 문제 전체를 보고, 다음 중 하나면 "가려졌을 수 있음"으로 판단한다: `too-many-files`가 있음, `construction` 아래(또는 인텐트 폴더 자체)의 `unreadable-file`·`too-large`·`invalid-json`·`unsafe-path`가 있음, 경로나 이유를 판단할 수 없는 문제가 있음. 확실할 때만 완화한다.
- **확인 깊이**: `trace-state.ts`는 깊이, 나머지는 훑음

### server-u10-value-insights
- **위치**: `src/server/u10-value-insights/`
- **책임**: 가치 지표 조립(U4·U8·U5·U3·U9 문을 한 번씩 부름), 순수 계산 5개, 조직 슬롯 하나 + 인텐트 LRU 20, 모드별 기준선 섹션(읽기는 손상된 파일도 건드리지 않음)
- **확인 깊이**: 훑음

## 공유

### shared-contracts
- **위치**: `src/shared/contracts/`(17개 파일)
- **책임**: 서버와 화면의 API 타입·상수(C1~C47). 런타임 의존성 없음
- **기록 모양**(`records.ts`, C9·C30): `AuditEntry`(recordId = `sourceId:경로#번호`, cloneId, stage, UTC timestamp, event, 원문 그대로의 fields, line), `AuditFile`과 `GitLookupReason`(6종), `ReviewCopy`, `StageOutputFile`, `StageChecklistItem`(mark·mode·phase), `CodeChangeCount`, `RuleLine`, `CatalogDocument`, 스탬프와 이력, `HarnessRecord`(U6·U15의 추가 필드는 선택 필드), 플러그인 기록(`PluginReadIssueReason` 10종과 목록, `PluginComposeStamp`, `HarnessPluginSelection` 4상태, `PluginStageNode`, `PluginContributionKey` 8종, `PluginManifestRecord`, `PluginFolderRecord`), 계약 시험용 `PLUGIN_RECORD_REQUIRED_FIELDS`. 기록 읽기가 채우고 U3~U10이 해석한다.
- **확인 깊이**: `common.ts`·`index.ts`·`records.ts`는 깊이, 나머지는 훑음

### shared-time-rules
- **위치**: `src/shared/time-rules/`(6개 파일)
- **책임**: 경과·대기 시간, 주 나누기, 참여 구간, 레인 요약(C12). 시계 없음, `index.ts`로만 가져옴
- **확인 깊이**: `index.ts`만 깊이

## 웹

### web-api-client
- **위치**: `src/web/api/client.ts`
- **책임**: `/api/v1` GET·쓰기, 10초 제한, 봉투 풀기, `ApiClientError`(messageKey `u1.shell.error.code.<code>`, requestId, details), 호출자 취소(`ApiAbortedError`)
- **확인 깊이**: 깊이

### app-shell
- **위치**: `src/web/app-shell/`(visual/·empty-states/ 제외), `src/web/main.tsx`, `src/web/index.html`
- **책임**: 등록 수집·검증(메시지 키 접두사, 블록 슬롯 중복), history 라우터(`isAppPath`), `ShellLayout`(자체 상단 표시줄 `#atlas-top-bar` + Cloudscape `AppLayout`, 메뉴, 이동 경로, 알림 Flashbar, 분할 패널, 모드 전환 중 대기), `ShellProvider`(`/status` 10초/1초 폴링, `dataVersion`, 오류 알림, 언어, 테마 `applyMode`, 분할 패널 상태), 메시지 카탈로그, 문서 제목, 분 단위 now, 탐색 패널은 1600px 이상에서만 처음에 펼침
- **분할 패널 주인 규칙**(`split-panel-owner.ts`, U19): 순수 함수다. `open(owner)`의 대상은 문자열 id가 등록된 경우 그 등록이고, 없거나 문자열이 아니거나(클릭 이벤트가 넘어온 경우) 모르는 id면 첫 등록(색인 0)이다. 활성 주인이 쓸 수 없게 되면 쓸 수 있는 다른 첫 등록에 넘기고, 없으면 닫는다. 같은 규칙으로 전환 버튼의 대상도 정한다. 셸은 id를 단위 이름과 비교하지 않는다.
- **확인 깊이**: App·registry·router·ShellLayout·shell-context·top-bar.css·split-panel-owner는 깊이, messages·title·document-title·now는 훑음

### visual-kit
- **위치**: `src/web/app-shell/visual/`
- **책임**: 공용 의미 색 31개 의미(phase 5, trace 9, verdict 5, kind 6, series, plugin, delta 3, neutral) + 모델 색 9개 + 에이전트 색 8개를 CSS 변수(`--atlas-g-*`, `--atlas-t-*`)로 제공(`semantic-colors.css`: `:root` 밝게, `body.awsui-dark-mode` 어둡게). `semanticColor`, `modelAgentColor`, `agentColor`. 부품: MetricCard, HeroMetricCard, StatusBadge, DecisionKindBadge, AdoptionBadge, PluginStageBadge, Avatar, Skeleton, Sparkline, TraceGauge, RelativeTime, DeltaChip, EmptyStateKit. 형식 함수. 값 표 `theme-values.ts`는 시험만 가져온다.
- **경계**: 셸 중 `messages.ts`와 `shell-context.tsx`만 가져올 수 있고, 라우터·레지스트리·API·fetch는 금지(ESLint)
- **확인 깊이**: colors·theme-values·semantic-colors.css·index·EmptyStateKit은 깊이, 나머지 부품은 훑음

### empty-states
- **위치**: `src/web/app-shell/empty-states/`
- **책임**: U28 빈 상태. `LazyEmptyState`(진입 쪽, 효과에서 지연 청크를 불러와 상태에 둠, 자리별 오류 경계, 실패는 캐시하지 않음, 불러오기 전과 실패 때는 오늘의 한 줄 문구 유지), `EmptyStates`(지연 청크: 자리 표 11곳 + 문구 → EmptyStateKit)
- **확인 깊이**: LazyEmptyState·EmptyStates는 깊이, places·messages는 훑음

### web-data-hooks
- **위치**: `src/web/u4-decisions-time/slots/use-load.ts`, `src/web/u6-governance/slots/use-load.ts`, `src/web/u3-hierarchy-people/use-request.ts`, `src/web/u9-traceability/api.ts`, `src/web/u5-cost/charts/use-chart-request.ts`, `src/web/u8-reports-analytics/chart-request.ts`, `src/web/u8-reports-analytics/use-report-request.ts`
- **책임**: `key#dataVersion(#tick)`마다 한 번 요청, 이전 키의 답 버리기, 실패 처리(자리 안 / 셸 알림 / 404·400 분리). 같은 모양이 단위마다 따로 있다(쌍둥이 한 쌍 포함).
- **확인 깊이**: 깊이

### web-u1-walking-skeleton
- **위치**: `src/web/u1-walking-skeleton/`
- **책임**: 탐색기 `/explore`(지연 경로), 계층 트리·목록, 분할 패널 상세(`explorer-panel` 청크), F6 포커스 이동
- **등록**: 경로 1, 메뉴 1(순서 20), 분할 패널(owner `EXPLORER_PANEL_OWNER` = `'u1-explorer'`)
- **패널 저장소**(`explorer-panel-state.ts`, U19): 메모리에만 있는 외부 저장소(`useSyncExternalStore`)다. 검증된 선택과 패널이 쓸 데이터 조각을 담는다. 조각은 화면이 이미 받은 답(트리, 목록 `meta.page.total`, 상세)에서만 가져오고, 패널은 다시 요청하지 않는다. 데이터가 오는 중인 선택은 `pending`으로 둔다. 그래서 `useExplorerPanelAvailable`은 "선택이 있거나 불러오는 중"일 때 참이고, 그사이 분할 패널을 다른 주인에게 넘기지 않는다. `verifyExplorerSelection`은 URL 키 중 가장 깊은 것으로 수준(org·project·space·intent)을 정한다. 데이터에 없는 키는 `not-found`다. 팀 수준은 목록 첫 10행까지 담는다. `shouldOpenOnRestore`는 다른 주인이 패널을 열고 있을 때(시연 진행 중 등) URL 복원이 패널을 빼앗지 않게 한다. 화면을 떠나면 저장소를 비운다.
- **확인 깊이**: `register.ts`·`explorer-panel-state.ts`는 깊이, 나머지는 훑음

### web-u2-ingestion
- **위치**: `src/web/u2-ingestion/`
- **책임**: 설정 화면(출처 표·추가 양식·자동 간격, 기준선 부분 자리), 상단 표시줄 설정 메뉴(모드·언어·테마·다시 읽기, 마지막 읽기 시각, 읽지 못한 기록 수), 알림, 외부 저장소
- **등록**: 경로 `/settings`, 메뉴(순서 기본 50), 상단 표시줄(순서 20), 알림 훅
- **확인 깊이**: `register.ts`는 깊이, 나머지는 훑음

### web-u3-hierarchy-people
- **위치**: `src/web/u3-hierarchy-people/`
- **책임**: 대시보드(`/`), 인텐트 목록, 프로젝트·팀 상세, 사람, 조직 지정, 검색 상자, 슬롯 틀(`slots.tsx`: 채우는 단위가 없으면 그리지 않음)
- **등록**: 경로 6, 메뉴 3(10·30·40), 상단 표시줄 검색(순서 10)
- **슬롯 틀**(`slots.tsx`, C13·C26·C42): `SLOT_OWNERS`가 슬롯 id 29개와 채우는 단위를 적는다(u4 11, u5 5, u6 4, u7 2, u8 1, u9 2, u10 4). `useSlot`은 등록 순서에서 처음 찾은 컴포넌트를 쓴다. `NumberSlot`은 `slot-<id>` 래퍼 안에 그리고, `ListSlot`은 카드 목록 슬롯의 항목을 `order` 순서로 쌓는다(`slot-<id>-item`). `useSlotColumns`는 채워진 슬롯만 표 열로 만든다(열 머리는 `headerKey`). 아무도 채우지 않은 슬롯은 아무것도 그리지 않는다.
- **확인 깊이**: `register.ts`·`use-request.ts`·`slots.tsx`는 깊이, 나머지는 훑음

### web-u4-decisions-time
- **위치**: `src/web/u4-decisions-time/`
- **책임**: 인텐트 상세(탭 5개를 `?tab=`에 유지), 의사결정 그래프(SVG, 줌·팬·미니맵·키보드), 피드, 간트, 산출물 패널, 안전한 마크다운(`markdown` 청크), 의사결정 검색, 숫자 슬롯 11개
- **등록**: 경로 2, 메뉴 1(35), 슬롯 11
- **간트 단계 묶음**(`timeline/gantt-groups.ts`, U17): `buildGanttRows`가 만든 행을 한 번 훑어 단계별 묶음을 만든다. 묶음은 행 종류가 아니다. 순서는 initialization → ideation → inception → construction → operation, 그 뒤 마지막에 `other` 하나다. 묶음을 정하는 단계는 플러그인 행이면 노드의 단계, 아니면 행의 단계이고, trim·소문자로 비교한다. 다섯 단계 밖이거나 비어 있으면 `other`(중립 색, 기존 '기타' 문구)다. `stageCount`는 `stage`·`head` 행만 세고(단위 행 제외), 경과 시간도 같은 행의 막대만 더한다. 이름표와 색 의미는 `semanticColor`(`phase.*` / `neutral`)에서 온다.
- **확인 깊이**: `register.ts`·`slots/use-load.ts`·`timeline/gantt-groups.ts`는 깊이, 나머지는 훑음

### web-u5-cost
- **위치**: `src/web/u5-cost/`
- **책임**: 비용 화면(기간·범위를 주소에 유지, 표, 순위, 몫 막대), 차트(`cost-charts` 청크: 도넛·일별 선), 슬롯 5개, 목록 비용 칸 일괄 로더(50키/8,000자)
- **등록**: 경로 1, 메뉴 1(36), 슬롯 5
- **확인 깊이**: `register.ts`·`charts/use-chart-request.ts`는 깊이, 나머지는 훑음

### web-u6-governance
- **위치**: `src/web/u6-governance/`
- **책임**: 플러그인 화면 틀(탭 4개 본문은 `governance-plugins` 청크), 사내 문서 화면, 슬롯 4개
- **등록**: 경로 2, 메뉴 2(37·38), 슬롯 4
- **확인 깊이**: `register.ts`·`slots/use-load.ts`는 깊이, 나머지는 훑음

### web-u7-demo
- **위치**: `src/web/u7-demo/`
- **책임**: 8장면 시연 가이드(공급자 상태, 분할 패널, 강조, 낭독), 샘플 모드 알림, 자기 저장소 배지
- **등록**: 상단 표시줄(30), 분할 패널, 공급자, 알림 훅, 슬롯 2
- **확인 깊이**: `register.ts`는 깊이, 나머지는 훑음

### web-u8-reports-analytics
- **위치**: `src/web/u8-reports-analytics/`
- **책임**: 보고 화면(탭 5개, 기간 선택), 대시보드 히어로 슬롯(delta 칩은 `delta-chip` 청크), 차트(`report-charts` 청크), 히트맵, 플러그인 확산 탭(`plugin-spread` 청크), 내보내기 PNG/PDF(`report-export` 청크)·CSV·Markdown
- **등록**: 경로 1, 메뉴 1(38), 알림 훅, 슬롯 `dashboard.hero`
- **확인 깊이**: `register.ts`·`chart-request.ts`·`use-report-request.ts`는 깊이, 나머지는 훑음

### web-u9-traceability
- **위치**: `src/web/u9-traceability/`
- **책임**: 추적 탭(게이지 3개, 배지, 읽기 문제 상자, 트리), 요약 줄, 추적 목록 `/trace`(행 펼침 마스터-디테일). 모두 지연 로드
- **등록**: 경로 1, 메뉴 1(36), 슬롯 2
- **확인 깊이**: `register.ts`·`api.ts`는 깊이, 나머지는 훑음

### web-u10-value-insights
- **위치**: `src/web/u10-value-insights/`
- **책임**: 가치 지표 자리(boundary.tsx) 5곳과 지연 부품 6개(`value-insights` 청크): 리드 문장, 보증 카드, 절감 카드, 지렛대 줄, 규모 줄, 기준선 설정. 요청 훅은 모듈 캐시(scope#dataVersion), 기준선 저장 뒤 무효화
- **등록**: 경로·메뉴 없음, 슬롯 3 + 카드 목록 슬롯 1(항목 2)
- **확인 깊이**: `register.ts`는 깊이, 나머지는 훑음

## 도구·설정

### vite-config
- **위치**: `vite.config.ts`
- **책임**: 웹 빌드(root `src/web` → `dist/web`, manifest, `assetsInlineLimit 0`, 소스맵 없음), Rolldown 청크 그룹 11개(`markdown`, `report-export`, `cost-charts`, `report-charts`, `explorer-panel`, `governance-plugins`, `plugin-spread`, `value-insights`, `delta-chip`, `empty-states`, `initial`), 개발 서버 `127.0.0.1:5173` + `/api` 프록시
- **확인 깊이**: 깊이

### vitest-config
- **위치**: `vitest.config.ts`
- **책임**: 프로젝트 5개(server, perf, git, memory, web), v8 커버리지(줄 80%), `PATH_TARGETS` 48곳(95%, 소유 단위 목록), 단위 범위 실행 때 그 단위가 소유한 경로만 검사
- **확인 깊이**: 깊이

### check-bundle
- **위치**: `scripts/check-bundle.mjs`, `scripts/check-bundle.d.mts`
- **책임**: Vite manifest로 정적 도달 범위 계산. markdown·report-export 150KB, 진입 gzip 한도 709,610B(678,890 + 30,720), 지연 청크 8개 경로 한도(cost-charts 150KB, report-charts 10,905B, explorer-panel 30,720B, governance-plugins 61,440B, plugin-spread 4,096B, value-insights 30,720B, delta-chip 4,096B, empty-states 4,096B), 진입 금지 문자열 `colorChartsPaletteCategorical`
- **확인 깊이**: 깊이

### build-scripts
- **위치**: `scripts/build.mjs`, `scripts/dev.mjs`, `scripts/make-demo-audit.mjs`
- **책임**: 입력 해시 스탬프로 건너뛰는 빌드, 개발 실행, 결정적 데모 감사 기록 생성·검사
- **확인 깊이**: build·dev는 깊이, make-demo-audit은 훑음

### playwright-e2e
- **위치**: `playwright.config.ts`, `tests/e2e/`
- **책임**: 실제 빌드 + `npm run serve`(포트 4781, 임시 `ATLAS_DATA_DIR`, `ATLAS_DEMO_SELF=off`), chromium, 작업자 1, `ko-KR`, 1280×720, 명세 26개, 헬퍼 5개(axe 위반 0건 밝은·어두운 테마, CSP, 탐색 패널 열기, 콘솔·페이지 오류·4xx/5xx 0건)
- **확인 깊이**: 설정은 깊이, 명세는 훑음

### eslint-boundaries
- **위치**: `eslint.config.js`
- **책임**: typescript-eslint·react·react-hooks 규칙과 모듈 경계(기록 읽기 내부, fs 쓰기, 프로세스, 네트워크, 시계, 런타임 정규식, 단위 간 문, 화면 간 가져오기, 마크다운·내보내기 라이브러리 위치, VisualKit 경계, `awsui-value-large` 금지)
- **확인 깊이**: 훑음(머리 주석과 상수, 일부 블록)

### ci-workflow
- **위치**: `.github/workflows/ci.yml`
- **책임**: `main` 푸시·수동 실행. Node 22·24 `npm run verify`(Playwright 브라우저 캐시), 실패 시 보고서 7일 보관. Node 24 `npm audit --audit-level=high`
- **확인 깊이**: 깊이

### demo-data
- **위치**: `demo/`
- **책임**: 샘플 모드 기록(워크스페이스 5, 플러그인 폴더 4), 시연 안내, 샘플 매핑표, 샘플 카탈로그. 수집 기능의 시험 데이터를 겸한다.
- **확인 깊이**: 훑음(구조만, 기록 파일은 하나씩 열지 않음)
