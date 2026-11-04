# 기능 명세 — U6 거버넌스

> 입력: `entities.md`, `rules.md`(BR44~BR53), `inception/units-generation/unit-of-work.md`(U6, R-04·R-05), `unit-of-work-story-map.md`, `inception/user-stories/stories.md`(US4.1~US4.3, US2.4의 플러그인 칸), `inception/requirements-analysis/requirements.md`(FR9, FR10, NFR3, NFR5, NFR7), `inception/domain-design/components.md`(GovernanceCatalog), `inception/domain-design/decisions.md`(ADR-004, ADR-007, ADR-008), `inception/refined-mockups/mockups.md`(S1, S2-p, S5, S8, S9, C19), `inception/contract-design/contract-summary.md`(C7, C9, C10, C11, C13, C14), 이 단계의 `functional-design-questions.md`(Q1~Q4 모두 A).
>
> 흐름과 상태 전이는 이 문서가 기준이다. 엔터티 관계(7절)와 규칙 요약(8절)은 `entities.md`·`rules.md`에서 옮긴 보기다.

## 1. 이 단위가 하는 일

- 사내 도구·플러그인 카탈로그를 등록·수정·삭제하고 앱 데이터 폴더에 저장한다(US4.1, FR9.1). 데모 모드는 저장소의 데모 카탈로그를 기본으로 따로 저장한다(Q2 A).
- 프로젝트마다 카탈로그 플러그인이 하니스별로 켜졌는지 커밋된 설정으로 판정해 표로 보여준다(US4.2, FR9.2~FR9.4, ADR-004). 앱은 아무것도 설치하거나 바꾸지 않는다.
- 하니스별 현재 AI-DLC 버전과 분포, "최신보다 낮음" 표시, 인텐트별 추정 버전을 보여준다(C19, ADR-007, Q3 A).
- 스페이스의 사내 문서 목록과 인텐트에 연결된 문서를 보여준다(US4.3, FR10).
- 프로젝트 상세의 플러그인 켜짐 수·버전, 인텐트 상세의 버전·문서 칸을 채운다(C13).

이 단위가 만드는 스토리: US4.1, US4.2, US4.3(`inception/user-stories/stories.md`), C19(인수 기준은 이 문서 6절). US2.4에서는 플러그인 켜짐 수 칸만 맡는다.

**C19 인수 기준(R-04, 이 단계에서 확정, 출처 `refined-mockups/mockups.md`)**
- C19-1: 프로젝트 상세에 하니스별 버전 배지가 보이고, 버전 표식이 없으면 '버전 정보 없음'이다.
- C19-2: 같은 하니스에서 가장 높은 버전보다 낮은 프로젝트에 '최신보다 낮음 (최신 x.y.z)'이 보인다.
- C19-3: 플러그인 화면의 버전 탭에 '버전 · 하니스 · 프로젝트 수' 표가 보이고 줄을 누르면 그 프로젝트들이 보인다.
- C19-4: 인텐트 상세 머리말 옆에 '버전 x.y.z (추정)' 또는 'a → b (추정)'과 근거가 보인다.

## 2. 흐름

### W26 카탈로그 관리 (/plugins?tab=catalog)

1. 지금 데이터 모드의 카탈로그를 읽는다(BR44.2). 데모 기본이면 '데모 카탈로그 기본값' 표시.
2. 표: 이름, 도구, 하니스별 제공(✓ 글자), 플러그인 ID, 설명, 문서 링크(새 창). [등록].
3. [등록]·[수정]은 오른쪽 폼(이름*, 도구*, 하니스별 제공 체크, 하니스별 플러그인 ID(제공 체크한 하니스만), 설명, 문서 링크). 저장 → `POST /catalog` 또는 `PUT /catalog/{id}`(baseUpdatedAt 포함).
4. 400이면 칸 아래 문구, 다른 입력은 그대로(AC4.1.2). 409면 다시 불러오기 안내(BR44.3).
5. [삭제] → 확인 대화상자 → [삭제]일 때만 `DELETE`(AC4.1.3).
6. 데모 모드면 [데모 기본값으로 되돌리기] → `DELETE /catalog?scope=demo-section`(확인 대화상자를 거침).

