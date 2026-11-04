# 엔터티 — U3 계층과 사람

> 입력: `inception/domain-design/components.md`(OrgDirectory, PeopleResolver 엔터티), `inception/domain-design/decisions.md`(ADR-005, ADR-006), `inception/contract-design/contract-summary.md`(C2, C4, C9, C10, C11, C13), U1 `construction/u1-walking-skeleton/functional-design/entities.md`(Org, Project, Space, Intent 기준), U2 `construction/u2-ingestion/functional-design/entities.md`(AuditFileRecord, SettingsSection), 이 단계의 `functional-design-questions.md`(Q1~Q4).
>
> U1의 계층 엔터티를 넓히고, 조직 지정·사람·매핑표·검색·대시보드 엔터티를 더한다. 아래 YAML이 기준이다.

```yaml
entities:
  - name: Org
    owner: OrgDirectory
    description: 조직 하나 (U1 엔터티를 넓힘). 스냅샷과 조직 지정에서 그때그때 만들고 저장하지 않음
    attributes:
      - { name: orgKey, type: string, required: true, unique: true, constraints: "자동: '<호스트 소문자>/<owner>' (U1 BR2.5). 관리자: 'admin/<slug>' (BR16.3). 미분류: 'unassigned'" }
      - { name: kind, type: enum, required: true, allowed: [auto, admin, unassigned] }
      - { name: name, type: string, required: true, description: "자동은 owner, 관리자는 입력한 이름, 미분류는 문구 '미분류'" }
      - { name: host, type: string, required: false, description: "자동만. 관리자·미분류는 null" }
      - { name: displayName, type: string, required: true, description: "이름(NFKC·소문자)이 겹치는 묶음의 모든 조직에 꼬리: 자동 'name (host)', 관리자 'name (관리자)'. 겹치지 않으면 name (BR16.6)" }
      - { name: projectCount, type: integer, required: true }
      - { name: intentCount, type: integer, required: true }

  - name: Project
    owner: OrgDirectory
    description: AI-DLC 워크스페이스 하나 (U1 엔터티를 넓힘)
    attributes:
      - { name: projectKey, type: string, required: true, unique: true, description: "U1 BR2.3, ADR-005. repos.json 묶음도 묶음 루트의 키" }
      - { name: name, type: string, required: true }
      - { name: orgKey, type: string, required: true }
      - { name: orgSource, type: enum, required: true, allowed: [auto, admin] }
      - { name: autoOrgKey, type: string, required: true, description: "관리자 지정이 없었다면 들어갔을 조직 ([자동으로 되돌리기]에 씀)" }
      - { name: unassignedReason, type: enum, required: false, allowed: [no-remote, mixed-orgs], description: "자동 결과가 미분류일 때만" }
      - { name: repositories, type: string[], required: true, description: "정규화한 저장소 주소(OrgDirectory가 C9 WorkspaceRecord.repositories 또는 remote를 정규화). repos.json 묶음이면 저장소마다 하나, 아니면 워크스페이스 원격 하나(원격 없으면 빈 목록)" }
      - { name: sources, type: "{ sourceId, kind, role }[]", required: true, description: "같은 프로젝트 키의 출처 (주 출처·대기 출처, U2 BR8.6)" }
      - { name: harnesses, type: string[], required: true }
      - { name: spaceCount, type: integer, required: true }
      - { name: intentCount, type: integer, required: true }

  - name: RepoBundle
    owner: RecordReader
    description: 워크스페이스 루트의 repos.json 묶음 (C14 workspace-root). U3이 읽기를 더함(기록 해석은 record-reader 안, NFR11). 결과는 C9 WorkspaceRecord.repositories(원래 주소, 사용자 정보 제거)로만 내보낸다
    attributes:
      - { name: org, type: string, required: true, description: "repos.json의 org 값 (참고용, 조직 매핑에는 쓰지 않음)" }
      - { name: repos, type: "{ name, url?, branch? }[]", required: true, description: "repos.json 그대로. 주소 = url, 없으면 <루트>/<name>/.git/config의 origin(글자로 읽음, U1 remote.ts 방식). 둘 다 없으면 주소 없음 (BR17.1)" }

  - name: Space
    owner: OrgDirectory
    description: 팀 하나 (U1). 다른 프로젝트의 같은 이름 스페이스는 다른 팀
    attributes:
      - { name: spaceKey, type: string, required: true, unique: true, constraints: "projectKey + '/' + 스페이스 이름 (C2)" }
      - { name: projectKey, type: string, required: true }
      - { name: projectName, type: string, required: true }
      - { name: name, type: string, required: true }
      - { name: intentCount, type: integer, required: true }

  - name: Intent
    owner: OrgDirectory
    description: 인텐트 하나 (U1 그대로, 거르기 값만 더함)
    attributes:
      - { name: intentKey, type: string, required: true, unique: true }
      - { name: spaceKey, type: string, required: true }
      - { name: label, type: string, required: true }
      - { name: scope, type: string, required: true, description: "플랜 이름 (거르기 '플랜')" }
      - { name: status, type: string, required: true }
      - { name: statusGroup, type: enum, required: true, allowed: [in-flight, complete, archived, other], description: "U1 상태 묶음" }
      - { name: currentStage, type: string, required: false }
      - { name: startedAt, type: datetime, required: false }
      - { name: harness, type: string, required: true }

  - name: OrgAssignment
    owner: OrgDirectory
    description: 관리자 조직 지정. 앱 전용 데이터 폴더의 구역에 저장 (C10, 모드별 구역 BR16.8)
    attributes:
      - { name: projectKey, type: string, required: true, unique: true }
      - { name: orgKey, type: string, required: true, description: "기존 조직의 orgKey 또는 'admin/<slug>'" }
      - { name: orgName, type: string, required: true, constraints: "1~100자, 앞뒤 공백 제거. 저장 값은 BR16.3: 기존 조직을 고르면 그 조직의 name, 같은 slug의 관리자 조직이면 먼저 저장된 이름. 화면 표시용으로 함께 저장(그 조직에 남은 프로젝트가 없어도 이름을 보이려고)" }
      - { name: assignedAt, type: datetime, required: true }

  - name: Person
    owner: PeopleResolver
    description: 사람 하나. 매핑표의 사람(저장) 또는 Git 작성자에서 만든 사람(저장하지 않음)
    attributes:
      - { name: personId, type: string, required: true, unique: true, constraints: "매핑표: 'p-' + UUID 앞 12자리. Git에서 만든 사람: 'git:' + 이메일 소문자" }
      - { name: displayName, type: string, required: true, constraints: "1~100자" }
      - { name: emails, type: string[], required: true, constraints: "소문자로 정규화. 한 이메일은 한 사람에만 (BR18.6)" }
      - { name: origin, type: enum, required: true, allowed: [mapping, git] }

  - name: PeopleMapping
    owner: PeopleResolver
    description: 사람 매핑표 (C4). 모드별 구역에 저장 (BR18.8)
    attributes:
      - { name: people, type: "Person[] (origin = mapping)", required: true }
      - { name: cloneLinks, type: "{ cloneId, personId }[]", required: true, constraints: "cloneId 하나에 연결 하나" }
      - { name: botOverrides, type: "{ email, isBot }[]", required: true }
      - { name: updatedAt, type: datetime, required: false, description: "저장할 때마다 바뀜. 저장 요청의 baseUpdatedAt과 비교해 동시 저장을 막음 (BR18.6)" }

  - name: CloneAttribution
    owner: PeopleResolver
    description: 클론 하나를 사람으로 연결한 결과와 근거 (C4). 요청마다 스냅샷 + 매핑표로 계산하고 저장하지 않음
    attributes:
      - { name: projectKey, type: string, required: true }
      - { name: cloneId, type: string, required: true }
      - { name: personId, type: string, required: false }
      - { name: displayName, type: string, required: false }
      - { name: basis, type: enum, required: true, allowed: [mapping, git, unresolved] }
      - { name: isBot, type: boolean, required: true, description: "basis = mapping이면 false, 아니면 Git 작성자가 봇뿐일 때 true (BR18.4)" }
      - { name: evidence, type: string, required: true, description: "예: '매핑표: 클론 연결', '최초 커밋 작성자 kim@example.com (파일 3개)', '봇 계정 ci-bot@example.com', 'Git 이력 없음(얕은 복제)'" }
      - { name: gitAuthors, type: "{ name, email, files }[]", required: true, description: "이 클론의 감사 기록 파일에서 찾은 최초 작성자들 (근거 표시용)" }

  - name: MergeSuggestion
    owner: PeopleResolver
    description: "같은 사람일 수 있음" 제안 (Q4 A). 저장하지 않음
    attributes:
      - { name: normalizedName, type: string, required: true }
      - { name: personIds, type: string[], required: true, constraints: "서로 다른 사람 2명 이상" }

  - name: DashboardCounts
    owner: OrgDirectory
    description: 대시보드의 계층 숫자 (C2 /dashboard)
    attributes:
      - { name: orgCount, type: integer, required: true, description: "미분류 제외 조직 수" }
      - { name: projectCount, type: integer, required: true }
      - { name: spaceCount, type: integer, required: true }
      - { name: intentCount, type: integer, required: true }
      - { name: inFlightCount, type: integer, required: true }
      - { name: unassignedProjectCount, type: integer, required: true }
      - { name: orgs, type: "Org[] (미분류 포함, 맨 끝)", required: true }

  - name: IntentFilter
    owner: OrgDirectory
    description: 인텐트 목록 거르기 조건 (C2 /intents)
    attributes:
      - { name: orgKey, type: string, required: false }
      - { name: projectKey, type: string, required: false }
      - { name: spaceKey, type: string, required: false }
      - { name: status, type: enum, required: false, allowed: [in-flight, complete, archived, other] }
      - { name: scope, type: string, required: false }
      - { name: harness, type: string, required: false }
      - { name: from, type: date, required: false }
      - { name: to, type: date, required: false }
      - { name: page, type: integer, required: false, constraints: "1 이상, 기본 1" }

  - name: SearchHit
    owner: OrgDirectory
    description: 상단 검색 결과 한 줄 (C2). 사람 결과는 PeopleResolver가 줌
    attributes:
      - { name: kind, type: enum, required: true, allowed: [org, project, space, intent, person] }
      - { name: key, type: string, required: true }
      - { name: label, type: string, required: true }
      - { name: context, type: string, required: false, description: "소속 경로 (조직 › 프로젝트 › 팀)" }

  - name: NumberSlot
    owner: OrgDirectory
    description: 다른 단위가 숫자를 채우는 화면 자리 (C13 number-slots). U3은 자리와 빈 자리 규칙만 가짐
    attributes:
      - { name: slotId, type: string, required: true, description: "예: dashboard.card.cost" }
      - { name: owner, type: string, required: true, description: "채우는 단위 (C13 표)" }
```

## 관계

```mermaid
erDiagram
  Org ||--o{ Project : "포함"
  Project ||--o| RepoBundle : "repos.json"
  Project ||--o{ Space : "포함"
  Space ||--o{ Intent : "포함"
  OrgAssignment }o--|| Project : "projectKey로 지정"
  PeopleMapping ||--o{ Person : "사람"
  PeopleMapping ||--o{ CloneAttribution : "클론 연결로 결정"
  CloneAttribution }o--o| Person : "연결"
```

<!-- Text fallback: 조직은 프로젝트 여러 개를 포함하고, 프로젝트는 repos.json 묶음을 가질 수 있으며 스페이스 여러 개를, 스페이스는 인텐트 여러 개를 포함한다. 조직 지정은 프로젝트 키로 프로젝트 하나를 가리킨다. 매핑표는 사람 여러 명을 갖고, 클론 연결 결과를 정한다. 클론 연결 결과는 사람 한 명에 연결되거나 미확인이다. -->

## Assumptions & Open Questions

None.
