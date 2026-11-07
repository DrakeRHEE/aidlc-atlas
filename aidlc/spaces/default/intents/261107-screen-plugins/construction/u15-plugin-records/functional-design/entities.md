# 엔터티 — U15 플러그인 기록 읽기

> 입력: `inception/domain-design/components.md`(RecordReader·SourceRegistry·DemoSources·SnapshotStore 엔터티), `inception/contract-design/contract-summary.md`(C30·C31), 참고 자료 `knowledge/documents/intent-briefs/2026-11-07-plugin-records.md`(실측 파일 모양 §2·§3·§5), 이 단계의 `functional-design-questions.md`(Q1~Q3 모두 A).
>
> 실측값과 계약이 다른 곳을 바로잡는다(아래 "C30·C32 정정" 표, contract-summary.md에도 같이 반영함). 그중 하나: 매니페스트 `dependencies`의 실측값은 **글자 배열**(`["core"]`)이다. 그래서 `PluginManifestRecord.dependencies`는 글자 배열이다. 객체가 오면 키 이름만 쓴다. C30에 적힌 "이름 → 버전 객체"는 이 정의로 대신한다(공유 모양을 처음 만드는 단위가 U15라 깨지는 소비자가 없음).

```yaml
entities:
  - name: PluginFolderSource
    description: 플러그인 폴더 출처 하나(등록한 출처 또는 샘플 출처)
    owner: SourceRegistry
    attributes:
      - { name: sourceId, type: string, required: true, unique: true, constraints: "registered: plugin-<12 hex> (sha256 of kind + normalized real path); sample: demo:plugins" }
      - { name: kind, type: enum, required: true, allowed: [plugin-folder, demo-plugin-folder], description: "demo-plugin-folder is internal only; the API shows plugin-folder with sample true" }
      - { name: location, type: string, required: true, max: 2048, description: absolute real path }
      - { name: sample, type: boolean, required: true, default: false }
      - { name: registeredAt, type: datetime, required: false, description: "registered sources only (UTC ISO 8601)" }
    constraints:
      - "never has projectKey or role (always null in the API)"
      - "never counted as a workspace"

  - name: PluginFolderRecord
    description: 한 번의 다시 읽기에서 플러그인 폴더 출처 하나를 읽은 결과
    owner: SnapshotStore
    attributes:
      - { name: sourceId, type: string, required: true, references: PluginFolderSource.sourceId }
      - { name: label, type: string, required: true, description: folder base name }
      - { name: sample, type: boolean, required: true }
      - { name: status, type: enum, required: true, allowed: [ok, failed], description: "failed = the folder itself could not be listed; then issues holds one folder-unreadable" }
      - { name: plugins, type: list<PluginManifestRecord>, required: true, default: [] }
      - { name: issues, type: "list<object{file, reason: PluginReadIssueReason}>", required: true, default: [], description: "this folder's read issues with contract reason codes (BR111.2); the same issues are also in Snapshot.issues" }
    relationships:
      - { to: PluginManifestRecord, cardinality: "1 to 0..n", direction: owns }

  - name: PluginManifestRecord
    description: 하위 폴더 하나의 .aidlc-plugin/plugin.json과 그 폴더에서 읽은 단계·오버레이 이름
    owner: RecordReader
    attributes:
      - { name: pluginDir, type: string, required: true, unique: "within one source", description: "source-relative POSIX path of the child folder" }
      - { name: folderName, type: string, required: true }
      - { name: name, type: string, required: true, min: 1, description: manifest name, kept as written }
      - { name: version, type: string, required: true, min: 1 }
      - { name: description, type: string, required: false, default: null }
      - { name: authorName, type: string, required: false, default: null, description: "author.name" }
      - { name: dependencies, type: list<string>, required: true, default: [] }
      - { name: contributionKeys, type: list<enum>, required: true, allowed: [stages, overlays, agents, scopes, sensors, knowledge, tools, memory], description: "keys present under aidlc.contributes, in this fixed order" }
      - { name: addedStages, type: list<object{slug, phase}>, required: true, default: [], description: "frontmatter slug (else file name) of stages/<phase>/*.md; only when contributionKeys has stages" }
      - { name: overlayTargets, type: list<object{phase, target}>, required: true, default: [], description: "frontmatter target: of contributions/<phase>/<file>.md; only when contributionKeys has overlays" }
    constraints:
      - "text values are kept untrimmed of meaning but stripped of control characters; length cuts belong to U16 (C32)"

  - name: PluginComposeStamp
    description: 하니스의 tools/data/plugin-compose-<이름>.json 하나
    owner: RecordReader
    attributes:
      - { name: stampFile, type: string, required: true, unique: "within one harness", description: harness-relative path }
      - { name: name, type: string, required: true, min: 1 }
      - { name: version, type: string, required: true, min: 1 }
      - { name: sourceHash, type: string, required: true, min: 1 }

  - name: HarnessPluginSelection
    description: 하니스의 tools/data/harness.json plugins 선택
    owner: RecordReader
    attributes:
      - { name: state, type: enum, required: true, allowed: [absent-file, no-key, list, unreadable] }
      - { name: plugins, type: list<string>, required: false, description: "only when state is list; may be empty" }

  - name: PluginStageNode
    description: tools/data/stage-graph.json에서 plugin 필드를 가진 노드 하나
    owner: RecordReader
    attributes:
      - { name: nodeKey, type: string, required: true, unique: true, description: "workspace sourceId + harnessDir + slug" }
      - { name: slug, type: string, required: true }
      - { name: plugin, type: string, required: true }
      - { name: name, type: string, required: true }
      - { name: phase, type: string, required: true }
      - { name: leadAgent, type: string, required: false, default: null }
      - { name: produces, type: list<string>, required: true, default: [] }
      - { name: scopes, type: list<string>, required: true, default: [] }
      - { name: enabled, type: boolean, required: true, default: true, description: "absent in the file = true" }

  - name: HarnessPluginRecord
    description: 하니스 기록(HarnessRecord)에 더하는 플러그인 필드 묶음
    owner: RecordReader
    attributes:
      - { name: composeStamps, type: list<PluginComposeStamp>, required: true, default: [] }
      - { name: pluginSelection, type: HarnessPluginSelection, required: true }
      - { name: pluginStageNodes, type: list<PluginStageNode>, required: true, default: [] }
      - { name: pluginRecordIssues, type: list<object{file, reason}>, required: true, default: [], description: "files of this harness that could not be read; the same issues are also in the snapshot issue list" }
    constraints:
      - "filled only for the Claude Code harness (.claude); other harnesses get empty lists and state absent-file"
```