### W27 적용 현황 (/plugins?tab=status)

1. `GET /plugin-status`(선택: orgKey, projectKey).
2. 서버: U3 계층의 프로젝트 목록(C11에 이 단계에서 더하는 `listProjects()`: projectKey, 표시 이름, orgKey, 조직 이름, 그 프로젝트로 읽힌 워크스페이스의 출처 목록 { sourceId, kind: local | git-hosting | demo } — 인텐트가 없는 프로젝트도 포함)과 대표 클론(BR46.0)과 스냅샷의 HarnessRecord·ReadIssue, 지금 모드의 카탈로그로 칸을 만든다(BR45.1, BR46.1~BR46.3).
3. 화면: 프로젝트 × 항목 표, 칸 안에 하니스별 줄(BR47.1). 확인 불가 줄은 이유를 펼친다.
4. 설치·적용 버튼 없음(AC4.2.4).

### W28 버전

1. 플러그인 화면 버전 탭: `GET /versions/summary` → 분포 표(BR48.3).
2. 프로젝트 상세 칸: `GET /projects/{projectKey}/versions`(BR48.1, BR48.2).
3. 인텐트 상세 칸: `GET /intents/{intentKey}/version`(BR49.1).

### W29 사내 문서

1. `/documents` 화면: `GET /documents?spaceKey=`(BR50.1, BR50.3).
2. 인텐트 상세 칸: `GET /documents?intentKey=` → 두 묶음(BR50.2).

## 3. 상태 전이

### 카탈로그 구역 (CatalogStore)

```mermaid
stateDiagram-v2
    [*] --> demoBase: 데모 모드, 데모 구역 없음
    [*] --> realEmpty: 실제 모드, 구역 없음
    demoBase --> demoSaved: 데모에서 처음 저장 (기본을 복사해 시작)
    demoSaved --> demoSaved: 등록·수정·삭제
    demoSaved --> demoBase: 데모 기본값으로 되돌리기
    realEmpty --> realSaved: 실제에서 처음 저장
    realSaved --> realSaved: 등록·수정·삭제
```

텍스트 보기: 데모 모드는 처음에 저장소의 데모 카탈로그를 그대로 보인다. 처음 저장하면 데모 구역이 생기고 그 뒤로는 그것을 고친다. 되돌리기는 데모 구역을 지워 기본으로 돌아간다. 실제 모드는 빈 카탈로그에서 시작한다. 두 모드는 서로 섞이지 않는다.

### 적용 상태 (PluginCell.state)

설정 파일이 바뀌어 다시 읽으면 상태가 바뀐다: 미적용 → 켜짐(enabledPlugins에 true로 더해짐), 켜짐 → 설치됨·꺼짐(false로 바뀜), 아무 상태 → 확인 불가(설정 파일이 깨짐), 확인 불가 → 원래 판정(고쳐짐). 카탈로그에서 그 하니스 제공을 끄면 제공 안 함. 앱이 이 상태를 바꾸는 일은 없다.

## 4. API (C7에 더함)

| 경로 | 매개변수·본문 | 응답 data |
|---|---|---|
| `GET /catalog` | — | `{ entries: CatalogEntry[], updatedAt, isDemoBase }` |
| `POST /catalog` | `{ entry: CatalogEntryInput, baseUpdatedAt }` | 201 + CatalogEntry |
| `PUT /catalog/{catalogId}` | `{ entry, baseUpdatedAt }` | CatalogEntry |
| `DELETE /catalog/{catalogId}` | query `baseUpdatedAt` | 204 |
| `DELETE /catalog` | query `scope=demo-section` (데모 모드만) | 200 + 데모 기본 카탈로그 |
| `GET /plugin-status` | `orgKey`, `projectKey`, `page`(프로젝트 50행씩) | `{ entries: [{ catalogId, name }], rows: [{ projectKey, label, orgKey, cells: [항목 순서대로 [{ h, s, r?, f?, i?, d? }]] }] }` + `meta.page = { page, pageSize: 50, totalRows }` — 칸 줄은 짧은 키(하니스·상태·이유·이유 파일·이 컴퓨터 설치·출처마다 다름)만 담는다(NFR1.52 응답 크기). 맞은 pluginKey·matchedBy는 칸을 펼칠 때 따로 받는다 |
| `GET /plugin-status/cell` | `projectKey`, `catalogId` | 그 칸의 하니스별 PluginCell 전체(pluginKey, matchedBy, reasonFile 포함) |
| `GET /versions/summary` | — | VersionGroup[] |
| `GET /projects/{projectKey}/versions` | — | HarnessVersion[] |
| `GET /intents/{intentKey}/version` | — | IntentVersionEstimate[] (하니스마다) |
| `GET /documents` | `spaceKey`, `intentKey` | ReferenceDocument[] |

