# 아키텍처 — AIDLC Atlas

> 기준: 커밋 `431132612904fb096babcba007cd110281d1d578`, 2026-11-09 차분 갱신(U15~U21 반영). 다이어그램은 `flowchart`·`sequenceDiagram`만 쓰고, 각 다이어그램 아래에 글 설명을 둔다.

## Architecture Analysis

### System Overview

Node.js 프로세스 하나가 (1) 기록 출처(샘플 워크스페이스, 등록한 로컬 폴더, Git 호스팅 복제본, 플러그인 폴더 — U15)를 읽어 메모리의 불변 스냅샷을 만들고, (2) `127.0.0.1`에서 Fastify로 `/api/v1` JSON API와 빌드된 React 화면(`dist/web`)을 함께 낸다. 화면은 브라우저에서 API만 부른다. 기능은 작업 단위로 나뉜다: 서버는 U1~U9가 `src/server/u<n>-*/`에, 화면은 U1~U9가 `src/web/u<n>-*/`에 있고, U10~U21은 기존 단위 폴더와 앱 틀을 넓힌 단위다(시험은 `tests/u10~u21-*/`). U15~U21이 더한 새 폴더·파일은 기존 경계 안에 들어갔다: record-reader의 `plugins.ts`·`harness-plugins.ts`(U15), `u6-governance/adoption/judge.ts`(U16), `u4-decisions-time/timeline/plugin-attribution.ts`와 화면 `timeline/gantt-groups.ts`(U17), 앱 틀 `split-panel-owner.ts`와 U1 탐색 패널 파일들(U19), `u9-traceability/trace-state.ts`(U20), `u8-reports-analytics/plugin-spread.ts`(U21).

### Architectural Style

**모듈형 모놀리스 + 로컬 단일 사용자 웹앱.** 근거:

- 배포 단위는 npm 패키지 하나, 프로세스 하나(`src/server/main.ts` `startServer`). 데이터베이스는 없다.
- 모듈 경계는 ESLint(`eslint.config.js`)가 강제한다: 기록 해석은 `record-reader/index.ts`로만, fs는 record-reader 안에서 `safe-fs.ts`로만, 쓰기 fs는 `app-settings/`와 `source-registry/git/`만, 시간 계산은 `shared/time-rules/index.ts`로만, 서버 단위는 앞 번호 단위의 문(U3 `directory.ts`, U4~U7 `index.ts`)만 가져오고 뒤 번호를 가져오지 못한다, 화면은 `src/server`를 가져오지 못하고 `src/shared`만 공유한다, VisualKit은 앱 틀의 messages·shell-context만 가져온다.
- 스냅샷은 읽기가 끝날 때 한 번에 바뀌는 깊게 얼린 값이고(`snapshot/index.ts` `deepFreeze`, `RereadManager`가 유일한 교체 지점), 각 단위는 `snapshotId`를 키로 한 캐시 슬롯을 하나씩 둔다(U3 `U3Cache`, U4 `DecisionIndex`, U5 비용 묶음, U6 `Governance` 판정 — AI-DLC 채택 판정은 슬롯 안에서 첫 kind=aidlc 요청 때 지연 계산(U16), U7 대표 대상, U8 분석·가치 지표, U9 `TraceIndex`). 요청은 "id 확인 → 필요한 것 await → id 그대로인지 확인 → 동기 계산" 순서이고 5번 실패하면 409 `READ_IN_PROGRESS`.
- 화면은 앱 틀이 `import.meta.glob('../u*/register.ts')`로 단위 등록(C13)을 모아 라우트·메뉴·문구·상단 표시줄 자리·숫자 자리·분할 패널·provider를 조립한다. 앱 틀은 단위 이름을 모른다.

### Component Relationships

