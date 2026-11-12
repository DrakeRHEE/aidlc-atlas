# 아키텍처 — AIDLC Atlas

> 기준: 커밋 `6efaec8`, 2026-11-12 전체 재스캔. 깊이 확인한 범위는 `reverse-engineering-timestamp.md`의 Scope of Analysis를 따른다. 단위 폴더 안쪽의 세부(예: u6·u8·u9의 계산 규칙)는 머리 주석을 기준으로 적었다.

## Architecture Analysis

### System Overview

한 프로세스로 도는 **로컬 모놀리스**다. Node 22+의 Fastify 서버가 기록을 읽고, 계산하고, JSON API(`/api/v1`)와 빌드된 React SPA(`dist/web`)를 함께 내준다. 데이터베이스는 없다. 상태는 세 곳에만 있다.

1. **메모리 스냅샷**: 다시 읽기 한 번의 결과를 깊게 얼린(deepFreeze) 객체. 요청은 잠금 없이 이것을 읽는다(`src/server/snapshot/index.ts`).
2. **앱 데이터 폴더**: 운영체제별 사용자 폴더(`~/Library/Application Support/aidlc-atlas` 등)에 섹션 JSON 파일로 저장. 원자적 쓰기(임시 파일 → fsync → rename)를 쓴다(`app-settings/sections.ts`).
3. **Git 호스팅 복제본**: 앱 데이터 폴더의 `repos/<sourceId>/`. 완료 표식 파일(`.atlas-sync-ok`)이 있을 때만 읽는다(`source-registry/git/sync.ts`).

### Architectural Style

**계층형 모듈러 모놀리스 + 플러그인식 단위 등록**이다. 근거는 다음과 같다.

- 서버: `main.ts`가 단위마다 `createUx()`로 "문(door)" 객체를 만들고, 각 단위의 라우트를 Fastify 플러그인으로 `createApp({ routes })`에 넘긴다. 공통 훅(Host/Origin 검사, 보안 헤더, 오류 모양)은 `http/app.ts` 한 곳에만 있고, 단위는 이를 바꾸지 않는다(C13).
- 웹: 셸은 `import.meta.glob('../u*/register.ts')`로 단위 등록을 모은다(`app-shell/registry.ts`). 단위 이름을 모르는 셸이 경로·메뉴·상단 표시줄·슬롯·분할 패널·공급자를 조립한다.
- 경계: 단위 사이의 의존은 정해진 문 파일로만 허용되고 ESLint `no-restricted-imports`로 강제된다(`eslint.config.js`). 예: 기록 해석은 `record-reader/index.ts`로만, 계층·사람은 `u3-hierarchy-people/directory.ts`(C11)로만, 비용은 `u5-cost/index.ts`로만.
- 의존 방향: record-reader → snapshot → reread → U3 → U4/U5/U6 → U7/U8 → U9 → U10. 뒤 단위가 앞 단위의 문을 쓰고, 반대 방향 가져오기는 막혀 있다.

폴더 이름의 `u1`~`u10`은 **첫 인텐트의 단위 번호**다. 이후 인텐트의 작업 단위(U11~U28)는 새 폴더를 만들지 않고 기존 폴더 안에 들어갔다(예: U12 히어로 → `server/u8-reports-analytics/value-metrics/`, U23 가치 지표 → `server/u10-value-insights/`, U24 → `web/u10-value-insights/`, U22·U28 시각 키트 → `web/app-shell/visual/`·`empty-states/`).

### Component Relationships

