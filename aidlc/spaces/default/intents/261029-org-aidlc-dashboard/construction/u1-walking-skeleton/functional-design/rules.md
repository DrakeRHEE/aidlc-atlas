# 업무 규칙 — U1 걷는 뼈대

> 입력: `entities.md`, `inception/contract-design/contract-summary.md`(C1, C2, C13, C14), `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`(US1.1, US1.4, US1.8, US2.2), 이 단계의 `functional-design-questions.md`(Q1~Q4). 아래 YAML이 기준이다.

```yaml
rules:
  # BR1 — 기록 읽기 (RecordReader)
  - id: BR1.1
    statement: 출처 폴더 바로 아래에 aidlc/spaces/ 폴더가 있으면 그 폴더를 AI-DLC 워크스페이스로 본다
    category: validation
    applies_to: DataSource, WorkspaceRecord
    trigger: 시작할 때 출처를 읽을 때
    logic: IF 출처 폴더가 없음 THEN 출처 상태 failed(folder-missing). IF 폴더는 있으나 aidlc/spaces/가 없음 THEN failed(no-aidlc-records). ELSE 워크스페이스로 읽음
    violation: 그 출처만 실패로 표시하고 다른 출처는 계속 읽는다. 응답 meta.partial = true
    source: FR1.1, FR1.5
  - id: BR1.2
    statement: aidlc/spaces/ 아래 각 폴더가 스페이스이고, 스페이스 이름은 폴더 이름 그대로다
    category: constraint
    applies_to: SpaceRecord
    trigger: 워크스페이스를 읽을 때
    logic: IF 폴더 이름이 '.'으로 시작 THEN 건너뜀 (숨김·운영체제 파일). ELSE 스페이스로 읽음
    violation: 해당 없음
    source: FR2.6
  - id: BR1.3
    statement: 스페이스의 인텐트는 intents/intents.json의 항목에서 만들고, 각 인텐트의 상태 파일에서 시작일·현재 단계·단계 진행을 더한다
    category: calculation
    applies_to: IntentRecord
    trigger: 스페이스를 읽을 때
    logic: "IF 항목에 slug와 status가 있음 THEN 인텐트 하나 (scope는 엔진에서 선택값이라 없으면 '—'로 보임). 기록 폴더는 AI-DLC 엔진과 같은 규칙으로 찾는다: dirName이 있으면 그 이름의 폴더, 없으면(이전 형식 항목) intents/ 아래에서 이름이 '<slug>-'로 시작하고 나머지가 16진수이며 uuid의 끝부분과 같은 폴더. 상태 파일(<기록 폴더>/aidlc-state.md)의 Start Date, Phase Progress, Stage Progress를 읽음. 현재 단계 = Stage Progress에서 [-], [?], [R] 표시가 붙은 첫 단계, 없으면 비움. 같은 intents.json 안에서 같은 기록 폴더를 가리키는 항목이 또 나오면 첫 항목만 쓰고 ReadIssue(duplicate-intent)"
    violation: slug·status가 빠진 항목, 또는 기록 폴더를 찾을 수 없는 항목은 건너뛰고 ReadIssue(unreadable-file, 줄 번호 없음)로 센다
    source: FR1.1, FR4.2
  - id: BR1.4
    statement: intents.json이 없거나 해석할 수 없으면 그 스페이스는 인텐트가 없는 스페이스로 보이고, 읽기 문제로 센다
    category: policy
    applies_to: SpaceRecord, ReadIssue
    trigger: 스페이스를 읽을 때
    logic: IF intents.json 없음 THEN 인텐트 0개, 문제 아님 (아직 인텐트를 만들지 않은 스페이스). IF 파일은 있으나 JSON 배열이 아님 THEN 인텐트 0개 + ReadIssue(unreadable-file)
    violation: 다른 스페이스와 출처는 계속 읽는다
    source: FR1.4
  - id: BR1.5
    statement: 상태 파일은 State Version 8(AI-DLC 2.x)만 해석한다
    category: validation
    applies_to: IntentRecord
    trigger: 상태 파일을 읽을 때
    logic: IF 상태 파일 없음 THEN stateStatus = missing (인텐트는 목록에 남고 시작일·현재 단계는 비움). IF State Version이 8이 아님 THEN stateStatus = unsupported + ReadIssue(unsupported-format). IF 읽을 수 없음 THEN stateStatus = unreadable + ReadIssue(unreadable-file). ELSE ok
    violation: 인텐트는 intents.json 값만으로 목록에 보인다
    source: FR1.4, NFR11
  - id: BR1.6
    statement: 출처 폴더 안의 어떤 파일도 쓰거나 바꾸지 않는다
    category: policy
    applies_to: RecordReader
    trigger: 모든 읽기
    logic: 파일은 읽기 전용으로만 연다. 잠금 파일·캐시·색인을 출처 폴더에 만들지 않는다. Git 명령은 읽기 명령(원격 주소 조회)만 쓴다
    violation: 해당 없음 (쓰기 경로가 코드에 없어야 함, 시험이 읽기 전후 파일 수정 시각·내용을 비교)
    source: FR1.7, NFR5
  - id: BR1.7
    statement: 사람별 커서와 기기 전용 파일은 읽지 않는다
    category: policy
    applies_to: RecordReader
    trigger: 워크스페이스를 읽을 때
    logic: active-space, active-intent, .aidlc-clone-id, .aidlc-sessions/, .aidlc-engine/ 은 건너뛴다
    violation: 해당 없음
    source: FR1.7
  - id: BR1.8
    statement: 기록에 적힌 폴더 이름으로 워크스페이스 밖을 읽지 않는다
    category: validation
    applies_to: IntentRecord, ReadIssue
    trigger: intents.json의 dirName으로 상태 파일 경로를 만들 때
    logic: IF dirName이 비었거나 '/', '\\', '..', 널 문자를 포함 THEN 그 항목을 건너뛰고 ReadIssue(unsafe-path). 경로를 만든 뒤 실제 경로(심볼릭 링크 해석)가 워크스페이스 루트 안이 아니면 같은 처리
    violation: 그 인텐트만 빠지고 나머지는 계속 읽는다
    source: NFR2, NFR5

  # BR2 — 프로젝트와 조직 (SourceRegistry, OrgDirectory)
  - id: BR2.1
    statement: 프로젝트 원격 주소는 표식 파일 → Git origin → 없음 순으로 정한다
    category: calculation
    applies_to: WorkspaceRecord
    trigger: 워크스페이스를 읽을 때
    logic: IF 루트에 올바른 atlas-workspace.json이 있음 THEN remote = 표식의 remote (remoteSource = marker). ELSE IF 루트가 Git 저장소의 최상위이고 origin이 있음 THEN remote = origin 주소 (git). 상위 폴더의 저장소는 쓰지 않는다. ELSE 없음 (none). 이 규칙은 RecordReader가 원래 주소를 읽는 데까지이고, 정규화와 키는 SourceRegistry가 한다 (BR2.3)
    violation: 해당 없음
    source: FR2.1, FR11.3
  - id: BR2.2
    statement: 표식 파일이 깨졌거나 형식이 틀리면 무시하고 Git 원격으로 넘어간다
    category: validation
    applies_to: WorkspaceMarker, ReadIssue
    trigger: 표식 파일을 읽을 때
    logic: IF JSON이 아님 OR schemaVersion이 1이 아님 OR remote가 BR2.3의 원격 주소 형식이 아님 OR 2048자 초과 THEN 표식을 무시하고 ReadIssue(invalid-marker)
    violation: 워크스페이스는 Git 원격 또는 실제 경로로 계속 식별된다
    source: FR2.1
  - id: BR2.3
    statement: SourceRegistry가 원격 주소를 정규화해 프로젝트 키를 정하고, 원격이 없으면 실제 경로를 키로 쓴다
    category: calculation
    applies_to: DataSource.projectKey (SourceRegistry, ADR-005)
    trigger: 출처의 워크스페이스를 읽은 직후
    logic: "받는 원격 형식: https://host/path, http://host/path, ssh://[user@]host[:port]/path, user@host:path(scp 형식). 정규화: 스킴·사용자 정보·포트 제거, 호스트만 소문자(경로 대소문자 유지), 끝의 '.git'과 '/' 제거 → 키 = host + '/' + path. 로컬 경로나 file:// 원격처럼 호스트가 없는 원격은 원격이 없는 것으로 본다. 원격이 없으면 키 = 'path:' + 실제 경로(심볼릭 링크 해석, 끝 '/' 제거)"
    violation: 해당 없음 (형식이 맞지 않는 Git origin은 원격 없음으로 본다)
    source: FR2.1
  - id: BR2.8
    statement: 원격 주소에 든 사용자 정보는 읽는 즉시 지운다
    category: policy
    applies_to: WorkspaceRecord.remote
    trigger: 표식 파일이나 Git origin에서 주소를 읽을 때
    logic: "https://user:token@host/... 의 'user:token@' 부분을 지운 주소만 기록·화면·로그·응답에 쓴다. scp 형식의 'git@'처럼 비밀이 아닌 사용자 이름도 같이 지운다"
    violation: 해당 없음
    source: NFR2
  - id: BR2.4
    statement: 같은 프로젝트 키가 두 번 나오면 먼저 읽은 출처만 쓴다
    category: constraint
    applies_to: Project, ReadIssue
    trigger: 출처들을 모아 계층을 만들 때
    logic: 출처 순서(고정 데모 워크스페이스 이름순, 그다음 저장소 자신)대로 보고, 이미 있는 키면 뒤의 것을 건너뛰고 ReadIssue(duplicate-project)
    violation: 합계가 두 번 세지지 않는다. U2가 주 출처·대기 출처 규칙(C9 R-03)으로 넓힌다
    source: FR2.5
  - id: BR2.5
    statement: 조직은 원격 주소의 호스트와 첫 경로 조각(owner)으로 자동 매핑하고, 원격이 없으면 미분류다
    category: calculation
    applies_to: Organization, Project
    trigger: 프로젝트를 만들 때
    logic: IF 키가 host/owner/... 형식 THEN orgKey = 소문자 host + '/' + 소문자 owner, 조직 이름 = owner 원래 표기, orgSource = auto. ELSE orgKey = unassigned
    violation: 해당 없음
    source: FR2.2, FR2.3
  - id: BR2.6
    statement: 프로젝트 이름은 표식의 displayName → 원격 주소의 마지막 경로 조각 → 폴더 이름 순으로 정한다
    category: calculation
    applies_to: Project
    trigger: 프로젝트를 만들 때
    logic: 첫 번째로 비어 있지 않은 값을 쓴다
    violation: 해당 없음
    source: FR4.3
  - id: BR2.7
    statement: 하니스는 워크스페이스 루트의 하니스 폴더로 정한다
    category: calculation
    applies_to: Project, Intent
    trigger: 워크스페이스를 읽을 때
    logic: ".claude → claude, .kiro → kiro, .codex → codex, .cursor → cursor, .aidlc → opencode. 여럿이면 모두 프로젝트 하니스. 인텐트 하니스는 하니스 폴더가 하나면 그것, 여럿이거나 없으면 unknown (U2에서 감사 기록으로 정확히 정함)"
    violation: 해당 없음
    source: FR4.3, FR4.5

  # BR3 — 데모 데이터 (DemoDataset)
  - id: BR3.1
    statement: 데모 출처는 저장소 안의 고정 데모 워크스페이스들과 저장소 자신의 기록이다
    category: policy
    applies_to: DataSource
    trigger: 시작할 때
    logic: "앱 루트 = 실행 명령이 들어 있는 앱 저장소의 최상위 폴더 (앱 자신의 설치 위치에서 정하며, 명령을 실행한 현재 폴더와는 무관). 고정 데모 워크스페이스 = <앱 루트>/demo/workspaces/ 아래 각 폴더 (이름순). 저장소 자신 = 앱 루트. 저장소 자신의 기록은 복사하지 않고 그 자리에서 읽는다 (Q1). 환경 설정 변수 ATLAS_DEMO_SELF=off이면 저장소 자신 출처를 넣지 않는다 (시험용, BR3.3)"
    violation: 저장소 자신의 aidlc/가 없으면 그 출처는 failed(no-aidlc-records)로 보이고 나머지는 정상
    source: FR11.1, FR11.3
  - id: BR3.2
    statement: 고정 데모 기록에는 실제 사람 이름·이메일·사내 주소가 없다
    category: policy
    applies_to: DemoDataset
    trigger: 데모 기록을 만들거나 고칠 때 (자동 시험이 검사)
    logic: 사람·조직 이름은 지어낸 것만 쓰고, 이메일은 example.com/example.org/.test 도메인만, 원격 주소는 github.com/demo-* 형식만 쓴다
    violation: 시험이 실패해 병합이 막힌다
    source: NFR4, FR11.3
  - id: BR3.3
    statement: 자동 시험은 고정 데모 기록만 쓰고 저장소 자신의 살아 있는 기록에 기대지 않는다
    category: policy
    applies_to: 시험
    trigger: 시험을 쓸 때
    logic: 시험은 ATLAS_DEMO_SELF=off로 저장소 자신 출처를 끈다. 원격이 없는 sandbox의 프로젝트 키('path:' + 실제 경로)는 컴퓨터마다 다르므로, 시험은 고정 문자열이 아니라 시험 안에서 구한 그 폴더의 실제 경로로 기대값을 만든다
    violation: 해당 없음
    source: NFR4
  - id: BR3.4
    statement: 고정 데모 기록은 조직 2개, 미분류 프로젝트 1개를 포함한 프로젝트 3개, 팀 5개, 인텐트 6개(in-flight 4, complete 2), 인텐트 없는 팀 1개로 만든다
    category: constraint
    applies_to: DemoDataset
    trigger: 데모 기록을 만들 때
    logic: 원격이 있는 두 프로젝트는 서로 다른 Git 조직의 atlas-workspace.json을 갖고, 미분류 프로젝트는 표식도 Git 원격도 없다. 인텐트 상태 값은 AI-DLC 엔진이 쓰는 in-flight, complete만 쓴다
    violation: 해당 없음
    source: FR11.1

  # BR4 — 서버와 API (WebUI 서버 쪽, 계약 C1·C2)
  - id: BR4.1
    statement: 서버는 127.0.0.1에만 바인딩하고 포트는 ATLAS_PORT(기본 4780)다
    category: policy
    applies_to: 서버
    trigger: 시작할 때
    logic: IF ATLAS_PORT가 1024~65535 정수가 아님 THEN 시작하지 않고 "ATLAS_PORT는 1024~65535 사이 숫자여야 합니다"를 알리고 실패 코드로 끝냄
    violation: 다른 기기에서 접속되지 않는다
    source: NFR2
  - id: BR4.2
    statement: 포트가 이미 쓰이고 있으면 띄우지 않고 알린 뒤 끝낸다
    category: policy
    applies_to: 서버
    trigger: 시작할 때
    logic: IF 바인딩이 '이미 사용 중'으로 실패 THEN "포트 <n>이 사용 중입니다. ATLAS_PORT로 다른 포트를 지정하세요"를 알리고 실패 코드로 끝냄 (Q4)
    violation: 해당 없음
    source: NFR10
  - id: BR4.3
    statement: Host 헤더가 이 앱의 주소가 아니면 거부하고, 상태를 바꾸는 요청은 Origin도 검사한다
    category: authorization
    applies_to: 서버
    trigger: 모든 요청
    logic: IF Host가 127.0.0.1:<port> 또는 localhost:<port>가 아님 THEN 403 FORBIDDEN_ORIGIN. IF 메서드가 GET·HEAD가 아니고 Origin이 http://127.0.0.1:<port> 또는 http://localhost:<port>가 아님 THEN 403
    violation: 응답 본문은 C1 오류 모양
    source: NFR2
  - id: BR4.4
    statement: 모든 API 응답은 C1의 data·meta 껍데기를 쓰고, 출처 하나라도 실패하면 meta.partial이 true다
    category: constraint
    applies_to: API
    trigger: 모든 응답
    logic: "meta = { dataMode: demo, snapshotId, readAt, partial, failedSources }. 없는 키를 물으면 404 NOT_FOUND. /status의 data = { state: idle, lastStartedAt, lastSuccessAt = 시작 때 읽기를 마친 시각, lastFailureAt: null, autoIntervalMinutes: 5, unreadableLines = 스냅샷의 ReadIssue 개수 (U1은 줄 단위 해석이 없어 읽기 문제 하나를 한 줄로 셈. U2가 감사 기록의 깨진 줄 수를 더함) }"
    violation: 해당 없음
    source: FR1.5
  - id: BR4.6
    statement: 인텐트 목록 API는 서버에서 정렬하고 20개씩 나눠 준다
    category: constraint
    applies_to: GET /intents, GET /spaces/{spaceKey}/intents
    trigger: 목록 요청
    logic: "정렬 = 시작일 최신순, 시작일 없음은 맨 뒤, 같으면 intentKey 오름차순. page는 1부터, 한 쪽 20개, meta.page = { page, pageSize: 20, total }. 매개변수 orgKey·projectKey·spaceKey는 함께 쓸 수 있고(모두 만족), 없는 키를 주면 빈 목록(404 아님). 이 단위가 모르는 매개변수(U3가 더할 status, scope 등)는 무시한다(더하는 변경 호환). page가 1 이상의 정수가 아니면 400 INVALID_INPUT. page가 마지막 쪽을 넘으면 빈 목록과 total"
    violation: 해당 없음
    source: FR4.5, NFR1
  - id: BR4.5
    statement: 기록은 시작할 때 한 번 읽어 스냅샷으로 들고 있고, U1에서는 다시 읽지 않는다
    category: policy
    applies_to: Snapshot
    trigger: 시작할 때
    logic: 스냅샷을 다 만든 뒤에 서버가 요청을 받기 시작한다. 다시 읽기는 U2가 더한다
    violation: 해당 없음
    source: FR1.3

  # BR5 — 화면 (WebUI 화면 쪽)
  - id: BR5.1
    statement: 탐색 트리는 조직 → 프로젝트 → 팀 순으로 펼치고, 각 수준은 이름순이며 미분류는 맨 아래다
    category: constraint
    applies_to: 화면
    trigger: 화면을 그릴 때
    logic: 이름 비교는 대소문자를 무시하고 화면 언어의 정렬 규칙을 쓴다
    violation: 해당 없음
    source: FR4.2, FR2.3
  - id: BR5.2
    statement: 인텐트 목록은 서버가 정한 순서(BR4.6)로 20개씩 보인다
    category: constraint
    applies_to: 화면
    trigger: 목록을 그릴 때
    logic: 칸 = 이름, 플랜, 상태, 현재 단계, 시작일, 소속(조직 › 프로젝트 › 팀). 시작일은 이 컴퓨터 시간대로 보인다. 20개를 넘으면 쪽 나눔과 "전체 n개 중 a~b"
    violation: 해당 없음
    source: FR4.5, NFR8
  - id: BR5.3
    statement: 트리에서 한 수준을 고를 때마다 경로 표시가 한 단계씩 늘고, 고른 범위의 인텐트만 목록에 보인다
    category: constraint
    applies_to: 화면
    trigger: 트리 항목을 고를 때
    logic: 경로 = 전체 › 조직 › 프로젝트 › 팀 › 인텐트. 경로의 앞 단계를 누르면 그 범위로 돌아간다. 목록 전환은 1초 안
    violation: 해당 없음
    source: FR4.2, NFR1
  - id: BR5.4
    statement: 비어 있는 경우는 실패와 다르게 글로 알린다
    category: policy
    applies_to: 화면
    trigger: 보여줄 것이 없을 때
    logic: 팀에 인텐트가 없음 → "이 팀에는 아직 인텐트가 없습니다". 읽은 워크스페이스가 하나도 없음 → "데모 기록을 찾지 못했습니다". 일부 출처 실패 → 상단에 "일부 출처를 읽지 못했습니다 (n)"과 출처 이름·이유
    violation: 해당 없음
    source: FR1.5, FR4.4
  - id: BR5.5
    statement: 기록에서 온 글자는 글자로만 그리고 실행하지 않는다
    category: validation
    applies_to: 화면
    trigger: 기록 값을 그릴 때
    logic: 인텐트 이름·스페이스 이름 등에 꺾쇠나 스크립트가 있어도 그대로 글자로 보인다
    violation: 해당 없음
    source: FR6.4
  - id: BR5.6
    statement: 상태는 색만으로 구분하지 않고 글자와 아이콘을 함께 쓴다
    category: constraint
    applies_to: 화면
    trigger: 상태를 그릴 때
    logic: "인텐트 목록의 status를 엔진처럼 앞뒤 공백을 지우고 소문자로 바꿔 비교한 뒤 → 표시: in-flight → '진행 중', complete → '완료', archived → '보관됨', 그 밖의 값 → '기타 (<원래 값>)'. 묶음마다 다른 아이콘 + 글자. 보관된 인텐트도 목록과 수에 포함한다 (U1은 거르지 않음, 거르기는 U3). 조직·프로젝트·팀의 인텐트 수와 전체 수는 모든 상태를 더한 값이라 미분류 포함 합이 전체와 같다"
    violation: 해당 없음
    source: NFR7, FR2.5
  - id: BR5.7
    statement: 화면의 모든 문구는 문구 묶음에서 가져오고, U1은 한국어 묶음만 채운다
    category: constraint
    applies_to: 화면
    trigger: 문구를 그릴 때
    logic: 문구 키는 'u1.' 으로 시작한다. 영어 묶음은 빈 틀로 두고 U2가 전환과 함께 채운다 (C13)
    violation: 해당 없음
    source: FR13.1
```

