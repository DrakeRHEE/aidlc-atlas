# 업무 규칙 — U2 수집 완성

> 입력: `entities.md`, `inception/contract-design/contract-summary.md`(C1, C3, C9, C10, C14, C15, C16), `inception/requirements-analysis/requirements.md`, `inception/user-stories/stories.md`(US1.1~US1.3, US1.5~US1.8), U1 `construction/u1-walking-skeleton/functional-design/rules.md`(BR1.1~BR5.7, 그대로 유효), 이 단계의 `functional-design-questions.md`(Q1~Q3). 아래 YAML이 기준이다. U1 규칙과 번호가 겹치지 않도록 U2 규칙은 BR6~BR14를 쓴다.

```yaml
rules:
  # BR6 — 앱 전용 데이터 폴더와 저장 (AppSettings, C10, C16)
  - id: BR6.1
    statement: 앱 전용 데이터 폴더는 운영체제의 사용자 앱 데이터 위치 아래 aidlc-atlas/이고, ATLAS_DATA_DIR로 바꿀 수 있다
    category: policy
    applies_to: AppDataFolder
    trigger: 시작할 때
    logic: "macOS ~/Library/Application Support/aidlc-atlas, Linux ${XDG_CONFIG_HOME:-~/.config}/aidlc-atlas, Windows %APPDATA%\\aidlc-atlas. ATLAS_DATA_DIR가 있으면 그 경로(절대 경로만, 상대 경로면 거부). 순서: (1) 경로를 정하고 (2) BR6.2로 검사한 뒤 (3) 없으면 권한 700으로 만든다. 이미 있는 폴더의 권한이 700보다 넓으면 700으로 좁히고 경고 한 줄"
    violation: 만들 수 없거나 상대 경로면 이유를 알리고 종료 코드 1로 끝냄
    source: NFR3
  - id: BR6.2
    statement: 앱 전용 데이터 폴더가 앱 저장소 안이면 시작하지 않는다
    category: validation
    applies_to: AppDataFolder
    trigger: 시작할 때, 폴더를 만들기 전에
    logic: 폴더가 아직 없으면 가장 가까운 있는 상위 폴더의 실제 경로 + 나머지 경로로 판정한다. IF 그 경로가 앱 루트의 실제 경로 안 THEN "앱 데이터 폴더는 저장소 밖이어야 합니다"를 알리고 종료 코드 1 (폴더를 만들지 않음)
    violation: 실제 데이터가 저장소에 섞이지 않음
    source: NFR4
  - id: BR6.3
    statement: 구역 파일은 임시 파일에 쓴 뒤 이름을 바꿔 끼워 한 번에 바꾸고, 파일 권한은 600이다
    category: constraint
    applies_to: SettingsSection
    trigger: 구역을 저장할 때
    logic: 같은 폴더에 '<파일>.tmp-<무작위>'로 쓰고 fsync 뒤 rename. 쓰기에 실패하면 임시 파일을 지우고 이전 파일은 그대로 두며 오류를 호출한 쪽에 돌려준다. 같은 구역의 읽고-고쳐-쓰기는 프로세스 안에서 한 줄로 세워(구역별 직렬화) 동시 요청이 서로의 변경을 덮어쓰지 않게 한다
    violation: 저장이 실패해도 이전 내용이 남음, 조용한 실패 없음
    source: NFR3
  - id: BR6.4
    statement: 구역 파일이 깨졌으면 그 구역을 비운 채 시작하고, 깨진 파일은 지우지 않고 이름을 바꿔 둔다
    category: policy
    applies_to: SettingsSection
    trigger: 시작할 때 구역을 읽을 때
    logic: IF JSON이 아니거나 schemaVersion이 다름 THEN '<파일>.corrupt-<UTC시각>'으로 이름을 바꾸고 기본값으로 시작, 화면 상단에 "설정 파일을 읽지 못해 새로 시작했습니다(<파일>)"
    violation: 앱은 뜬다
    source: NFR3, NFR6
  - id: BR6.5
    statement: 구역마다 소유 단위가 하나이고, 모르는 필드는 쓸 때 보존한다
    category: constraint
    applies_to: SettingsSection
    trigger: 구역을 저장할 때
    logic: 저장 API는 소유 단위가 넘긴 값만 바꾸고, 읽을 때 있던 모르는 최상위 필드는 그대로 다시 쓴다. U2는 settings와 sources만 정의하고 org-assignments·people-mapping·catalog 구역의 틀만 연다
    violation: 해당 없음
    source: C10
  - id: BR6.6
    statement: 저장되는 값에 토큰 값을 넣지 않는다
    category: policy
    applies_to: SettingsSection
    trigger: 구역을 저장할 때
    logic: 출처는 tokenEnvVar(변수 이름)만 저장한다. 저장 직전에, 등록된 출처들의 tokenEnvVar가 가리키는 환경 변수 가운데 값이 8자 이상인 것의 값이 저장할 글자 안에 들어 있으면 저장을 거부한다(짧은 값의 오탐 방지)
    violation: 저장 거부 + 오류
    source: NFR2

  # BR7 — 표시 설정 (Preference, C3 /settings)
  - id: BR7.1
    statement: 설정은 language(ko/en), theme(light/dark), dataMode(demo/real), autoIntervalMinutes(1~1440 정수)이다
    category: validation
    applies_to: Preference
    trigger: PUT /api/v1/settings
    logic: 모르는 필드는 무시, 범위 밖·형식 오류는 400 INVALID_INPUT(details.fields에 칸별 이유), 일부 필드만 와도 나머지는 그대로
    violation: 400, 이전 값 유지
    source: FR1.3, FR11.2, FR13.1
  - id: BR7.2
    statement: 설정을 바꾸면 저장하고 바로 반영하며, 앱을 다시 켜도 유지된다
    category: policy
    applies_to: Preference
    trigger: 설정 저장 성공
    logic: 주기를 바꾸면 다음 자동 읽기 시각을 새 주기로 다시 잡는다. 데이터 모드를 바꾸면 다시 읽기(trigger=mode-change)를 시작한다(BR11.2의 모드 전환 처리)
    violation: 해당 없음
    source: AC1.3.2, AC1.7.3
  - id: BR7.3
    statement: 응답과 화면에 보이는 데이터 모드는 지금 스냅샷의 모드이고, 설정의 모드와 다른 동안은 "전환 중" 또는 "전환 실패"로 보인다
    category: constraint
    applies_to: Snapshot.dataMode, 화면
    trigger: 모든 응답, 상단 표시줄
    logic: "meta.dataMode = 스냅샷의 dataMode. /status에 settingsDataMode(설정 값)를 더한다. 둘이 다르고 읽는 중이면 상단에 '전환 중…'과 본문 대신 읽는 중 표시(이전 모드 데이터를 새 모드 데이터처럼 보이지 않음). 전환 읽기가 실패하면 '전환 실패 — 아직 <스냅샷 모드> 데이터입니다'와 [다시 시도]를 보이고, 모드 글자는 스냅샷 모드를 보인다"
    violation: 두 모드의 데이터가 섞여 보이지 않음 (AC1.5.1, BR8.5)
    source: AC1.5.1, AC1.5.2, FR11.2

  # BR8 — 출처 관리 (SourceRegistry, C3 /sources)
  - id: BR8.1
    statement: 로컬 출처는 이 컴퓨터의 절대 경로이고, 등록할 때 폴더와 AI-DLC 기록을 확인한다
    category: validation
    applies_to: SourceRegistration
    trigger: POST /api/v1/sources (kind=local)
    logic: "IF 경로가 절대 경로가 아님 OR 2048자 초과 THEN 400 invalid-path(C3 사유 목록에 더함). IF 폴더 없음 THEN 400 not-found. IF aidlc/spaces/ 없음 THEN 400 no-aidlc-records('AI-DLC 기록을 찾지 못했습니다'). ELSE 실제 경로로 풀어 저장. 앱 루트 자신을 실제 데이터 출처로 등록하는 것은 허용"
    violation: 400, 화면의 입력값은 지우지 않음 (AC1.1.5)
    source: FR1.1, FR1.5
  - id: BR8.2
    statement: Git 호스팅 출처는 사용자 정보가 없는 https:// 주소이고, 토큰은 AIDLC_ATLAS_로 시작하는 환경 변수 이름이다
    category: validation
    applies_to: SourceRegistration
    trigger: POST /api/v1/sources (kind=git-hosting)
    logic: "IF https://가 아님(http, ssh, file 포함) OR 사용자 정보 포함 OR query(?)·fragment(#) 포함 THEN 400 invalid-url. IF tokenEnvVar가 있고 ^AIDLC_ATLAS_[A-Z0-9_]+$가 아님 THEN 400 invalid-token-var. 등록 때는 접속하지 않는다(접속은 다시 읽기 때)"
    violation: 400, 입력값 유지
    source: FR1.2, NFR2
  - id: BR8.3
    statement: 같은 등록 정보를 두 번 등록하면 새로 만들지 않고 이미 있는 출처를 돌려준다
    category: constraint
    applies_to: SourceRegistration
    trigger: POST /api/v1/sources
    logic: sourceId = kind + 정규화한 location의 해시이므로 같은 id가 있으면 200과 그 출처(새로 만들면 201, C3에 200을 더함)
    violation: 해당 없음
    source: FR2.5
  - id: BR8.4
    statement: 출처를 지우면 등록 정보만 지우고, Git 호스팅 출처는 내려받은 복제본도 앱 전용 데이터 폴더에서 지운다
    category: policy
    applies_to: SourceRegistration
    trigger: DELETE /api/v1/sources/{sourceId}
    logic: 로컬 출처의 폴더는 절대 건드리지 않는다. 복제본 경로는 <데이터 폴더>/repos/<sourceId>/만 지우고, 실제 경로가 그 안인지 확인한다. 다시 읽기가 진행 중이면 등록 정보는 바로 지우되, 복제본 삭제는 그 읽기가 끝난 뒤에 하고, 그 읽기 결과에서 지운 출처의 레코드는 바꿔 끼우기 전에 뺀다(읽는 출처 목록은 읽기 시작 때 고정됨). 그다음 다시 읽기(trigger=sources-change)
    violation: 없는 id는 404
    source: FR1.7, NFR5
  - id: BR8.5
    statement: 데이터 모드가 demo면 데모 출처(U1 BR3.1)만, real이면 등록한 출처만 읽는다
    category: policy
    applies_to: DataSource
    trigger: 다시 읽기를 시작할 때
    logic: 두 모드의 출처는 섞이지 않는다. real 모드에 등록한 출처가 없으면 스냅샷은 비어 있고 화면은 처음 켤 때 안내를 보인다(BR13.4)
    violation: 해당 없음
    source: FR11.2, AC1.8.1
  - id: BR8.6
    statement: 같은 프로젝트 키의 출처가 여럿이면 하나만 주 출처로 읽고 나머지는 대기 출처다
    category: constraint
    applies_to: DataSource.role
    trigger: 다시 읽기에서 프로젝트 키를 정한 뒤
    logic: "우선순위: 로컬 → Git 호스팅, 같은 종류면 등록 시각이 이른 것. 주 출처를 읽지 못하면 다음 순위 출처를 주 출처로 올린다. 대기 출처는 레코드를 내지 않고 상태만 보인다. 실패한 출처의 role은 null이다. 프로젝트 상세의 출처 표시는 '로컬 + Git 호스팅'처럼 모든 출처 종류를 보인다. 승격으로 주 출처가 바뀌면 recordId 안의 sourceId도 바뀌어 같은 항목의 id가 달라진다. 이것은 받아들인다(C9의 '안정적 식별자'는 주 출처가 같을 때의 약속이고, 계약 C9에 이 한계를 적는다)"
    violation: 인텐트·이벤트가 두 번 세지지 않음 (U1 BR2.4의 데모 규칙을 실제 출처로 넓힘)
    source: FR2.5, AC1.6.1, AC1.6.2

  # BR9 — 감사 기록 읽기 (RecordReader, C14)
  - id: BR9.1
    statement: 감사 기록 파일은 인텐트 기록 폴더의 audit/<cloneId>.md이고, cloneId는 파일 이름에서 .md만 뺀 전체다
    category: constraint
    applies_to: AuditFileRecord
    trigger: 인텐트를 읽을 때
    logic: audit/ 아래 .md 파일만, 이름순. 실제 경로가 워크스페이스 안인 파일만(U1 readInsideRoot)
    violation: 밖을 가리키면 unsafe-path
    source: FR6.1, C14
  - id: BR9.2
    statement: 항목은 '## '로 시작하는 줄에서 시작해 '---'만 있는 줄에서 끝나고, 필드는 '**이름**: 값' 줄이다
    category: calculation
    applies_to: AuditEntry
    trigger: 감사 기록 파일을 해석할 때
    logic: 파일 맨 위의 '# ' 제목과 첫 '## ' 앞의 줄은 건너뛴다. 같은 이름 필드가 두 번 나오면 첫 값을 쓴다. 값 안의 '\n' 글자는 그대로 둔다(화면이 줄바꿈 표시로 보임)
    violation: 해당 없음
    source: C14
  - id: BR9.3
    statement: 모든 항목에 Timestamp와 Event가 있어야 하고, 단계가 있는 사건에는 Stage도 있어야 한다. 없으면 깨진 줄로 센다
    category: validation
    applies_to: AuditEntry, ReadIssue
    trigger: 항목을 해석할 때
    logic: "단계가 있는 사건 = C14의 열거 목록 그대로(STAGE_STARTED, STAGE_AWAITING_APPROVAL, STAGE_REVISING, STAGE_COMPLETED, GATE_APPROVED, GATE_REJECTED, DECISION_RECORDED, QUESTION_ANSWERED, SUMMARY_CONFIRMATION_RECORDED, REVIEW_REQUESTED, REVIEW_COMPLETED). 접두사 와일드카드로 판정하지 않는다(새로 생기는 STAGE_·GATE_ 사건은 BR9.4대로 무시). Timestamp는 시간대가 있는 ISO 8601만. 깨진 항목은 건너뛰고 ReadIssue(broken-line, line = 항목 제목 줄)"
    violation: 다른 항목은 모두 반영 (AC1.1.2)
    source: FR1.4, AC1.1.2
  - id: BR9.4
    statement: 목록에 없는 사건은 무시하고 읽지 못한 기록으로 세지 않는다
    category: policy
    applies_to: AuditEntry
    trigger: 항목을 해석할 때
    logic: "읽는 사건 = 단계가 있는 사건 + QUESTION_REPLIED, SUBAGENT_DISPATCHED, SUBAGENT_COMPLETED, WORKFLOW_STARTED. 그 밖(HUMAN_TURN, SENSOR_*, ARTIFACT_* 등)은 버린다. 단계가 없는 읽는 사건의 stage는 같은 파일의 바로 앞 STAGE_STARTED의 Stage"
    violation: 해당 없음
    source: C14
  - id: BR9.5
    statement: 끝이 잘린 마지막 항목은 이번에 세지 않고 다음 읽기에서 다시 처리한다
    category: policy
    applies_to: AuditEntry, FileCursor
    trigger: 파일 끝을 해석할 때
    logic: 파일의 마지막 '## ' 항목 뒤에 '---' 줄이 없으면 미완성으로 보고 레코드·깨진 줄 어느 쪽으로도 세지 않는다. readOffset은 마지막 완전한 항목('---'로 닫힌 항목, 또는 BR9.7로 깨진 항목으로 닫힌 항목) 끝으로 둔다. BR9.9의 순번 세는 범위와 같다. 그래서 다음 읽기는 미완성 항목의 처음부터 다시 해석한다
    violation: 해당 없음
    source: FR1.4, US 공통 규칙(다시 읽기)
  - id: BR9.7
    statement: '---'로 닫히기 전에 새 '## ' 줄이 나오면 앞 항목은 깨진 항목으로 닫고 새 항목을 시작한다
    category: validation
    applies_to: AuditEntry, ReadIssue
    trigger: 항목을 해석할 때
    logic: 쓰는 도중 끊긴 항목 뒤에 다음 세션이 이어 쓴 경우다. 앞 항목은 필드가 다 있어도 레코드로 쓰지 않고 ReadIssue(broken-line, line = 앞 항목 제목 줄)로 센다. 새 '## ' 줄부터 새 항목이다(앞 항목이 뒤 항목의 줄을 삼키지 않음). 이어 읽기에서 readOffset이 그 끊긴 항목의 시작을 가리키면, 이번 읽기에서 같은 규칙으로 그 항목을 깨진 항목으로 닫는다
    violation: 뒤 항목은 모두 반영 (AC1.1.2)
    source: FR1.4, AC1.1.2
  - id: BR9.8
    statement: 줄 끝의 CR과 파일 맨 앞의 BOM은 무시한다
    category: validation
    applies_to: AuditEntry
    trigger: 파일을 해석할 때
    logic: 줄은 LF로 나누고 끝의 CR을 지운 뒤 '---'·'## '·필드 판정을 한다. 맨 앞 UTF-8 BOM을 지운다. 바이트 위치(readOffset)는 원래 바이트 기준이다
    violation: 해당 없음
    source: C14
  - id: BR9.9
    statement: 항목 순번은 완전한 항목('---'로 닫혔거나 BR9.7로 닫힌 항목)마다 1씩 매기며, 무시한 사건과 깨진 항목도 센다
    category: calculation
    applies_to: AuditEntry.recordId, FileCursor.entryCount
    trigger: 항목을 해석할 때
    logic: 그래서 같은 파일의 같은 항목은 무시·깨짐 여부와 관계없이 늘 같은 순번이고, 이어 읽기의 순번(entryCount+1부터)이 처음부터 읽을 때와 같다
    violation: 해당 없음
    source: C9
  - id: BR9.6
    statement: 감사 기록 레코드는 C9 AuditEntry 모양으로 스냅샷의 IntentRecord.auditEntries에 시각순으로 들어간다
    category: constraint
    applies_to: AuditEntry
    trigger: 스냅샷을 만들 때
    logic: 여러 감사 기록 파일의 항목을 timestamp 오름차순, 같으면 파일 이름순, 같은 파일이면 순번순으로 합친다. fields 해석(비용, 결정자 등)은 쓰는 단위(U3~U6)가 한다
    violation: 해당 없음
    source: C9

  # BR10 — 바뀐 파일만 다시 읽기 (ADR-003, 구성 요소 설계 리뷰 R-02)
  - id: BR10.1
    statement: 파일마다 크기·수정 시각·지난번까지 읽은 앞부분의 요약을 커서로 들고 있다
    category: calculation
    applies_to: FileCursor
    trigger: 파일을 읽은 뒤
    logic: "cursorId = sourceId:상대 경로. 파일을 열어 같은 핸들에서 fstat으로 크기 S와 수정 시각 M을 먼저 잡고, 그 핸들로 정확히 [시작 위치, S) 바이트만 읽는다(읽는 사이 파일이 늘어도 S 뒤는 이번에 읽지 않음). 커서의 size = S, mtimeMs = M. readOffset·prefixDigest(0~readOffset 바이트의 SHA-256)·entryCount·해석 결과는 모두 이번에 읽은 바이트에서만 계산한다. 그래서 읽는 사이 늘어난 부분은 다음 읽기에서 size가 달라 이어 읽기로 들어온다"
    violation: 해당 없음
    source: FR1.3, NFR1
  - id: BR10.2
    statement: 크기와 수정 시각이 같으면 그 파일의 지난 해석 결과를 그대로 쓴다
    category: policy
    applies_to: FileCursor
    trigger: 다시 읽기
    logic: IF size·mtimeMs가 같음 THEN 파일을 열지 않고 parsed를 다시 씀
    violation: 해당 없음
    source: NFR1
  - id: BR10.3
    statement: 감사 기록 파일이 커졌고 앞부분이 같으면 지난 위치부터 이어 읽는다
    category: policy
    applies_to: FileCursor
    trigger: 다시 읽기
    logic: IF size가 커졌고 0~readOffset의 SHA-256이 prefixDigest와 같음 THEN readOffset부터 해석하고, 순번은 entryCount+1부터 매겨 앞 항목의 recordId를 그대로 둔다. 상태 파일·인텐트 목록·표식처럼 감사 기록이 아닌 파일은 바뀌면 통째로 다시 읽는다
    violation: 해당 없음
    source: ADR-003
  - id: BR10.4
    statement: 파일이 줄었거나 앞부분이 바뀌었으면 그 파일에서 나온 레코드를 모두 버리고 처음부터 다시 읽는다
    category: policy
    applies_to: FileCursor
    trigger: 다시 읽기
    logic: IF size가 줄었거나 prefixDigest가 다름 THEN 커서를 지우고 처음부터. 파일이 사라졌으면 그 커서와 레코드를 버린다
    violation: 해당 없음
    source: ADR-003, R-02
  - id: BR10.5
    statement: 다시 읽기는 새 스냅샷을 다 만든 뒤 한 번에 바꿔 끼우고, 읽는 중에는 이전 스냅샷이 보인다
    category: constraint
    applies_to: Snapshot
    trigger: 다시 읽기가 끝날 때
    logic: "새 스냅샷은 새 snapshotId(UUID)와 이번 읽기의 dataMode를 받는다. 출처 하나가 실패해도 나머지로 새 스냅샷을 만든다(그 출처는 failedSources). 실패한 다시 읽기(BR11.3의 정의)는: 이전 스냅샷이 같은 모드면 이전 스냅샷과 커서를 그대로 두고, 다른 모드면 그 모드의 빈 스냅샷(failedSources 포함)으로 바꿔 끼운다. 어느 경우든 ReadStatus.state = failed"
    violation: 화면이 반쯤 읽은 데이터나 다른 모드의 데이터를 이 모드의 데이터로 보지 않음
    source: R-02, C9

  # BR11 — 다시 읽기 일정 (US1.3)
  - id: BR11.1
    statement: 다시 읽기는 시작할 때, 버튼을 누를 때, 정해진 주기마다, 데이터 모드·출처가 바뀔 때 실행된다
    category: policy
    applies_to: ReadRun
    trigger: 그 다섯 경우
    logic: "자동 주기의 다음 실행은 직전 다시 읽기가 끝난 시각 + autoIntervalMinutes. 시작할 때의 첫 읽기(trigger=startup)는 네트워크를 쓰지 않는다: 데모·로컬 출처는 읽고, Git 호스팅 출처는 이미 있는 복제본만 읽는다(없으면 not-read-yet). 바인딩한 직후 Git 동기화를 포함한 다시 읽기(trigger=post-startup)를 한 번 돈다. 그래서 응답 없는 호스트가 시작을 막지 않는다"
    violation: 해당 없음
    source: FR1.3, AC1.3.1, NFR10
  - id: BR11.2
    statement: 다시 읽기는 한 번에 하나만 돈다
    category: constraint
    applies_to: ReadRun
    trigger: 다시 읽기 요청
    logic: "IF 진행 중 THEN 버튼 요청은 409 READ_IN_PROGRESS('이미 읽는 중'), 자동 주기 요청은 건너뜀. 출처 변경 요청은 진행 중인 읽기가 끝나면 한 번 더 실행하도록 예약(여러 번 와도 한 번). 모드 변경 요청은 진행 중인 읽기를 '쓸모없음'으로 표시해 그 결과를 바꿔 끼우지 않고 버리며, 그 읽기가 끝나는 즉시 새 모드로 읽기를 시작한다. 진행 중인 읽기는 멈춤 신호를 받는다: 새 파일 읽기를 시작하지 않고(U1 출처 시간 제한과 같은 방식), 진행 중인 Git clone·fetch는 중단 신호로 끊는다(자체 HTTP 클라이언트가 요청을 취소). 그래서 전환은 진행 중인 파일 읽기 몇 개가 끝나는 만큼만 기다린다"
    violation: 해당 없음
    source: AC1.3.3
  - id: BR11.3
    statement: 자동 읽기가 실패하면 마지막 성공 시각과 함께 알린다
    category: policy
    applies_to: ReadStatus
    trigger: 다시 읽기가 failed로 끝날 때
    logic: "실패한 다시 읽기 = (a) 읽기 전체가 예외로 끝남, 또는 (b) 활성 출처가 1개 이상인데 모두 failed. 그때 lastFailureAt을 기록하고 화면 상단에 '자동 읽기 실패 — 마지막 성공: HH:MM'(이 컴퓨터 시간대, 버튼으로 시작했으면 '다시 읽기 실패'). 일부 출처만 실패하면 실패가 아니라 '일부'(meta.partial)다. 다음 성공 때 지움. 스냅샷 처리는 BR10.5"
    violation: 해당 없음
    source: AC1.3.4

  # BR12 — Git 이력과 Git 호스팅 (C15, Q3)
  - id: BR12.1
    statement: Git은 JavaScript 라이브러리(isomorphic-git)로만 다루고 외부 프로그램을 실행하지 않는다
    category: policy
    applies_to: RecordReader, SourceRegistry
    trigger: Git 이력을 읽거나 내려받을 때
    logic: child_process 금지(U1 NFR2.8)는 그대로. 로컬 출처의 .git은 읽기만 한다(log, readBlob, resolveRef). 저장소 설정의 명령·hook은 라이브러리가 실행하지 않는다
    violation: 해당 없음
    source: NFR2, NFR5
  - id: BR12.2
    statement: Git 호스팅 출처는 앱 전용 데이터 폴더의 repos/<sourceId>/에 전체 이력으로 내려받고 다시 읽기 때 갱신한다
    category: policy
    applies_to: SourceRegistration (git-hosting)
    trigger: 다시 읽기
    logic: 없으면 clone(얕은 복제 아님, 기본 브랜치 하나), 있으면 fetch 후 작업 폴더를 원격 기본 브랜치로 맞춤. 복제본 폴더는 앱만 쓴다
    violation: "동기화에 실패했는데 직전 복제본이 있으면 그 복제본으로 읽어 레코드를 낸다. 이때 status = ok, role은 BR8.6대로, failureReason에 동기화 실패 이유를 남기고 화면에 '최신이 아님(동기화 실패: <이유>)'을 보인다. BR11.3의 '모두 failed'에는 들어가지 않는다. 직전 복제본이 없으면 status = failed"
    source: FR1.2, AC1.2.1
  - id: BR12.3
    statement: Git 호스팅 접속은 30초 안에 응답이 없으면 시간 초과이고, 인증 실패와 구분해 보인다
    category: policy
    applies_to: DataSource
    trigger: clone·fetch
    logic: "30초는 무응답 한도다: 마지막으로 바이트를 받은 뒤 30초 동안 아무것도 오지 않으면 timeout('시간 초과'). 이와 별도로 출처 하나의 clone·fetch 전체 한도는 5분이다(넘으면 timeout). Git 호스팅 출처는 동시에 최대 3개까지 병렬로 동기화한다. HTTP 401·403이면 auth-failed('인증 실패'), 그 밖은 read-error. 오류 문장에서 토큰과 사용자 정보를 지운 뒤 남긴다. NFR1의 '다시 읽기 10초'는 네트워크 동기화를 뺀, 받은 기록을 읽는 시간이다"
    violation: 화면은 멈추지 않고 다른 출처는 정상 (AC1.2.2, AC1.2.3)
    source: FR1.2, NFR6
  - id: BR12.4
    statement: 토큰은 요청 때 환경 변수에서 읽어 등록한 주소의 호스트에만 보내고, 어디에도 남기지 않는다
    category: policy
    applies_to: SourceRegistration (git-hosting)
    trigger: clone·fetch
    logic: "isomorphic-git에 자체 HTTP 클라이언트를 넘긴다. 이 클라이언트는 이동 응답(3xx)을 자동으로 따라가지 않고 직접 처리한다: 같은 호스트면 최대 5번까지 따라가고, 다른 호스트면 따라가지 않고 read-error('다른 호스트로 이동')로 끝낸다. 토큰은 라이브러리의 인증 콜백(onAuth)에서만 process.env[tokenEnvVar]로 읽어 HTTP Basic 인증으로 보낸다: 사용자 이름은 호스트가 gitlab을 포함하면 'oauth2', 그 밖(github.com, GitHub Enterprise 등)은 'x-access-token', 비밀번호는 토큰. 변수가 비었으면 인증 없이 시도. 계약 C15의 'credential helper' 문구는 이 방식으로 바꿔 적는다"
    violation: 해당 없음 (AC1.2.4)
    source: NFR2
  - id: BR12.5
    statement: 감사 기록 파일마다 그 파일을 처음 커밋한 작성자를 찾는다
    category: calculation
    applies_to: AuditFileRecord.firstCommitAuthor
    trigger: 다시 읽기 (HEAD가 바뀌었거나 처음일 때만)
    logic: "그 파일 경로의 이력 중 가장 오래된 커밋의 작성자 이름·이메일. 워크스페이스가 Git 저장소가 아니거나, 얕은 복제거나, 그 파일이 아직 커밋되지 않았거나, 라이브러리가 저장소를 열지 못하면(worktree 등) null과 이유를 남기고 출처를 실패로 만들지 않는다. 캐시: 값을 찾은 결과는 (sourceId, 파일)로 계속 유지하고(최초 작성자는 바뀌지 않음), null인 결과만 HEAD가 바뀔 때 다시 확인한다"
    violation: 해당 없음 (사람 연결은 U3가 이 값으로 함)
    source: FR3.1
  - id: BR12.6
    statement: 하니스별 버전 표식 파일의 현재 값과 커밋 이력을 읽는다
    category: calculation
    applies_to: HarnessRecord (C9)
    trigger: 다시 읽기 (HEAD가 바뀌었거나 처음일 때만)
    logic: "<하니스 폴더>/tools/data/aidlc-stamp.json의 frameworkVersion·distribution, 그리고 그 파일을 바꾼 커밋마다 { commit, committedAt, frameworkVersion }. 하니스 settings.json의 enabledPlugins, tools/data/harness.json의 plugins도 C9 HarnessRecord에 채운다(해석은 U6)"
    violation: 파일이 없으면 null, 해석 불가면 unreadable-file
    source: C9, C14

  # BR15 — 그 밖의 C14 읽기 (리뷰 사본, 산출물 목록, 규칙, 문서 카탈로그, 이 컴퓨터 설치 기록)
  - id: BR15.1
    statement: 단계 폴더의 리뷰 사본 목록을 읽는다 (내용은 해석하지 않음)
    category: calculation
    applies_to: IntentRecord.reviewCopies (C9)
    trigger: 인텐트를 읽을 때
    logic: "<기록 폴더>/<phase>/<stage>/reviews/review-NN.md 와 <기록 폴더>/construction/<unit>/<stage>/reviews/review-NN.md를 찾아 { stage, unit(없으면 null), path }로 둔다. 파일을 열지 않고 목록만. 해석은 U4·뒤 인텐트"
    violation: 폴더가 없으면 빈 목록 (문제 아님)
    source: C14, C9
  - id: BR15.2
    statement: 단계 산출물 목록을 읽는다 (내용은 읽지 않음)
    category: calculation
    applies_to: IntentRecord.stageOutputs (C9에 더함, U4가 C5 StageRun.outputs를 만들 때 씀)
    trigger: 인텐트를 읽을 때
    logic: "<phase>/<stage>/ 와 construction/<unit>/<stage>/ 바로 아래의 일반 파일(하위 폴더 reviews/, 숨김 파일, .aidlc-engine/ 제외)을 { stage, unit, path, name }로. 깊이는 그 폴더 바로 아래만. 실제 경로가 워크스페이스 안인 것만"
    violation: 해당 없음
    source: C14
  - id: BR15.3
    statement: 스페이스의 규칙 파일에서 제목 아래의 '- ' 줄을 규칙으로 읽는다
    category: calculation
    applies_to: SpaceRecord.rules (C9)
    trigger: 스페이스를 읽을 때
    logic: "aidlc/spaces/<space>/memory/{org,team,project}.md와 memory/phases/*.md. '## 제목'이 바뀔 때마다 heading을 바꾸고, '- '로 시작하는 줄을 { file, heading, text }로. text에서 '<!-- ... -->' 주석을 지우고, '(learned YYYY-MM-DD)' 표지는 learnedAt으로 떼어 둔다. 없는 파일은 건너뜀(문제 아님), 읽을 수 없으면 unreadable-file"
    violation: 해당 없음
    source: C14, FR16.4(뒤 단위)
  - id: BR15.4
    statement: 스페이스의 문서 지식 카탈로그 index.json에서 문서 목록을 읽는다 (문서 본문은 읽지 않음)
    category: calculation
    applies_to: SpaceRecord.documents (C9)
    trigger: 스페이스를 읽을 때
    logic: "aidlc/spaces/<space>/knowledge/documentkb/index.json(AI-DLC 문서 지식 도구의 색인, .claude/tools/aidlc-documentkb-schema.ts의 DocumentIndex: { schema_version, documents: DocumentRow[] }). 행마다 { documentId: id, title: source.path의 파일 이름, kind: 확장자, linkedIntentUuids: related_intent_ids(생략이면 null = 스페이스 전체), lastSyncedAt: indexed_at }. removed_at이 있는 행(지워진 문서)은 뺀다. linkedIntentUuids는 인텐트 UUID이며, 인텐트 키로 바꾸는 것은 intents.json의 uuid로 쓰는 쪽(U6)이 한다. content·summary 파일은 열지 않는다. 없는 파일은 빈 목록, JSON이 아니거나 documents가 배열이 아니면 unreadable-file"
    violation: 해당 없음
    source: C14, FR10
  - id: BR15.5
    statement: 로컬 출처에 한해, 이 컴퓨터의 Claude Code 플러그인 설치 기록에서 설치된 플러그인 이름을 읽는다
    category: calculation
    applies_to: HarnessRecord.installedHere (C9)
    trigger: 다시 읽기 한 번에 한 번
    logic: "<홈 폴더>/.claude/plugins/installed_plugins.json, 실제 경로가 <홈 폴더>/.claude/ 안일 때만. 읽기만 한다. plugins 객체의 키('이름@마켓플레이스')를 그대로 목록으로 두고, 이름 비교는 U6이 '@' 앞부분으로 한다. 로컬 출처의 claude 하니스 기록에 이 목록을 넣고, 데모·Git 호스팅 출처는 null. 없거나 깨졌으면 null(문제로 세지 않음)"
    violation: 해당 없음
    source: C14, FR9.3
  - id: BR15.6
    statement: 감사 기록이 아닌 파일(상태 파일, 인텐트 목록, 표식, 규칙, 색인, 버전 표식, 하니스 설정)은 크기·수정 시각이 같으면 지난 결과를 쓰고, 다르면 통째로 다시 읽는다
    category: policy
    applies_to: FileCursor
    trigger: 다시 읽기
    logic: 이어 읽기(BR10.3)는 감사 기록에만 쓴다. 목록만 읽는 것(리뷰 사본, 산출물)은 폴더를 매번 다시 훑는다(파일 수가 적음)
    violation: 해당 없음
    source: ADR-003

  # BR13 — 화면 (상단 표시줄, 설정, 처음 켤 때, 언어·테마)
  - id: BR13.1
    statement: 상단 표시줄에 데이터 모드 글자와 스위치, 언어 전환, 마지막 읽기 시각, 읽지 못한 기록 수, 다시 읽기 버튼이 늘 보인다
    category: constraint
    applies_to: 화면
    trigger: 모든 화면
    logic: "'데이터: 데모' / '데이터: 실제'는 글자로 보인다(아이콘만 쓰지 않음). 글자는 스냅샷 모드이고 전환 중·전환 실패는 BR7.3. 읽지 못한 기록 수는 broken-line, unsupported-format, unreadable-file 이유만 센다(중복·경로 문제는 세지 않음). 다시 읽기 버튼을 409로 거절당하면 '이미 읽는 중'. 화면은 10초마다 /status를 물어 snapshotId가 바뀌면 보던 데이터를 다시 받는다(C1)"
    violation: 해당 없음
    source: AC1.5.1, AC1.5.2, AC1.3.3
  - id: BR13.2
    statement: 데이터 모드를 바꿔도 같은 화면에 머물고, 새 모드에 그 대상이 없으면 안내한다
    category: policy
    applies_to: 화면
    trigger: 모드 전환 뒤 새 스냅샷이 오면
    logic: 지금 보던 키로 다시 요청해 404면 '이 모드에는 이 인텐트가 없습니다 — 목록으로'(인텐트가 아니면 같은 꼴의 문구)
    violation: 해당 없음
    source: AC1.5.3
  - id: BR13.3
    statement: 설정 화면에서 출처를 추가·제거하고, 출처마다 종류·위치·역할·상태·실패 이유·마지막 읽기를 보며, 자동 읽기 주기를 바꾼다
    category: constraint
    applies_to: 화면
    trigger: 설정 화면
    logic: 추가 실패 시 칸 아래 이유를 보이고 입력값을 지우지 않는다. 제거는 확인을 받는다. 토큰 칸은 변수 이름만 받는다는 안내를 보인다
    violation: 해당 없음
    source: FR1.1, FR1.2, AC1.1.3, AC1.1.5
  - id: BR13.4
    statement: real 모드에 출처가 하나도 없으면 '아직 연결된 기록이 없습니다'와 [설정으로] [데모 켜기]를 보인다
    category: policy
    applies_to: 화면
    trigger: 스냅샷이 비었고 dataMode=real이고 등록 출처 0개
    logic: [데모 켜기]는 dataMode를 demo로 저장. 처음 켤 때 기본 모드는 demo(BR7.1)라 설정 없이 켜면 데모 데이터가 보이고, 실제 모드로 바꾸면 이 안내가 보인다
    violation: 해당 없음
    source: AC1.8.1, NFR10
  - id: BR13.5
    statement: 화면 문구는 한국어·영어 묶음에서 가져오고, 기록에서 온 원문·문서 제목은 바꾸지 않는다
    category: constraint
    applies_to: 화면
    trigger: 언어 전환
    logic: U2는 U1·U2 문구의 en 묶음을 채운다. 언어 전환은 저장되어 다시 켜도 유지된다. 기록 값(인텐트 이름, 질문·답변 원문)은 번역하지 않는다
    violation: 문구 키가 없으면 ko 문구를 보이고 개발 모드에서 경고
    source: FR13.1, AC1.7.1, AC1.7.2, AC1.7.3
  - id: BR13.6
    statement: 테마는 라이트·다크를 전환하고 저장한다
    category: constraint
    applies_to: 화면
    trigger: 테마 전환
    logic: Cloudscape 전역 모드 전환. 명암 대비는 두 테마 모두 WCAG AA(axe 시험)
    violation: 해당 없음
    source: NFR7, refined-mockups

  # BR14 — 데모 감사 기록 (Q1)
  - id: BR14.1
    statement: 데모 감사 기록은 저장소의 생성 스크립트로 만들어 데모 워크스페이스에 커밋한다
    category: policy
    applies_to: DemoDataset
    trigger: 데모 기록을 만들거나 바꿀 때
    logic: scripts/make-demo-audit.mjs가 고정된 시드로 같은 내용을 만든다(실행할 때마다 같은 결과). 지어낸 이름·example.com 이메일만. 데모 인텐트마다 질문·답변·승인·변경 요청·리뷰·지적 처리·단계 완료(비용 필드 포함) 사건을 실제 2.x 형식으로 담는다. 보호 장치가 스크립트의 쓰기까지 막으면 앱 데이터 폴더로 복사하는 방식(Q1의 B)으로 바꾸고 그 사실을 코드 요약에 적는다
    violation: 해당 없음
    source: FR11.1, FR11.3, NFR4
  - id: BR14.2
    statement: 깨진 줄·잘린 줄·대용량(이벤트 2만 건) 시험 데이터는 시험 안에서 임시 폴더에 만들고 커밋하지 않는다
    category: policy
    applies_to: 시험
    trigger: 시험
    logic: 데모 감사 기록은 깨끗하게 둔다(시연 때 읽지 못한 기록 0)
    violation: 해당 없음
    source: NFR4, NFR1
```