- C7에서 바꾸거나 더한 것: CatalogEntry에 `pluginIds`·`updatedAt`, 쓰기 본문에 `baseUpdatedAt`, `DELETE /catalog?scope=demo-section`, PluginStatus `state`에 `not-offered`, `matchedBy`·`pluginKey`·`reason`(열거값)·`reasonFile`, `/plugin-status` 응답을 행·열·칸 묶음으로, `GET /versions/summary`, HarnessVersion에 `isOlder`·`newestVersion`, IntentVersionEstimate를 하니스마다 배열로·`harness`·`basis` 열거값, ReferenceDocument에 `scope`·`linkedIntents { intentKey, label }`·`unresolvedLinks`. C9 HarnessRecord에 `disabledPlugins`(BR52.1)와 enabledPlugins 모양이 틀릴 때의 ReadIssue. PluginCell·HarnessVersion에 `clonesDiffer`, HarnessVersion에 `stampUnreadable`, reason에 `harness-unsupported`(harness-data-unreadable는 뺌). `/catalog` meta에 `droppedEntries`. C10에 `catalog-demo` 구역. C11에 `listProjects()`.
- 쓰기 요청은 U1 전역 훅의 Origin 검사(`127.0.0.1`·`localhost`의 같은 포트만, 아니면 403 FORBIDDEN_ORIGIN)와 라우트별 본문 상한(64KB)을 받는다.
- 오류: 400 INVALID_INPUT(details.fields), 404 NOT_FOUND, 409 CONFLICT(details.reason: stale-catalog, mode-switching). 응답에 받은 값을 되풀이하지 않는다.

## 5. 화면

| 화면 | 자리 | 내용 |
|---|---|---|
| 플러그인 (`/plugins`, 메뉴 "플러그인") | U6 화면 | 탭: 카탈로그 / 적용 현황 / 버전 (W26~W28). 주소 `?tab=` 유지 |
| 사내 문서 (`/documents`, 메뉴 "사내 문서") | U6 화면 | 표 + 스페이스 거르기 (BR50.3) |
| 프로젝트 상세 | `project.summary.pluginsEnabled` | '플러그인 켜짐 1/3' → 적용 현황 |
| 프로젝트 상세 | `project.summary.versions` | '2.11.2 (Claude Code)' 배지 + 최신보다 낮음 |
| 인텐트 상세 | `intent.detail.version` | '버전 2.11.2 (추정)' + 근거 |
| 인텐트 상세 | `intent.detail.documents` | 연결된 문서 / 스페이스 전체 문서 |

- 상태 표시는 아이콘 + 글자(●켜짐, ◐설치됨·꺼짐, ○미적용, ?확인 불가, —제공 안 함). 아이콘은 장식이고 글자가 읽힌다.
- 문구 키는 `u6.`로 시작하고 ko·en 모두 둔다(C13). 모든 이름·설명·문서 제목은 글자로만 그린다. 문서 링크는 http(s)만 새 창 + `rel="noopener noreferrer"`.

## 6. 데모 데이터로 확인하는 기준

