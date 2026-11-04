# 엔터티 — U6 거버넌스

> 입력: `inception/domain-design/components.md`(GovernanceCatalog, WebUI), `inception/domain-design/decisions.md`(ADR-004, ADR-007, ADR-008), `inception/contract-design/contract-summary.md`(C7, C9 HarnessRecord·SpaceRecord.documents, C10, C11, C13, C14), U2 `functional-design/entities.md`(HarnessRecord, CatalogDocument, ReadIssue), U3 `functional-design/rules.md`(BR16.8, BR18.8 데모 구역 방식), 이 단계의 `functional-design-questions.md`(Q1~Q4 모두 A).
>
> 아래 YAML이 기준이다. 저장하는 엔터티는 CatalogEntry 하나뿐이다(앱 데이터 폴더의 `catalog`·`catalog-demo` 구역, C10). 나머지는 스냅샷(C9)과 U3 계층(C11)에서 요청 때 만든다.

```yaml
entities:
  - name: CatalogEntry
    owner: GovernanceCatalog
    description: 사내 도구용 플러그인 하나 (FR9.1, C7). 관리자가 등록·수정·삭제한다
    attributes:
      - { name: catalogId, type: string, required: true, unique: true, constraints: "서버가 만듦: 'cat-' + 무작위 12자(소문자·숫자). 바뀌지 않음" }
      - { name: name, type: string, required: true, min: 1, max: 100, constraints: "앞뒤 공백을 지운 값. 같은 카탈로그 안에서 NFKC·소문자로 비교해 겹치지 않음" }
      - { name: tool, type: string, required: true, min: 1, max: 100, description: "사내 도구 이름(지라, 컨플루언스, 피그마 등)" }
      - { name: harnessAvailability, type: "Record<Harness, boolean>", required: true, description: "하니스별 제공 여부. 키는 claude·kiro·codex·cursor·opencode·copilot. 빠진 키는 false" }
      - { name: pluginIds, type: "Record<Harness, string>", required: false, max: 200, description: "하니스별 플러그인 ID(예: claude → 'jira-sync@company'). 비어 있으면 이름으로 맞춘다 (Q1 A, BR45.1)" }
      - { name: description, type: string, required: false, max: 2000 }
      - { name: docLink, type: string, required: false, max: 2000, constraints: "http: 또는 https: 주소만" }
      - { name: updatedAt, type: datetime, required: true, description: "서버가 저장 때 정함(UTC). 동시 수정 확인에 씀" }

  - name: CatalogStore
    owner: GovernanceCatalog
    description: 모드별 카탈로그 한 벌 (Q2 A)
    attributes:
      - { name: mode, type: enum, required: true, allowed: [real, demo] }
      - { name: entries, type: "CatalogEntry[]", required: true, max: 500 }
      - { name: updatedAt, type: datetime, required: false, description: "구역 전체의 마지막 저장. 없으면 아직 저장 안 함(데모면 기본표)" }
      - { name: isDemoBase, type: boolean, required: true, description: "데모 모드이고 데모 구역이 없어 저장소의 데모 카탈로그를 그대로 보이는 중" }

  - name: PluginCell
    owner: GovernanceCatalog
    description: 적용 현황 표의 칸 한 줄 = 프로젝트 × 카탈로그 항목 × 하니스 (C7 PluginStatus, Q4 A)
    attributes:
      - { name: projectKey, type: string, required: true }
      - { name: catalogId, type: string, required: true }
      - { name: harness, type: string, required: true, description: "프로젝트의 하니스 하나(BR46.0 대표 클론). 하니스 폴더가 없으면 'unknown'" }
      - { name: state, type: enum, required: true, allowed: [enabled, installed-disabled, not-applied, unknown, not-offered], description: "R-05의 넷 + 카탈로그가 그 하니스용 제공이 없다고 한 경우 not-offered('제공 안 함', Q4 A)" }
      - { name: matchedBy, type: enum, required: false, allowed: [id, name], description: "어떤 규칙으로 맞췄는지. state가 enabled·installed-disabled일 때만" }
      - { name: pluginKey, type: string, required: false, description: "맞은 설정 항목 원문(예: jira-sync@company)" }
      - { name: installedHere, type: boolean, required: false, description: "로컬 출처에만 true/false, Git 호스팅 출처는 null. 상태 값이 아닌 덧붙임 (ADR-004)" }
      - { name: reason, type: enum, required: false, allowed: [no-harness-folder, settings-unreadable, unknown-harness, harness-unsupported], description: "state = unknown일 때만" }
      - { name: clonesDiffer, type: boolean, required: true, default: false, description: "다른 클론의 설정이 대표 클론과 다름 (BR46.0)" }
      - { name: reasonFile, type: string, required: false, description: "읽지 못한 파일의 워크스페이스 상대 경로(예: .claude/settings.json)" }

  - name: HarnessVersion
    owner: GovernanceCatalog
    description: 프로젝트 × 하니스의 현재 AI-DLC 버전 (C7, C19 Must)
    attributes:
      - { name: projectKey, type: string, required: true }
      - { name: harness, type: string, required: true }
      - { name: harnessDir, type: string, required: true }
      - { name: frameworkVersion, type: string, required: false, description: "null = '버전 정보 없음'" }
      - { name: stampUnreadable, type: boolean, required: true, default: false, description: "표식 파일이 깨짐 ('버전 표식을 읽을 수 없습니다')" }
      - { name: clonesDiffer, type: boolean, required: true, default: false }
      - { name: isOlder, type: boolean, required: true, description: "같은 하니스에서 읽힌 가장 높은 버전보다 낮음 (Q3 A, BR48.2)" }
      - { name: newestVersion, type: string, required: false, description: "비교에 쓴 같은 하니스의 가장 높은 버전" }

  - name: IntentVersionEstimate
    owner: GovernanceCatalog
    description: 인텐트가 쓴 AI-DLC 버전 추정 (C7, C19 Should, ADR-007)
    attributes:
      - { name: intentKey, type: string, required: true }
      - { name: harness, type: string, required: true }
      - { name: versionAtStart, type: string, required: false }
      - { name: versionAtEnd, type: string, required: false }
      - { name: isEstimate, type: boolean, required: true, default: true }
      - { name: basis, type: enum, required: true, allowed: [history, history-after-start, current-only, none], description: "BR49.1" }

  - name: VersionGroup
    owner: GovernanceCatalog
    description: 버전 분포 표 한 줄 (mockups S1 '버전 · 하니스 · 프로젝트 수')
    attributes:
      - { name: harness, type: string, required: true, description: "하니스 이름. 하니스 폴더가 없는 프로젝트의 줄은 'unknown'('하니스 모름')" }
      - { name: frameworkVersion, type: string, required: false, description: "null = '버전 정보 없음' 줄" }
      - { name: projectCount, type: integer, required: true, min: 1 }
      - { name: projectKeys, type: "string[]", required: true }

  - name: ReferenceDocument
    owner: GovernanceCatalog
    description: 스페이스 문서 지식 카탈로그의 문서 하나 (C7, FR10.1)
    attributes:
      - { name: documentId, type: string, required: true }
      - { name: spaceKey, type: string, required: true }
      - { name: title, type: string, required: true }
      - { name: kind, type: string, required: true, description: "파일 확장자(md, pdf, docx …). 없으면 빈 글자" }
      - { name: scope, type: enum, required: true, allowed: [space, intents], description: "space = 연결 인텐트 없음(스페이스 전체), intents = 특정 인텐트에 연결" }
      - { name: linkedIntents, type: "{ intentKey, label }[]", required: true, description: "연결 UUID를 같은 스페이스의 인텐트로 바꾼 것. 찾지 못한 UUID는 빼고 수만 센다" }
      - { name: unresolvedLinks, type: integer, required: true, min: 0 }
      - { name: lastSyncedAt, type: datetime, required: false }
```

## 엔터티 요약

| 엔터티 | 무엇 | 만드는 곳 |
|---|---|---|
| CatalogEntry / CatalogStore | 사내 도구용 플러그인 카탈로그(모드별 한 벌) | 앱 데이터 폴더 `catalog`·`catalog-demo` 구역 + 저장소 `demo/plugin-catalog.json` |
| PluginCell | 프로젝트 × 항목 × 하니스의 적용 상태 | 스냅샷 HarnessRecord + ReadIssue + 카탈로그 |
| HarnessVersion / VersionGroup | 프로젝트·하니스별 현재 버전과 분포 | HarnessRecord.stamp |
| IntentVersionEstimate | 인텐트별 추정 버전 | HarnessRecord.stampHistory + 인텐트 시작·끝 시각 |
| ReferenceDocument | 스페이스·인텐트의 사내 문서 | SpaceRecord.documents + 인텐트 UUID |

관계: CatalogStore 1 — 0..500 CatalogEntry. Project 1 — n PluginCell(항목 × 하니스). Project 1 — 0..n HarnessVersion. Intent 1 — 0..n IntentVersionEstimate(하니스마다). Space 1 — 0..n ReferenceDocument — 0..n Intent.

## Assumptions & Open Questions

None.
