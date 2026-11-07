# 기능 명세 — U15 플러그인 기록 읽기

> 입력: 이 단계의 `entities.md`, `rules.md`(BR107~BR114), `functional-design-questions.md`(Q1~Q3 모두 A), `inception/user-stories/stories.md`, `inception/units-generation/unit-of-work.md`, `inception/contract-design/contract-summary.md`(C30·C31), 참고 자료 `2026-11-07-plugin-records.md`.
>
> 이 단위가 맡는 스토리(`inception/user-stories/stories.md`): **US4.1, US4.2, US4.3, US13.1**. 그중 화면 표시(카탈로그 카드, 빈 상태 문구, 사내 도구 탭, 적용 현황 표, 간트 배지)는 U16·U17이 맡고, U15는 그 화면이 쓰는 읽기 결과와 샘플 데이터를 맡는다.

## 1. 흐름

### W1 플러그인 폴더 출처 등록 (US4.1)

1. 설정 화면이 `POST /sources { kind: plugin-folder, location }`을 보낸다.
2. SourceRegistry가 BR107.2로 경로를 검사한다. 실패하면 400 `INVALID_INPUT`(이유 `invalid-path` 또는 `not-found`)을 돌려준다.
3. 통과하면 BR107.3의 id로 출처 구역 파일에 원자적으로 저장한다(지금 규칙). 같은 경로가 이미 있으면 200이다.
4. 새로 만들었으면 다시 읽기(`sources-change`)를 요청한다(지금 규칙).

### W2 다시 읽기 (US4.1~US4.3, US13.1)

1. RereadManager가 데이터 모드별 활성 출처를 받는다(BR107.4). 샘플 모드는 `demo/workspaces/*` + `demo:self` + `demo:plugins`, 실제 모드는 등록한 출처 전부다.
2. 워크스페이스 출처는 지금처럼 읽는다. 이때 `.claude` 하니스에서 `HarnessPluginRecord`를 만든다.
   - 합성 도장과 `stage-graph.json`은 새 크기 한도 JSON 읽기로 읽는다(BR110.2, BR110.4, BR110.6).
   - `harness.json`은 지금 `readHarnessFields`가 한 번 읽은 결과를 그대로 쓰고, 문제를 새로 더하지 않는다(BR110.3).
3. 플러그인 폴더 출처는 워크스페이스로 읽지 않는다(BR107.5). 대신 아래를 한다.
   1. 루트를 한 번 나열한다. 실패하면 그 출처만 `failed`가 되고 `issues`에 `folder-unreadable` 하나가 생긴다(BR108.3).
   2. 디렉터리 또는 링크인 1단계 하위 항목마다 실제 경로가 루트 안인지 확인한다. 루트 밖이면 건너뛰고 `unsafe-path` 하나, 루트 안이면 따라간다(BR108.1·BR108.2).
   3. 그 폴더의 매니페스트를 읽는다. 깨진 매니페스트는 그 플러그인만 뺀다(BR109.1).
   4. 남은 플러그인마다 `stages/` frontmatter `slug:`(없으면 파일 이름, BR109.5)와 `contributions/` frontmatter `target:`(BR109.6)을 읽는다.
   5. 결과는 워크스페이스가 아닌 별도 읽기 결과로 돌아간다. 프로젝트 키·역할·`workspaceCount`에 들어가지 않는다(BR107.5).
4. 모든 읽기 문제는 지금 `addIssue`로 모인다. `unreadableLines`는 지금 수에 플러그인 쪽 `unsafe-path` 수를 더한다(BR111.1). 폴더 쪽 문제는 `PluginFolderRecord.issues`, 하니스 쪽 문제는 `pluginRecordIssues`에 계약 이유 코드로 함께 싣는다(BR111.2).
5. SnapshotStore가 `pluginFolders`와 하니스 플러그인 필드를 실은 스냅샷을 만든다(BR112.1). `unreadableLines`는 지금 규칙으로 센다.
6. 바뀌지 않은 파일은 다시 해석하지 않는다(BR110.5).

### W3 출처 목록 (US13.1)

1. `GET /sources`가 등록한 출처를 지금처럼 보인다.
2. 샘플 모드이면 끝에 샘플 플러그인 폴더 줄 하나(`sample: true`)를 붙인다(BR113.2).

### W4 샘플 데이터 확인 (US13.1)

