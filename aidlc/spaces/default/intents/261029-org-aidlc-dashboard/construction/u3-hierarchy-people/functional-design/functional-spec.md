# 기능 명세 — U3 계층과 사람

> 입력: `entities.md`(엔터티 기준), `rules.md`(BR16~BR25 기준), `inception/units-generation/unit-of-work.md`(U3 정의), `inception/user-stories/stories.md`(이 단위가 구현하는 스토리: US2.1~US2.9), `inception/contract-design/contract-summary.md`(C2, C4, C10, C11, C13, C14), U1·U2 기능 설계, U2 코드 요약(`construction/u2-ingestion/code-generation/code-summary.md`), 이 단계의 `functional-design-questions.md`(Q1~Q4).
>
> 이 문서가 흐름과 상태 전이의 기준이다. 엔터티 그림과 규칙 요약은 `entities.md`·`rules.md`에서 옮긴 보기다.

## 1. 이 단위가 하는 일

| 스토리 | U3가 하는 일 | 넘기는 일 |
|---|---|---|
| US2.1 조직 대시보드 | 계층 숫자(조직·프로젝트·팀·인텐트·진행 중), 조직 목록, 카드 이동, 3초 안 (AC2.1.1 일부, AC2.1.2, AC2.1.3) | 경과 시간·의사결정 수·최근 의사결정 → U4, 비용 → U5 (C13 자리) |
| US2.2 조직 탐색 | 대시보드에서 들어가기, 트리 키보드 조작, 미분류 포함 합계 (AC2.2.2, AC2.2.3) | 트리·경로 표시(AC2.2.1)는 U1이 만듦, U3은 대시보드 진입을 더함 |
| US2.3 자동 매핑과 지정 | 저장소 위치로 자동 매핑, 미분류(원격 없음·여러 조직), 관리자 지정(모든 프로젝트), 같은 이름 조직 구분 (AC2.3.1~AC2.3.4) | — |
| US2.4 프로젝트 상세 | 조직·매핑 출처·저장소(repos.json 묶음)·하니스·팀·인텐트 수, 팀 하나면 요약 (AC2.4.1 일부, AC2.4.2, AC2.4.3) | 경과 시간 → U4, 비용 → U5, 플러그인·버전 → U6 |
| US2.5 팀 상세 | 소속, 인텐트 목록, 같은 이름 팀 구분, 빈 팀 (AC2.5.1 일부, AC2.5.2, AC2.5.3) | 경과 시간·참여자 수 → U4, 비용 → U5 |
| US2.6 인텐트 거르기 | 일곱 조건, 20개씩, 빈 결과 (AC2.6.1~AC2.6.3) | — |
| US2.7 상단 검색 | 다섯 종류 찾기, 결과 이동, 세 번 안 (AC2.7.1, AC2.7.3) | "의사결정에서 찾기"(AC2.7.2) → U4 (C13 자리) |
| US2.8 결정자 = Git 작성자 | 최초 작성자, 나중 커밋 무시, 봇·이력 없음 = 미확인 (AC2.8.1~AC2.8.3) | 결정 이벤트에 붙여 보이는 것은 U4 |
| US2.9 사람 매핑표 | 클론 연결, 이메일 묶기(제안 포함), 저장 유지·원자적, 앱 데이터 폴더 (AC2.9.1~AC2.9.4) | "그래프·찾기에서 한 사람"(AC2.9.2의 화면)은 U4가 C11로 확인 |
| US1.6 AC1.6.3 | 조직 지정을 프로젝트 키로 저장해 폴더를 옮겨도 유지 | — |

## 2. 흐름

### W11 계층 만들기 (스냅샷이 바뀔 때마다, 메모리)