```mermaid
flowchart LR
  subgraph Browser["브라우저: src/web"]
    Shell["app-shell: AppLayout, 라우터, 문구, 상태 폴링, 분할 패널(여러 등록, owner)"]
    Kit["visual-kit: 의미 색 28, MetricCard, 배지(채택·플러그인 단계 포함), 게이지, 상대 시간"]
    WebUnits["web-u1 ... web-u9: register.ts로 등록된 화면과 숫자 자리"]
    Client["api-client: /api/v1, 10초 한도"]
  end
  subgraph Server["Node 프로세스: src/server"]
    Main["server-main: 시작 순서, 단위 조립"]
    Http["http-boundary: Host/Origin, CSP, 오류 모양, 정적 파일"]
    Reread["reread-manager: 읽기 하나씩, 스냅샷 교체"]
    Reader["record-reader: C14/C18 기록 해석, 읽기 전용 fs"]
    Snap["snapshot: 불변 스냅샷과 색인"]
    Settings["app-settings: 앱 데이터 폴더 구역 파일"]
    Registry["source-registry: 프로젝트 키, 출처 역할, Git 동기화"]
    U3S["server-u3: 계층, 사람, C11"]
    U4S["server-u4: 단계 실행, 의사결정, 산출물"]
    U5S["server-u5: 비용 장부"]
    U6S["server-u6: 카탈로그, 적용 판정(사내 도구 + AI-DLC), 버전, 문서"]
    U7S["server-u7: 시연 대표 대상"]
    U8S["server-u8: 보고, 분석, 핵심 지표"]
    U9S["server-u9: 추적 사슬"]
  end
  subgraph Shared["src/shared"]
    Contracts["shared-contracts: API 모양"]
    Time["shared-time-rules: C12 경과와 대기"]
  end
  Sources[("기록 출처: demo/workspaces, 로컬 폴더, Git 복제본, 플러그인 폴더(demo/plugins 포함)")]
  DataDir[("앱 데이터 폴더: 설정, 출처, 매핑, 조직 지정, 카탈로그, repos/")]
  ClaudeHome[("~/.claude/plugins/installed_plugins.json")]

  Shell --> WebUnits
  WebUnits --> Kit
  WebUnits --> Client
  Client -->|"HTTP 127.0.0.1"| Http
  Http --> U3S
  Http --> U4S
  Http --> U5S
  Http --> U6S
  Http --> U7S
  Http --> U8S
  Http --> U9S
  Main --> Reread
  Reread --> Registry
  Reread --> Reader
  Reread --> Snap
  Reader --> Sources
  Reader --> ClaudeHome
  Registry --> DataDir
  Settings --> DataDir
  U3S --> Snap
  U4S --> U3S
  U5S --> U3S
  U6S --> U3S
  U6S --> Settings
  U7S --> U4S
  U7S --> U5S
  U8S --> U3S
  U8S --> U4S
  U8S --> U5S
  U8S --> U6S
  U9S --> U3S
  U9S --> Reader
  U4S --> Time
  U8S --> Time
  WebUnits --> Time
  WebUnits --> Contracts
```

글 설명: 브라우저의 앱 틀이 단위 화면을 등록받아 그리고, 화면은 api-client로만 서버를 부른다. 서버의 http-boundary가 모든 요청을 검사한 뒤 단위 라우트로 넘긴다. 시작·다시 읽기 때 reread-manager가 source-registry(Git 동기화, 출처 역할)와 record-reader(기록 해석)를 거쳐 snapshot을 만들고 한 번에 바꾼다. U3는 스냅샷 위에 조직·사람을 얹어 C11 `DirectoryQuery`로 내놓고 U4·U5·U6·U8·U9가 그것을 쓴다. U6는 앱 데이터 폴더의 카탈로그 구역을 읽고 쓴다. U9만 요청 때 record-reader의 `readIntentTrace`로 추적 파일을 직접 읽는다(시작 때는 읽지 않음). 쓰기는 앱 데이터 폴더와 Git 복제본에만 일어난다.

### Data Flow

