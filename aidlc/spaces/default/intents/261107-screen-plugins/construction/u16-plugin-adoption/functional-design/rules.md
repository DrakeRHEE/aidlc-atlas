# 업무 규칙 — U16 플러그인 카탈로그·적용 현황

> 입력: 이 단계의 `functional-design-questions.md`(Q1 A·Q2 A), `entities.md`, FR4·FR5·FR9·FR13, AC4~AC5·AC9.1·AC13.1, 시안 4·5절, C32·C33·C34, `inception/domain-design/components.md`(AidlcPluginCatalog·PluginAdoption·GovernanceScreens), U15 산출(스냅샷 `pluginFolders`·하니스 플러그인 필드), 지금 코드(`u6-governance` 서버·웹, `shared/contracts/plugins.ts`).
>
> 규칙 번호는 U20(BR124)에 이어 **BR125부터**.

```yaml
rules:
  - id: BR125.1
    statement: The catalog lists every plugin of every active plugin-folder source, same names from different folders both
    category: derivation
    applies_to: AidlcPluginCatalog (GET /aidlc-plugins, C32)
    trigger: assembling the catalog answer
    logic: "folders = snapshot.pluginFolders (sourceId, label, sample, pluginCount); plugins = one AidlcPluginView per folder entry (name from the manifest, folderName shown when different, pluginDir, version, description, authorName, dependencies, contributionKeys = the 8 fixed keys present, pluginType per FR5.4 key rule, addedStages from manifest stages, overlayTargets from contributions frontmatter targets - all U15 record fields, no new reads); same-name plugins are BOTH listed (different folders or the same folder); the ANSWER layer truncates long texts per C30/C32 (name 200, version 64, description 1000, author 200, stage names 200) setting truncated true, while judgement and comparison use untruncated values; meta.readIssues carries up to 50 plugin read issues (sourceLabel, file, reason) with readIssuesTruncated"
    violation: "AC4.2.1~AC4.2.3 / AC4.1.3 tests fail"
    source: FR4.2~FR4.4, C32
  - id: BR125.2
    statement: Catalog empty and failure states degrade per screen rules
    category: constraint
    applies_to: AidlcPluginCatalog answer + catalog tab
    trigger: no source, an empty folder, an unreadable folder
    logic: "no plugin-folder source -> folders [] plugins [] (screen: '등록된 플러그인 폴더가 없습니다' + 출처 설정 링크); a folder with zero plugins stays in folders with pluginCount 0 (screen names it); an unreadable folder stays with its issues and the other folders and the internal-tools catalog still show"
    violation: "AC4.1.4~AC4.1.6 tests fail"
    source: FR4.6, C32
  - id: BR126.1
    statement: One adoption cell is judged by the FR5.3 first-match table over the three committed records
    category: derivation
    applies_to: PluginAdoption (src/server/u6-governance/adoption/ - outside rules/** per NFR-design review M-2)
    trigger: judging project x plugin-name
    logic: "state, first matching row: (1) no harness folder / ANY compose-stamp or harness.json read failure (pluginSelection.state unreadable, or any unreadable stamp -> the WHOLE harness is unknown) / non-Claude harness (today's harnessLines() order and its harness !== 'claude' check are reused) -> unknown, with the reason mapped as today: no-harness-folder / harness-unsupported (or unknown-harness per harnessLines) / record-unreadable (NEW - reasonFile = the unreadable file's harness-relative path); a stage-graph.json failure does NOT change the state; (2) no stamp of that name but the name exists in the catalog -> not-applied; (3) no stamp and in no catalog entry -> NO CELL; (4) stamp + pluginSelection.state no-key OR absent-file -> enabled; (5) stamp + name in the plugins list -> enabled; (6) stamp + name absent from the list (an EMPTY list disables every composed plugin) -> composed-disabled. Name matching is EXACT (manifest identity; no NFKC/lowercase normalisation - that stays internal-tools behaviour). harness.json is the authority; records-disagree is counted when a graph node enabled flag contradicts the harness.json verdict for that plugin IN EITHER DIRECTION (incl. a false node under a no-key harness), ONCE per project x plugin (not per clone, harness or node)"
    violation: "AC5.1.1~AC5.1.5, AC5.1.7 tests fail"
    source: FR5.3
  - id: BR126.2
    statement: The version axis follows Q1 A
    category: derivation
    applies_to: PluginAdoption
    trigger: a cell whose state is enabled or composed-disabled
    logic: "versionMark: diff when composed version != the catalog's single authored version; same when equal; unknown when the catalog holds NO entry of that name OR TWO OR MORE entries of that name (same folder or different folders - authored version not unique, Q1 A; then authoredVersion and catalogPluginDir are null, C33); null for every other state. Comparison uses untruncated values. source-changed is never judged (Q2 A). The screen shows '버전 다름(저작 x.y.z)' for diff and 'ⓘ 저작 버전 모름' for unknown"
    violation: "AC5.2.1~AC5.2.2 tests fail"
    source: FR5.3 version axis, Q1 A, Q2 A
  - id: BR126.3
    statement: Plugin type follows the FR5.4 order and decides the cell add-on wording
    category: derivation
    applies_to: PluginAdoption
    trigger: judging a cell's type
    logic: "manifest contribution keys first (stages -> stages; only overlays -> overlays; both -> both; other keys only -> other); no manifest -> graph node of that name present -> stages; else unknown. stages/both cells list added stages '<name> (<phase>)'; overlays/other/unknown (and both) add '효과는 기록에서 확인할 수 없음'"
    violation: "AC5.3.1~AC5.3.3 tests fail"
    source: FR5.4
  - id: BR126.4
    statement: Old values map per FR5.7 and installed-* never appears in aidlc cells
    category: constraint
    applies_to: PluginAdoption answers and screens
    trigger: serialising aidlc cells
    logic: "enabled->켜짐, composed-disabled(new, enum append index 5)->합성됨·꺼짐, not-applied->미합성, unknown->확인 불가; not-offered only ever appears in the internal-tools tab; installed-disabled / installed-missing / installed-twice are never produced or shown for kind=aidlc; the queryless internal-tools answer stays byte-identical (C33)"
    violation: "AC5.1.6, AC5.1.8, AC5.4.3 tests fail"
    source: FR5.7, C33
  - id: BR127.1
    statement: /plugin-status?kind=aidlc reuses the page shape; without kind it is byte-identical
    category: constraint
    applies_to: GET /plugin-status (+/cell)
    trigger: answering
    logic: "with kind=aidlc: entries = one column per plugin name (union of catalog names and stamp names, catalogId = 'aidlc-' + first 12 hex of SHA-256(name)), rows = projects 50 per page same order, cells one line per harness with the C33 optional short fields (v,a,m,t,g) and the C33 row rules (summary, clonesDiffer vs the representative clone); /plugin-status/cell gains the C33 optional cell fields incl. evidence; query schemas (additionalProperties false) gain kind; a kind other than aidlc -> 400 INVALID_INPUT, kind/id mismatch -> 404 NOT_FOUND (C33); WITHOUT kind the answer is byte-for-byte today's - resolved against the reason append (review M2): the queryless meta.unknownByReason keeps today's FOUR keys (UNKNOWN_REASONS unchanged) and record-unreadable appears only in kind=aidlc meta; the byte-identity regression compares a captured fixed answer; PLUGIN_STATE_INDEX gains composed-disabled, STATE_CODES adds c, REASON_CODES adds ru - real consumer list in functional-spec section 4"
    violation: "existing /plugin-status shape tests or the byte-identity test fail"
    source: FR5.2, C33
  - id: BR127.2
    statement: The project adoption summary rides the status row and the C34 gate
    category: derivation
    applies_to: PluginStatusRowAdded.adoption, Governance.aidlcAdoption (C34)
    trigger: assembling rows / the module gate
    logic: "adoption = { enabled: [{name, version, versionMark}...], disabledCount, unknown }; FR9 wording on the project detail cell (the EXISTING u6 GovernanceSlots ProjectPlugins slot switches its fetch to kind=aidlc): '적용 n개 · <이름> <버전>, …' with '버전 다름(저작 x.y.z)' per diff plugin; a versionMark-unknown plugin shows name and version only (review m7 decision); then '꺼짐 n개'; unknown projects show '확인 불가' only. CACHE DESIGN (review M4): the aidlc judgement lives as SEPARATE fields on the same snapshot cache slot object - the internal-tools states/reasons/installed arrays stay untouched so org-comparison.ts aggregates are unaffected; the slot key stays snapshotId|catalog-updatedAt|mode (plugin-folder records are covered by snapshotId); the whole-slot discard policy covers the aidlc fields too; ProjectPlugins, the C33 kind=aidlc assembly and Governance.aidlcAdoption(snapshotId) all read that one slot field, retrying internally then throwing the existing 409 READ_IN_PROGRESS"
    violation: "AC9.1.1~AC9.1.3 tests fail"
    source: FR9, C34
  - id: BR128.1
    statement: The plugins screen is four tabs and the status tab carries the demo selector
    category: constraint
    applies_to: GovernanceScreens (/plugins)
    trigger: rendering
    logic: "tab ids (review M3): aidlc (AI-DLC 플러그인, catalog cards - the DEFAULT tab), status (적용 현황 - the new two-axis AI-DLC table KEEPS the selector u6-status-table so scene 7 and existing links hold), internal (사내 도구 = today's catalog FORM plus today's internal-tools adoption table moved here under the NEW selector u6-internal-status-table - mockup 4.2's sentence wins over 4.3's), versions (unchanged); old URL values map: tab=catalog -> internal, tab=status -> status (the new table; the OLD table's tests follow the table to internal), absent/unknown -> aidlc; the 적용 현황 tab carries the two-axis cells + type add-ons + empty state '합성된 플러그인 없음 — 샘플 모드에서 예시를 볼 수 있습니다'; no install/compose/enable buttons or routes anywhere (FR5.6); state badges ●◐○? plus ⚠/ⓘ always with text (never colour alone)"
    violation: "AC4.3.2, AC5.4.1, scene-7 e2e fail"
    source: FR4.5, FR5.6, 시안 4절
  - id: BR128.2
    statement: The settings screen gains the plugin-folder registration form
    category: constraint
    applies_to: SourceSettingsScreen (U2 settings)
    trigger: adding a source
    logic: "the kind menu gains '플러그인 폴더'; the path input reuses today's local-source validation with the interaction-spec error wordings (빈 경로 / 루트 밖 / 없는 폴더); the list kind label and sample row came from U15; Esc/cancel returns focus to the add button"
    violation: "AC4.1.1~AC4.1.2 tests fail"
    source: FR4.1, 시안 5절
  - id: BR128.3
    statement: Sample mode demonstrates every adoption state
    category: constraint
    applies_to: demo mode behaviour (data from U15's committed sample workspaces)
    trigger: demo mode on the status tab
    logic: "the sample plugin folder auto-registers as a plugin-folder source (U15 demo:plugins source); the status tab shows at least once each: enabled via no plugins key, enabled via plugins array, composed-disabled, version-diff, not-applied, overlays type, unknown (AC13.1.1) - no sample-data changes in U16 (U15 built the seven states)"
    violation: "AC13.1.1~AC13.1.2 e2e fail"
    source: FR13, U15 샘플
  - id: BR128.4
    statement: Old plugin-screen tests move with their content kept
    category: constraint
    applies_to: existing u6 tests
    trigger: the tab restructure
    logic: "what the old plugin screen tests asserted moves WITH ITS CONTENT (review M3): catalog-form tests move to the internal tab (tab id only); the old internal-tools status-table assertions (미적용, 설치됨·꺼짐, u6-status-unknown-summary, clones-differ, not-offered='해당 없음') move to the internal tab's table under u6-internal-status-table - same assertions, selector/value-only changes; the scene-7 selector u6-status-table now matches the 적용 현황 tab's AI-DLC table whose e2e asserts the NEW table's sample values; per-file before/after assertion counts recorded, never dropping; ProjectPlugins slot tests follow the FR9 wording"
    violation: existing tests fail or weaken
    source: team.md, unit-of-work U16
```

## 규칙 요약

| ID | 무엇 | 출처 |
|---|---|---|
| BR125.1~125.2 | 카탈로그 조립(같은 이름 둘 다·읽기 문제 50개)·빈 상태 | FR4, C32 |
| BR126.1~126.4 | 6줄 판정표·버전 축(Q1 A)·유형 가르기·옛 값 대응(installed-* 금지) | FR5, C33, Q1·Q2 A |
| BR127.1~127.2 | kind=aidlc 페이지·셀 응답, 쿼리 없음 바이트 동일, FR9 요약·C34 게이트 | FR5.2, FR9, C33·C34 |
| BR128.1~128.4 | 탭 넷·배지·시연 선택자, 설정 양식, 샘플 7상태, 시험 이동 | FR4.5·FR13, 시안 |

## Assumptions & Open Questions

- [assumption] records-disagree는 프로젝트 × 플러그인당 1회 센다(같은 어긋남을 줄마다 다시 세지 않음).
- [assumption] 판정 입력은 전부 스냅샷(U15가 읽어 둔 값)이다 — U16 서버는 새 파일을 읽지 않는다.