```text
buildDirectory(snapshot, assignments(mode), mapping(mode)):
  for project in snapshot.workspaces:                       # 프로젝트 = 워크스페이스 (U1)
    repos = normalize(workspace.repositories or [workspace.remote]) # BR17.1, U1 BR2.4
    auto  = sameOrg(repos) ? orgKeyOf(repos[0]) : unassigned  # BR16.1
    org   = assignments[project.projectKey]?.orgKey ?? auto   # BR16.2
  orgs = group(projects by org) + adminOrgs(assignments)      # BR16.3
  displayNames(orgs)                                         # BR16.6
  check sum(org.intentCount) == intentCount                  # BR16.7
  index for filters and search                               # BR21, BR22
```

1. 스냅샷(U2 C9)과 현재 모드의 조직 지정 구역을 읽는다(BR16.8).
2. 프로젝트마다 저장소 주소 목록을 정한다. repos.json 묶음이면 저장소마다, 아니면 워크스페이스 원격 하나다(BR17.1).
3. 자동 조직을 정하고(BR16.1), 관리자 지정이 있으면 덮는다(BR16.2).
4. 조직 목록을 만든다. 남은 프로젝트가 없는 관리자 조직은 넣지 않는다. 화면 이름을 정한다(BR16.6).
5. 합계를 검사하고(BR16.7) 거르기·검색 색인을 만든다.
6. 결과는 (snapshotId, 지정 버전)으로 캐시한다. 스냅샷이나 지정이 바뀌면 다시 만든다.

### W12 사람 연결 (요청 때 계산, 캐시)

1. 현재 모드의 매핑표를 읽는다. 데모 모드면 저장소의 데모 매핑표 위에 데모 구역을 얹는다(BR18.8).
2. 클론마다(프로젝트 키 + cloneId) 매핑표 → 최초 Git 작성자 → 미확인 순으로 연결한다(BR18.1~BR18.4).
3. 근거 글자를 붙인다(BR18.5).
4. 같은 이름의 서로 다른 사람으로 묶기 제안을 만든다(BR18.7).
5. 결과는 (snapshotId, 매핑표 버전)으로 캐시하고 매핑표를 저장하면 버린다(BR18.9).

### W13 조직 지정 (프로젝트 상세 또는 설정의 조직 지정)

1. 관리자가 [조직 바꾸기]를 누르면 고르기 창이 열린다: 기존 조직 목록(자동·관리자, 미분류 제외) + "새 조직 이름" 칸.
2. 고르거나 이름을 넣고 [저장]을 누르면 `PUT /api/v1/org-assignments`(BR16.3).
3. 서버가 검사하고 현재 모드의 구역에 원자적으로 저장한 뒤 계층을 다시 만든다. 다시 읽기는 하지 않는다.
4. 화면은 그 프로젝트를 새 조직 아래 "관리자 지정"으로 보이고, 미분류였다면 미분류 수가 하나 준다.
5. [자동으로 되돌리기]는 `DELETE /api/v1/org-assignments/{projectKey}`(BR16.4).

### W14 매핑표 고치기 (사람 화면)

1. 사람 화면(/people)은 세 부분이다: 사람 목록(근거·이메일·연결된 클론 수), 미확인 클론 목록(봇 표시 포함), 묶기 제안.
2. 미확인 클론의 [사람 연결]: 기존 사람을 고르거나 새 사람(이름, 이메일)을 만든다.
3. 묶기 제안의 [묶기]: 매핑표 사람 하나로 이메일을 합친다(BR18.7).
4. 봇 판별 [봇 아님]/[봇으로]: botOverrides에 그 이메일을 넣는다.
5. 바꿀 때마다 화면은 매핑표 전체를 `PUT /api/v1/people/mapping`으로 보낸다(BR18.6). 실패하면 이전 표를 그대로 두고 칸별 오류를 보인다.
6. 저장되면 연결 결과가 바로 바뀐다(BR18.9). 데모 모드면 [데모 매핑표 처음으로]가 보인다.

### W15 인텐트 목록 거르기

