# 아키텍처 — AIDLC Atlas

> 기준: 커밋 `b4cb37940b37b5c6bff4e3844ded7fcf42c8e57e`, 2026-11-05. 다이어그램은 `flowchart`·`sequenceDiagram`만 쓰고 각 다이어그램 아래에 글 설명을 둔다.

## Architecture Analysis

### System Overview

한 Node.js 프로세스가 (1) 기록 출처를 읽어 메모리 스냅샷을 만들고, (2) `127.0.0.1`에서 Fastify로 `/api/v1` JSON API와 빌드된 React 화면(`dist/web`)을 함께 낸다. 화면은 브라우저에서 API만 부른다. 기능은 작업 단위 U1~U8로 나뉘어, 서버는 `src/server/u<n>-*/register.ts`(라우트 플러그인 하나), 화면은 `src/web/u<n>-*/register.ts`(`UnitRegistration` 하나)로 앱 틀에 끼워진다.

### Architectural Style

**모듈형 모놀리스 + 로컬 단일 사용자 웹앱.** 근거:

- 배포 단위는 npm 패키지 하나, 프로세스 하나(`src/server/main.ts`의 `startServer`).
- 모듈 경계는 ESLint `no-restricted-imports`로 강제된다: 기록 해석은 `record-reader/index.ts`로만, 시간 계산은 `shared/time-rules/index.ts`로만, 다른 단위는 각 단위의 `index.ts`(U4·U5·U6·U7) 또는 `directory.ts`(U3, C11)로만, 앞 단위는 뒤 단위를 가져오지 못한다, 화면은 `src/server`를 가져오지 못하고 `src/shared`만 공유한다.
- 스냅샷은 읽기가 끝날 때 한 번에 바뀌는 불변 값이고(`RereadManager`가 유일하게 교체), 각 단위는 `snapshotId`를 키로 한 캐시 슬롯 하나를 둔다(U3 `U3Cache`, U4 `DecisionIndex`, U5 `CostLedger`, U6 `Governance`, U7 `DemoFeatured`, U8 `ReportsAnalytics`). 요청마다 "스냅샷 id 확인 → 필요한 것 await → id가 그대로인지 다시 확인 → 동기 계산" 순서를 지키고, 5번 실패하면 409 `READ_IN_PROGRESS`.
- 저장 상태는 저장소 밖 앱 데이터 폴더의 JSON 구역 파일뿐이다(설정, 출처, 조직 지정, 사람 매핑표, 카탈로그). 데이터베이스는 없다.

### Component Relationships

```mermaid
flowchart LR
  subgraph Browser["브라우저: src/web"]
    Shell["app-shell: AppLayout, 라우터, 문구, 숫자 자리, 분할 패널"]
    WebUnits["web-u1 ... web-u8: register.ts로 등록된 화면"]
    Client["api-client: /api/v1 GET/POST/PUT/DELETE, 10초 한도"]
  end
  subgraph Server["Node 프로세스: src/server"]
    Main["server-main: 시작 순서, 단위 조립"]
    Http["http-boundary: Host/Origin 검사, CSP, 오류 모양, 정적 파일"]
    Reread["reread-manager: 읽기 하나씩, 스냅샷 교체"]
    Reader["record-reader: C14 기록 해석, 읽기 전용 fs"]
    Snap["snapshot: 불변 스냅샷과 색인"]
    Settings["app-settings: 앱 데이터 폴더 구역 파일"]
    Registry["source-registry: 프로젝트 키, Git 호스팅 동기화"]
    U3S["server-u3: 계층, 사람, C11 DirectoryQuery"]
    U4S["server-u4: 단계 실행, 의사결정, 산출물"]
    U5S["server-u5: 비용 장부"]
    U6S["server-u6: 플러그인, 버전, 문서"]
    U7S["server-u7: 시연 대표 대상"]
    U8S["server-u8: 기간 요약, 분석"]
  end
  subgraph Shared["src/shared"]
    Contracts["shared-contracts: API 모양"]
    Time["shared-time-rules: C12 경과와 대기"]
  end
  Sources[("기록 출처: demo/workspaces, 로컬 폴더, Git 복제본")]
  DataDir[("앱 데이터 폴더: settings, sources, 매핑, 카탈로그, repos")]

  Shell --> WebUnits
  WebUnits --> Client
  Client -->|"HTTP 127.0.0.1"| Http
  Http --> U3S
  Http --> U4S
  Http --> U5S
  Http --> U6S
  Http --> U7S
  Http --> U8S
  Main --> Reread
  Reread --> Reader
  Reread --> Registry
  Reread --> Snap
  Reader --> Sources
  Registry --> DataDir
  Settings --> DataDir
  U3S --> Snap
  U4S --> U3S
  U5S --> U3S
  U6S --> U3S
  U7S --> U4S
  U7S --> U5S
  U8S --> U4S
  U8S --> U5S
  U8S --> U6S
  U8S --> U3S
  U4S --> Time
  U8S --> Time
  WebUnits --> Time
  WebUnits --> Contracts
  U3S --> Contracts
```

