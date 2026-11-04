# 업무 규칙 — U3 계층과 사람

> 입력: `entities.md`, `inception/contract-design/contract-summary.md`(C2, C4, C10, C11, C13, C14), `inception/domain-design/decisions.md`(ADR-005, ADR-006), `inception/requirements-analysis/requirements.md`(FR2, FR3, FR4), `inception/user-stories/stories.md`(US2.1~US2.9), U1 `rules.md`(BR1~BR5, 그대로 유효), U2 `rules.md`(BR6~BR15, 그대로 유효), 이 단계의 `functional-design-questions.md`(Q1~Q4). 아래 YAML이 기준이다. U3 규칙은 BR16~BR25를 쓴다.

```yaml
rules:
  # BR16 — 조직 매핑과 지정 (OrgDirectory, FR2)
  - id: BR16.1
    statement: 자동 조직은 프로젝트의 모든 저장소 주소가 같은 호스트/owner일 때만 그 조직이고, 아니면 미분류다
    category: calculation
    applies_to: Project
    trigger: 스냅샷으로 계층을 만들 때
    logic: "저장소 주소 = repos.json 묶음이면 각 저장소의 주소(BR17.1), 아니면 워크스페이스 원격 하나(U1 BR2.1). 정규화한 주소의 (호스트 소문자, 첫 경로 조각)이 모두 같으면 그 조직(U1 BR2.5). 주소가 하나도 없으면 미분류(unassignedReason = no-remote). 둘 이상이 서로 다르면 미분류(mixed-orgs). 주소가 없는 저장소가 섞여 있으면 주소가 있는 것들만으로 판정한다"
    violation: 해당 없음
    source: FR2.2, FR2.3, AC2.3.1, AC2.3.2
  - id: BR16.2
    statement: 관리자 지정이 있으면 자동 조직보다 우선한다
    category: calculation
    applies_to: Project
    trigger: 스냅샷으로 계층을 만들 때
    logic: "현재 모드의 조직 지정 구역(BR16.8)에서 projectKey로 지정을 찾는다. 있으면 orgKey = 지정의 orgKey, orgSource = admin. 없으면 BR16.1의 자동 결과, orgSource = auto. 모든 프로젝트(미분류, 자동 매핑된 것)를 지정할 수 있다(Q2 A). autoOrgKey에는 늘 자동 결과를 남긴다"
    violation: 해당 없음
    source: FR2.4, AC2.3.3, Q2
  - id: BR16.3
    statement: 조직 지정은 기존 조직을 고르거나 새 관리자 조직 이름을 넣어서 한다
    category: validation
    applies_to: OrgAssignment
    trigger: PUT /api/v1/org-assignments
    logic: "요청 { projectKey, orgKey?, orgName? } — orgKey와 orgName 중 하나는 있어야 한다. (가) orgKey가 있으면 orgName은 무시한다. orgKey는 지금 스냅샷의 조직(자동·관리자) 중 하나여야 하고 그 조직에 합친다. 저장하는 orgName = 그 조직의 name(자동은 owner, 관리자는 그 조직의 저장된 이름). (나) orgKey가 없으면 orgName(앞뒤 공백 제거, 1~100자, 제어 문자 없음)으로 관리자 조직 'admin/<slug>'를 정한다. slug = NFKC + 소문자 + 공백 묶음을 '-'로. 같은 slug의 관리자 조직이 이미 있으면 그 조직에 합치고, 저장하는 orgName은 그 조직에 이미 저장된 이름(가장 먼저 지정된 것)이다(예: 'Platform'이 있는데 'PLATFORM'을 넣으면 'Platform'). 이름이 자동 조직과 같아도 자동으로 합치지 않는다(Q3 A). orgKey = 'unassigned'는 받지 않는다. 같은 프로젝트에 대한 저장은 마지막 저장이 이긴다(프로젝트마다 한 줄이라 덮어써도 다른 프로젝트를 지우지 않음)"
    violation: "projectKey가 지금 스냅샷에 없으면 404 NOT_FOUND, 둘 다 없으면 400 INVALID_INPUT(details.field = orgKey), orgKey가 없는 조직이거나 'unassigned'면 400(details.field = orgKey), orgName 형식이 틀리면 400(details.field = orgName), 모드 전환 중이면 409 CONFLICT(BR16.8)"
    source: FR2.4, C4, Q3
  - id: BR16.4
    statement: "[자동으로 되돌리기]는 그 프로젝트의 지정을 지운다"
    category: policy
    applies_to: OrgAssignment
    trigger: DELETE /api/v1/org-assignments/{projectKey}
    logic: 지정을 구역에서 지우고 다시 계산한다. 지정이 없으면 404. 남은 프로젝트가 없는 관리자 조직은 목록에서 사라진다
    violation: 없는 지정은 404
    source: FR2.4, Q2
  - id: BR16.5
    statement: 지금 스냅샷에 없는 프로젝트의 지정도 지우지 않고 남긴다
    category: policy
    applies_to: OrgAssignment
    trigger: 스냅샷으로 계층을 만들 때
    logic: 출처를 잠시 뺐거나 다른 모드일 수 있다. 지정 목록 화면(설정)에는 "지금 읽은 기록에 없는 프로젝트"로 보이고 [지정 지우기]를 둔다. 계층·합계에는 넣지 않는다
    violation: 해당 없음
    source: US1.6 AC1.6.3, FR2.4
  - id: BR16.6
    statement: 이름이 같은 조직은 따로 두고, 화면 이름으로 구분한다
    category: calculation
    applies_to: Org
    trigger: 조직 목록을 만들 때
    logic: "orgKey가 다르면 다른 조직이다(같은 name, 다른 host 포함). name을 NFKC + 소문자로 비교해 같은 조직이 둘 이상인 묶음에서는 그 묶음의 모든 조직에 꼬리를 붙인다: 자동 조직은 'name (host)', 관리자 조직은 'name (관리자)'. 겹치지 않으면 displayName = name. 예: (1) github.com/acme와 gitlab.com/acme → 'acme (github.com)', 'acme (gitlab.com)'. (2) 자동 github.com/platform과 관리자 'Platform' → 'platform (github.com)', 'Platform (관리자)'. (3) 자동 github.com/orders 하나뿐 → 'orders'. 미분류는 이름 비교에 넣지 않는다"
    violation: 해당 없음
    source: AC2.3.4, FR2.2
  - id: BR16.7
    statement: 미분류를 포함한 조직별 합계는 전체 합계와 같다
    category: invariant
    applies_to: DashboardCounts
    trigger: 대시보드·조직 목록을 만들 때
    logic: "프로젝트 하나는 조직 하나(또는 미분류)에만 들어간다. sum(org.intentCount) = intentCount, sum(org.projectCount) = projectCount. 미분류는 프로젝트가 있을 때만 목록 맨 끝에 보이고 orgCount에는 세지 않는다"
    violation: 시험에서 합계가 다르면 실패
    source: FR2.5, AC2.2.3
  - id: BR16.8
    statement: 조직 지정과 매핑표는 데이터 모드별 구역에 따로 저장한다
    category: policy
    applies_to: OrgAssignment
    trigger: 지정·매핑표를 읽거나 쓸 때
    logic: "'현재 모드'는 지금 스냅샷의 dataMode(meta.dataMode)다. 실제 모드: org-assignments, people-mapping 구역(C10). 데모 모드: org-assignments-demo, people-mapping-demo 구역(이 단계에서 더하는 구역, 소유 U3). 데모에서 바꾼 것은 실제 모드에 나타나지 않는다(Q1 A). 저장은 U2 BR6.3(원자적·직렬화). 설정의 모드가 스냅샷 모드와 다른 동안(모드 전환 중, U2 BR7.3) 지정·매핑표를 바꾸는 요청(PUT·DELETE)은 409 CONFLICT('모드 전환 중에는 저장할 수 없습니다')로 거부한다"
    violation: 해당 없음
    source: C10, Q1

  # BR17 — repos.json 묶음 (RecordReader 확장, C14)
  - id: BR17.1
    statement: 워크스페이스 루트에 repos.json이 있으면 묶음의 저장소 주소를 읽는다
    category: calculation
    applies_to: RepoBundle
    trigger: 출처를 읽을 때 (U2 읽기에 더함)
    logic: "<루트>/repos.json을 JSONC(// 와 /* */ 주석 허용)로 읽는다. { org: string, repos: [{ name, url?, branch? }] }. 저장소마다 url이 있으면 그것, 없으면 <루트>/<name>/.git/config의 origin을 글자로 읽는다(U1 BR2.1 방식, Git 실행 없음, readInsideRoot). 둘 다 없으면 그 저장소는 주소 없음. name은 경로 조각 하나여야 한다(U1 BR1.8과 같음). 읽은 주소는 사용자 정보만 지우고(U1 BR2.8) 정규화하지 않은 채 C9 WorkspaceRecord.repositories(repos.json 순서, 주소 없는 저장소는 빼고)에 넣는다. repos.json이 없으면 repositories는 비어 있다. 정규화는 OrgDirectory가 source-registry의 정규화 함수로 한다(U1 BR2.4 책임 그대로)"
    violation: "JSON이 깨졌거나 모양이 틀리면 ReadIssue(unreadable-file)로 세고 묶음이 없는 것처럼 읽는다. name이 위험하면 그 항목만 빼고 ReadIssue(unsafe-path)"
    source: C14 workspace-root, AC2.4.2, FR2.3
  - id: BR17.2
    statement: 묶음의 프로젝트 키는 묶음 루트의 키다
    category: calculation
    applies_to: Project
    trigger: 프로젝트 키를 정할 때
    logic: U1 BR2.1·BR2.3 그대로(표식 → 루트 Git origin → 실제 경로). 묶음 안 저장소 주소는 키에 쓰지 않는다(ADR-005)
    violation: 해당 없음
    source: ADR-005, AC2.4.2

  # BR18 — 사람 연결 (PeopleResolver, FR3, ADR-006)
  - id: BR18.1
    statement: 클론은 매핑표 → 최초 Git 작성자 → 미확인 순으로 사람에 연결한다
    category: calculation
    applies_to: CloneAttribution
    trigger: 결정자를 보일 때 (스냅샷 + 현재 모드 매핑표로 계산)
    logic: "cloneId는 클론마다 무작위로 생기는 값이라 전역에서 하나로 본다. 그래서 매핑표 연결은 cloneId만으로 찾고 모든 프로젝트에 적용된다. (1) 매핑표 cloneLinks에 cloneId가 있으면 그 사람, basis = mapping, isBot = false. (2) 아니면 그 프로젝트에서 이 cloneId의 감사 기록 파일들(AuditFileRecord.firstCommitAuthor) 중 봇이 아닌 작성자를 모은다. 하나 이상이면 BR18.3으로 하나를 고르고, basis = git. 그 작성자 이메일이 매핑표의 어떤 사람의 emails에 있으면 그 사람(묶인 사람)으로, 없으면 Git에서 만든 사람('git:' + 이메일). (3) 아니면 unresolved. 결과마다 evidence를 붙인다"
    violation: 해당 없음
    source: FR3.1, FR3.2, AC2.8.1, AC2.9.1, ADR-006
  - id: BR18.2
    statement: 최초 작성자는 파일을 나중에 고친 사람으로 바뀌지 않는다
    category: invariant
    applies_to: CloneAttribution
    trigger: 결정자를 보일 때
    logic: U2 BR12.5의 firstCommitAuthor(그 파일 이력의 가장 오래된 커밋 작성자)만 쓴다. 나중 커밋 작성자는 보지 않는다
    violation: 해당 없음
    source: AC2.8.2
  - id: BR18.3
    statement: 한 클론의 파일들에서 최초 작성자가 다르면 파일 수가 많은 작성자를 쓴다
    category: calculation
    applies_to: CloneAttribution
    trigger: BR18.1 (2)
    logic: "이메일(소문자)별 파일 수가 가장 많은 작성자. 같으면 이메일 사전순 첫째. evidence에 모든 작성자와 파일 수를 남긴다(예: '최초 커밋 작성자 kim@example.com (파일 3개), lee@example.com (파일 1개)')"
    violation: 해당 없음
    source: ADR-006
  - id: BR18.4
    statement: 봇 계정은 사람으로 연결하지 않는다
    category: validation
    applies_to: CloneAttribution
    trigger: BR18.1 (2)
    logic: "이름 또는 이메일(대소문자 무시)에 '[bot]', 'bot@', 'noreply'가 들어 있으면 봇. 매핑표 botOverrides에 그 이메일이 있으면 그 값(isBot)이 우선. 봇 작성자만 있으면 unresolved이고 isBot = true, evidence = '봇 계정 <이메일>'"
    violation: 해당 없음
    source: AC2.8.3, ADR-006
  - id: BR18.5
    statement: 결정자 이름 옆에 근거를 붙인다
    category: calculation
    applies_to: CloneAttribution
    trigger: 화면에 결정자를 보일 때
    logic: "mapping → '<displayName> (매핑표)', git → '<displayName> (git)', unresolved → '미확인'(누르면 매핑표로 가서 그 클론이 골라진 상태). Git에서 만든 사람의 displayName = 커밋 작성자 이름, 비었으면 이메일의 @ 앞 + '@'. 화면에서 근거 글자에 마우스를 올리거나 포커스하면 evidence 전체가 보인다. 작성자가 없을 때의 evidence는 C9 auditFiles의 authorUnknownReason(U2가 채움, C9에 더하는 필드)으로 만든다: no-git → 'Git 이력 없음(저장소가 아님)', shallow → '(얕은 복제)', worktree → '(worktree)', not-committed → '(아직 커밋 안 됨)', git-timeout → '(시간 초과)', git-unreadable → '(이력을 읽을 수 없음)'. 한 클론의 파일들 이유가 다르면 가장 많은 이유 하나"
    violation: 해당 없음
    source: FR3.3, FR3.4, AC2.8.1, AC2.13.3
  - id: BR18.6
    statement: 매핑표는 저장 전에 일관성을 검사한다
    category: validation
    applies_to: PeopleMapping
    trigger: PUT /api/v1/people/mapping
    logic: "people: personId는 'p-' + 12자리 16진수, displayName 1~100자, emails는 소문자로 정규화하고 '@'가 하나 있는 320자 이하. 한 이메일이 두 사람에 있으면 거부. cloneLinks: cloneId 1~200자(경로 구분자·제어 문자 없음), 같은 cloneId 두 번 거부, personId는 people 안에 있어야 함. botOverrides: 이메일 형식, 같은 이메일 두 번 거부. 전체 2MB 이하. 요청에 baseUpdatedAt(지금 화면이 받은 매핑표의 updatedAt, 처음이면 null)을 함께 보낸다. 저장된 updatedAt과 다르면 409 CONFLICT('다른 곳에서 매핑표가 바뀌었습니다 — 새로 고친 뒤 다시')로 거부한다. 같으면 통째로 바꾸고(원자적, BR6.3) updatedAt을 새 시각으로"
    violation: "400 INVALID_INPUT, details.field에 처음 틀린 곳(예: people[2].emails[0]). 기준이 다르거나 모드 전환 중이면 409 CONFLICT"
    source: FR3.2, AC2.9.3, C4
  - id: BR18.7
    statement: 같은 Git 이름의 다른 이메일은 묶지 않고 제안만 한다
    category: calculation
    applies_to: MergeSuggestion
    trigger: GET /api/v1/people
    logic: "사람(매핑표 사람 + Git에서 만든 사람)의 이름을 NFKC + 소문자 + 공백 제거로 정규화해 같은 값을 가진 서로 다른 사람이 둘 이상이면 제안 하나. 이미 한 사람으로 묶인 이메일은 제안하지 않는다. 화면의 [묶기]는 매핑표에 사람 하나(이메일 합침)를 만들거나 기존 매핑표 사람에 이메일을 더해 저장한다(Q4 A)"
    violation: 해당 없음
    source: AC2.9.2, Q4
  - id: BR18.8
    statement: 데모 모드의 매핑표는 저장소의 데모 매핑표 위에 데모 구역의 고친 내용을 얹은 것이다
    category: policy
    applies_to: PeopleMapping
    trigger: 데모 모드에서 매핑표를 읽을 때
    logic: "기본 = <앱 루트>/demo/people-mapping.json(읽기만, 지어낸 사람과 example.com 이메일, BR3.2). 데모 구역 people-mapping-demo가 있으면 그것이 통째로 대신한다(처음 저장할 때 기본을 복사해 시작). [데모 매핑표 처음으로]는 데모 구역을 지운다. 데모 매핑표에는 일부 클론을 일부러 넣지 않아 '미확인'과 매핑표 연결을 시연할 수 있게 한다"
    violation: "데모 매핑표 파일이 깨졌으면 빈 매핑표로 보고 ReadIssue를 하나 센다(앱은 뜸)"
    source: Q1, FR3.2, FR11.1
  - id: BR18.9
    statement: 매핑표를 바꾸면 다시 읽지 않아도 바로 반영된다
    category: policy
    applies_to: CloneAttribution
    trigger: 매핑표 저장 직후
    logic: 연결 결과는 (snapshotId, 매핑표 버전)으로 캐시하고 매핑표가 바뀌면 캐시를 버린다. 기록 파일을 다시 읽지 않는다. AC2.9.1의 "다시 읽으면" 조건보다 빠르게 보이는 것이므로 그 기준을 만족한다
    violation: 해당 없음
    source: AC2.9.1

  # BR19 — 대시보드 (US2.1)
  - id: BR19.1
    statement: 대시보드는 계층 숫자와 조직 목록을 보이고, 다른 단위의 숫자 자리는 채워졌을 때만 보인다
    category: calculation
    applies_to: DashboardCounts
    trigger: GET /api/v1/dashboard
    logic: "조직 수(미분류 제외), 프로젝트·팀·인텐트 수, 진행 중 수(statusGroup = in-flight), 미분류 프로젝트 수, 조직 목록(이름순, 미분류 맨 끝). 경과 시간·의사결정 수·비용·최근 의사결정은 C13 숫자 자리이며 채우는 단위가 없으면 그 카드를 그리지 않는다(빈 칸·0을 보이지 않음). 시간 기준: 시연 규모(인텐트 100개)에서 앱이 뜬 뒤 대시보드를 열면 3초 안에 계층 숫자와 조직 목록이 모두 보인다(U1 NFR1.2와 같은 측정 조건). /dashboard 응답 시간 목표는 NFR Design에서 정한다"
    violation: 해당 없음
    source: FR4.1, AC2.1.1, C13
  - id: BR19.2
    statement: 요약 카드를 누르면 그 목록으로 간다
    category: policy
    applies_to: DashboardCounts
    trigger: 카드 누름
    logic: "조직 → 조직 탐색(/explore), 프로젝트 → 조직 탐색, 팀 → 조직 탐색, 인텐트 → 인텐트 목록(/intents), 진행 중 → 인텐트 목록 status=in-flight, 미분류 → 설정의 조직 지정(/settings/orgs). 조직 목록의 한 줄 → 그 조직이 골라진 조직 탐색"
    violation: 해당 없음
    source: AC2.1.3, FR4.7
  - id: BR19.3
    statement: 기록이 하나도 없으면 안내를 보인다
    category: policy
    applies_to: DashboardCounts
    trigger: 인텐트 수 0이고 프로젝트 수 0
    logic: "'아직 연결된 기록이 없습니다'와 [설정으로] [데모 켜기](데모 켜기는 실제 모드에서만 보임). 실제 모드에서 출처 0개면 U2 BR13.4의 처음 켤 때 안내가 먼저다"
    violation: 해당 없음
    source: FR4 인수 기준, US1.8

  # BR20 — 프로젝트·팀 상세 (US2.4, US2.5)
  - id: BR20.1
    statement: 프로젝트 상세는 소속 조직과 매핑 출처, 저장소, 출처, 하니스, 팀을 보인다
    category: calculation
    applies_to: Project
    trigger: GET /api/v1/projects/{projectKey}
    logic: "소속 조직(displayName) + 매핑 출처 글자('자동(저장소 위치)' / '관리자 지정' / 미분류면 '미분류 — 저장소 위치가 없음' 또는 '미분류 — 저장소들이 서로 다른 Git 조직에 있음') + [조직 바꾸기]·[자동으로 되돌리기](admin일 때), 포함 저장소(repositories, 비었으면 '저장소 주소 없음'), 출처(주/대기), 하니스, 팀 목록(팀 이름, 인텐트 수), 인텐트 수. 경과 시간·비용·플러그인·버전은 C13 숫자 자리"
    violation: "없는 키는 404. 팀이 하나도 없으면 '이 프로젝트에는 아직 팀이 없습니다'"
    source: FR4.3, AC2.4.1, AC2.4.2
  - id: BR20.2
    statement: 팀이 하나뿐인 프로젝트는 팀 목록 대신 그 팀 요약을 바로 보인다
    category: policy
    applies_to: Project
    trigger: 프로젝트 상세를 그릴 때
    logic: 팀 요약 = 팀 상세의 머리와 인텐트 목록 앞 5개 + [팀 상세 보기]
    violation: 해당 없음
    source: AC2.4.3
  - id: BR20.3
    statement: 팀 상세는 소속 프로젝트·조직과 인텐트 목록을 보인다
    category: calculation
    applies_to: Space
    trigger: GET /api/v1/spaces/{spaceKey}
    logic: "팀 이름 옆에 프로젝트 이름(같은 이름 팀 구분, FR2.6), 조직, 인텐트 목록(U1 칸: 이름, 플랜, 현재 단계, 상태, 시작일 + C13 자리: 경과 시간, 비용, 참여자 수). 20개씩"
    violation: 없는 키는 404. 인텐트가 없으면 '이 팀에는 아직 인텐트가 없습니다'
    source: FR4.4, AC2.5.1, AC2.5.2, AC2.5.3

  # BR21 — 인텐트 목록 거르기 (US2.6)
  - id: BR21.1
    statement: 인텐트 목록은 조건을 모두 만족하는 인텐트만 보인다
    category: calculation
    applies_to: IntentFilter
    trigger: GET /api/v1/intents
    logic: "조건끼리 AND. orgKey는 지정 반영 후 조직(BR16.2). status는 상태 묶음. scope·harness는 정확히 같음. from/to는 시작일(이 컴퓨터 시간대의 날짜)이 from 이상 to 이하(둘 다 포함). 시작일이 없는 인텐트는 from/to가 있으면 빠진다. 정렬은 U1 BR4.6, 20개씩, meta.page.total"
    violation: "page < 1, 날짜 형식 틀림, from > to, 모르는 status는 400 INVALID_INPUT. 없는 orgKey 등은 400이 아니라 빈 결과. 마지막 쪽을 넘는 page는 200 + 빈 data + meta.page.total(화면은 1쪽으로 돌아가기를 보임)"
    source: FR4.5, AC2.6.1, AC2.6.2
  - id: BR21.2
    statement: 거르기 화면은 고를 수 있는 값만 보이고, 결과가 없으면 지우기를 권한다
    category: policy
    applies_to: IntentFilter
    trigger: 인텐트 목록 화면
    logic: "선택지 = 지금 스냅샷에 있는 값(조직, 프로젝트, 팀, 상태, 플랜, 하니스). 조건은 주소 query에 남아 뒤로 가기·새로 고침·링크로 유지된다. 결과 0개면 '조건에 맞는 인텐트가 없습니다 — 필터 지우기'. 쪽 표시는 '48개 중 1~20'"
    violation: 해당 없음
    source: AC2.6.2, AC2.6.3

  # BR22 — 상단 검색 (US2.7)
  - id: BR22.1
    statement: 상단 검색은 조직·프로젝트·팀·인텐트·사람 이름에서 검색어를 찾는다
    category: calculation
    applies_to: SearchHit
    trigger: GET /api/v1/search?q=
    logic: "q를 앞뒤 공백 제거, NFKC, 소문자로. 대상: 조직 displayName·orgKey, 프로젝트 name·projectKey, 팀 name, 인텐트 label·dirName, 사람 displayName·emails(현재 모드 매핑표 + 이 스냅샷에서 연결된 Git 사람). 부분 일치. 종류별 최대 5개, 종류 순서는 조직 → 프로젝트 → 팀 → 인텐트 → 사람. 종류 안에서는 앞부분 일치가 먼저, 그다음 이름순. context = 소속 경로"
    violation: "q가 비었거나 200자 초과면 400 INVALID_INPUT"
    source: FR4.6, AC2.7.1
  - id: BR22.2
    statement: 검색 결과를 누르면 그 화면으로 간다
    category: policy
    applies_to: SearchHit
    trigger: 결과 누름
    logic: "조직 → 그 조직이 골라진 조직 탐색, 프로젝트 → 프로젝트 상세, 팀 → 팀 상세, 인텐트 → 인텐트 상세, 사람 → 사람 화면(/people)에서 그 사람이 골라진 상태. 결과 아래 자리 search.footer.decisionSearch는 U4가 채운다(C13)"
    violation: 결과가 없으면 '검색 결과가 없습니다'
    source: AC2.7.1, AC2.7.2
  - id: BR22.3
    statement: 검색창은 입력을 잠깐 기다렸다가 묻고, 키보드로 결과를 고른다
    category: policy
    applies_to: SearchHit
    trigger: 입력
    logic: "마지막 입력 뒤 200ms에 묻는다. 위·아래 화살표로 결과 이동, Enter로 열기, Esc로 닫기. 앞 요청보다 늦게 온 응답은 버린다"
    violation: 해당 없음
    source: FR4.6, NFR7

  # BR23 — 탐색과 경로 (US2.2)
  - id: BR23.1
    statement: 조직 탐색 트리는 키보드로 움직이고 펼치고 접는다
    category: policy
    applies_to: Org
    trigger: 트리에 포커스
    logic: "위·아래: 보이는 항목 이동, 오른쪽: 접힌 항목 펼치기 / 펼쳐진 항목이면 첫 자식으로, 왼쪽: 펼쳐진 항목 접기 / 접혔으면 부모로, Enter·Space: 고르기(U1 BR5.3 범위 좁히기), Home·End: 처음·끝. 트리 하나에 Tab 정지점 하나(roving tabindex). 미분류는 맨 아래(U1 BR5.1)"
    violation: 해당 없음
    source: AC2.2.2, NFR7
  - id: BR23.2
    statement: 모든 화면은 대시보드에서 세 번 안에 닿고, 위에 경로를 보인다
    category: invariant
    applies_to: Org
    trigger: 화면을 그릴 때
    logic: "대시보드 → (조직 탐색 | 인텐트 목록 | 설정 | 사람) → (프로젝트 상세 | 팀 상세 | 인텐트 상세). 조직 탐색에서 트리로 고르는 것은 같은 화면 안이라 세지 않는다. 고른 프로젝트·팀의 오른쪽 요약에 [프로젝트 상세]·[팀 상세] 링크가 있고, 목록의 인텐트 줄은 인텐트 상세로 간다. 대시보드 조직 목록의 줄은 그 조직이 골라진 조직 탐색으로 간다. 상단 검색으로는 한 번. 경로 표시: 대시보드 › 조직 › 프로젝트 › 팀 › 인텐트(있는 단계까지)"
    violation: 시험에서 네 번 이상 걸리는 화면이 있으면 실패
    source: FR4.7, AC2.7.3, AC2.2.1

  # BR24 — 소유 넘겨받기와 숫자 자리 (C13)
  - id: BR24.1
    statement: U1이 만든 C2 기본 경로와 그 코드를 U3 폴더로 옮긴다
    category: policy
    applies_to: Org
    trigger: U3 코드 생성
    logic: "/orgs, /orgs/{orgKey}/projects, /projects/{projectKey}/spaces, /spaces/{spaceKey}/intents, /intents, /intents/{intentKey}의 등록과 처리 코드를 U3 폴더로 옮긴다. 응답 모양은 C2의 U1 필드를 그대로 두고 더하기만 한다. U3 뒤에는 U1 폴더에 C2 경로가 남지 않는다"
    violation: 해당 없음
    source: C13
  - id: BR24.2
    statement: 숫자 자리는 C13 표대로 만들고, 채우는 단위가 없으면 보이지 않는다
    category: policy
    applies_to: NumberSlot
    trigger: 대시보드·상세·목록을 그릴 때
    logic: "자리 id는 C13 number-slots 표 그대로. 표의 칸(열)도 채우는 단위가 없으면 열 자체를 그리지 않는다. 채우는 단위는 등록 파일로 자리에 구성 요소를 넣는다(U3 파일을 고치지 않음)"
    violation: 해당 없음
    source: C13

  # BR25 — 계층·사람 조회 창구 (C11)
  - id: BR25.1
    statement: 다른 단위는 계층과 사람을 C11 창구로만 묻는다
    category: policy
    applies_to: CloneAttribution
    trigger: U4·U5·U6·U8이 계층·사람을 쓸 때
    logic: "intentContext, listIntents, resolveClone, person을 내보낸다. 결과는 같은 snapshotId와 현재 모드 매핑표 기준이다. resolveClone(projectKey, cloneId)은 BR18.1 결과의 { personId, displayName, basis, isBot }을 준다(displayName은 C11에 더하는 필드)"
    violation: 해당 없음
    source: C11
```

