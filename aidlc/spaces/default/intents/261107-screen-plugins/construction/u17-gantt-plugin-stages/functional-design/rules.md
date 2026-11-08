# 업무 규칙 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: 이 단계의 `functional-design-questions.md`(Q1 A·Q2 A), `entities.md`, FR6·FR8, AC6.1.1~AC6.2.5·AC8.1.1~AC8.1.2·AC13.1.3, 시안 7절, C35·C30, `inception/domain-design/components.md`(StageTimeline·IntentDetailScreens·VisualKit), U15 산출(`HarnessRecord.pluginStageNodes`), 지금 코드(`src/server/u4-decisions-time/`, `src/web/u4-decisions-time/timeline/`, `src/server/record-reader/harness-plugins.ts`의 `CLAUDE_HARNESS_DIR`).
>
> 규칙 번호는 U16(BR128)에 이어 **BR129부터**.

```yaml
rules:
  - id: BR129.1
    statement: Attribution joins a gantt row to a plugin stage node by slug only
    category: derivation
    applies_to: StageTimeline (src/server/u4-decisions-time/)
    trigger: building an intent timeline
    logic: "the node set is the pluginStageNodes of the `.claude` HarnessRecord of THAT INTENT'S OWN workspace (record-reader's CLAUDE_HARNESS_DIR; the intent is reached through snapshot.workspaces[].spaces[].intents[] in intentsOf(), so the workspace is already in hand and no other clone or harness is consulted); no .claude harness, no pluginStageNodes field, or an empty list -> NO attribution anywhere in this intent. A run or checklist row is a plugin stage when its slug EQUALS a node slug (exact string; never the display number, never a '<plugin>-' prefix guess - FR6.1, AC6.1.2). The attribution carries the node's plugin, phase and enabled as PluginAttribution (C35); the slug is the only join key"
    violation: "AC6.1.1~AC6.1.2 tests fail"
    source: FR6.1, FR6.2, C35
  - id: BR129.2
    statement: The four display cases follow FR6.3 and nothing is inferred
    category: derivation
    applies_to: StageTimeline answer + gantt rows
    trigger: serialising runs and the checklist
    logic: "(1) a RUN whose slug matches a node -> StageRun.pluginAttribution set (the bar is drawn as today, AC6.2.1); (2) a CHECKLIST-ONLY slug that matches a node -> no run exists, so the attribution travels in meta.pluginStages and the gantt draws a bar-less planned row for it (BR130.6, review R-1) (AC6.2.2); (3) node enabled false -> same attribution with enabledNow false; the bar is unchanged and only the badge adds '(지금 꺼짐)' (AC6.2.3); (4) a slug in NO node -> no attribution at all, drawn as an ordinary stage (AC6.2.4). meta.pluginStages carries the nodes a planned row is found by, order = graph file order - CORRECTED by NFR1.177 (NFR Requirements review R-2) to only the nodes whose slug matches a checklist or run slug of this intent, because the stage graph has no node-count bound (only 2 MiB); that narrower range is authoritative and still covers every row the gantt draws"
    violation: "AC6.2.1~AC6.2.4 tests fail"
    source: FR6.3, C35
  - id: BR129.3
    statement: A graph that could not be read removes attribution without failing the screen
    category: constraint
    applies_to: StageTimeline, IntentDetailScreens
    trigger: the intent workspace's stage-graph.json is missing or broken
    logic: "pluginStageNodes absent (U15 gives no nodes when the file is unreadable) -> every row is drawn as an ordinary stage with no badge, the stages answer still succeeds, and the read issue is already counted ONCE by U15 in the C30 pluginRecordIssues of that harness - U17 neither re-reads the file nor adds a second issue (AC6.2.5)"
    violation: "AC6.2.5 tests fail"
    source: FR6.3, AC6.2.5, C30
  - id: BR129.4
    statement: Existing phase sources are untouched; the node phase only groups the row
    category: constraint
    applies_to: StageRun.phase, StageChecklistItem.phase, gantt grouping
    trigger: serialising and grouping
    logic: "StageRun.phase and the checklist phase keep today's source (the state file's Stage Progress groups) and are NOT rewritten (C35). The gantt groups a row by: the node phase when the row has an attribution (FR6.4 - an operation-phase plugin stage lands in 오퍼레이션 even when the state file listed it elsewhere), otherwise the row's own phase. DECISIONS_REQUIRED_FIELDS is unchanged because both new fields are optional (NFR7)"
    violation: "AC6.1.3 tests fail or the required-field test changes"
    source: FR6.4, C35
  - id: BR130.1
    statement: The gantt groups rows into phase groups, five in order then one 기타 group
    category: derivation
    applies_to: buildGanttRows (src/web/u4-decisions-time/timeline/gantt-rows.ts)
    trigger: building the gantt model
    logic: "grouping is a NEW `groups` array on GanttModel, NOT a new GanttRow kind (review R-4): each group carries key, label, meaning, rowIds (ids of its rows in GanttModel.rows order), stageCount and elapsedHours, so no GanttRow field is invented, a group holds no bar of its own and `axisOf` is untouched. Group key: the five known phases (initialization, ideation, inception, construction, operation) in THAT fixed order, then ONE catch-all group with key 'other' LAST (Q1 A). The grouping phase is compared CASE-INSENSITIVELY after trimming, the same way today's phaseMeaning lower-cases before matching, so a node phase written 'Operation' lands in 오퍼레이션 rather than 기타 (review R-4). The catch-all holds every row whose grouping phase is null AND every row whose grouping phase is not one of the five - including a plugin node phase the author invented (Q2 A); its label is the existing neutral label '기타' and its meaning is `neutral`, so no new message key and no new colour. A group with no rows is not emitted. Row order WITHIN a group is today's order (state-file checklist order, then runs), and unit rows stay directly under their stage head"
    violation: "AC8.1.1 and the group-order tests fail"
    source: FR8.1, Q1 A, Q2 A
  - id: BR130.2
    statement: The phase head shows the stage count, and an elapsed sum only when collapsed
    category: derivation
    applies_to: GanttPhaseGroup row
    trigger: rendering a phase head
    logic: "stageCount counts the group's `stage` and `head` rows (NOT its `unit` rows - a construction stage with three units counts once; a bar-less planned plugin row IS a stage row and counts). elapsedHours sums the elapsedHours of the bars of those SAME `stage` and `head` rows ONLY - never the `unit` rows, because a head bar already aggregates its unit bars and adding both would double count (review R-2). The per-bar definition is today's (headBar sums elapsedHours; it is not the wall-clock span). The head text is '<라벨> (<n>)' while expanded and '<라벨> (<n>) · 경과 x h' while collapsed (시안 7절: an expanded head shows no elapsed)"
    violation: "AC8.1.1 and the collapsed-head test fail"
    source: FR8.1, 시안 7절
  - id: BR130.3
    statement: Phase groups start expanded, fold by button or keyboard, and nest over the existing stage toggle
    category: constraint
    applies_to: GanttTimeline (IntentDetailScreens)
    trigger: folding
    logic: "every group starts expanded (Q4 A of the mockups). A head is a button with aria-expanded and aria-controls over its own rows, operated by click, Enter and Space. Collapsing a group hides ALL its rows including the unit rows of its stage heads; expanding restores each stage head's own expansion state unchanged (the two toggles are independent state). [모두 접기] folds every group and its label flips to [모두 펼치기] when every group is collapsed. Bars, wait hatching, the table view, focus tooltips and keyboard order of the rows are unchanged (FR8.2); the demo selector `u4-timeline` stays. Two consequences of folding are fixed here (review R-3): the TIME AXIS is computed from every row and does NOT change when a group is collapsed (axisOf keeps reading the whole model), and the bars of hidden rows LEAVE the keyboard order - today's visible-row filter already feeds `placed`, so collapsing a group extends that same filter rather than adding a second rule"
    violation: "AC8.1.2 tests fail"
    source: FR8.1, FR8.2, 시안 7절
  - id: BR130.4
    statement: One-line rows replace the two-line phase chip, and a plugin row carries icon, border and badge
    category: constraint
    applies_to: GanttTimeline row heads, VisualKit
    trigger: rendering a row
    logic: "the per-row phase chip and phase name are REMOVED (the phase is in the group head now) so a row is one line: the stage name (and '· <unit>' for a unit row). A row with an attribution adds the icon ⬢, a plugin-colour border and the badge text '<플러그인> 플러그인이 추가한 단계', plus '(지금 꺼짐)' inside the badge when enabledNow is false - never colour alone (symbol + text always). The plugin colour is ONE new VisualKit token that collides with no phase or model colour and holds 3:1 in light and dark; the badge is a VisualKit component. A checklist-only plugin row is the bar-less row of BR130.6 and carries the same icon, border and badge"
    violation: "AC6.1.1, AC6.2.2, AC6.2.3, FR8.2 tests fail"
    source: FR6.1, FR6.3, FR8.2, 시안 7절
  - id: BR130.6
    statement: A planned plugin stage is drawn in the gantt as a bar-less row; other planned stages are not
    category: derivation
    applies_to: buildGanttRows, GanttTimeline
    trigger: a checklist slug with a plugin attribution and no run
    logic: "today buildGanttRows DROPS every stage without a run (`if (!entry) continue`; its own header says stages without a drawable run are left out and the table view still lists them). U17 adds back ONLY a checklist-only stage that HAS an attribution - the FR6.3 case-2 row the mockup draws inside the gantt (시안 7절 '⬢ prd-doc-review … 계획됨'). It is kind `stage` with `bars: []`, `status` planned (rows.ts already yields that status for an unchecked line) and its attribution, so: it contributes nothing to `placed` and the keyboard bar order skips it with NO change to barMover; `axisOf` sees no bar so the axis is unchanged; it counts in stageCount and adds 0 to elapsedHours (BR130.2). buildGanttRows takes the attribution list as a THIRD input, since the checklist itself carries none - the screen passes the C35 meta.pluginStages. Ordinary planned stages are NOT added to the gantt (no requirement asks for it and FR8 changes only grouping and row height), so the table view stays the only place that lists them and FR8.2 holds"
    violation: "AC6.2.2 and the sample e2e of prd-doc-review fail"
    source: FR6.3, 시안 7절, review R-1
  - id: BR130.5
    statement: Old gantt tests move with their content kept
    category: constraint
    applies_to: existing u11/u4 gantt tests
    trigger: the row restructure
    logic: "assertions that checked the two-line row (the per-row `u4-gantt-phase` chip and its label) become assertions on the PHASE HEAD's label and the one-line row - same count per file, values and selectors only (team.md). The existing stage head/unit toggle assertions stay. `tests/u11-intent-detail/{web/gantt.test.tsx, server/gantt-rows.test.ts, server/gantt-perf.test.ts}` and the ONE e2e that reads gantt rows (`tests/e2e/u11-intent-detail/detail-tabs.spec.ts`, 39 assertions) record per-file before/after assertion counts, never dropping. `tests/e2e/u4-decisions-time/decisions.spec.ts` (44) and `tests/e2e/u7-demo/demo.spec.ts` (37) only use the `u4-timeline` selector and never read a gantt row or chip, so they are CHECKED UNCHANGED rather than moved (review R-5). `src/web/u4-decisions-time/timeline/gantt-rows.ts` is owned for 95% by [u11-intent-detail] today; U17 adds grouping there and, if its own tests cover the whole file, is ADDED to that owner list (unit-of-work)"
    violation: existing tests fail or weaken
    source: team.md, unit-of-work U17
```

