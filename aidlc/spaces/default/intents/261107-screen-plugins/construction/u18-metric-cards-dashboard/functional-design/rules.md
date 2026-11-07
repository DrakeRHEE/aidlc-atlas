# 업무 규칙 — U18 숫자 카드·대시보드 재배치

> 입력: 이 단계의 `functional-design-questions.md`(Q1 A), `inception/user-stories/stories.md`(AC2.1.1~AC3.1.3), `inception/refined-mockups/mockups.md`(0절·2절), `inception/requirements-analysis/requirements.md`(FR2·FR3, NFR7·NFR8·NFR10), `inception/units-generation/unit-of-work-dependency.md`(같은 파일을 고치는 곳), 지금 코드 `src/web/u3-hierarchy-people/{Dashboard.tsx, slots.tsx}`, `src/web/app-shell/visual/{MetricCard.tsx, HeroMetricCard.tsx}`.
>
> 규칙 번호는 U15(BR114)에 이어 **BR115부터** 붙인다. 화면만 바꾸는 단위라 엔터티는 없다(`functional-spec.md`가 자체로 완결).

```yaml
rules:
  # BR115 dashboard layout (FR2.1, FR2.2, Q2 A of refined mockups)
  - id: BR115.1
    statement: The dashboard order is title, onboarding card (same condition), hero cards, summary line, recent decisions and organization table, then the folded detailed numbers at the bottom
    category: constraint
    applies_to: DashboardPage
    trigger: rendering the dashboard
    logic: "render in this order: h1 title; Onboarding when its existing condition holds; NumberSlot dashboard.hero (the four key metric cards); the summary line (BR117); dashboard.recentDecisions and the organization table side by side on wide screens (stacked below 900 px); the folded detailed-numbers section (BR116). The empty-records case keeps today's behaviour (onboarding only)"
    violation: screen test fails
    source: FR2.1
  - id: BR115.2
    statement: Cost and decision counts appear exactly once on the first screen
    category: constraint
    applies_to: DashboardPage
    trigger: rendering the dashboard
    logic: "the hero cards are the single first-screen occurrence of cost and decision numbers; the earlier six count cards and the cost/elapsed/decisions slot cards are NOT rendered outside the folded section (the Cards block and useFilledSlots grid leave the first screen)"
    violation: "AC2.1.2 test fails"
    source: FR2.2
  - id: BR115.3
    statement: The acceptance bar of the first screen holds
    category: constraint
    applies_to: DashboardPage
    trigger: demo mode, 1600x1000 and 900x900
    logic: "at 1600x1000 the four hero cards and the summary line are visible without scrolling; at 900x900 the hero cards wrap card by card (2x2) and never overflow horizontally"
    violation: e2e test fails
    source: FR2.3, FR2.5
  - id: BR115.4
    statement: Demo scene 1 highlights a first-screen element
    category: constraint
    applies_to: demo scene 1 (src/web/u7-demo/scenes.ts)
    trigger: starting the demo tour
    logic: "scene 1's highlight selector changes from [data-testid=dashboard-card-orgs] (now inside the folded section, present in the DOM but inert and invisible) to [data-testid=dashboard-summary-line] (the first-screen line that carries the same org counts); the scene message stays about the organization counts; the U7 files this touches (scenes.ts selector, tests/e2e/u7-demo/demo.spec.ts, tests/u7-demo/web/highlight.test.tsx) are value-only expectation changes owned by U18's commit, and an e2e assertion checks the highlighted element is visible"
    violation: "demo e2e fails"
    source: NFR7 (eight demo scenes keep working)
  - id: BR115.5
    statement: The acceptance bar is measured without the onboarding card
    category: constraint
    applies_to: BR115.3 measurement
    trigger: the 1600x1000 e2e check
    logic: "demo mode has 10 intents so the onboarding card is absent; the bar (hero + summary line without scrolling) is measured in that state; when the onboarding card shows (few intents) it sits above the hero and scrolling to the summary line is acceptable; the summary line's 미분류 item is an intended extension of AC2.2.1 (mockups 2절)"
    violation: none (measurement rule)
    source: FR2.3, FR2.5

  # BR116 folded detailed numbers (FR2.4, Q1 A)
  - id: BR116.1
    statement: The folded section holds every removed number with its link
    category: constraint
    applies_to: DetailedNumbers (new block in Dashboard.tsx)
    trigger: expanding "자세한 숫자"
    logic: "an ExpandableSection (verify with the bundle check that adding it stays within the entry limit) headed '자세한 숫자 (9)' holds, with the same values as before: the six earlier cards (dashboard-card-{orgs,projects,spaces,intents,in-flight,unassigned}, test ids and hrefs unchanged) and the three filled slot cards (dashboard.card.cost with its * footnote, dashboard.card.elapsed, dashboard.card.decisions); a slot nobody fills renders nothing and the heading count shows the rendered number"
    violation: "AC2.3.1 test fails"
    source: FR2.4
  - id: BR116.2
    statement: The folded state is not remembered
    category: policy
    applies_to: DetailedNumbers
    trigger: opening the dashboard
    logic: "the section always starts collapsed; the open state lives in component state only (no URL, no storage)"
    violation: none
    source: FR2.4 (Q1 A)
  - id: BR116.3
    statement: Each number links to its detail screen
    category: constraint
    applies_to: DetailedNumbers
    trigger: following a link
    logic: "the six cards keep today's hrefs; the cost card links to /cost, the decisions card to /decisions; navigation uses the app router (followHandler)"
    violation: "AC2.3.2 test fails"
    source: FR2.4

  # BR117 summary line (FR2.3)
  - id: BR117.1
    statement: The counts collapse to one text line
    category: constraint
    applies_to: SummaryLine (new block in Dashboard.tsx)
    trigger: rendering the dashboard
    logic: "one line '조직 n · 프로젝트 n · 팀 n · 인텐트 n · 진행 중 n · 미분류 n' from DashboardCounts (same values as the cards), with tabular-nums digits and a trailing '조직 탐색 →' link to /explore; ko and en messages; the line is plain text, not a card"
    violation: "AC2.2.1 test fails"
    source: FR2.3

  # BR118 one card spec (FR3)
  - id: BR118.1
    statement: MetricCard is the one card frame
    category: constraint
    applies_to: VisualKit MetricCard
    trigger: rendering any number card
    logic: "three rows: label (12 px, bold, secondary colour; link when href) / value (28 px, bold, tabular-nums; optional unit at 0.6 em; white-space nowrap) / secondary (12 px, secondary colour). Existing props keep working; one optional prop `unit` is added (C37). The value row never wraps mid-word: the font steps down 28 to 24 to 20 px with CSS only (container queries on the card width; no measuring hook, no resize observer - NFR10 entry-bundle headroom), and the secondary row wraps at word boundaries below the value. Card height stays within 96 to 144 px without clipping content"
    violation: "AC3.1.1 / AC3.1.2 tests fail"
    source: FR3.1, FR3.2
  - id: BR118.2
    statement: HeroMetricCard uses the same frame
    category: constraint
    applies_to: VisualKit HeroMetricCard
    trigger: rendering a hero card
    logic: "label, value and secondary rows render through the same MetricCard frame (same sizes and spacing), with the sparkline and meaning row added below; its seven states keep today's behaviour. The 사람 차례 hero card's secondary reads '대기 68.6 h · 경과 271.0 h' style values (word-level wrapping only)"
    violation: "AC3.1.3 measurement test fails"
    source: FR3.1, FR3.3
  - id: BR118.3
    statement: Screens that drew number cards by hand use MetricCard
    category: constraint
    applies_to: IntentCostSlot, GovernanceSlots, TraceSummaryLine, TrendLine, NumberSlots
    trigger: rendering those cards
    logic: "every number card renders through MetricCard, per the frontend-components.md inventory: IntentCostSlot.tsx (the one remaining awsui-value-large hand draw) is converted; GovernanceSlots.tsx, TraceSummaryLine.tsx and TrendLine.tsx replace their direct awsui-key-label card shapes with MetricCard; NumberSlots.tsx and CostSlots.tsx already render through MetricCard (U14) and only get the unit prop where a unit exists; CostPage.tsx's awsui-key-label is a section heading, not a number card, and is out of scope. The numbers, their meanings and the non-card text (project plugin cell wording, trace state wording) stay exactly as they are (U16 and U20 own those words)"
    violation: "AC3.1.1 / AC3.1.3 tests fail"
    source: FR3.3
  - id: BR118.4
    statement: Values and meanings do not change
    category: constraint
    applies_to: all U18 changes
    trigger: any render
    logic: "no server change, no API change; every number shows the same value and label meaning as before; moved numbers keep their test ids; existing test assertions move per the functional-spec.md section 4 table (readiness anchors to dashboard-summary-line, folded reads expand first, layout assertions updated), with assertion counts kept; first-screen uniqueness (AC2.1.2) is asserted on VISIBLE elements because folded content stays in the DOM"
    violation: existing tests fail
    source: NFR7
```