1. 화면이 지금 주소의 query로 조건을 만든다. 선택지는 `GET /api/v1/intents/facets`로 받는다(지금 스냅샷의 값).
2. 조건을 바꾸면 주소 query를 바꾸고 `GET /api/v1/intents?...`를 묻는다(BR21.1).
3. 결과가 없으면 '조건에 맞는 인텐트가 없습니다 — 필터 지우기'(BR21.2).

### W16 상단 검색

1. 입력이 멈추고 200ms 뒤 `GET /api/v1/search?q=`(BR22.3).
2. 결과를 종류별로 묶어 보인다(종류별 5개, BR22.1).
3. 결과를 고르면 그 화면으로 간다(BR22.2). 결과 아래 자리는 U4가 채운다.

## 3. 상태 전이

### 프로젝트의 조직 출처

```mermaid
stateDiagram-v2
  [*] --> auto: 저장소가 모두 같은 Git 조직
  [*] --> unassigned: 원격 없음 또는 여러 Git 조직
  auto --> admin: 조직 지정 저장
  unassigned --> admin: 조직 지정 저장
  admin --> admin: 다른 조직으로 다시 지정
  admin --> auto: 자동으로 되돌리기 (자동 결과가 조직)
  admin --> unassigned: 자동으로 되돌리기 (자동 결과가 미분류)
```

<!-- Text fallback: 저장소가 모두 같은 Git 조직이면 자동, 원격이 없거나 여러 Git 조직이면 미분류에서 시작한다. 자동이나 미분류에서 조직을 지정해 저장하면 관리자 지정이 된다. 관리자 지정은 다른 조직으로 다시 지정할 수 있다. 자동으로 되돌리면 자동 결과에 따라 자동 또는 미분류로 돌아간다. -->

### 클론의 연결 근거

| 상황 | basis | 화면 |
|---|---|---|
| 매핑표에 클론 연결이 있음 | mapping | "<이름> (매핑표)" |
| 매핑표 연결 없음, 봇 아닌 최초 작성자 있음 | git | "<이름> (git)". 작성자 이메일이 매핑표 사람에 묶여 있으면 그 사람 이름 |
| 최초 작성자가 봇뿐 | unresolved, isBot | "미확인" + 근거 "봇 계정 …" |
| 작성자 없음(저장소 아님, 얕은 복제, 미커밋, 시간 초과) | unresolved | "미확인" + 근거 "Git 이력 없음(<이유>)" |

## 4. API (C2, C4)

| 경로 | U3가 하는 일 |
|---|---|
| `GET /api/v1/dashboard` | DashboardCounts (BR19.1) |
| `GET /api/v1/orgs` 등 C2 기본 경로 | U1에서 넘겨받음(BR24.1). `OrgSummary`에 `displayName`, `kind`를, `ProjectSummary`의 `orgSource`를 실제 값으로 |
| `GET /api/v1/projects/{projectKey}` | ProjectDetail (BR20.1) + `autoOrgKey`, `unassignedReason` |
| `GET /api/v1/spaces/{spaceKey}` | SpaceDetail (BR20.3) |
| `GET /api/v1/intents` | 일곱 조건 거르기 (BR21.1) |
| `GET /api/v1/intents/facets` | 거르기 선택지 (이 단계에서 더하는 경로) |
| `GET /api/v1/search?q=` | SearchHit[] (BR22.1) |
| `GET /api/v1/people` | `{ people, unresolvedClones, attributions, mergeSuggestions }` (C4에 `attributions`·`mergeSuggestions`를 더함) |
| `GET`·`PUT /api/v1/people/mapping` | 현재 모드의 매핑표 (BR18.6, BR18.8). PUT 요청은 `{ mapping, baseUpdatedAt }`, 다르면 409 |
| `DELETE /api/v1/people/mapping` | 데모 모드에서만: 데모 구역 지우기(데모 매핑표 처음으로). 실제 모드면 404 |
| `GET`·`PUT /api/v1/org-assignments` | 지정 목록·저장 (BR16.3). 요청은 `{ projectKey, orgKey?, orgName? }`(둘 중 하나 필수, orgKey가 이김) |
| `DELETE /api/v1/org-assignments/{projectKey}` | 되돌리기 (BR16.4, 이 단계에서 더하는 경로) |