```mermaid
flowchart LR
  subgraph Browser["브라우저 (src/web)"]
    Shell["app-shell<br/>App · ShellLayout · shell-context"]
    Units["화면 단위 u1~u10<br/>register.ts"]
    VK["visual-kit · empty-states"]
    Client["api/client.ts"]
    Units --> Shell
    Units --> VK
    Units --> Client
    Shell --> Client
  end
  subgraph Server["Node 서버 (src/server)"]
    HTTP["http/app.ts<br/>Host·Origin·CSP·오류"]
    Routes["단위 routes.ts<br/>u1~u10"]
    Doors["단위 문<br/>U3 directory · U4~U10 index"]
    Reread["reread/manager.ts"]
    Snap["snapshot"]
    Reader["record-reader<br/>safe-fs · cursor · trace"]
    Settings["app-settings<br/>섹션 파일"]
    Registry["source-registry<br/>Git 동기화"]
    HTTP --> Routes --> Doors
    Doors --> Snap
    Doors --> Settings
    Reread --> Reader
    Reread --> Snap
    Reread --> Registry
    Reread --> Settings
    Doors -->|"U9 추적 지연 읽기"| Reader
  end
  Shared["src/shared<br/>contracts · time-rules"]
  Client -->|"HTTP /api/v1"| HTTP
  Units -.-> Shared
  Doors -.-> Shared
  Reader -->|"읽기 전용"| FS[("워크스페이스 기록<br/>demo/ · 등록 폴더 · 복제본")]
  Settings -->|"원자적 쓰기"| Data[("앱 데이터 폴더")]
  Registry -->|"HTTPS"| GitHost[("Git 호스팅")]
```

텍스트 대체: 브라우저 쪽 화면 단위(u1~u10)는 셸에 등록되고, 시각 키트를 쓰며, `api/client.ts`로 서버의 `/api/v1`을 부른다. 서버 쪽 `http/app.ts`가 공통 검사를 하고 단위 라우트로 넘긴다. 라우트는 단위의 문 객체를 거쳐 메모리 스냅샷과 앱 설정을 읽는다. 다시 읽기 관리자는 기록 읽기 모듈로 워크스페이스 기록을 읽고, 스냅샷을 만들어 바꿔 넣고, Git 호스팅 출처를 동기화한다. U9 추적은 요청이 올 때 기록 읽기 모듈로 추적 파일을 직접 읽는다. 서버와 화면은 `src/shared`의 계약과 시간 규칙을 함께 쓴다.

### 서버 단위 의존 (문을 통한 호출)

```mermaid
flowchart TB
  RR["record-reader"] --> SN["snapshot / reread"]
  SN --> U3["U3 계층·사람<br/>directory.ts (C11)"]
  U3 --> U4["U4 의사결정·시간<br/>DecisionIndex"]
  U3 --> U5["U5 비용<br/>CostLedger"]
  U3 --> U6["U6 거버넌스<br/>Governance"]
  U4 --> U7["U7 시연"]
  U5 --> U7
  U4 --> U8["U8 보고·분석<br/>+ ValueMetrics(히어로)"]
  U5 --> U8
  U6 --> U8
  U3 --> U9["U9 추적<br/>TraceIndex"]
  RR --> U9
  U4 --> U10["U10 가치 지표<br/>ValueInsights"]
  U5 --> U10
  U8 --> U10
  U9 --> U10
  U3 --> U10
```

텍스트 대체: 기록 읽기 결과로 스냅샷이 만들어지고, U3가 그 위에 계층과 사람을 만든다. U4·U5·U6는 U3의 문(C11)을 쓴다. U7은 U4·U5를, U8은 U4·U5·U6를 쓴다. U9는 U3와 기록 읽기 모듈을 쓴다. U10은 U3·U4·U5·U8(핵심 지표 함수)·U9를 쓴다. U6과 U7은 U10이 쓰지 않는다.

### Data Flow