1. `npm run demo:audit:check`가 studio 인텐트의 감사 기록이 생성 결과와 같은지 확인한다(BR114.3).
2. 저장소 검사 시험이 샘플에 실제 이름·이메일이 없음을 확인한다(BR114.4).
3. 스냅샷 시험이 샘플 일곱 상태를 낼 기록이 모두 읽히는지 확인한다(BR114.1·BR114.2). 판정 자체는 U16 시험이 한다.

## 2. 상태 전이

### 플러그인 폴더 출처의 읽기 상태 (`PluginFolderRecord.status`)

```mermaid
stateDiagram-v2
  [*] --> notReadYet: registered
  notReadYet --> ok: root listed
  notReadYet --> failed: root missing or unreadable
  ok --> failed: root disappears on a later re-read
  failed --> ok: root readable again
  ok --> ok: re-read (plugins replaced as a whole)
```

글 설명: 등록하면 "아직 안 읽음"이다. 다시 읽기 때 루트를 나열하면 `ok`가 되고, 나열하지 못하면 `failed`가 된다. 다음 다시 읽기에서 루트가 다시 보이면 `ok`로 돌아간다. 플러그인 하나가 깨진 것은 출처 상태를 바꾸지 않는다(그 플러그인만 빠짐).

### `harness.json` 선택 상태 (`HarnessPluginSelection.state`)

| 파일 | `plugins` 키 | 상태 |
|---|---|---|
| 없음 | — | `absent-file` |
| JSON 오류·객체 아님 | — | `unreadable` |
| 있음 | 없음 | `no-key` |
| 있음 | 배열 | `list` |
| 있음 | 배열 아님 | `unreadable` |

## 3. 샘플 데이터 지도 (FR13.3, Q1 A)

| 보일 상태(U16·U17 화면) | 샘플 | 규칙 |
|---|---|---|
| 켜짐(`plugins` 키 없음) | orders `.claude`: `prd-doc` 0.1.0 도장, `harness.json`에 `plugins` 키 없음 | BR114.1 |
| 버전 다름 | orders의 `prd-doc` 0.1.0 ↔ 샘플 폴더 저작 0.2.0 | BR114.1, BR114.2 |
| 오버레이형 | orders `.claude`: `design-handoff` 0.1.0 도장(그래프 노드 없음) | BR114.1 |
| 합성됨·꺼짐 | insights `.claude`: `prd-doc` 0.2.0 도장, `plugins: ["aidlc"]`, 노드 `enabled: false` | BR114.1 |
| 켜짐(`plugins` 배열) + 간트 | studio `.claude`: `prd-doc` 0.2.0 도장, `plugins: ["aidlc","prd-doc"]`, 노드 둘, 인텐트 하나 | BR114.1, BR114.3 |
| 미합성 | 샘플 폴더의 `review-kit`(어디에도 도장 없음) | BR114.2 |
| 확인 불가 | billing(Kiro), sandbox(하니스 없음) — 지금 그대로 | BR114.1 |
| 읽기 문제 | 샘플 폴더의 `broken-plugin`(JSON 오류) | BR114.2 |
| 간트: 돈 단계 / 계획됨 / 그래프에 없는 옛 실행 | studio 인텐트의 `prd-doc-generate` / `prd-doc-review` / 사라진 플러그인 슬러그 하나 | BR114.3 |

- 간트의 "지금 꺼짐" 경우(꺼진 플러그인의 옛 실행)는 insights의 노드 `enabled: false`로 보인다. 그러려면 insights에 그 슬러그를 실행한 인텐트가 있어야 하는데, insights의 인텐트는 건드리지 않는다(Q1 A). 그래서 이 경우는 U17의 시험 fixture로 확인한다.

## 4. 엔터티 관계

```mermaid
erDiagram
  PluginFolderSource ||--o| PluginFolderRecord : "read as"
  PluginFolderRecord ||--o{ PluginManifestRecord : contains
  HarnessRecord ||--o{ PluginComposeStamp : "composeStamps"
  HarnessRecord ||--|| HarnessPluginSelection : "pluginSelection"
  HarnessRecord ||--o{ PluginStageNode : "pluginStageNodes"
```

글 설명: 플러그인 폴더 출처 하나는 다시 읽기마다 기록 하나가 되고, 그 기록은 매니페스트 여러 개를 담는다. 하니스 기록 하나는 합성 도장 여러 개, 선택 하나, 플러그인 노드 여러 개를 담는다. 둘 사이의 연결(이름으로 맞추기)은 U16이 한다.