1. **읽기**(시작·`[다시 읽기]`·자동 주기·출처/모드 변경): `RereadManager.request(trigger)` → Git 호스팅 출처는 먼저 `GitSync`(시작 때는 네트워크 없음, 동시 3개) → `readSources()`가 출처마다 10초·동시 파일 작업 2개로 워크스페이스를 읽는다 → `snapshotFromOutcome()`이 프로젝트 키(`projectKeyFor`)·역할(실제 모드에서 같은 키의 primary/standby, `assignRoles`)·기본 계층(`buildBaseDirectory`)을 붙여 `buildSnapshot()` → 교체. 커서(바뀐 파일만 다시 읽기)와 Git 캐시는 메모리에만 있다. 실제 모드에서는 primary 출처의 워크스페이스만 스냅샷에 남는다.
2. **record-reader가 읽는 것(C14)**: 루트의 `atlas-workspace.json` 표식 → `.git/config` origin, `repos.json`(JSONC), 하니스 폴더(`.claude`, `.kiro`, `.codex`, `.cursor`, `.aidlc`), 스페이스마다 `intents/intents.json` → 기록 폴더의 `aidlc-state.md`(State Version 8만; Project Information의 Scope·Start Date, Phase Progress, Stage Progress 체크리스트와 `### <PHASE> PHASE` 묶음) → `audit/*.md`(정해진 사건만, 바이트 단위 이어 읽기) → 단계 폴더의 파일 **이름**과 `reviews/review-NN.md` 이름 → `construction/<unit>/code-generation/source-manifest.json`의 `writes` 길이, `memory/{org,team,project}.md`·`memory/phases/*.md` 규칙 줄, `knowledge/documentkb/index.json`, 하니스마다 `tools/data/aidlc-stamp.json`·`settings.json`(`enabledPlugins`)·`tools/data/harness.json`(`plugins` → `HarnessPluginSelection`: absent-file/no-key/list/unreadable, U15), `.claude`만 `tools/data/plugin-compose-*.json`(합성 도장, 200개·16KB 한도)·`stage-graph.json`(2MB, `plugin` 필드가 있는 노드만, U15 `harness-plugins.ts`), 로컬 출처면 `~/.claude/plugins/installed_plugins.json`, Git 이력(감사 파일 첫 커밋 작성자, 표식 파일 이력, 5초 예산). **플러그인 폴더 출처(C31)**는 워크스페이스가 아니라 `readPluginSource`(`plugins.ts`)로 읽는다: 1단계 자식 폴더의 `.aidlc-plugin/plugin.json`(64KB)과 `stages/<phase>/*.md`·`contributions/<phase>/*.md` frontmatter 머리 16KB만, 후보 1,000개·매니페스트 200개 한도, 루트 밖 심링크 거부, 결과는 `Snapshot.pluginFolders`.
3. **C18 추적 읽기(U9, 요청 때)**: 인텐트 기록 폴더 아래 고정 경로의 `traceability.json`(Inception 4단계, 단위마다 5단계)과 `construction/build-and-test/build-and-test-summary.md`의 `## Target Verification Matrix` 표. 파일 1MB·요약 2MB·파일 200개·인텐트 16MB·10초 한도.
4. **요청**: 화면 → `apiGet('/…')` → http-boundary 검사 → 단위 라우트가 캐시 슬롯에서 동기 계산 → `{ data, meta }`(meta: dataMode, snapshotId, readAt, partial, failedSources, 필요하면 page). 화면은 10초(읽는 중 1초)마다 `/status`를 물어 `snapshotId`가 바뀌면 `dataVersion`을 올리고, 화면의 요청 훅이 다시 부른다.
5. **쓰기**: 설정·출처·조직 지정·매핑표·카탈로그 저장은 구역 파일에 원자적으로 쓰고(임시 파일 → fsync → rename → 폴더 fsync), 구역마다 직렬화한다. 토큰 값이 들어간 저장은 거부한다(`app-settings/secret-guard.ts`).

### Key Design Decisions

