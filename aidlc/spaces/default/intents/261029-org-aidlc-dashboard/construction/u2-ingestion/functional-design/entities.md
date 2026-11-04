# 엔터티 — U2 수집 완성

> 입력: `inception/domain-design/components.md`(AppSettings, SourceRegistry, RecordReader 엔터티), `inception/contract-design/contract-summary.md`(C3, C9, C10, C14, C15, C16), U1 `construction/u1-walking-skeleton/functional-design/entities.md`(넓히는 기준), 이 단계의 `functional-design-questions.md`(Q1~Q3).
>
> U1 엔터티(DataSource, WorkspaceRecord, SpaceRecord, IntentRecord, ReadIssue, Snapshot)를 넓히고, 저장·감사 기록·다시 읽기 엔터티를 더한다. 아래 YAML이 기준이다.

```yaml
entities:
  - name: SourceRegistration
    owner: SourceRegistry
    description: 사용자가 등록한 출처의 저장되는 부분 (구성 요소 설계 리뷰 R-06). AppSettings의 sources 구역에 저장
    attributes:
      - { name: sourceId, type: string, required: true, unique: true, constraints: "'local-' 또는 'git-' + 등록 정보(kind + 정규화한 location)의 SHA-256 앞 12자리(16진수). 같은 것을 두 번 등록하면 같은 id. 콜론이 없어 Windows 폴더 이름(repos/<sourceId>/)으로도 쓸 수 있음" }
      - { name: kind, type: enum, required: true, allowed: [local, git-hosting] }
      - { name: location, type: string, required: true, constraints: "local: 절대 경로(실제 경로로 풀어 저장), git-hosting: https:// 주소(사용자 정보 없음), 2048자 이하" }
      - { name: tokenEnvVar, type: string, required: false, constraints: "^AIDLC_ATLAS_[A-Z0-9_]+$, git-hosting에만" }
      - { name: registeredAt, type: datetime, required: true }

  - name: DataSource
    owner: SourceRegistry
    description: 읽기 한 번의 출처 상태 (U1 엔터티를 넓힘). 저장하지 않음
    attributes:
      - { name: sourceId, type: string, required: true }
      - { name: kind, type: enum, required: true, allowed: [demo-fixture, demo-self, local, git-hosting] }
      - { name: location, type: string, required: true }
      - { name: projectKey, type: string, required: false }
      - { name: role, type: enum, required: false, allowed: [primary, standby], description: "같은 projectKey의 출처가 여럿이면 하나만 primary (BR8.6). 실패했거나 아직 읽지 않은 출처는 null" }
      - { name: status, type: enum, required: true, allowed: [ok, failed, not-read-yet] }
      - { name: failureReason, type: enum, required: false, allowed: [folder-missing, no-aidlc-records, auth-failed, timeout, unsupported-format, read-error] }
      - { name: lastReadAt, type: datetime, required: false }

  - name: AuditFileRecord
    owner: RecordReader
    description: 인텐트 하나의 감사 기록 파일 하나
    attributes:
      - { name: file, type: string, required: true, description: "워크스페이스 기준 상대 경로" }
      - { name: cloneId, type: string, required: true, constraints: "파일 이름에서 .md만 뺀 전체 (C14)" }
      - { name: firstCommitAuthor, type: "{ name: string, email: string } | null", required: true, description: "이 파일을 처음 커밋한 작성자. 이력이 없거나 얕은 복제면 null (BR5.4)" }

  - name: AuditEntry
    owner: RecordReader
    description: 감사 기록 항목 하나 (C9)
    attributes:
      - { name: recordId, type: string, required: true, unique: true, constraints: "sourceId + ':' + 파일 상대 경로 + '#' + 항목 순번(1부터)" }
      - { name: cloneId, type: string, required: true }
      - { name: timestamp, type: datetime, required: true, description: "UTC" }
      - { name: event, type: string, required: true }
      - { name: stage, type: string, required: false, description: "Stage 필드, 없으면 같은 파일의 바로 앞 STAGE_STARTED (C14)" }
      - { name: fields, type: "map<string,string>", required: true, description: "'**이름**: 값' 줄 그대로. 값은 고치지 않음" }
      - { name: line, type: integer, required: true, description: "항목 제목 줄의 줄 번호 (1부터)" }

  - name: FileCursor
    owner: RecordReader
    description: 파일마다의 변경 표식과 이어 읽기 위치 (ADR-003). 메모리에만, 저장하지 않음
    attributes:
      - { name: cursorId, type: string, required: true, unique: true, constraints: "sourceId + ':' + 파일 상대 경로 (구성 요소 설계 리뷰 R-03)" }
      - { name: size, type: integer, required: true }
      - { name: mtimeMs, type: number, required: true }
      - { name: prefixDigest, type: string, required: true, description: "지난번에 읽은 끝 위치까지의 내용 SHA-256" }
      - { name: readOffset, type: integer, required: true, description: "지난번에 완전히 읽은 마지막 항목 끝의 바이트 위치" }
      - { name: entryCount, type: integer, required: true, description: "지난번까지 읽은 완전한 항목 수. 무시한 사건·깨진 항목도 셈 (BR9.9)" }
      - { name: parsed, type: "AuditEntry[] | ParsedState | IntentsList | ...", required: true, description: "이 파일에서 나온 해석 결과 (다음 읽기에서 그대로 다시 씀)" }
      - { name: issues, type: "ReadIssue[]", required: true, description: "이 파일에서 나온 읽기 문제. 그대로 쓸 때도 다시 낸다 (읽지 못한 기록 수가 두 번째 읽기에서 줄지 않게)" }
      - { name: lastStage, type: string, required: false, description: "감사 기록: 지난번 끝까지 본 마지막 STAGE_STARTED의 Stage. 이어 읽을 때 단계 없는 사건의 stage를 정함 (BR9.4)" }

  - name: ReviewCopy
    owner: RecordReader
    description: 단계 폴더의 리뷰 사본 하나 (BR15.1, C9 reviewCopies)
    attributes:
      - { name: stage, type: string, required: true }
      - { name: unit, type: string, required: false }
      - { name: path, type: string, required: true }

  - name: StageOutputFile
    owner: RecordReader
    description: 단계 산출물 파일 하나 (BR15.2)
    attributes:
      - { name: stage, type: string, required: true }
      - { name: unit, type: string, required: false }
      - { name: path, type: string, required: true }
      - { name: name, type: string, required: true }

  - name: RuleLine
    owner: RecordReader
    description: 규칙 파일의 '- ' 줄 하나 (BR15.3, C9 SpaceRecord.rules)
    attributes:
      - { name: file, type: enum, required: true, allowed: [org, team, project, phase] }
      - { name: phase, type: string, required: false, description: "phases/<이름>.md일 때 그 이름" }
      - { name: heading, type: string, required: true }
      - { name: text, type: string, required: true, description: "주석과 learned 표지를 뗀 글자" }
      - { name: learnedAt, type: date, required: false }

  - name: CatalogDocument
    owner: RecordReader
    description: 문서 지식 카탈로그 색인의 문서 하나 (BR15.4, C9 SpaceRecord.documents)
    attributes:
      - { name: documentId, type: string, required: true }
      - { name: title, type: string, required: true }
      - { name: kind, type: string, required: true }
      - { name: linkedIntentUuids, type: "list<string> | null", required: true, description: "색인의 related_intent_ids(인텐트 UUID). null이면 스페이스 전체" }
      - { name: lastSyncedAt, type: datetime, required: false }

  - name: ReadIssue
    owner: RecordReader
    description: U1 엔터티에 broken-line을 더함
    attributes:
      - { name: sourceId, type: string, required: true }
      - { name: filePath, type: string, required: true }
      - { name: line, type: integer, required: false, description: "broken-line이면 그 항목 제목 줄 번호" }
      - { name: reason, type: enum, required: true, allowed: [broken-line, unsupported-format, unreadable-file, invalid-marker, unsafe-path, duplicate-project, duplicate-intent] }

  - name: ReadRun
    owner: RecordReader
    description: 다시 읽기 한 번
    attributes:
      - { name: trigger, type: enum, required: true, allowed: [startup, post-startup, button, schedule, mode-change, sources-change] }
      - { name: dataMode, type: enum, required: true, allowed: [demo, real], description: "읽기 시작 때의 모드. 끝날 때 설정 모드와 다르면 결과를 버림 (BR11.2)" }
      - { name: sources, type: "list<sourceId>", required: true, description: "읽기 시작 때 고정한 출처 목록 (BR8.4)" }
      - { name: startedAt, type: datetime, required: true }
      - { name: finishedAt, type: datetime, required: false }
      - { name: outcome, type: enum, required: false, allowed: [ok, failed] }
    relationships:
      - { to: Snapshot, cardinality: "1 → 0..1", description: "끝까지 읽으면 새 스냅샷 하나" }

  - name: ReadStatus
    owner: RecordReader
    description: C1 /status 응답 (U1의 고정값을 실제 값으로)
    attributes:
      - { name: state, type: enum, required: true, allowed: [idle, reading, failed] }
      - { name: lastStartedAt, type: datetime, required: false }
      - { name: lastSuccessAt, type: datetime, required: false }
      - { name: lastFailureAt, type: datetime, required: false }
      - { name: autoIntervalMinutes, type: integer, required: true, min: 1, max: 1440, default: 5 }
      - { name: unreadableLines, type: integer, required: true, description: "현재 스냅샷의 ReadIssue 가운데 broken-line, unsupported-format, unreadable-file의 수. broken-line은 한 항목이 한 줄" }
      - { name: settingsDataMode, type: enum, required: true, allowed: [demo, real], description: "설정의 모드. 스냅샷 모드(meta.dataMode)와 다르면 화면이 '전환 중'·'전환 실패' (BR7.3)" }

  - name: Preference
    owner: AppSettings
    description: settings 구역 (C16 settings.json)
    attributes:
      - { name: schemaVersion, type: integer, required: true, allowed: [1] }
      - { name: language, type: enum, required: true, allowed: [ko, en], default: ko }
      - { name: theme, type: enum, required: true, allowed: [light, dark], default: light }
      - { name: dataMode, type: enum, required: true, allowed: [demo, real], default: demo }
      - { name: autoIntervalMinutes, type: integer, required: true, min: 1, max: 1440, default: 5 }

  - name: AppDataFolder
    owner: AppSettings
    description: 저장소 밖 앱 전용 데이터 폴더 (C16, Q2)
    attributes:
      - { name: path, type: path, required: true, description: "BR6.1로 정함" }
      - { name: files, type: list, required: true, description: "settings.json, sources.json, 그리고 U3·U6이 쓸 구역 파일. repos/ 아래 Git 호스팅 복제본" }

  - name: SettingsSection
    owner: AppSettings
    description: 구역 하나의 파일 (C10)
    attributes:
      - { name: section, type: enum, required: true, allowed: [settings, sources, org-assignments, people-mapping, catalog] }
      - { name: ownerUnit, type: string, required: true, description: "settings·sources = u2, org-assignments·people-mapping = u3, catalog = u6" }
      - { name: value, type: object, required: true, description: "schemaVersion 포함. 모르는 필드는 읽을 때 무시하고 쓸 때 보존" }
```

## 요약

- **저장되는 것과 아닌 것**(R-06): `SourceRegistration`과 `Preference`만 앱 전용 데이터 폴더에 저장된다. `DataSource`의 상태·실패 이유·마지막 읽기와 `FileCursor`, 스냅샷은 메모리에만 있고, 앱을 다시 켜면 다시 읽는다.
- **안정적 식별자**(R-02): 감사 기록 항목은 `sourceId:파일#순번`이다. 같은 파일의 같은 항목은 다시 읽어도 id가 같다. 출처 id는 등록 정보에서 만들어 같은 출처면 늘 같다.
- **커서 id에 출처 포함**(R-03): `FileCursor`는 `sourceId:파일`이라 같은 저장소를 로컬과 Git 호스팅으로 둘 다 등록해도 충돌하지 않는다.
- **해석 결과 보관**: 바뀌지 않은 파일은 커서에 남은 해석 결과를 그대로 다시 쓴다. 그래서 다시 읽기는 바뀐 파일만 해석한다(ADR-003).