U6이 자기 이름 아래 데모 조각을 더한다(unit-of-work 데모 규칙):
- `demo/plugin-catalog.json`: 지어낸 항목 넷 — jira-sync(지라, Claude Code·Kiro 제공), confluence-publish(컨플루언스, Claude Code), figma-handoff(피그마, Claude Code), slack-digest(슬랙, Claude Code). 문서 링크는 `https://docs.example.com/...`.
- `demo/workspaces/orders/.claude/settings.json`: `enabledPlugins`에 `jira-sync@demo-market: true`, `figma-handoff@demo-market: false`.
- `demo/workspaces/orders/aidlc/spaces/default/knowledge/documentkb/index.json`: 지어낸 문서 둘(하나는 checkout-redesign 인텐트 UUID에 연결, 하나는 스페이스 전체).

| 확인 | 기대 |
|---|---|
| 적용 현황 orders × jira-sync | '● 켜짐 (Claude Code)' (AC4.2.1) |
| orders × figma-handoff / confluence-publish | '◐ 설치됨·꺼짐 (Claude Code)' / '○ 미적용 (Claude Code)' (AC4.2.2) |
| insights·sandbox (하니스 폴더 없음) | '? 확인 불가' + '하니스 폴더가 없습니다' (AC4.2.3) |
| 프로젝트 상세 orders | '플러그인 켜짐 1/4', '2.11.2 (Claude Code)' |
| 프로젝트 상세 insights | '플러그인 확인 불가 (하니스 폴더가 없습니다)' |
| 버전 탭 | '2.11.2 · Claude Code · 1', '버전 정보 없음 · 하니스 모름 · 2' |
| 사내 문서 orders/default | 문서 2개, 연결된 인텐트 'checkout-redesign' / '스페이스 전체' (AC4.3.1) |
| 인텐트 상세 checkout-redesign | 연결 1, 스페이스 전체 1 (AC4.3.2) |
| 사내 문서 orders/payments | '이 스페이스에는 등록된 사내 문서가 없습니다' (AC4.3.3) |

설정 파일을 읽을 수 없는 경우(AC4.2.3의 settings-unreadable)와 하니스 둘, 최신보다 낮음은 U6 시험 고정 입력(임시 워크스페이스)으로 확인한다. 시연용 데모 묶음 정리는 U7이 한다.

## 7. 엔터티 관계 (entities.md에서 옮긴 보기)

```mermaid
erDiagram
    CATALOG_STORE ||--o{ CATALOG_ENTRY : "모드별 한 벌"
    PROJECT ||--o{ PLUGIN_CELL : "항목 x 하니스"
    CATALOG_ENTRY ||--o{ PLUGIN_CELL : "열"
    PROJECT ||--o{ HARNESS_VERSION : "하니스마다"
    INTENT ||--o{ INTENT_VERSION_ESTIMATE : "하니스마다"
    SPACE ||--o{ REFERENCE_DOCUMENT : "문서 지식 카탈로그"
    REFERENCE_DOCUMENT }o--o{ INTENT : "연결"
```

텍스트 보기: 카탈로그는 모드마다 한 벌이고 항목 여럿을 가진다. 적용 현황 칸은 프로젝트 × 항목 × 하니스다. 버전은 프로젝트·하니스마다, 추정 버전은 인텐트·하니스마다다. 사내 문서는 스페이스에 속하고 인텐트 여럿과 연결될 수 있다.

## 8. 규칙 요약 (rules.md에서 옮긴 보기)

| 묶음 | ID | 무엇 |
|---|---|---|
| 카탈로그 | BR44.1~BR44.4 | 검사, 모드별 구역, 동시 수정 막기, 확인 뒤 삭제 |
| 맞추기 | BR45.1 | ID, 없으면 이름 |
| 적용 상태 | BR46.1~BR46.4 | 상태 다섯, 확인 불가 이유, 이 컴퓨터 설치, 읽기만 |
| 적용 현황 화면 | BR47.1 | 프로젝트 × 항목, 하니스별 줄 |
| 버전 | BR48.1~BR48.3, BR49.1 | 현재·최신보다 낮음·분포·추정 |
| 사내 문서 | BR50.1~BR50.3 | 목록, 두 묶음, 화면 |
| 칸 | BR51.1 | 켜짐 수, 버전, 문서 |
| 기록 읽기 | BR52.1 | false 플러그인 |
| 소유 | BR53.1 | 해석은 U6만 |