| 결정 | 근거(코드) | 영향 |
|---|---|---|
| 기록 해석을 record-reader 한 곳에 모음(C14, NFR11.1) | `eslint.config.js` 머리 주석, `record-reader/index.ts` | 새 기록 파일(예: `plugin-compose-*.json`, `stage-graph.json`, 플러그인 폴더)은 record-reader에만 해석을 더하고, 다른 단위는 `shared/contracts`의 모양만 본다 |
| 시간 계산을 `src/shared/time-rules` 한 곳에 둠(C12) | `time-rules/index.ts`, ESLint, 95% 경로 목표 | 서버 숫자와 화면 간트·그래프가 같은 값을 쓴다 |
| 불변 스냅샷 + snapshotId 키 캐시 슬롯 | `snapshot/index.ts`, 각 단위 `index.ts` | 잠금이 없고 읽기 중에도 직전 결과를 보인다. 전체가 메모리에 있으므로 새 데이터는 메모리 예산을 본다 |
| 앱 틀 확장점(C13): 등록, 숫자 자리 25개, 상단 표시줄 순서, 분할 패널, provider | `app-shell/registry.ts`, `u3-hierarchy-people/slots.tsx` | 새 화면·카드·열은 앱 틀을 고치지 않고 더한다. 채우지 않은 자리는 그리지 않는다. **분할 패널은 U19(C36)부터 여러 등록**: 선택 필드 `id`·`useAvailable`·`switchLabel`, `open(owner?)`와 `activeOwner`, owner 판정·인계는 순수 `split-panel-owner.ts`(마지막에 연 쪽이 사용, 활성 주인이 비가용해지면 인계 또는 닫기) |
| 단위 의존은 앞 번호로만(서버) | ESLint "U1-U7 never import U8" 등 | 새 서버 단위·기능은 번호 순서와 ESLint·Vitest 목록을 함께 맞춘다 |
| 플러그인 적용은 커밋된 기록만, Claude Code만 판정 | `u6-governance/rules/status.ts`(사내 도구: `settings.json` `enabledPlugins`), `u6-governance/adoption/judge.ts`(AI-DLC: 합성 도장 + `harness.json` `plugins`가 권위, stage-graph 노드는 반대 증언 집계만) | 설치·적용 경로가 없다. 다른 하니스는 unknown. 두 판정은 모두 record-reader가 읽어 둔 스냅샷 값만 쓰고 요청 때 파일을 읽지 않는다 |
| git 프로그램 대신 isomorphic-git, 읽기 전용 fs | `record-reader/git-history.ts`, `source-registry/git/sync.ts` | 저장소 훅·fsmonitor가 실행되지 않는다 |
| 127.0.0.1 상수 바인딩, Host/Origin 검사, 엄격한 CSP | `config.ts`, `http/app.ts` | 새 화면 자원은 같은 출처여야 한다. CSP 예외는 `font-src data:`, `img-src data:` 둘뿐 |
| 지연 묶음과 크기 검사 | `vite.config.ts` 그룹, `scripts/check-bundle.mjs` | 무거운 화면 의존과 탭 본문은 `import()`로 나누고 한도를 지킨다. 그룹 8개: `markdown`, `report-export`, `cost-charts`, `report-charts`, `explorer-panel`(U19), `governance-plugins`(U16), `plugin-spread`(U21), `initial` |

### Improvement Opportunities

(직전 인텐트가 해소한 항목은 지웠다: 분할 패널 공유 → U19 C36, 플러그인 채택 근거·카탈로그 출처 → U15·U16, 숫자 카드 일원화 → U18, 간트 묶음 → U17.)

- **탐색 트리 요청 수**: `loadTree`가 조직·프로젝트마다 요청을 낸다. 한 번에 트리를 주는 API가 있으면 화면 재구성 때 단순해진다(U19 뒤에도 그대로).
- **U6 index 크기**: `server/u6-governance/index.ts`가 1,242줄(사내 도구 판정 + U16 AI-DLC 지연 판정이 한 파일). 다음에 U6를 고칠 때 나눌 후보.
- **비슷한 요청 훅 여러 벌**: U3 `use-request.ts`, U4·U6 `slots/use-load.ts`, U9 `api.ts` `useLoad`, U1 `panel-request.ts`(오류를 패널 안에만 두는 의도적 변형), U5·U8 차트 훅 — dataVersion·오류 보고 동작이 미묘하게 다르다.
- **가치 파생 지표의 자리**: 이번 인텐트(261109-value-metrics)가 쓸 원천은 이미 서버에 있다 — 시간은 `shared/time-rules`(C12)와 U4 StageRun, 비용은 U5 장부, 의사결정·지적 처리(dispositions)는 U4 색인, 추적 사슬·상태는 U9(`chain/`, `trace-state.ts`), 거버넌스·채택 판정은 U6(`rules/`, `adoption/judge.ts`, C34). U8 `value-metrics/`가 이런 값을 묶는 선례(핵심 지표 4개 + 8주)라서, 새 파생 지표는 U8 패턴(순수 계산 + snapshotId 슬롯 + no-store 응답)을 따르는 것이 자연스럽다.

## Interaction Diagrams

### 1. 시작과 첫 스냅샷

```mermaid
sequenceDiagram
  participant P as main.ts startServer
  participant C as config / app-settings
  participant M as RereadManager
  participant G as GitSync
  participant R as record-reader readSources
  participant S as snapshot
  participant A as http createApp
  P->>C: loadConfig(env), resolveDataDir, prepareDataDir, openAppSettings
  P->>M: request("startup")
  M->>G: 기존 복제본만 사용 (네트워크 없음)
  M->>R: readSources(sources, cursors, signal)
  R-->>M: ReadOutcome (results, state, fileStats)
  M->>S: snapshotFromOutcome -> buildSnapshot
  M-->>P: idle, get() = 첫 스냅샷
  P->>A: createU3..U9 routes, createApp
  P->>A: listen 127.0.0.1:4780
  P->>P: u9.start() 스냅샷 감시
  P->>M: request("post-startup") 실제 모드에 Git 호스팅 출처가 있을 때만
```