1. **시작**(`main.ts`): 설정 읽기 → 앱 데이터 폴더 확인·생성 → 섹션 파일 열기 → 다시 읽기 관리자 생성 → `request('startup')`(네트워크 없음) → 첫 스냅샷이 끝날 때까지 대기 → 단위 생성(U3→U4→U5→U6→U9→U8→U10 순) → `127.0.0.1:<port>` 바인딩 → U9 감시 시작 → 실제 모드에 Git 출처가 있으면 `post-startup` 다시 읽기.
2. **다시 읽기**(`reread/manager.ts`): 한 번에 하나만 돈다. 계기는 startup, post-startup, button(진행 중이면 409), auto(진행 중이면 건너뜀, 기본 5분), sources-change, mode-change(진행 중인 읽기에 중지 신호)다. Git 출처 동기화(동시 3개) → 활성 출처 목록 → `readSources`(출처마다 동시 파일 작업 2개, 10초 제한, Git 이력 5초 예산) → `snapshotFromOutcome`(프로젝트 키 → 역할 primary/standby → 계층 → 스냅샷) → 끝에서 한 번 바꿔 넣기. 모든 출처가 실패하면 이전 스냅샷을 유지한다(모드가 바뀐 경우는 빈 스냅샷).
3. **파일 커서**: 감사 파일은 크기와 mtime이 같으면 열지 않고, 커지고 앞부분 SHA-256이 같으면 이어서 읽는다. 다른 파일은 크기와 mtime이 같으면 이전 해석 결과를 재사용한다. 커서는 메모리에만 있어 재시작하면 처음부터 읽는다(`record-reader/cursor.ts`).
4. **요청 처리**: 라우트 → 단위 문의 `view()`가 "snapshotId 읽기 → 필요한 문 await → id 비교 → 같으면 동기 계산, 다르면 최대 5번 재시도 → 409". 결과는 `snapshotId`(+ 매핑·지정 버전 등)를 키로 한 슬롯에 캐시된다.
5. **화면**: `shell-context.tsx`가 `/status`를 10초마다(읽는 중이나 모드 전환 중에는 1초마다) 묻는다. `meta.snapshotId`가 바뀌면 `dataVersion`이 올라가고, 각 화면 훅이 `key#dataVersion`으로 다시 요청한다.

### Key Design Decisions

| 결정 | 근거·영향 |
|---|---|
| 기록 해석은 `record-reader`만, 파일 접근은 `safe-fs.ts`만 | 읽기 전용 보장(`open`은 늘 `'r'`), 실제 경로가 루트 밖이면 거부(`OutsideRootError`). ESLint로 강제 |
| 출처 하나 때문에 전체가 던지지 않음 | 출처마다 `ok`/`failed` 결과값. 부분 실패는 `meta.partial`과 `failedSources`로 화면에 알림 |
| 스냅샷 deepFreeze + 끝에서 한 번 교체 | 요청이 잠금 없이 일관된 데이터를 본다. 교체 지점은 `RereadManager` 한 곳 |
| 단위 문 + "같은 스냅샷 확인 후 동기 계산" | 여러 문의 결과가 서로 다른 스냅샷에서 섞이지 않게 함(최대 5번, 그 뒤 409) |
| isomorphic-git만 사용, 쓰기 함수는 던지게 | Git 프로그램·훅·fsmonitor 실행 위험 제거(`git-history.ts` `createReadOnlyGitFs`) |
| 127.0.0.1 고정 + Host/Origin 허용 목록 + CSP | 인증 없이 로컬 전용. 개발 모드(`ATLAS_DEV=1`)만 Vite 5173 출처를 더 허용 |
| 시간 계산은 `shared/time-rules` 한 곳 | 서버 숫자와 화면 그래프가 같은 규칙. 시계를 읽지 않음(`now`는 인자) |
| 웹 지연 청크 + 진입 묶음 gzip 한도 | `vite.config.ts` 청크 그룹 11개(지연 청크 10 + `initial`), `check-bundle.mjs`가 진입 709,610B와 청크별 한도를 검사 |
| 공용 의미 색을 CSS 변수로 | 화면은 `var(--atlas-g-*)`/`var(--atlas-t-*)`만 쓴다. 값 표는 시험 전용 `theme-values.ts` |
| 판정 규칙은 순수 파일로 분리 | 채택 판정(`u6 adoption/judge.ts`), 플러그인 단계 귀속(`u4 timeline/plugin-attribution.ts`), 추적 상태(`u9 trace-state.ts`), 플러그인 확산(`u8 plugin-spread.ts`), 간트 묶음·분할 패널 주인·탐색기 선택 검증(웹)이 파일·시계 없이 값만 받는 함수다. 문 파일은 입력을 모아 이 함수들을 부르고, 각 파일은 경로별 95% 커버리지 목표로 지킨다 |
| 화면 간 공유 대신 슬롯 | 대시보드·상세 화면은 슬롯 id만 두고, 다른 단위가 `register.ts`로 채운다(ESLint가 화면 간 가져오기를 막음) |

### Improvement Opportunities