상태를 바꾸는 요청(PUT·DELETE)은 U1의 Origin 검사를 거친다. 모드 전환 중에는 409(BR16.8).

**계약에 더하는 것** (모두 더하는 변경, 이 단계 승인 뒤 contract-summary.md에 반영):

| 계약 | 더하는 것 |
|---|---|
| C2 | 경로 `/intents/facets`. `OrgSummary.displayName`·`kind`. `ProjectDetail.autoOrgKey`·`unassignedReason`. `/dashboard`의 `unassignedProjectCount` |
| C4 | 경로 `DELETE /org-assignments/{projectKey}`, `DELETE /people/mapping`(데모만). PUT `/org-assignments` 요청의 `orgName`을 선택으로 바꾸고 선택 `orgKey`를 더함(둘 중 하나 필수). `OrgAssignment.orgName`·`inSnapshot`. `PUT /people/mapping` 요청 `{ mapping, baseUpdatedAt }`과 409. `PeopleMapping.updatedAt`. `Person.origin`. `CloneAttribution.projectKey`·`displayName`·`gitAuthors`(evidence는 이미 있음). `/people` 응답의 `attributions`·`mergeSuggestions`(`MergeSuggestion`) |
| C9 | `auditFiles[].authorUnknownReason`(U2가 이미 채움, 기록만). `WorkspaceRecord.repositories`를 U3이 record-reader에서 채움(계약에는 있고 코드에는 아직 없는 필드 — U3 코드 생성이 타입과 읽기를 더함, 원래 주소) |
| C10 | 구역 `org-assignments-demo`, `people-mapping-demo` (소유 U3) |
| C11 | `resolveClone` 결과의 `displayName` |
| C16 | `org-assignments.json` 항목의 `orgName`, 위 두 데모 구역 파일 |

## 5. 화면

| 화면 | 경로 | 내용 | 규칙 |
|---|---|---|---|
| 대시보드 (S1) | `/` | 요약 카드(조직·프로젝트·팀·인텐트·진행 중·미분류 + C13 자리), 조직 목록 표(이름, 프로젝트 수, 인텐트 수), 기록 없음 안내 | BR19 |
| 조직 탐색 (S2) | `/explore` | U1 트리 + 키보드 조작, 조직 고르면 요약(프로젝트 목록, 매핑 출처) | BR23.1, U1 BR5 |
| 프로젝트 상세 (S2-p) | `/projects/:projectKey` | 조직과 매핑 출처 + [조직 바꾸기]·[자동으로 되돌리기], 저장소, 출처, 하니스, 팀 목록 또는 팀 요약 + C13 자리 | BR20.1, BR20.2 |
| 팀 상세 (S3) | `/spaces/:spaceKey` | 팀 이름 + 프로젝트 이름, 조직, 인텐트 목록 + C13 열 | BR20.3 |
| 인텐트 목록 (S4) | `/intents` | 거르기 일곱 개, 표, 쪽 나눔, 빈 결과 | BR21 |
| 상단 검색 | 앱 틀 상단 | 검색창, 결과 드롭다운 + C13 자리 | BR22 |
| 사람 (S10-p) | `/people` | 사람 목록, 미확인 클론, 묶기 제안, 봇 고치기, [데모 매핑표 처음으로] | BR18 |
| 조직 지정 (S10-o) | `/settings/orgs` | 미분류 프로젝트 목록 + 지정 목록(스냅샷에 없는 것 표시) | BR16.3~BR16.5 |