## C30·C32 정정 (이 단계에서 contract-summary.md에 함께 반영)

| 필드 | 계약에 적혀 있던 것 | 바로잡은 것 | 이유 |
|---|---|---|---|
| `PluginManifestRecord.dependencies`, `AidlcPluginView.dependencies` | 이름 → 버전 객체 | 글자 배열 | 실측 매니페스트가 `["core"]` |
| `PluginManifestRecord.addedStages`, `AidlcPluginView.addedStages` | 글자 배열 | `{slug, phase}` 객체 배열 | C33의 칸 `addedStages`와 같은 모양으로 맞춤(U16이 바꾸지 않고 그대로 씀) |
| `PluginFolderRecord.status` | 없음 | `ok` \| `failed` 더함 | 폴더 실패(AC4.1.6)를 카탈로그가 폴더별로 보이려면 필요 |
| `PluginFolderRecord.issues` | 있음 | 그대로(이유 코드 `PluginReadIssueReason`) | 검토 지적: 설계에서 빠졌던 것을 되살림 |

## 요약

- **출처 쪽**(SourceRegistry): `PluginFolderSource`. 등록한 출처(`plugin-<12 hex>`)와 샘플 출처(`demo:plugins`)가 있다. 둘 다 워크스페이스가 아니다.
- **읽기 쪽**(RecordReader): 플러그인 폴더에서는 `PluginManifestRecord`를 읽는다. Claude Code 하니스에서는 `PluginComposeStamp`, `HarnessPluginSelection`, `PluginStageNode`를 읽어 `HarnessPluginRecord`로 묶는다.
- **스냅샷 쪽**(SnapshotStore): 출처마다 `PluginFolderRecord` 하나를 싣는다. 하니스 기록에는 `HarnessPluginRecord` 필드가 붙는다.
- 뜻(적용 상태·유형·버전 다름)은 어디에도 없다. 그것은 U16의 엔터티다.

## Assumptions & Open Questions

- `stage-graph.json`의 최상위 모양은 이 저장소의 실제 파일(`.claude/tools/data/stage-graph.json`, 노드 33개, 약 91KB)로 확인했다. **노드 배열 자체**다. 크기 한도는 NFR Requirements에서 이 실측(노드 33개 ≈ 91KB)을 기준으로 정한다.