## 규칙 요약

| ID | 무엇 | 출처 |
|---|---|---|
| BR115.1~BR115.3 | 대시보드 순서, 첫 화면 중복 없음, 합격선(1600·900) | FR2.1~FR2.3, FR2.5 |
| BR116.1~BR116.3 | 접힌 "자세한 숫자 (9)": 지난 카드 6 + 자리 칸 3, 늘 접힘, 링크 | FR2.4, Q1 A |
| BR117.1 | 수 요약 한 줄 + 조직 탐색 링크 | FR2.3 |
| BR118.1~BR118.4 | 카드 한 규격(unit, 줄바꿈 없음, 28→24→20px, 96~144px), HeroMetricCard 같은 틀, 직접 그리던 곳 교체, 값·뜻 불변 | FR3, NFR7 |

## Assumptions & Open Questions

- [assumption] `dashboard.card.elapsed`(U4)와 `dashboard.card.decisions`(U4), `dashboard.card.cost`(U5)의 자리 채우기 부품은 그대로 두고, 그 자리들을 접힌 영역 안에서 그린다. 자리 소유 단위는 바뀌지 않는다(`SLOT_OWNERS` 그대로).
- [assumption] 글자 크기 맞춤(28→24→20px)은 CSS 컨테이너 쿼리나 측정 훅 중 구현이 작은 쪽을 쓴다. 코드 생성에서 정하고, 어느 쪽이든 AC3.1.3의 측정 시험이 같은 값을 확인한다.