U1 앱 틀(메뉴, 경로, 상단 표시줄 자리)에 U3 등록 파일로 끼워 넣는다(C13). 대시보드가 첫 화면(`/`)이 되고 U1의 탐색 화면은 `/explore`로 옮긴다. 메뉴: 대시보드, 조직 탐색, 인텐트, 사람, 설정.

## 6. 데모 매핑표 (BR18.8)

| 데모 클론 | 연결 | 보여줄 것 |
|---|---|---|
| orders/default checkout-redesign의 클론 | 지어낸 사람 "Kim Minji" (kim@example.com) | "Kim Minji (매핑표)" |
| orders/payments refund-automation의 클론 둘 | 한 클론은 "Lee Jun" (lee@example.com), 다른 클론은 연결 없음 | 여러 참여자 + "미확인" 한 명 → 매핑표에서 연결하는 시연 |
| orders/default order-history-export, insights 두 인텐트의 클론 | 매핑표 사람 둘 "Park Seoyeon"(park@example.com)과 "park seoyeon"(seoyeon.park@example.com)을 일부러 따로 둠 | 이름을 정규화하면 같아 "같은 사람일 수 있음" 제안이 뜸 → [묶기] 시연 |
| sandbox prompt-playground의 클론 | 연결 없음 | "미확인" (짧은 기록) |

데모 클론 ID는 U2 데모 감사 기록 생성기가 만든 파일 이름이다. 데모 매핑표는 그 이름을 그대로 쓰고, 시험이 두 파일이 맞는지 확인한다.

## 7. 엔터티 관계 (entities.md에서 옮긴 보기)

```mermaid
erDiagram
  Org ||--o{ Project : "포함"
  Project ||--o{ Space : "포함"
  Space ||--o{ Intent : "포함"
  OrgAssignment }o--|| Project : "지정"
  CloneAttribution }o--o| Person : "연결"
```

<!-- Text fallback: 조직은 프로젝트를, 프로젝트는 팀을, 팀은 인텐트를 포함한다. 조직 지정은 프로젝트 하나를 가리킨다. 클론 연결 결과는 사람 한 명에 연결되거나 미확인이다. -->

## 8. 규칙 요약 (rules.md에서 옮긴 보기)

- **조직(BR16)**: 저장소가 모두 같은 Git 조직일 때만 자동 조직이고, 원격이 없거나 여럿이면 미분류다. 관리자는 어떤 프로젝트든 기존 조직이나 새 관리자 조직으로 지정하고 되돌릴 수 있다. 같은 이름 조직은 따로 두고 이름으로 구분한다. 합계는 늘 맞는다. 지정은 모드별로 저장한다.
- **repos.json(BR17)**: 묶음의 저장소 주소를 읽고, 키는 묶음 루트다.
- **사람(BR18)**: 매핑표 → 최초 Git 작성자 → 미확인. 봇은 연결하지 않는다. 근거를 붙인다. 이메일 묶기는 제안만 하고 사람이 정한다. 데모는 저장소의 데모 매핑표를 쓴다. 저장하면 바로 반영된다.
- **화면(BR19~BR23)**: 대시보드 숫자와 이동, 상세, 거르기, 검색, 키보드 트리, 세 번 안.
- **소유(BR24, BR25)**: C2 기본 경로를 넘겨받고, 숫자 자리를 만들고, C11 창구를 연다.

## 9. 오류와 가장자리 경우