글 설명: 브라우저의 앱 틀이 단위 화면들을 등록받아 그리고, 화면은 api-client로만 서버를 부른다. 서버의 http-boundary가 모든 요청을 검사한 뒤 단위 라우트로 넘긴다. 시작과 다시 읽기 때 reread-manager가 source-registry(Git 동기화)와 record-reader(기록 해석)를 거쳐 snapshot을 만들고 한 번에 바꾼다. U3는 스냅샷 위에 조직·사람을 얹어 C11 `DirectoryQuery`로 내놓고, U4·U5·U6는 그것과 스냅샷을 쓴다. U7은 U4·U5의 `index.ts`를, U8은 U3·U4·U5·U6의 문을 쓴다. 경과·대기 계산(C12)은 서버 U4·U8과 화면이 같은 `src/shared/time-rules`를 쓴다. 쓰기는 앱 데이터 폴더에만 일어난다.

### Data Flow

1. **읽기**(시작·다시 읽기·자동 주기·출처/모드 변경): `RereadManager.request(trigger)` → Git 호스팅 출처는 먼저 `GitSync`(시작 때는 네트워크 없음) → `readSources()`가 출처마다 10초 한도·동시 파일 작업 2개로 워크스페이스를 읽음 → `snapshotFromOutcome()`이 프로젝트 키·역할(primary/standby)·기본 계층을 붙여 `buildSnapshot()` → 교체. 커서(바뀐 파일만 다시 읽기)와 Git 캐시는 메모리에만 있고 다음 읽기에 넘긴다.
2. **record-reader가 읽는 것(C14)**: `intents.json`, `aidlc-state.md`(Project Information, Phase Progress, Stage Progress), `audit/<cloneId>.md`(정해진 사건과 필드만), 단계 폴더의 파일 **이름**과 `reviews/review-NN.md` 이름, `construction/<unit>/code-generation/source-manifest.json`의 `writes` 길이, `memory/*.md` 규칙 줄, `knowledge/documentkb/index.json`, 하니스 폴더의 `aidlc-stamp.json`·`settings.json`·`harness.json`, 이 컴퓨터의 `~/.claude/plugins/installed_plugins.json`, `atlas-workspace.json`, `.git/config`의 origin, `repos.json`, Git 이력(감사 기록 첫 커밋 작성자, 표식 파일 이력, 5초 예산).
3. **요청**: 화면 → `apiGet('/…')` → http-boundary 검사 → 단위 라우트가 캐시 슬롯에서 동기 계산 → `{ data, meta }`(meta: dataMode, snapshotId, readAt, partial, failedSources, page). 화면은 10초마다 `/status`를 물어 `snapshotId`가 바뀌면 `dataVersion`을 올리고, 각 화면의 `useRequest`가 다시 부른다.
4. **산출물 내용**: `/intents/:key/outputs/content?path=`는 그 인텐트의 산출물·리뷰 사본 목록에 정확히 있는 경로만, 워크스페이스 안쪽 실제 경로로, 1MB까지 읽는다(`u4-decisions-time/content.ts`).
5. **쓰기**: 설정·출처·조직 지정·매핑표·카탈로그 저장은 구역 파일에 원자적으로 쓰고(임시 파일 → fsync → rename), 저장 뒤 다시 읽기를 예약한다.

