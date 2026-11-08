# 업무 규칙 — U20 추적 사슬 트리

> 입력: 이 단계의 `functional-design-questions.md`(질문 없음), `entities.md`(TraceState), `inception/requirements-analysis/requirements.md`(FR7), `inception/user-stories/stories.md`(AC7.1.1~AC7.3.4), `inception/refined-mockups/mockups.md`(8절), `inception/contract-design/contract-summary.md`(C38), `inception/domain-design/components.md`(TraceIndex·TraceScreens), 지금 코드(`u9-traceability` 서버·웹).
>
> 규칙 번호는 U19(BR122)에 이어 **BR123부터** 붙인다.

```yaml
rules:
  - id: BR123.1
    statement: traceState is decided by one pure function over inputs the index already holds
    category: derivation
    applies_to: TraceIndex (src/server/u9-traceability/trace-state.ts, new file outside chain/)
    trigger: building a trace list row or a trace view
    logic: "evaluation order: none when no trace file exists at all (today's hasTrace false); else not-yet when the intent is not complete AND no unit has a code-generation traceability file; else traced. hasCodeGenTraceability is PATH-based (review M1): derived from IntentTraceRecords.files[].relativePath matching construction/<unit>/code-generation/traceability.json with unit set - the stage string inside a file never decides it. The boolean is computed in index.ts at read time, BEFORE the chain results drop the file list, and stored on the index's OWN cache records (list summary entry, cached chain entry, signature-reuse entry - chain/** types stay untouched), so the list read, the detail read, a cache hit and a reuse hit all carry the same value and C15/C17 answers agree. Judged over the files actually read: a code-generation file lost to the 200-file cap or a read error counts as absent (the chain sees the same set today) - a known, documented boundary"
    violation: trace-state unit tests fail
    source: FR7.3, C38
  - id: BR123.2
    statement: traceState rides as an optional field on the existing answers
    category: constraint
    applies_to: GET /intents/:intentKey/trace (C15), GET /trace/intents (C17)
    trigger: serialising the answers
    logic: "TraceView.traceState and TraceListRow.traceState are optional in the contract but the server ALWAYS fills them (review M2 decision a); TRACE_REQUIRED_FIELDS and TRACE_LIST_REQUIRED_FIELDS constants stay unchanged; the two exact-key assertions in tests/u9-traceability/server/routes.test.ts (lines ~67 and ~126) are migrated value-only: they keep asserting every required field in order and additionally allow the optional traceState key (content kept, reason in the code summary); broken counts and gauges stay in the answers as today - hiding them for not-yet is the screen's job"
    violation: contract shape tests fail
    source: C38, NFR7
  - id: BR123.3
    statement: Chain computation stays untouched
    category: constraint
    applies_to: src/server/u9-traceability/chain/**
    trigger: any U20 change
    logic: "no file under chain/ changes; its PATH_TARGETS owner list stays [u9-traceability]; gauges, broken counts and node building keep today's values"
    violation: existing chain tests fail or coverage owners change
    source: FR7.3 (판정 위치), unit-of-work U20 boundary
  - id: BR124.1
    statement: Choosing a list row expands that intent's chain tree below it
    category: constraint
    applies_to: TraceScreens (TraceListPage)
    trigger: selecting a row on /trace
    logic: "the existing intent table stays; each row gains a toggle control (first cell, aria-expanded) and the ROW CLICK now toggles the expansion instead of navigating (review M3): navigation to the trace tab stays on the intent link (u9-list-link) and on a full-detail link inside the expanded area, so the AC1.4.2 row-click-navigation assertion migrates to the link (same destination, assertion count kept); Enter/Space on the toggle work; one row expands at a time (re-selecting collapses, another row swaps); the expanded detail renders in a labelled region directly below the table, tied to the row by the selected state and aria-controls (Cloudscape Table has no full-width row detail - the region sits under the table and axe checks it); the tree inside is the existing TraceTree over C15 roots + C16 lazy nodes for that intentKey (one C15 request per expansion; same values as the intent-detail tree)"
    violation: "AC7.1.1 test fails"
    source: FR7.1
  - id: BR124.2
    statement: The tree keeps full keyboard operation
    category: constraint
    applies_to: TraceScreens (TraceTree reuse)
    trigger: keyboard use on the expanded tree
    logic: "the existing TraceTree keyboard behaviour (tree-style expand/collapse/move) carries over unchanged on /trace"
    violation: "AC7.1.2 test fails"
    source: FR7.1
  - id: BR124.3
    statement: FR ratios show as gauges on /trace
    category: constraint
    applies_to: TraceScreens
    trigger: a selected row with trace data
    logic: "the expanded area shows the three semicircle gauges (top FR, sub FR, NFR) through the same VisualKit TraceGauge part the intent tab uses, with the same numbers the answer already carries"
    violation: "AC7.2.1 test fails"
    source: FR7.2
  - id: BR124.4
    statement: not-yet shows the waiting message and hides broken counts
    category: constraint
    applies_to: TraceScreens
    trigger: a row or view whose traceState is not-yet
    logic: "per-surface visibility while not-yet (review M4, one table - functional-spec section 2): list ratio columns (topFr/subFr/nfrMet) show '아직 추적 전' text instead of ratios and the broken column shows nothing; the expanded area shows '아직 추적 전 — 코드 생성이 시작되면 사슬이 채워집니다' instead of the three gauges and no broken count; the tree (expanded area and TraceTab) renders the existing chain nodes UNCHANGED - node-level statuses are not counts and stay; TraceTab shows the message instead of the gauges and drops the broken badge from the badge row; TraceSummaryLine's value row shows the waiting message (a summaryText variant without the broken term), its link stays; completed intents keep '끊김 n' (traced); no trace file keeps today's '추적 정보 없음' (none); an in-flight intent with any code-generation traceability file keeps today's judgement. Server values and computations never change - display only"
    violation: "AC7.3.1~AC7.3.4 tests fail"
    source: FR7.3
  - id: BR124.5
    statement: The other trace-wording places follow the same state
    category: constraint
    applies_to: TraceSummaryLine (intent summary slot), TraceTab (intent detail)
    trigger: rendering with traceState not-yet
    logic: "both follow BR124.4's per-surface table while not-yet (waiting wording, broken COUNT hidden); server values and gauge computation never change, and every other state keeps today's rendering - BR124.5 constrains display only, so it does not conflict with BR124.4's hiding (U18 left the trace wording to U20; U18's MetricCard conversion is untouched - only the value-row content changes; messages ko and en)"
    violation: screen tests fail
    source: FR7.3, U18 boundary note
```

## 규칙 요약

| ID | 무엇 | 출처 |
|---|---|---|
| BR123.1~BR123.3 | 순수 함수 판정(none/not-yet/traced), 선택 필드 확장, chain/** 불변 | FR7.3, C38, NFR7 |
| BR124.1~BR124.3 | 목록 줄 → 사슬 트리 펼침(키보드 포함), FR 반원 게이지 | FR7.1~FR7.2 |
| BR124.4~BR124.5 | 아직 추적 전 문구·끊김 숨김(목록·펼침·요약 줄·상세 탭), 기준 케이스 유지 | FR7.3 |

## Assumptions & Open Questions

- [assumption] 목록 줄 선택과 트리 펼침의 상태는 화면 상태뿐(주소·저장 없음) — 지난 U9 목록의 주소 규칙을 바꾸지 않는다.
