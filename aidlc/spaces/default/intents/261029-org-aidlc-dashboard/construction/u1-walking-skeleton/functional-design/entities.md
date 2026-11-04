# 엔터티 — U1 걷는 뼈대

> 입력: `inception/domain-design/components.md`(엔터티 소유), `inception/contract-design/contract-summary.md`(C2 모양, C9 스냅샷, C14 읽기 계약), 이 단계의 `functional-design-questions.md`(Q1~Q4).
>
> U1이 다루는 엔터티만 적는다. 감사 기록·사람·비용 엔터티는 뒤 단위가 더한다. 아래 YAML이 기준이며, 논리 형식만 쓰고 특정 언어·저장소에 묶지 않는다.

```yaml
entities:
  - name: DataSource
    owner: SourceRegistry
    description: 기록을 읽을 출처 하나. U1에서는 데모 출처만 있다
    attributes:
      - { name: sourceId, type: string, required: true, unique: true, constraints: "데모 출처는 'demo:' + 워크스페이스 폴더 이름, 저장소 자신은 'demo:self'" }
      - { name: kind, type: enum, required: true, allowed: [demo-fixture, demo-self], description: "U2에서 local, git-hosting이 더해짐" }
      - { name: location, type: path, required: true, constraints: "절대 경로로 풀어 둔 값. 기준은 앱 루트 (BR3.1)" }
      - { name: projectKey, type: string, required: false, description: "SourceRegistry가 워크스페이스의 원격 주소(또는 실제 경로)를 정규화해 정한 값 (BR2.3, ADR-005). 읽기에 실패하면 없음" }
      - { name: status, type: enum, required: true, allowed: [ok, failed], default: ok, description: "읽기에서 나오는 값, 저장하지 않음" }
      - { name: failureReason, type: enum, required: false, allowed: [folder-missing, no-aidlc-records, read-error, timeout], description: "timeout은 출처 하나 읽기 10초 제한 (NFR6.8)" }
    relationships:
      - { to: WorkspaceRecord, cardinality: "1 → 0..1", description: "출처 하나는 워크스페이스 하나를 낸다 (읽기에 실패하면 없음)" }

  - name: WorkspaceMarker
    owner: RecordReader
    description: 워크스페이스 루트의 atlas-workspace.json. 프로젝트 원격 주소를 Git보다 우선해 정한다 (Q2)
    attributes:
      - { name: schemaVersion, type: integer, required: true, allowed: [1] }
      - { name: remote, type: string, required: true, constraints: "BR2.3이 받는 원격 형식(https://, http://, ssh://, user@host:path), 2048자 이하" }
      - { name: displayName, type: string, required: false, constraints: "100자 이하. 없으면 원격 주소의 저장소 이름" }

  - name: WorkspaceRecord
    owner: RecordReader
    description: 출처에서 읽은 AI-DLC 워크스페이스 하나 (= 프로젝트 하나)
    attributes:
      - { name: sourceId, type: string, required: true, references: DataSource }
      - { name: rootPath, type: path, required: true, description: "aidlc/ 폴더가 바로 아래 있는 폴더" }
      - { name: remote, type: string, required: false, description: "정규화 전 주소 (표식 파일 또는 Git origin). 사용자 정보(아이디·비밀번호·토큰)는 읽는 즉시 지운 값만 담는다 (BR2.8)" }
      - { name: remoteSource, type: enum, required: true, allowed: [marker, git, none] }
      - { name: markerDisplayName, type: string, required: false }
      - { name: folderName, type: string, required: true }
      - { name: harnessDirs, type: list<string>, required: true, description: "루트에 있는 하니스 폴더(.claude, .kiro, .codex, .cursor, .aidlc) 이름" }
    relationships:
      - { to: SpaceRecord, cardinality: "1 → 0..n" }

  - name: SpaceRecord
    owner: RecordReader
    attributes:
      - { name: name, type: string, required: true, constraints: "aidlc/spaces/ 아래 폴더 이름 그대로" }
      - { name: intentsListPresent, type: boolean, required: true }
    relationships:
      - { to: IntentRecord, cardinality: "1 → 0..n" }

  - name: IntentRecord
    owner: RecordReader
    attributes:
      - { name: dirName, type: string, required: true, constraints: "경로 조각 하나 (/, \\, .. 없음). 목록 항목에 dirName이 없으면 BR1.3의 이전 형식 규칙으로 찾은 폴더 이름" }
      - { name: uuid, type: string, required: false }
      - { name: slug, type: string, required: true }
      - { name: scope, type: string, required: false, description: "엔진에서 선택값" }
      - { name: status, type: string, required: true, description: "인텐트 목록의 값 그대로. AI-DLC 엔진이 쓰는 값은 in-flight, complete, archived (화면 표시는 BR5.6)" }
      - { name: stateVersion, type: integer, required: false }
      - { name: startedAt, type: datetime, required: false, description: "상태 파일의 Start Date (UTC)" }
      - { name: currentStage, type: string, required: false, description: "Stage Progress에서 [-], [?], [R] 표시가 붙은 첫 단계" }
      - { name: phaseProgress, type: map<string, enum>, required: false, allowed: [Pending, Active, Verified, Skipped] }
      - { name: stateStatus, type: enum, required: true, allowed: [ok, missing, unsupported, unreadable] }

  - name: ReadIssue
    owner: RecordReader
    attributes:
      - { name: sourceId, type: string, required: true, references: DataSource }
      - { name: filePath, type: path, required: true, constraints: "워크스페이스 루트 기준 상대 경로" }
      - { name: line, type: integer, required: false }
      - { name: reason, type: enum, required: true, allowed: [unreadable-file, unsupported-format, invalid-marker, unsafe-path, duplicate-project, duplicate-intent], description: "C9 ReadIssue.reason의 부분 집합 (뒤 넷은 이 단위가 C9에 더함). broken-line은 U2" }

  - name: Organization
    owner: OrgDirectory
    attributes:
      - { name: orgKey, type: string, required: true, unique: true, constraints: "host/owner (예: github.com/drakerhee), 미분류는 'unassigned'" }
      - { name: host, type: string, required: false }
      - { name: name, type: string, required: true, description: "owner 원래 표기, 미분류는 화면 문구" }
      - { name: isUnassigned, type: boolean, required: true }
    relationships:
      - { to: Project, cardinality: "1 → 1..n" }

  - name: Project
    owner: OrgDirectory
    attributes:
      - { name: projectKey, type: string, required: true, unique: true }
      - { name: name, type: string, required: true }
      - { name: orgKey, type: string, required: true, references: Organization }
      - { name: orgSource, type: enum, required: true, allowed: [auto], description: "U3에서 admin이 더해짐" }
      - { name: harnesses, type: list<enum>, required: true, allowed: [claude, kiro, codex, cursor, opencode, copilot, unknown] }
    relationships:
      - { to: Space, cardinality: "1 → 0..n" }

  - name: Space
    owner: OrgDirectory
    attributes:
      - { name: spaceKey, type: string, required: true, unique: true, constraints: "projectKey + '/' + name" }
      - { name: projectKey, type: string, required: true, references: Project }
      - { name: name, type: string, required: true }
    relationships:
      - { to: Intent, cardinality: "1 → 0..n" }

  - name: Intent
    owner: OrgDirectory
    attributes:
      - { name: intentKey, type: string, required: true, unique: true, constraints: "spaceKey + '/' + dirName" }
      - { name: spaceKey, type: string, required: true, references: Space }
      - { name: label, type: string, required: true, description: "slug" }
      - { name: scope, type: string, required: true }
      - { name: status, type: string, required: true, description: "원래 값 그대로 (C2 IntentSummary.status)" }
      - { name: statusGroup, type: enum, required: true, allowed: [in-progress, complete, archived, other], description: "BR5.6의 표시 묶음. API에는 status만 내보내고 화면이 같은 규칙으로 묶는다" }
      - { name: currentStage, type: string, required: false }
      - { name: startedAt, type: datetime, required: false }
      - { name: harness, type: enum, required: true, allowed: [claude, kiro, codex, cursor, opencode, copilot, unknown] }
      - { name: phaseProgress, type: map<string, enum>, required: false }

  - name: Snapshot
    owner: RecordReader
    description: 시작할 때 한 번 만든 읽은 결과 묶음 (U2에서 다시 읽기와 바꿔 끼우기가 더해짐)
    attributes:
      - { name: snapshotId, type: string, required: true }
      - { name: readAt, type: datetime, required: true }
      - { name: dataMode, type: enum, required: true, allowed: [demo], description: "U2에서 real이 더해짐" }
      - { name: sources, type: list<DataSource>, required: true }
      - { name: workspaces, type: list<WorkspaceRecord>, required: true }
      - { name: issues, type: list<ReadIssue>, required: true }
```