## 5. 규칙 요약

`rules.md`에서 끌어온 보기다(원본은 `rules.md`).

| 묶음 | 규칙 |
|---|---|
| 출처 | BR107.1 종류 추가, BR107.2 경로 검사, BR107.3 id, BR107.4 모드별, BR107.5 워크스페이스 아님 |
| 폴더 훑기 | BR108.1 1단계·`dist` 제외, BR108.2 링크 거부, BR108.3 폴더 실패는 그 출처만, BR108.4 이름순 |
| 매니페스트 | BR109.1 깨지면 그것만 빠짐, BR109.2 스키마 필드만, BR109.3 의존 배열, BR109.4 기여 키, BR109.5 단계 이름, BR109.6 오버레이 대상 |
| 하니스 파일 | BR110.1 `.claude`만, BR110.2 도장, BR110.3 선택 네 상태, BR110.4 플러그인 노드, BR110.5 바뀐 파일만 |
| 읽기 문제 | BR111.1 지금 흐름, BR111.2 이유 코드 대응 |
| 스냅샷 | BR112.1 더하기만 |
| 샘플 | BR113.1·BR113.2 샘플 출처, BR114.1~BR114.5 샘플 데이터 |

## 6. 오류와 경계 상황

| 상황 | 결과 |
|---|---|
| 플러그인 폴더 경로가 사라짐 | 그 출처만 `failed`. 다른 출처·카탈로그는 그대로(AC4.1.6) |
| 하위 폴더가 루트 밖을 가리키는 링크 | 그 폴더를 건너뛰고 `unsafe-path` 하나(AC4.1.2) |
| 매니페스트 JSON 오류·필수 필드 없음·한도 초과 | 그 플러그인만 빠지고 문제 하나(AC4.3.1) |
| 폴더 이름 ≠ 매니페스트 `name` | `name`을 쓰고 `folderName`을 함께 싣는다(AC4.2.3) |
| 플러그인 0개인 폴더 | `status: ok`, `plugins: []`(화면 문구는 U16, AC4.1.5) |
| `harness.json` 없음 | `absent-file`(U16이 "키 없음"과 같이 켜짐으로 판정, C33) |
| 합성 도장 파일 이름과 `name`이 다름 | `name`을 쓴다 |
| 그래프가 배열이 아님 | 노드 없음 + 문제 하나 |
| 같은 이름 플러그인이 두 폴더에 | 둘 다 싣는다(고르는 것은 U16) |

## Assumptions & Open Questions

- 첫 검토(NOT-READY, Major 4·Minor 5) 반영:
  - `unsafe-path`를 플러그인 쪽에 한해 `/status` 수에 더한다(BR111.1). 같은 문제가 두 번 세어지지 않는다.
  - 링크 하위 폴더도 실제 경로로 확인한다(BR108.1·BR108.2).
  - `PluginFolderRecord.issues`를 되살렸고, C30·C32 정정 표를 `entities.md`에 두고 contract-summary.md에 반영했다.
  - `harness.json`은 한 번만 읽고 문제도 하나만 낸다. 새 크기 한도 JSON 읽기는 BR110.6이다.
  - Minor: 샘플 출처 줄의 필수 필드(BR113.2), 플러그인 폴더 읽기 결과 모양(BR107.5), 지금 검사 그대로인 경로 검사(BR107.2), `tokenEnvVar` 처리(BR107.1), 샘플 파일 목록과 영향 범위(BR114.1·BR114.5), 체크리스트에만 있는 계획 단계(BR114.3), frontmatter `slug:` 우선(BR109.5).
  - 질문 Q1의 "지난 숫자는 프로젝트 +1, 인텐트 +1만 바뀐다"는 틀렸다. studio 감사 기록 때문에 감사 기록에서 나오는 숫자(경과·대기·의사결정·비용·주간·활동)도 바뀐다. BR114.5로 바로잡는다.
- [assumption] 샘플 모드에서는 등록한 실제 플러그인 폴더를 읽지 않는다. 데이터 모드를 분명히 나누는 지금 규칙(team.md Deployment)을 따른다.
- 크기 한도와 폴더당 플러그인 수 한도는 NFR Requirements에서 정한다.