### Key Design Decisions

| 결정 | 근거(코드) | 영향 |
|---|---|---|
| 기록 해석을 record-reader 한 곳에 모음(C14, NFR11) | `eslint.config.js` record-reader 규칙, `record-reader/index.ts` 머리 | 새 기록 파일(예: `traceability.json`)은 여기만 고치면 된다. 다른 단위는 C9 모양만 본다 |
| 시간 계산을 `src/shared/time-rules` 한 곳에 둠(C12) | `time-rules/index.ts`, ESLint, 95% 커버리지 기준 | 서버 숫자와 화면 그래프가 같은 값을 쓴다. 새 지표도 여기를 거쳐야 숫자 의미가 같다 |
| 불변 스냅샷 + snapshotId 키 캐시 슬롯 | `snapshot/index.ts`, 각 단위 `index.ts` | 잠금이 없고, 읽기 중에도 직전 결과를 보인다. 메모리에 전체가 있으므로 큰 새 데이터는 메모리 예산을 본다 |
| 앱 틀 확장점(C13): 단위 등록, 숫자 자리, 상단 표시줄 자리, 분할 패널, provider | `app-shell/registry.ts`, `u3-hierarchy-people/slots.tsx` | 새 화면·카드·열은 앱 틀을 고치지 않고 더한다. 채우지 않은 자리는 그리지 않는다 |
| 단위 의존은 앞 단위로만 | ESLint "U1-U7 never import U8" 등 | 새 단위는 번호 순서와 ESLint·Vitest 목록에 함께 더해야 한다 |
| git 프로그램 대신 isomorphic-git, 읽기 전용 fs | `record-reader/git-history.ts`, `source-registry/git/sync.ts` | 저장소 훅·fsmonitor가 실행되지 않는다. 동기화 메모리는 받은 바이트의 약 6배 |
| 127.0.0.1 상수 바인딩, Host/Origin 검사, 엄격한 CSP | `config.ts` `BIND_HOST`, `http/app.ts` | 새 화면 자원(차트, 파비콘)은 같은 출처 파일이어야 한다. CSP 예외는 `font-src data:`, `img-src data:` 둘뿐 |
| 지연 묶음(`markdown`, `report-export`)과 크기 검사 | `vite.config.ts`, `scripts/check-bundle.mjs` | 무거운 화면 의존은 `import()`로 분리하고 150KB(gzip) 기준을 따른다 |

### Improvement Opportunities

- **의미 색 체계 없음**: 색이 CSS·TSX에 하드코딩(47곳)되어 있고 테마별 맵은 U5에만 있다. 페이즈·모델·에이전트 색을 한 모듈(예: `src/web/app-shell/` 아래)로 모으면 다크 모드와 일관성을 함께 얻는다.
- **차트 부품 미사용**: Cloudscape 차트(같은 패키지)는 쓰지 않는다. 도넛·추이 선은 새 의존 없이 쓸 수 있지만 첫 도입이다.
- **시계열 API 없음**: 날짜별 비용, 주간 추이, 요일×시간 활동, 자동 승인 수를 주는 서버 계산이 없다. U4·U5·U8의 기존 캐시 슬롯 위에 더하는 계산(C12를 거쳐)으로 넣을 수 있다.
- **날짜 형식 분산**: 단위마다 `Intl.DateTimeFormat`을 따로 만든다(ko-KR 고정, 브라우저 기본, en-GB, en-US, en-CA). 앱 언어를 받는 공통 형식 함수가 없다.
- **산출물 내용 해석 범위**: 지금은 `source-manifest.json` 하나뿐. 추적 뷰를 위해 `traceability.json`과 build-and-test 결과 해석을 같은 패턴(크기 한도, `cachedFile` 커서, `ReadIssue`)으로 더할 여지가 있다.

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
  P->>C: loadConfig(env), prepareDataDir, openAppSettings
  P->>M: request("startup")
  M->>G: 기존 복제본만 사용 (네트워크 없음)
  M->>R: readSources(sources, cursors, signal)
  R-->>M: ReadOutcome (results, state, fileStats)
  M->>S: snapshotFromOutcome -> buildSnapshot
  M-->>P: idle, get() = 첫 스냅샷
  P->>A: createU3..U8 routes, createApp
  P->>A: listen 127.0.0.1:4780
  P->>M: request("post-startup") Git 호스팅 출처가 있을 때만