글 설명: 설정과 앱 데이터 폴더를 먼저 확인하고(저장소 안이면 시작 거부), 네트워크 없이 첫 읽기를 끝낸 뒤에야 서버가 요청을 받는다. 시간대 하나를 정해 U4·U5·U8에 같이 준다. 바인딩 뒤에 U9 감시를 시작하고, Git 호스팅 동기화를 포함한 두 번째 읽기를 예약한다.

### 2. 플러그인 적용 현황 판정

```mermaid
sequenceDiagram
  participant W as StatusTab (web-u6)
  participant API as GET plugin-status
  participant G as Governance (server-u6)
  participant CS as CatalogStore
  participant D as U3 listProjects (C11)
  participant RR as 스냅샷의 HarnessRecord
  W->>API: orgKey, projectKey, page
  API->>G: statusPage(query)
  G->>CS: 현재 모드의 카탈로그 미러 (catalog 또는 catalog-demo, 샘플 기본값 demo/plugin-catalog.json)
  G->>D: listProjects() 프로젝트, 조직, 출처 목록
  G->>G: snapshotId 다시 확인
  G->>RR: 프로젝트의 클론별 harnesses (enabledPlugins, disabledPlugins, installedHere, stamp)
  G->>G: chooseRepresentatives, harnessLines, judgeCell (Claude Code만), summarizeRow
  G-->>API: 50개 프로젝트 행, 칸마다 하니스 줄 코드, 확인 불가 이유별 수
  API-->>W: data + meta
```

글 설명: 위 흐름은 **사내 도구** 판정이다. 판정 슬롯 키는 `snapshotId | 카탈로그 updatedAt | 데이터 모드`다. 카탈로그 항목 × 프로젝트 × 하니스 줄마다 상태(켜짐·설치됨-꺼짐·미적용·확인 불가·제공 안 함)를 `Uint8Array`에 담아 두고, 페이지 요청은 그 배열에서 잘라 낸다. 하니스 설정은 record-reader가 시작·다시 읽기 때 읽어 둔 값이고, 요청 때 파일을 읽지 않는다. U16이 더한 **AI-DLC** 판정은 같은 슬롯의 별도 필드 묶음으로, 첫 `?kind=aidlc` 또는 `GET /aidlc-plugins` 요청 때 지연 계산한다(`adoption/judge.ts`의 6행 첫-일치 표; 카탈로그는 `Snapshot.pluginFolders`의 매니페스트, 근거는 합성 도장 + `harness.json` `plugins` 선택, 상태에 `composed-disabled` 추가, 판정 실패는 슬롯에 남지 않음). 질의 없는 `/plugin-status` 응답은 바이트 단위로 이전과 같고(C33), U8 조직 비교·플러그인 확산은 `Governance.aidlcAdoption`(C34) 요약을 쓴다.

### 3. 인텐트 상세와 간트

```mermaid
sequenceDiagram
  participant B as IntentDetailPage (web-u4)
  participant API as api-client
  participant U3 as U3 GET intents by key
  participant U4 as U4 GET stages, events, outputs
  participant IDX as DecisionIndex 슬롯
  participant GR as buildGanttRows
  participant TR as shared time-rules
  B->>API: 네 요청 동시에 (detail, stages, events, outputs)
  API->>U3: intent detail
  API->>U4: stages (runs + meta.checklist) / events / outputs
  U4->>IDX: view() snapshotId + 매핑 버전 키
  IDX->>IDX: buildTimeline(intent) 처음이면 그 인텐트만
  U4-->>B: runs, checklist, events, outputs
  B->>B: ?tab= 으로 탭 선택 (summary, timeline, decisions, outputs, trace)
  B->>GR: timeline 탭: runs, checklist, now
  GR->>TR: runTotal, runWaits
  GR-->>B: 단계 행 (Construction은 머리 행 + 단위 행), 페이즈 색 의미, 축
```