## 규칙 요약

| 묶음 | ID | 무엇 | 출처 |
|---|---|---|---|
| 데이터 폴더·저장 | BR6.1~BR6.6 | 운영체제 앱 데이터 위치(`ATLAS_DATA_DIR`, 절대 경로만), 만들기 전에 저장소 안인지 검사, 원자적·직렬화된 쓰기·600, 깨진 파일 이름 바꿔 두기, 구역 소유·모르는 필드 보존, 토큰 값(8자 이상) 저장 거부 | NFR2, NFR3, NFR4, NFR6, C10 |
| 표시 설정 | BR7.1~BR7.3 | 언어·테마·모드·주기 검증과 저장·즉시 반영, 보이는 모드 = 스냅샷 모드("전환 중"·"전환 실패") | FR1.3, FR11.2, FR13.1 |
| 출처 관리 | BR8.1~BR8.6 | 로컬(절대 경로, 기록 확인)·Git 호스팅(https, query·fragment 없음, 토큰 변수 이름) 등록, 같은 등록은 하나(200), 읽는 중 제거, 모드별 출처, 주 출처·대기 출처(승격 시 id 변화 감수) | FR1.1, FR1.2, FR2.5, FR11.2 |
| 감사 기록 | BR9.1~BR9.9 | 파일·cloneId, 항목 경계, 필수 필드와 깨진 줄, 무시할 사건, 잘린 마지막 항목, 시각순 합치기, 중간에 끊긴 항목, CR·BOM, 순번 | FR1.4, FR6.1, C14 |
| 바뀐 파일만 | BR10.1~BR10.5 | 같은 핸들의 크기·시각으로 커서, 그대로 쓰기, 이어 읽기, 처음부터, 한 번에 바꿔 끼우기(실패 시 같은 모드면 유지·다른 모드면 빈 스냅샷) | FR1.3, NFR1, ADR-003 |
| 일정 | BR11.1~BR11.3 | 계기(시작은 네트워크 없이, 바인딩 뒤 Git 동기화), 한 번에 하나(모드 변경은 진행 중 결과를 버림), 실패 정의와 알림 | FR1.3, NFR10 |
| Git | BR12.1~BR12.6 | isomorphic-git만, 복제·갱신, 무응답 30초·전체 5분·병렬 3, 자체 HTTP 클라이언트·Basic 인증, 최초 작성자(값은 계속 캐시), 버전 표식 이력 | FR1.2, FR3.1, NFR2 |
| 그 밖의 C14 읽기 | BR15.1~BR15.6 | 리뷰 사본·산출물 목록, 규칙 파일, 문서 카탈로그 색인, 이 컴퓨터 설치 기록, 감사 기록이 아닌 파일의 다시 읽기 | C14, C9, FR10 |
| 화면 | BR13.1~BR13.6 | 상단 표시줄, 모드 전환 시 화면 유지, 설정 화면, 처음 켤 때, 언어, 테마 | FR1.5, FR11.2, FR13.1, NFR7 |
| 데모 감사 기록 | BR14.1~BR14.2 | 생성 스크립트로 커밋, 깨진·대용량 데이터는 시험 안에서 | FR11.1, NFR4 |