## 요약

- **출처 → 워크스페이스 → 스페이스 → 인텐트**는 RecordReader가 읽은 원시 기록이고, **조직 → 프로젝트 → 팀 → 인텐트**는 OrgDirectory가 그 기록에서 만든 계층이다. 화면과 API는 계층만 본다.
- 키는 계약 C2를 따른다: `projectKey` → `spaceKey = projectKey/스페이스 이름` → `intentKey = spaceKey/기록 폴더 이름`.
- **누가 무엇을 정하나 (ADR-005)**: RecordReader는 워크스페이스에서 원래 원격 주소와 그 출처(표식·Git·없음)만 읽는다. 원격 주소를 정규화해 `projectKey`를 정하는 것은 SourceRegistry이고, 그 값은 `DataSource.projectKey`에 붙는다. OrgDirectory는 그 키를 받아 조직·프로젝트를 만든다. U2가 SourceRegistry를 넓혀도 이 나눔은 그대로다.
- `WorkspaceMarker`(atlas-workspace.json)는 이 단위에서 새로 생긴 입력 파일이다. 읽기 계약(C14)에 더해지는 항목이다.
- U1의 데이터 모드는 `demo` 하나뿐이고, 출처 종류는 고정 데모 워크스페이스(`demo-fixture`)와 이 저장소 자신(`demo-self`) 둘이다.