| 경우 | 동작 | 규칙 |
|---|---|---|
| repos.json의 두 저장소가 다른 Git 조직 | 미분류, 이유 "저장소들이 서로 다른 Git 조직에 있음" | BR16.1 |
| repos.json이 깨짐 | 읽지 못한 기록 1, 묶음 없이 읽음 | BR17.1 |
| 원격이 없는 프로젝트 | 미분류, 이유 "저장소 위치가 없음" | BR16.1 |
| 이름이 같은 자동 조직(다른 호스트) | 둘 다 보이고 "acme (github.com)" / "acme (gitlab.com)" | BR16.6 |
| 새 관리자 조직 "Platform", 자동 조직 github.com/platform도 있음 | 따로 두고 "Platform (관리자)" / "platform (github.com)" | BR16.3, BR16.6 |
| 관리자 조직 "Platform"이 있는데 새 이름 "PLATFORM"으로 지정 | 같은 조직("Platform")에 합침 | BR16.3 |
| 모드 전환 중 조직 지정·매핑표 저장 | 409 "모드 전환 중에는 저장할 수 없습니다" | BR16.8 |
| 두 탭에서 매핑표를 차례로 저장 | 뒤 저장은 409, 새로 고친 뒤 다시 | BR18.6 |
| 마지막 쪽을 넘는 page | 빈 목록 + 1쪽으로 돌아가기 | BR21.1 |
| 팀이 없는 프로젝트 | "이 프로젝트에는 아직 팀이 없습니다" | BR20.1 |
| 지정한 프로젝트를 출처에서 뺌 | 지정은 남고 설정에서 "지금 읽은 기록에 없는 프로젝트" | BR16.5 |
| 조직 지정 저장 중 앱이 꺼짐 | 이전 지정 그대로 (U2 BR6.3) | BR16.8 |
| 같은 클론의 파일을 서로 다른 사람이 처음 커밋 | 파일 수가 많은 쪽, 근거에 둘 다 | BR18.3 |
| 봇이 처음 커밋 | 미확인 + "봇 계정 …", [봇 아님]으로 고칠 수 있음 | BR18.4 |
| 한 이메일을 두 사람에 넣음 | 400, 이전 매핑표 유지 | BR18.6 |
| 데모 매핑표 파일이 깨짐 | 빈 매핑표, 읽지 못한 기록 1 | BR18.8 |
| 데모 모드에서 매핑표를 고친 뒤 실제 모드로 | 실제 매핑표는 그대로 | BR16.8, BR18.8 |
| 검색어 200자 초과 | 400 | BR22.1 |
| 늦게 온 검색 응답 | 버림 | BR22.3 |
| 거르기 from > to | 400, 화면은 칸 오류 | BR21.1 |
| 기록이 하나도 없음 | 대시보드 안내 | BR19.3 |
| 팀이 하나뿐인 프로젝트 | 팀 요약을 바로 | BR20.2 |
| 숫자 자리를 채우는 단위가 아직 없음 | 그 카드·열이 안 보임 | BR24.2 |

## 10. 다른 단위와의 연결

- **U2**: 스냅샷(C9)과 저장 창구(C10)를 쓴다. repos.json 읽기는 record-reader 안에 더한다(NFR11, 기록 해석 한 곳).
- **U4**: C11 `resolveClone`으로 결정자를, `listIntents`·`intentContext`로 계층을 묻는다. C13 자리 `dashboard.card.elapsed`·`dashboard.card.decisions`·`dashboard.recentDecisions`·`space.intentList.*`·`search.footer.decisionSearch`를 채운다.
- **U5**: 비용 자리, **U6**: 플러그인·버전 자리를 채운다.
- **U7**: 데모 매핑표의 사람과 미확인 클론을 시연 이야기에 쓴다.
- **기존 시험**: 대시보드가 `/`가 되고 탐색이 `/explore`로 옮겨 가므로 U3 코드 생성이 다음을 고친다(같은 Bolt 안, 검증 명령 `npm run verify`는 그대로): U1 `tests/e2e/u1-walking-skeleton/skeleton.spec.ts`(첫 화면 = 인텐트 목록 가정), U2 `tests/e2e/u2-ingestion/ingestion.spec.ts`(`goto('/')`), U1 화면 시험 중 첫 화면·경로를 가정한 것. 고칠 때는 이동한 경로만 바꾸고 확인하는 내용(인수 기준)은 줄이지 않는다.

## Assumptions & Open Questions

None.