- **바뀐 것 없는 다시 읽기에도 새 snapshotId**: `restampSnapshot`(이전 데이터 재사용, 새 id)마저 쓰지 않는다. 내용 지문(예: 결과 해시)으로 "같은 스냅샷"을 판정하면 서버 캐시와 화면 재요청이 자동 다시 읽기 때마다 비지 않는다.
- **기록 읽기 견고성**: 모든 기록 파일에 일관된 크기 제한과 `min(size, limit+1)` 읽기, 폴더 단위 오류를 그 인텐트·파일의 ReadIssue로 낮추기, 출처 시간 제한 때 부분 결과 보존.
- **공통 화면 데이터 훅**: 거의 같은 훅 7종과 쌍둥이 파일 2쌍을 셸(또는 공용 모듈)의 훅 하나로 모으면 경계 규칙과 중복이 함께 정리된다.
- **큰 문 파일 분리**: `u6-governance/index.ts`(1,242줄) 등은 캐시·조립·판정이 한 파일에 있다.
- **외부 호출 경계**: 서버의 외부 네트워크 호출은 Git 동기화뿐이고, 다른 단위는 ESLint로 막혀 있다. 모델 호출 같은 새 외부 연동에는 전용 모듈과 경계 규칙, 비밀 처리(`secret-guard` 방식)가 필요하다.

## Interaction Diagrams

### 1. 시작과 첫 스냅샷

```mermaid
sequenceDiagram
  participant P as 프로세스(main.ts)
  participant C as config / app-settings
  participant M as RereadManager
  participant R as record-reader
  participant A as Fastify(createApp)
  P->>C: loadConfig(env) · resolveDataDir · prepareDataDir
  P->>C: openAppSettings(settings, sources)
  P->>M: new RereadManager · request('startup')
  M->>R: readSources(demo 또는 등록 출처, 네트워크 없음)
  R-->>M: ReadOutcome(출처별 ok/failed, 커서 상태)
  M->>M: snapshotFromOutcome → 교체
  P->>P: logReadSummary(출처별 한 줄 + 합계)
  P->>A: createU3..U10 · createApp(routes)
  P->>A: listen(127.0.0.1, port)
  alt 실제 모드에 Git 출처 있음
    P->>M: setImmediate → request('post-startup')
  end
```

텍스트 대체: 프로세스가 설정과 앱 데이터 폴더를 준비하고, 다시 읽기 관리자에게 네트워크 없는 시작 읽기를 시킨다. 기록 읽기 모듈이 출처별 결과를 돌려주면 관리자가 스냅샷을 만들어 넣는다. 프로세스는 읽기 요약을 로그에 남기고, 단위들과 Fastify 앱을 만든 뒤 127.0.0.1에 바인딩한다. 실제 모드에 Git 출처가 있으면 바인딩 뒤에 동기화가 포함된 읽기를 한 번 더 한다.

### 2. 다시 읽기(버튼·자동)와 화면 갱신

```mermaid
sequenceDiagram
  participant U as 화면(TopBar / shell-context)
  participant S as 서버 u2 routes
  participant M as RereadManager
  participant G as GitSync
  participant R as record-reader
  U->>S: POST /api/v1/reload (Origin 검사)
  S->>M: request('button')
  alt 이미 읽는 중
    M-->>S: busy → 409 READ_IN_PROGRESS
  else 시작
    M-->>S: started → 202
    M->>G: sync(Git 출처, 동시 3개)
    M->>R: readSources(커서·Git 캐시 전달, 중지 신호)
    R-->>M: ReadOutcome
    M->>M: 새 snapshotId로 스냅샷 교체
  end
  loop 10초마다(읽는 중 1초)
    U->>S: GET /api/v1/status
    S-->>U: ReadStatus + meta.snapshotId
  end
  U->>U: snapshotId 바뀜 → dataVersion+1 → 화면 훅 재요청
```

텍스트 대체: 사람이 다시 읽기를 누르면 화면이 `/reload`를 보낸다. 이미 읽는 중이면 409, 아니면 202를 받고 관리자가 Git 동기화와 기록 읽기를 한 뒤 새 snapshotId로 스냅샷을 바꾼다. 화면은 `/status`를 주기적으로 물어 snapshotId가 바뀌면 dataVersion을 올리고, 각 화면 훅이 다시 요청한다. 자동 다시 읽기도 같은 경로로 돈다(진행 중이면 건너뜀).

### 3. 감사 기록 한 파일 읽기(커서)

