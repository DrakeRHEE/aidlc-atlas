# 업무 규칙 — U15 플러그인 기록 읽기

> 입력: 이 단계의 `entities.md`, `functional-design-questions.md`(Q1~Q3 모두 A), `inception/requirements-analysis/requirements.md`(FR4.1·FR4.2·FR4.6, FR5.1, FR13, NFR2·NFR4~NFR7), `inception/user-stories/stories.md`(US4.1~US4.3, US13.1), `inception/contract-design/contract-summary.md`(C30·C31), 참고 자료 `2026-11-07-plugin-records.md`, 지금 코드(`record-reader/extras.ts`, `snapshot/index.ts`, `source-registry/register.ts`, `u1-walking-skeleton/demo-sources.ts`, `scripts/make-demo-audit.mjs`).
>
> 규칙 번호는 지난 인텐트(BR106)에 이어 **BR107부터** 붙인다.

```yaml
rules:
  # BR107 plugin-folder source registration (SourceRegistry, C31)
  - id: BR107.1
    statement: POST /sources accepts kind plugin-folder
    category: validation
    applies_to: RegisterSourceRequest
    trigger: POST /sources
    logic: "IF kind = plugin-folder THEN validate the location with BR107.2 and store it like a local source; tokenEnvVar absent or empty string = none (today's rule); a non-empty tokenEnvVar → 400 INVALID_INPUT reason invalid-token-var field tokenEnvVar; the route body schema registerBody gets plugin-folder in its kind enum"
    violation: "400 INVALID_INPUT with details.reason and details.fields (values are not echoed)"
    source: FR4.1
  - id: BR107.2
    statement: A plugin folder path uses today's local checks except the aidlc/spaces requirement
    category: validation
    applies_to: PluginFolderSource.location
    trigger: POST /sources with kind plugin-folder
    logic: "the checks of today's validateRegistration for local, in order: IF not absolute, longer than MAX_LOCATION_LENGTH or containing NUL THEN invalid-path; IF not an existing directory THEN not-found; ELSE store the real path (a symbolic link is stored resolved); no-aidlc-records is never returned; no new app-data-folder or repository check is added (none exists today for local either)"
    violation: "400 INVALID_INPUT reason invalid-path or not-found"
    source: FR4.1
  - id: BR107.3
    statement: A registered plugin folder gets a stable id and no project identity
    category: constraint
    applies_to: PluginFolderSource
    trigger: registration
    logic: "sourceId = 'plugin-' + first 12 hex of SHA-256('plugin-folder' + newline + real path); projectKey = null; role = null; the same path registered again answers 200 (existing rule)"
    violation: none (derived)
    source: FR4.1
  - id: BR107.4
    statement: Plugin folders are read by data mode
    category: policy
    applies_to: active sources
    trigger: every re-read
    logic: "IF data mode = real THEN read every registered plugin-folder source; IF data mode = demo THEN read only the sample source demo:plugins (BR113.1)"
    violation: none
    source: FR4.1, FR13.4
  - id: BR107.5
    statement: A plugin folder source is never a workspace
    category: constraint
    applies_to: Snapshot
    trigger: snapshot build
    logic: "the reader returns a separate result variant for a plugin-folder source ({kind: plugin-folder, status ok|failed, folder: PluginFolderRecord}, no workspace); summarizeSources keeps it in sources (status, failureReason, lastReadAt) and failedSources, but never gives it a projectKey or a role, and assignRoles never sees it; workspaceCount counts only workspace results; the hierarchy and Directory never see it; it appears in Snapshot.pluginFolders"
    violation: none
    source: FR4.1

  # BR108 plugin folder scan (RecordReader)
  - id: BR108.1
    statement: Only first-level child folders with a manifest are plugins
    category: constraint
    applies_to: PluginFolderRecord.plugins
    trigger: reading a plugin-folder source
    logic: "list the source root once; take every entry that is a directory OR a symbolic link, whose name does not start with '.' and is not 'dist'; resolve its real path (BR108.2); IF <child>/.aidlc-plugin/plugin.json is a regular file THEN read it as a plugin; IF it is missing THEN skip silently; IF it is a directory or any other non-file THEN skip with one unreadable-file issue; deeper folders are never read"
    violation: none
    source: FR4.2
  - id: BR108.2
    statement: Links leading outside the source root are not followed
    category: validation
    applies_to: child folders and every file read under them
    trigger: reading a plugin-folder source
    logic: "IF a child entry or any file read under it resolves (real path) outside the source root THEN skip it and add one unsafe-path issue; IF a link resolves inside the source root THEN follow it (it is read like a normal folder, once per resolved path)"
    violation: "issue unsafe-path, counted in /status by BR111.1"
    source: FR4.2, NFR2
  - id: BR108.3
    statement: A folder that cannot be listed fails only its own source
    category: policy
    applies_to: PluginFolderRecord.status
    trigger: reading a plugin-folder source
    logic: "IF the source root is missing or cannot be listed THEN status = failed with the existing source failure reason, plugins = []; other sources are read as usual"
    violation: "source status failed (shown by GET /sources, counted in failedSources)"
    source: FR4.6, NFR6
  - id: BR108.4
    statement: The plugin list is in a fixed order
    category: calculation
    applies_to: PluginFolderRecord.plugins
    trigger: reading a plugin-folder source
    logic: "sort plugins by folderName (code point order)"
    violation: none
    source: FR4.2

  # BR109 manifest parsing (RecordReader)
  - id: BR109.1
    statement: A broken manifest drops only that plugin
    category: validation
    applies_to: PluginManifestRecord
    trigger: reading .aidlc-plugin/plugin.json
    logic: "IF over the size limit THEN too-large; IF not valid JSON or not an object THEN invalid-json; IF name or version is missing, not a string or empty THEN unsupported-format; in each case skip the plugin and add one issue on that file"
    violation: "issue too-large / invalid-json / unsupported-format (all counted in unreadableLines)"
    source: FR4.6
  - id: BR109.2
    statement: Only schema fields are kept
    category: constraint
    applies_to: PluginManifestRecord
    trigger: parsing a valid manifest
    logic: "keep name, version, description (string or null), author.name (string or null), dependencies; ignore every other key (license, repository, icon, keywords, ...)"
    violation: "a field of the wrong type becomes null or [] (the plugin stays)"
    source: FR4.3
  - id: BR109.3
    statement: dependencies is a list of names
    category: calculation
    applies_to: PluginManifestRecord.dependencies
    trigger: parsing a valid manifest
    logic: "IF an array THEN keep its string items in order; IF an object THEN keep its key names in order; ELSE []"
    violation: none
    source: FR4.3
  - id: BR109.4
    statement: Contribution kinds come from key presence only
    category: calculation
    applies_to: PluginManifestRecord.contributionKeys
    trigger: parsing a valid manifest
    logic: "for each of stages, overlays, agents, scopes, sensors, knowledge, tools, memory in this order, IF the key is present under aidlc.contributes THEN include it; values and unknown keys are ignored"
    violation: none
    source: FR4.3
  - id: BR109.5
    statement: Added stages are read from stage file names
    category: calculation
    applies_to: PluginManifestRecord.addedStages
    trigger: contributionKeys has stages
    logic: "list <plugin>/stages/<phase>/ for each phase folder; for each .md file read only its first 16KB and take the leading frontmatter block inside it (no closing --- inside → skipped with one too-large issue); slug = frontmatter slug: when present, else the file base name; {slug, phase}; sort by phase order (initialization, ideation, inception, construction, operation, then others by name) and slug; the body after the frontmatter is not read"
    violation: "a stages folder that cannot be listed gives [] and one unreadable-file issue"
    source: FR4.3
  - id: BR109.6
    statement: Overlay targets come from the frontmatter target line only
    category: calculation
    applies_to: PluginManifestRecord.overlayTargets
    trigger: contributionKeys has overlays
    logic: "for each contributions/<phase>/<file>.md read the leading frontmatter block within the size limit and take the value of target:; {phase, target}; sort by phase order and target"
    violation: "only the first 16KB is read whatever the file size; no closing --- inside it → skipped with one too-large issue; a frontmatter with no target → skipped with one unreadable-file issue; the plugin stays"
    source: FR4.4

  # BR110 harness plugin files (RecordReader, C30)
  - id: BR110.1
    statement: Plugin files are read for the Claude Code harness only
    category: policy
    applies_to: HarnessPluginRecord
    trigger: reading a workspace
    logic: "IF harnessDir = .claude THEN read BR110.2-BR110.4; ELSE composeStamps = [], pluginStageNodes = [], pluginSelection.state = absent-file"
    violation: none
    source: FR5.1
  - id: BR110.2
    statement: Every compose stamp file is read
    category: validation
    applies_to: PluginComposeStamp
    trigger: reading .claude/tools/data/
    logic: "list the folder; each file named plugin-compose-<x>.json is read by the new size-limited JSON reader (BR110.6); name, version and sourceHash must be non-empty strings; the name field is the identity even when <x> differs; sort by name"
    violation: "a broken stamp is skipped with one issue (too-large / invalid-json / unsupported-format) and is also added to pluginRecordIssues"
    source: FR5.1
  - id: BR110.3
    statement: The harness selection keeps absent, no key and list apart
    category: calculation
    applies_to: HarnessPluginSelection
    trigger: reading .claude/tools/data/harness.json
    logic: "harness.json is read once, by today's readHarnessFields (readJsonFile, which already serves selectedPlugins); the state comes from that same result: IF the file is absent THEN absent-file; IF readJsonFile reported it (unreadable-file) or the value is not an object THEN unreadable; IF the plugins key is absent THEN no-key; IF plugins is an array THEN list with its string items; ELSE unreadable"
    violation: "no new issue is added for harness.json (today's single unreadable-file issue stays the only one; a not-an-object or bad plugins value adds one unsupported-format issue only when readJsonFile added none); pluginRecordIssues gets {file, reason: harness-invalid}"
    source: FR5.1, FR5.3
  - id: BR110.4
    statement: Only graph nodes with a plugin field are kept
    category: calculation
    applies_to: PluginStageNode
    trigger: reading .claude/tools/data/stage-graph.json
    logic: "read by the new size-limited JSON reader (BR110.6); the file is an array of nodes; keep nodes whose plugin is a non-empty string and whose slug, name and phase are strings; enabled = false only when the node says false, else true; nodeKey = sourceId + '|' + harnessDir + '|' + slug"
    violation: "a file that is not an array, or over the limit, gives [] with one issue and an entry in pluginRecordIssues; a single bad node is skipped without an issue"
    source: FR5.1, FR6.1
  - id: BR110.5
    statement: Unchanged plugin files are not parsed again
    category: policy
    applies_to: all files of BR109 and BR110
    trigger: every re-read
    logic: "use the existing per-file cache (cachedFile, key = source-relative path); an unchanged file keeps its parsed value and re-adds its issue once; harness.json keeps its single existing cache entry shared with selectedPlugins"
    violation: none
    source: NFR1
  - id: BR110.6
    statement: New plugin JSON files are read with a size limit and a precise reason
    category: validation
    applies_to: compose stamps, stage-graph.json, plugin.json
    trigger: reading those files
    logic: "a new reader beside readJsonFile: IF larger than its limit THEN too-large; IF not valid JSON THEN invalid-json; the caller checks the shape and adds unsupported-format; exactly one issue per file per read; it uses the same cachedFile entry key as any other read of that path"
    violation: "the issue named in the logic"
    source: FR4.6, NFR2

  # BR111 read issues (C30, Q3 A of Contract Design)
  - id: BR111.1
    statement: Plugin read problems use the existing issue flow
    category: policy
    applies_to: Snapshot.issues
    trigger: any BR108-BR110 issue
    logic: "every issue goes through the existing addIssue with the file path relative to its source root; unreadableLines = today's count (UNREADABLE_REASONS, unchanged) + the number of unsafe-path issues that come from a plugin-folder source or from the three plugin files of a .claude harness (BR110.2-BR110.4); unsafe-path is not in UNREADABLE_REASONS, so no issue is counted twice; other unsafe-path issues keep today's rule (not counted); /status reads unreadableLines as today"
    violation: none
    source: FR4.6, NFR6
  - id: BR111.2
    statement: Each plugin issue maps to a contract reason code
    category: calculation
    applies_to: "PluginReadIssue.reason (C30)"
    trigger: building PluginFolderRecord and HarnessPluginRecord
    logic: "stored in PluginFolderRecord.issues (folder side) and HarnessPluginRecord.pluginRecordIssues (harness side); manifest file: too-large → manifest-too-large, invalid-json → manifest-invalid-json, unsupported-format → manifest-missing-field; contributions file → contribution-invalid; unsafe-path → symlink-outside-root; folder listing → folder-unreadable; compose stamp → compose-invalid; stage-graph → graph-invalid; harness.json → harness-invalid"
    violation: none
    source: FR4.6

  # BR112 snapshot (SnapshotStore)
  - id: BR112.1
    statement: The snapshot carries plugin records without changing existing fields
    category: constraint
    applies_to: Snapshot, HarnessRecord
    trigger: snapshot build
    logic: "add Snapshot.pluginFolders (one PluginFolderRecord per active plugin-folder source, in sourceId order) and the HarnessPluginRecord fields on each HarnessRecord; every existing field keeps its meaning and value"
    violation: none
    source: NFR7

  # BR113 sample plugin folder source (DemoSources, Q3 A)
  - id: BR113.1
    statement: Demo mode adds the sample plugin folder automatically
    category: policy
    applies_to: DemoSources
    trigger: listing demo sources
    logic: "IF <app root>/demo/plugins/ exists THEN add {sourceId: demo:plugins, kind: demo-plugin-folder, location: that path} after the demo workspaces; IF it is missing THEN add nothing (no error)"
    violation: none
    source: FR13.4
  - id: BR113.2
    statement: GET /sources shows the sample plugin folder in demo mode
    category: policy
    applies_to: GET /sources
    trigger: request in demo mode
    logic: "append one read-only row with every required Source field: sourceId demo:plugins, kind plugin-folder, location '<app root>/demo/plugins' shown as 'demo/plugins' (relative, so the app root path is not exposed), tokenEnvVar null, projectKey null, role null, status / failureReason / failureMessage / lastReadAt from the latest read of that source (not-read-yet, null, null, null before the first read), registeredAt = the snapshot readStartedAt of the read that listed it (a fixed string, never null, so the type does not change), plus the added optional field sample: true; in real mode no such row; DELETE /sources/demo:plugins answers 404 like any unregistered id"
    violation: none
    source: FR13.4

  # BR114 sample data (Q1 A, Q2 A)
  - id: BR114.1
    statement: Sample states are planted with harness files plus one new workspace
    category: policy
    applies_to: demo/
    trigger: authoring sample data
    logic: "files to add: orders/.claude/tools/data/{plugin-compose-prd-doc.json (0.1.0), plugin-compose-design-handoff.json (0.1.0), harness.json (an object WITHOUT the plugins key, so no-key not absent-file), stage-graph.json (one enabled prd-doc-generate node)}; insights/.claude/ is a NEW harness folder with only tools/data/{plugin-compose-prd-doc.json (0.2.0), harness.json {plugins: [aidlc]}, stage-graph.json (prd-doc-generate with enabled false)} and no settings.json; new workspace studio/ with atlas-workspace.json, aidlc/spaces/default/intents/intents.json, one intent folder with aidlc-state.md and audit/, and .claude/tools/data/{plugin-compose-prd-doc.json (0.2.0), harness.json {plugins: [aidlc, prd-doc]}, stage-graph.json (enabled prd-doc-generate and prd-doc-review)}; billing and sandbox unchanged"
    violation: none
    source: FR13.1, FR13.3
  - id: BR114.2
    statement: The sample plugin folder holds three plugins
    category: policy
    applies_to: demo/plugins/
    trigger: authoring sample data
    logic: "prd-doc 0.2.0 (stages: operation/prd-doc-generate, operation/prd-doc-review), design-handoff 0.1.0 (overlays with targets rough-mockups, refined-mockups, code-generation), review-kit 0.3.1 (agents, sensors, knowledge; composed nowhere = not composed), plus one broken-plugin folder with an invalid manifest (read issue)"
    violation: none
    source: FR13.2
  - id: BR114.3
    statement: The studio intent covers the four gantt cases
    category: policy
    applies_to: demo/workspaces/studio
    trigger: authoring sample data
    logic: "its state checklist lists prd-doc-generate, prd-doc-review and an old plugin slug; the audit has a start and complete for prd-doc-generate, NOTHING for prd-doc-review (planned only, checklist only), and a start and complete for the old slug that no graph node has (a removed plugin); audit lines come from scripts/make-demo-audit.mjs with the fixed seed, added as the LAST entry of DEMO_INTENTS (after insights/261006-dashboard-filters) so earlier generated bytes do not change"
    violation: "npm run demo:audit:check fails when the committed audit differs"
    source: FR13.1, FR6.3
  - id: BR114.4
    statement: Sample data is made up
    category: constraint
    applies_to: demo/
    trigger: npm test (repository scan test)
    logic: "names, versions and authors are invented; only example.com e-mails and github.com/demo-* URLs; no real company names or people"
    violation: "the scan test fails"
    source: FR13.1, NFR4
  - id: BR114.5
    statement: Changed earlier expectations are fixed in this unit's commit
    category: policy
    applies_to: earlier tests
    trigger: adding the studio workspace and harness files
    logic: "IF an earlier test asserted a sample value that the new data changes THEN update only the expected value in this commit and note why in the code summary; never drop an assertion. Expected impact: project, intent and workspace counts (+1 each, studio); audit-derived numbers of the whole sample (elapsed, wait, decisions, cost, weekly and activity values, value metrics) because the studio intent adds audit lines; U6 internal-tool status of insights (its new .claude harness: from no-harness-folder to judged, settings.json absent = not applied) and its version row; demo guide counts if a scene shows totals"
    violation: "npm run verify fails"
    source: FR13.5
```