## 규칙 요약

| ID | 무엇 | 분류 | 출처 |
|---|---|---|---|
| BR1.1 | `aidlc/spaces/`가 있으면 워크스페이스, 없으면 출처 실패 | validation | FR1.1, FR1.5 |
| BR1.2 | 스페이스 = `aidlc/spaces/` 아래 폴더, 숨김 폴더 제외 | constraint | FR2.6 |
| BR1.3 | 인텐트 = `intents.json` 항목 + 상태 파일. 이전 형식 항목도 엔진 규칙으로 폴더를 찾고, 중복 항목은 첫 것만 | calculation | FR1.1, FR4.2 |
| BR1.4 | `intents.json` 없음은 문제 아님, 깨짐은 읽기 문제 | policy | FR1.4 |
| BR1.5 | 상태 파일은 State Version 8만 해석 | validation | FR1.4, NFR11 |
| BR1.6 | 출처 폴더에 아무것도 쓰지 않음 | policy | FR1.7, NFR5 |
| BR1.7 | 커서·기기 전용 파일은 읽지 않음 | policy | FR1.7 |
| BR1.8 | 폴더 이름으로 워크스페이스 밖을 읽지 않음 | validation | NFR2, NFR5 |
| BR2.1 | 원격 주소 = 표식 파일 → 루트가 Git 최상위일 때의 origin → 없음 (RecordReader가 읽음) | calculation | FR2.1, FR11.3 |
| BR2.2 | 깨진 표식 파일은 무시하고 읽기 문제로 셈 | validation | FR2.1 |
| BR2.3 | 프로젝트 키 = SourceRegistry가 정규화한 원격 주소(https·http·ssh·scp 형식) 또는 실제 경로 | calculation | FR2.1 |
| BR2.4 | 같은 키는 먼저 읽은 것만 | constraint | FR2.5 |
| BR2.5 | 조직 = host/owner, 원격 없으면 미분류 | calculation | FR2.2, FR2.3 |
| BR2.6 | 프로젝트 이름 = 표식 이름 → 저장소 이름 → 폴더 이름 | calculation | FR4.3 |
| BR2.7 | 하니스 = 루트의 하니스 폴더 | calculation | FR4.3, FR4.5 |
| BR2.8 | 원격 주소의 사용자 정보는 읽는 즉시 지움 | policy | NFR2 |
| BR3.1 | 데모 출처 = `<앱 루트>/demo/workspaces/*` + 저장소 자신(복사 없이), `ATLAS_DEMO_SELF=off`로 끔 | policy | FR11.1, FR11.3 |
| BR3.2 | 고정 데모 기록에 실제 이름·이메일·주소 없음 | policy | NFR4, FR11.3 |
| BR3.3 | 자동 시험은 고정 데모 기록만, 경로 키는 시험 안에서 구함 | policy | NFR4 |
| BR3.4 | 고정 데모 규모: 조직 2, 프로젝트 3(미분류 1), 팀 5, 인텐트 6(in-flight 4, complete 2) | constraint | FR11.1 |
| BR4.1 | `127.0.0.1`만, 포트 `ATLAS_PORT`(기본 4780) | policy | NFR2 |
| BR4.2 | 포트 사용 중이면 알리고 끝냄 | policy | NFR10 |
| BR4.3 | Host·Origin 검사 | authorization | NFR2 |
| BR4.4 | C1 응답 껍데기, 일부 실패는 `partial` | constraint | FR1.5 |
| BR4.5 | 시작할 때 한 번 읽음 | policy | FR1.3 |
| BR4.6 | 인텐트 목록 API: 서버 정렬, 20개씩, 모르는 매개변수 무시 | constraint | FR4.5, NFR1 |
| BR5.1 | 트리 이름순, 미분류 맨 아래 | constraint | FR4.2, FR2.3 |
| BR5.2 | 인텐트 목록은 서버 순서로 20개씩 | constraint | FR4.5, NFR8 |
| BR5.3 | 경로 표시가 한 단계씩 늘고 1초 안에 전환 | constraint | FR4.2, NFR1 |
| BR5.4 | 빈 경우와 실패를 글로 구분 | policy | FR1.5, FR4.4 |
| BR5.5 | 기록 글자는 글자로만 | validation | FR6.4 |
| BR5.6 | 상태 in-flight·complete·archived·기타를 글자 + 아이콘으로, 모든 상태를 수에 포함 | constraint | NFR7, FR2.5 |
| BR5.7 | 문구는 문구 묶음에서, U1은 한국어만 | constraint | FR13.1 |