```mermaid
sequenceDiagram
  participant I as intent-extras.ts
  participant C as cursor.ts readAuditFile
  participant F as RootedFs(safe-fs)
  participant A as audit.ts parseAuditChunk
  I->>C: readAuditFile(rel, path, cloneId)
  C->>F: stat(path)
  alt 크기·mtime 같음
    C-->>I: 이전 entries 재사용(reused)
  else 바뀜
    C->>F: openInside(path) — 루트 밖이면 OutsideRootError
    C->>F: read(0, readOffset) → SHA-256 비교
    C->>F: read(startAt, size - startAt)
    C->>A: 청크 해석(제목 줄부터 구분선까지 한 묶음, 끝나지 않은 줄은 다음으로)
    A-->>C: entries · brokenLines · consumed
    C-->>I: entries(appended 또는 full) + 커서 저장
  end
```

텍스트 대체: 인텐트 부가 정보 읽기가 감사 파일마다 커서 읽기를 부른다. 크기와 수정 시각이 같으면 파일을 열지 않고 이전 결과를 쓴다. 바뀌었으면 루트 안인지 확인하며 열고, 앞부분 지문이 같으면 이전 위치부터, 다르면 처음부터 읽어 해석한다. 깨진 묶음은 broken-line 문제로 남고, 아직 쓰는 중인 마지막 묶음은 다음 읽기로 미룬다.

### 4. 인텐트 상세 화면 열기

```mermaid
sequenceDiagram
  participant W as IntentDetailPage(web u4)
  participant S as u4 routes
  participant D as DecisionIndex(view)
  participant Q as U3 directory(peopleView)
  participant N as 스냅샷 저장소
  W->>S: GET /intents/:key/stages · /events · /outputs (+ u3 /intents/:key)
  S->>D: view()
  D->>Q: await peopleView()
  D->>N: get() — snapshotId 비교(최대 5번)
  D->>D: timeline(intentKey) 동기 생성·캐시
  D-->>S: 슬롯(runs · events · outputs)
  S-->>W: { data, meta }
  W->>W: 탭별 슬롯(u5 비용, u6 버전·문서, u9 추적, u10 지렛대) 각자 요청
  opt 산출물 열기
    W->>S: GET /intents/:key/outputs/content?path=
    S->>S: openable 목록에 있는 경로만 → safe-fs로 1MB까지
  end
```

텍스트 대체: 인텐트 상세 화면은 단계·이벤트·산출물 목록을 한 번에 요청한다. U4 라우트는 의사결정 색인의 view를 얻는다. 이때 U3의 사람 정보를 기다린 뒤 스냅샷 id가 같은지 확인하고, 그 인텐트의 타임라인을 동기로 만들어 캐시한다. 화면의 각 탭 슬롯(비용, 버전, 문서, 추적, 지렛대)은 따로 자기 API를 부른다. 산출물 본문은 목록에 있는 경로만 안전한 파일 접근으로 1MB까지 읽어 준다.

### 5. 가치 지표(대시보드 리드 문장·카드)

```mermaid
sequenceDiagram
  participant W as 대시보드 u10 places(지연 청크)
  participant S as u10 routes
  participant V as ValueInsights
  participant B as BaselineStore
  participant X as U4·U8·U5·U3·U9 문
  W->>S: GET /value/insights (no-store)
  S->>V: insights(scope)
  V->>B: 현재 모드 기준선 읽기(섹션 1회)
  V->>X: U4 view · U8 coreMetrics · U5 summary · U3 listIntents · U9 list (각 1회)
  V->>V: snapshotId 모두 같은지 확인(최대 5번, 아니면 409)
  V->>V: leverage · scale · lead · assurance · savings 순수 계산
  V-->>S: 숫자·enum·ISO 시각만
  S-->>W: { data, meta }
```

텍스트 대체: 대시보드의 가치 지표 자리들은 지연 청크로 불러온 뒤 `/value/insights`를 한 번 요청한다. 서버는 현재 데이터 모드의 기준선을 읽고, U4·U8·U5·U3·U9의 문을 한 번씩 부른다. 모든 답의 스냅샷 id가 같은지 확인한 다음 다섯 순수 계산을 동기로 돌려, 숫자·enum·시각만 담아 돌려준다.