글 설명: 상세 화면은 네 요청을 한 번만 보내고 탭을 바꿔도 다시 부르지 않는다. 간트 행은 상태 파일 체크리스트 순서이고, 페이즈는 체크리스트의 페이즈 묶음에서 온다. U17부터 서버는 `buildTimeline` 안에서 그 인텐트의 `.claude` stage-graph 플러그인 노드를 slug로만 이어 `StageRun.pluginAttribution`과 `meta.pluginStages`(C35)를 채우고(`timeline/plugin-attribution.ts`, `/events`·`/outputs`는 바이트 단위 불변), 화면은 `gantt-groups.ts`가 행을 다섯 페이즈 순서 + 마지막 "기타" 묶음으로 접기/펼치기 머리(⬢, 플러그인 색 테두리, "(지금 꺼짐)" 배지)를 만든다. 체크리스트에만 있는 플러그인 단계는 막대 없는 행이고 축·키보드 이동이 건너뛴다. 다섯 페이즈 밖이면 `neutral`("기타")이다. 비용·버전·문서·추적은 숫자 자리(C26)로만 들어온다.

### 4. 탐색 화면과 시연 가이드의 분할 패널

```mermaid
sequenceDiagram
  participant E as ExplorerPage (web-u1, 지연 라우트)
  participant ST as explorer-panel-state (공유 저장)
  participant L as ShellLayout (app-shell)
  participant SC as ShellProvider SplitPanelState + activeOwner
  participant G as GuideProvider (web-u7)
  participant API as api-client
  E->>API: loadTree: /orgs, 조직마다 /orgs/:orgKey/projects, 프로젝트마다 /projects/:projectKey/spaces
  E->>API: /intents?orgKey&projectKey&spaceKey&page 또는 /intents/:intentKey
  E->>ST: 검증된 선택 + 수준별 데이터 조각 저장
  E->>SC: 사용자 선택 시 useSplitPanel().open("u1-explorer")
  G->>SC: useSplitPanel().open("u7-demo") [시연 시작, 장면 이동]
  L->>SC: open + activeOwner 읽기
  L->>L: split-panel-owner.ts activeIndex = 마지막에 연 쪽의 패널을 그림
  L->>L: 가려진 쪽 useAvailable()이 true면 전환 버튼 (switchLabel)
```

글 설명: U19부터 탐색은 마스터-디테일이다. 트리는 본문 좌측 페인(기본 280px, CSS resize)이고 사이드바는 메뉴만 남는다. 선택 상태는 주소 질의가 원천이며, 검증된 선택과 패널이 쓸 데이터 조각은 `explorer-panel-state.ts`(useSyncExternalStore)에 복사되어 패널(`ExplorerPanelBoundary` → 지연 `ExplorerDetailPanel`, `explorer-panel` 청크)이 재요청 없이 그린다(진행 중 수만 기존 `/intents?…&status=in-flight`의 total 재사용). 분할 패널 자체는 앱에 하나지만 여러 단위가 등록하고(C36), 마지막에 `open(owner)`를 부른 쪽이 쓴다 — 주소 복원·이력 이동은 열린 패널의 다른 주인(진행 중 시연)을 빼앗지 않고, 활성 주인이 비가용해지면 다른 가용한 쪽에 인계하거나 닫는다. 시연 가이드의 진행 상태(`running`)는 패널 열림과 분리되어 패널을 닫아도 시연은 계속된다. 사이드바는 화면 폭 1600px 미만이면 접힌 채 시작한다(`ShellLayout.tsx`의 matchMedia 1회 읽기, U21).

### 5. 다시 읽기와 화면 갱신

```mermaid
sequenceDiagram
  participant T as 상단 [설정] 메뉴의 다시 읽기
  participant API as POST reload
  participant M as RereadManager
  participant SH as ShellProvider
  participant P as 각 화면 요청 훅
  T->>API: reload
  API->>M: request("button") 읽는 중이면 409 busy
  M->>M: Git 동기화 후 readSources, 끝나면 스냅샷 교체
  SH->>SH: GET /status 10초마다 (읽는 중 1초)
  SH->>P: snapshotId가 바뀌면 dataVersion + 1
  P->>P: 키에 dataVersion이 있어 다시 요청
```

글 설명: 읽기는 한 번에 하나만 돌고, 읽는 동안 화면은 직전 스냅샷을 보인다. 모드를 바꾸는 중에는 앱 틀이 이전 모드의 데이터를 숨기고 "데이터 모드를 바꾸는 중…"을 보인다.