```

글 설명: 설정과 앱 데이터 폴더를 먼저 확인하고(저장소 안이면 시작 거부), 네트워크 없이 첫 읽기를 끝낸 뒤에야 서버가 요청을 받는다. 단위 조립은 시간대 하나를 정해 U4·U5·U8에 같이 준다. 바인딩 뒤에 Git 호스팅 동기화를 포함한 두 번째 읽기를 예약한다.

### 2. 인텐트 상세 화면 열기

```mermaid
sequenceDiagram
  participant B as IntentDetailPage
  participant API as api-client
  participant U3 as U3 GET intents by key
  participant U4 as U4 GET stages, events, outputs
  participant IDX as DecisionIndex slot
  participant TR as shared time-rules
  B->>API: fetchIntentDetail, fetchStages, fetchEvents, fetchOutputs (동시에)
  API->>U3: intent detail
  API->>U4: stages / events / outputs
  U4->>IDX: view() (snapshotId + 매핑 버전 키)
  IDX->>IDX: buildTimeline(intent) 처음이면 그 인텐트만
  IDX-->>U4: runs, events, outputs, checklist
  U4-->>API: { data, meta }
  API-->>B: 네 응답
  B->>TR: participationSegments(runs, events, now), intentTotal(runs, now)
  B->>B: DetailContext로 슬롯 6개에 전달 (version, timeline, graph, feed, outputs, documents)
```

글 설명: 상세 화면은 네 요청을 동시에 보내고, 서버 U4는 그 인텐트의 타임라인만 만들어 캐시에 둔다. 참여 구간과 요약 숫자는 브라우저에서 같은 C12 함수로 계산한다. 단계 선택·열린 이벤트·열린 산출물은 주소(`?stage=&unit=`, `?event=`, `?output=`)에 남는다.

### 3. 대시보드와 숫자 자리

```mermaid
sequenceDiagram
  participant D as DashboardPage (U3)
  participant SL as NumberSlot 자리
  participant U3 as U3 GET dashboard
  participant U4 as U4 GET decisions totals and recent
  participant U5 as U5 GET cost summary level org
  D->>U3: fetchDashboard
  U3-->>D: DashboardCounts (개수, 조직 목록)
  D->>SL: dashboard.card.elapsed, .decisions, .cost, dashboard.recentDecisions
  SL->>U4: 경과·대기·사람 결정·AI 리뷰 합계, 최근 5건
  SL->>U5: 앱 전체 비용
  U4-->>SL: Totals / DecisionHit[]
  U5-->>SL: CostSummary
```

글 설명: 대시보드는 자기 숫자를 요청 하나로 그리고, U4·U5가 등록한 자리 부품이 각자 따로 불러온다. 한 자리가 실패하면 그 자리에만 "불러오지 못함"이 보인다.

### 4. 다시 읽기와 화면 갱신

```mermaid
sequenceDiagram
  participant T as TopBar [다시 읽기]
  participant API as POST reload
  participant M as RereadManager
  participant SH as ShellProvider
  participant P as 각 화면 useRequest
  T->>API: reload
  API->>M: request("button") 읽는 중이면 409 busy
  M->>M: Git 동기화 후 readSources, 끝나면 스냅샷 교체
  SH->>SH: GET /status 10초마다 (읽는 중이면 1초)
  SH->>P: snapshotId가 바뀌면 dataVersion + 1
  P->>P: 키에 dataVersion이 들어 있어 다시 요청
```

글 설명: 읽기는 한 번에 하나만 돌고, 읽는 동안 화면은 직전 스냅샷을 보인다. 화면은 상태 폴링으로 스냅샷이 바뀐 것을 알고 다시 부른다.