## 규칙 요약

| 묶음 | ID | 무엇 | 출처 |
|---|---|---|---|
| 조직 매핑·지정 | BR16.1~BR16.8 | 모든 저장소가 같은 호스트/owner일 때만 자동 조직(아니면 미분류: 원격 없음·여러 조직), 관리자 지정 우선(모든 프로젝트), 기존 조직 고르기 또는 새 관리자 조직, 되돌리기, 없는 프로젝트의 지정 보존, 같은 이름 조직 구분, 합계 일치, 모드별 구역 | FR2, AC2.3.x, AC2.2.3 |
| repos.json | BR17.1~BR17.2 | 묶음의 저장소 주소 읽기(JSONC, url 또는 하위 폴더 origin), 묶음 키 = 루트 키 | C14, AC2.4.2, ADR-005 |
| 사람 연결 | BR18.1~BR18.9 | 매핑표 → 최초 Git 작성자 → 미확인, 나중 커밋 무시, 작성자 여럿이면 파일 수, 봇 판별·덮어쓰기, 근거 표시, 매핑표 검사, 같은 이름 제안, 데모 매핑표, 저장 즉시 반영 | FR3, AC2.8.x, AC2.9.x, ADR-006 |
| 대시보드 | BR19.1~BR19.3 | 계층 숫자·조직 목록, 빈 숫자 자리 숨김, 카드 이동, 기록 없음 안내 | FR4.1, AC2.1.x |
| 상세 | BR20.1~BR20.3 | 프로젝트 상세(매핑 출처·저장소·출처·하니스·팀), 팀 하나면 요약, 팀 상세 | FR4.3, FR4.4, AC2.4.x, AC2.5.x |
| 거르기 | BR21.1~BR21.2 | AND 거르기·날짜 범위·400 사유, 선택지·주소 유지·빈 결과 | FR4.5, AC2.6.x |
| 검색 | BR22.1~BR22.3 | 다섯 종류 부분 일치·종류별 5개, 결과 이동, 200ms 기다림·키보드 | FR4.6, AC2.7.x |
| 탐색 | BR23.1~BR23.2 | 트리 키보드, 세 번 안·경로 | FR4.7, AC2.2.x |
| 소유·자리 | BR24.1~BR24.2 | C2 기본 경로 넘겨받기, 숫자 자리 | C13 |
| 조회 창구 | BR25.1 | C11 내보내기 | C11 |

U1의 BR1.1~BR5.7, U2의 BR6.1~BR15.6은 그대로 유효하다.

## Assumptions & Open Questions

None.