## 규칙 요약

| ID | 무엇 | 출처 |
|---|---|---|
| BR129.1~129.4 | 슬러그 귀속(그 인텐트 워크스페이스의 `.claude` 노드), 네 경우, 그래프 읽기 실패, 기존 페이즈 출처 보존 | FR6, C35, C30 |
| BR130.1~130.3 | 다섯 + 끝 "기타" 묶음(`GanttModel.groups`, 대소문자 무시 — Q1 A·Q2 A), 머리의 단계 수·경과 합(단위 행 제외), 접기·키보드·축 불변 | FR8, 시안 7절 |
| BR130.4·130.6 | 한 줄 행·⬢·배지·플러그인 색 토큰, 계획된 플러그인 단계의 막대 없는 행(그 밖의 계획된 단계는 불변) | FR6·FR8, 시안 7절 |
| BR130.5 | 지난 시험 이동(간트 행을 읽는 e2e는 `detail-tabs.spec.ts` 하나) | team.md |

## Assumptions & Open Questions

- [assumption] 귀속 입력은 전부 스냅샷(U15가 읽어 둔 노드)이다 — U17 서버는 새 파일을 읽지 않는다.
- [assumption] 한 워크스페이스에 `.claude` 하니스 기록은 하나다(record-reader가 하니스 폴더당 한 기록을 만든다). 여럿이면 `harnessDir`가 `.claude`인 것을 쓴다.
- 첫 검토(READY, Major 1·Minor 5) 반영: 계획된 플러그인 단계를 간트의 막대 없는 행으로 확정하고 그 파급(키보드·축·단계 수·입력 시그니처)을 BR130.6에 적음(R-1), 경과 합은 stage·head 행만(R-2), 접어도 축 불변·숨은 행은 키보드에서 빠짐(R-3), 묶음은 새 행 종류가 아니라 `GanttModel.groups`이고 페이즈 비교는 대소문자 무시(R-4), 간트 행을 읽는 e2e는 `detail-tabs.spec.ts` 하나(R-5), `TimelineIntent` 확장을 엔터티에 적음(R-6).