## 규칙 요약

| ID | 무엇 | 출처 |
|---|---|---|
| BR107.1~BR107.5 | 플러그인 폴더 출처 등록·경로 검사·id·모드별 읽기·워크스페이스 아님 | FR4.1, FR13.4 |
| BR108.1~BR108.4 | 1단계 하위 폴더만, 링크 거부, 폴더 실패는 그 출처만, 이름순 | FR4.2, FR4.6 |
| BR109.1~BR109.6 | 깨진 매니페스트는 그것만 빠짐, 스키마 필드만, 의존 배열, 기여 키, 더하는 단계, 오버레이 대상 | FR4.3, FR4.4, FR4.6 |
| BR110.1~BR110.6 | Claude Code 하니스만, 합성 도장, `plugins` 선택 네 상태(`harness.json`은 한 번 읽기), 플러그인 노드, 바뀐 파일만 다시 읽기, 크기 한도 JSON 읽기 | FR5.1 |
| BR111.1~BR111.2 | 읽기 문제는 지금 흐름, 계약 이유 코드 대응 | FR4.6, NFR6 |
| BR112.1 | 스냅샷에 더하기만 | NFR7 |
| BR113.1~BR113.2 | 샘플 플러그인 폴더 자동 출처, 출처 목록 줄 | FR13.4 |
| BR114.1~BR114.5 | 샘플 상태 배치, 샘플 플러그인 폴더, studio 인텐트, 지어낸 값, 기대값 고치기 | FR13 |

## Assumptions & Open Questions

- [assumption] 파일 크기 상한(매니페스트, frontmatter, 합성 도장, `harness.json`, `stage-graph.json`)과 폴더당 플러그인 수 상한은 NFR Requirements에서 정한다. 이 문서는 "한도를 넘으면 too-large 하나"만 정한다.
- [assumption] studio 샘플의 조직은 지금 샘플 조직 규칙(표식 파일)을 그대로 따른다. 새 조직은 만들지 않는다.
