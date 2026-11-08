# 엔터티 — U17 간트 플러그인 단계·페이즈 묶음

> 입력: C35·C30(`inception/contract-design/contract-summary.md`), FR6·FR8, `functional-design-questions.md`(Q1 A·Q2 A), U15가 전달한 `src/shared/contracts/records.ts`(`PluginStageNode`: nodeKey·slug·plugin·name·phase·enabled), 지금 코드 `src/shared/contracts/decisions.ts`(`StageRun`·`StagesMetaExtra`), `src/web/u4-decisions-time/timeline/gantt-rows.ts`(`GanttRow`·`GanttRowKind`·`GanttModel`).
>
> 저장 엔터티는 없다(전부 스냅샷·기록 파생 값). 모양의 원본은 C35이고, 여기서는 귀속 값 객체와 화면 묶음 행만 정의한다.

```yaml
entities:
  - name: PluginAttribution
    kind: value-object (C35, src/shared/contracts/decisions.ts - U17 owns the shape)
    source: the intent workspace's .claude stage-graph.json nodes that carry a `plugin` field
             (HarnessRecord.pluginStageNodes, already read by U15 - no new file reads)
    fields:
      slug: 'the node slug; the ONLY join key (FR6.1 - never the number, never a guessed prefix)'
      plugin: 'node plugin field'
      phase: 'node phase (FR6.4); groups the gantt row'
      enabledNow: 'node enabled; false adds "(지금 꺼짐)" to the badge'
    notes: optional on StageRun and in meta.pluginStages; absent = ordinary stage
  - name: StageRun (existing - optional field added)
    kind: contract extension
    added: 'pluginAttribution?: PluginAttribution'
    impact: 'DECISIONS_REQUIRED_FIELDS unchanged (optional field); StageRun.phase keeps today''s
             source (state-file groups) - the node phase travels only in the attribution (C35)'
  - name: StagesMetaExtra (existing - optional field added)
    kind: contract extension
    added: 'pluginStages?: readonly PluginAttribution[]'
    notes: 'every attributable slug of this intent, so the screen can mark checklist-only
            (planned) rows that have no run yet (AC6.2.2)'
  - name: GanttPhaseGroup
    kind: view value on GanttModel (NEW field `groups`, NOT a new row kind - review R-4)
    fields:
      key: 'one of the five phase names, or "other" for the catch-all (Q1 A, Q2 A)'
      label: 'phase label of the five known phases, else the existing neutral label "기타"'
      meaning: 'phase.<phase> for the five, else neutral'
      rowIds: 'the ids of this group''s rows, in the order they appear in GanttModel.rows'
      stageCount: 'how many `stage` and `head` rows the group holds (unit rows excluded)'
      elapsedHours: 'sum of the elapsedHours of the group''s `stage` and `head` row bars ONLY
                     (a head bar already covers its unit bars, so unit rows are skipped to avoid
                     double counting - review R-2); same per-bar definition as today''s headBar'
    notes: 'GanttModel.rows keeps its existing shape and row kinds; the groups array only says
            which rows belong where and in what order, so no GanttRow field is invented and
            axisOf is untouched (a group carries no bar of its own). A group with no rows is not
            emitted. Group order = the five phases in their fixed order, then "other" last'
  - name: PlannedPluginRow
    kind: view row (existing kinds reused - the answer to review R-1)
    rule: 'today buildGanttRows DROPS a stage with no run ("stages without a drawable run have no
            bar and are left out"). U17 adds back ONLY a checklist-only stage that HAS a plugin
            attribution (the FR6.3 case 2 / mockup section 7 row), as kind `stage` with
            `bars: []`, `status: planned` (rows.ts already yields that status) and its
            attribution. Ordinary planned stages stay out of the gantt exactly as today - the
            table view still lists them, and FR8.2 keeps that view unchanged'
    consequences:
      - 'bars: [] means the row contributes nothing to `placed`, so the keyboard bar order skips
         it with no change to barMover, and axisOf sees no bar (the axis is unchanged)'
      - 'the row counts in GanttPhaseGroup.stageCount (it is a stage row) but adds 0 to
         elapsedHours'
      - 'buildGanttRows needs the attribution list as a THIRD input (the checklist carries no
         attribution), taken from the C35 meta.pluginStages'
  - name: TimelineIntent (internal, server plumbing - review R-6)
    kind: internal type extension
    added: 'pluginNodes?: readonly PluginStageNode[] (optional so existing test fixtures stay valid; intentsOf() always fills it - empty when the workspace has no .claude harness record)'
    notes: 'filled in intentsOf() from the workspace it already holds (WorkspaceRecord.harnesses,
            src/server/record-reader/types.ts); empty when the intent workspace has no .claude
            harness record. Attribution is computed inside buildTimeline, so it lands in the
            existing IndexSlot.timelines cache - no new cache slot and no new request'
```

## 요약

- 귀속은 값 객체 하나(슬러그·플러그인·페이즈·지금 켜짐)이고, 응답은 C35의 선택 필드로만 나간다.
- 묶음은 화면 모델에만 있고 **행이 아니라 `GanttModel.groups` 목록**이다(서버 응답에 묶음은 없다). 페이즈 순서는 다섯 + 끝의 "기타" 하나다 — `GanttRow`에 새 필드를 지어내지 않고 `axisOf`도 그대로다(검토 R-2·R-4).
- 계획된 **플러그인** 단계만 막대 없는 행으로 간트에 돌아온다(검토 R-1). 그 밖의 계획된 단계는 지금처럼 간트에 없고 표로 보기에만 있다.
- Q1 A·Q2 A: 페이즈가 `null`인 행과 다섯 페이즈 밖의 노드 `phase`는 모두 맨 끝 "기타" 묶음으로 간다.

## Assumptions & Open Questions

- [assumption] `pluginStages`의 순서는 노드 순서(그래프 파일 순서)를 그대로 쓴다 — 화면은 슬러그로 찾아 쓰므로 순서에 기대지 않는다.