## 9. 오류와 가장자리 경우

| 경우 | 동작 |
|---|---|
| 이름 비움 | 400 name required, 칸 아래 '이름을 입력하세요', 다른 입력 유지 |
| 이름 겹침(대소문자만 다름) | 400 name duplicate |
| 문서 링크 `javascript:` | 400 docLink not-http-url |
| 두 창에서 동시에 저장 | 뒤의 저장 409 stale-catalog |
| 카탈로그 구역 파일 깨짐 | 빈 카탈로그 + 읽지 못한 기록 1 |
| `enabledPlugins`가 배열 | 켜짐 목록으로 읽고 false 목록은 비움 |
| settings.json이 JSON이 아니거나 enabledPlugins가 글자 | 그 하니스 줄 '? 확인 불가 (설정 파일을 읽을 수 없습니다: .claude/settings.json)' |
| Kiro 등 Claude Code 밖 하니스 | '? 확인 불가 (이 하니스의 플러그인 설정은 아직 읽지 않습니다)' |
| 한 프로젝트의 클론 둘(로컬·Git)의 설정이 다름 | 로컬 클론 값 + '출처마다 다름' |
| 같은 baseUpdatedAt으로 동시 저장 둘 | 하나는 성공, 하나는 409 |
| 실제 모드에서 데모 기본값 되돌리기 요청 | 400 not-demo-mode |
| 이 컴퓨터에 설치됐지만 프로젝트 설정에 없음 | '○ 미적용' + '이 컴퓨터에 설치됨' |
| 버전 표식 파일 깨짐 | '버전 표식을 읽을 수 없습니다' |
| 버전 `2.11` 대 `2.11.0` | 같은 버전 |
| 손으로 고친 카탈로그에 `javascript:` 링크 | 읽을 때 링크를 비움 |
| settings.json 없음 | 미적용(확인 불가 아님) |
| 같은 이름 플러그인이 두 마켓플레이스에 | 켜짐 우선, pluginKey는 사전순 첫 원문 |
| 카탈로그 항목 0개 | 적용 현황 빈 안내, 켜짐 수 칸 '카탈로그 없음' |
| 버전 `2.12.0-beta` | 비교하지 않음(최신보다 낮음 표시 없음) |
| 인텐트 시작 뒤에야 표식 커밋 | versionAtStart null, 'history-after-start' |
| 문서 연결 UUID가 다른 스페이스·없는 인텐트 | 빼고 '찾지 못한 연결 n건' |
| Git 호스팅 출처 | 이 컴퓨터 설치 표시 없음(null) |
| 데모↔실제 바꾸는 중 저장 | 409 mode-switching |

## 10. 다른 단위와의 연결

- U2: 스냅샷 C9(HarnessRecord, SpaceRecord.documents, IntentRecord.uuid, ReadIssue), C10 `updateSection`(catalog, catalog-demo 구역), Origin 검사. 기록 읽기는 BR52.1만 넓힌다(더하기만).
- U3: C11(인텐트 소속·이름)과 이 단계에서 더하는 `listProjects()`(U3 `directory.ts`, U4의 `peopleView`와 같은 더하는 변경), 프로젝트·조직 이름과 구분 글자, C13 칸 넷(project.summary.pluginsEnabled, project.summary.versions, intent.detail.version, intent.detail.documents).
- U4: 인텐트 상세 화면의 자리에 칸만 채운다(U4 코드 import 없음).
- U7·U8: C7 API와 U6 입구 함수로 받는다(BR53.1).

## Assumptions & Open Questions

- [assumption] Claude Code 밖 하니스의 플러그인 설정 위치는 이번에 읽지 않고 그 하니스 줄은 '확인 불가'다(rules.md BR46.2, 다음 인텐트 후보).
- 결정(요청자, 이 단계): mockups S1의 대시보드 버전 분포 카드와 S4의 인텐트 목록 버전 열·거르기는 이번에 만들지 않고 플러그인 화면의 버전 탭, 프로젝트 상세, 인텐트 상세에만 보인다. 대시보드·목록은 U7 시연 다듬기에서 다시 본다.
