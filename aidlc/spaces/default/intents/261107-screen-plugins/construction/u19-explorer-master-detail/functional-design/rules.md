# 업무 규칙 — U19 탐색 마스터-디테일·분할 패널 공유

> 입력: 이 단계의 `functional-design-questions.md`(질문 없음, F6 확정), `inception/requirements-analysis/requirements.md`(FR1·FR14, NFR3), `inception/domain-design/components.md`(AppShell·ExplorerMasterDetail·DemoGuide·VisualKit), `inception/user-stories/stories.md`(AC1.1.1~AC14.1.3), `inception/refined-mockups/mockups.md`(1절, Q1 A), `inception/contract-design/contract-summary.md`(C36), 지금 코드(ExplorerPage·ExplorerTree·shell-context·guide-state·role.ts·scenes.ts).
>
> 규칙 번호는 U18(BR118)에 이어 **BR119부터** 붙인다. 화면 전용 단위라 엔터티는 없다(`functional-spec.md`가 흐름의 원본, 이 파일이 규칙의 원본).

```yaml
rules:
  - id: BR119.1
    statement: The hierarchy tree lives in a resizable left pane of the explorer body and the sidebar holds only the menu
    category: constraint
    applies_to: ExplorerMasterDetail
    trigger: opening /explore
    logic: "the tree moves out of the ShellLayout navigation slot into a body-left pane (default 280 px, user-resizable); the intent list filtered by the chosen scope stays to its right; /explore's sidebar shows the same menu-only side navigation as every other screen"
    violation: AC1.1.1 test fails
    source: FR1.1
  - id: BR119.2
    statement: Choosing a tree item opens the split panel with that target's summary
    category: constraint
    applies_to: ExplorerMasterDetail
    trigger: tree selection or a keyed URL
    logic: "the panel shows the level's content per functional-spec section 2, which fixes every field's source (tree aggregates, the body list's meta.page.total, the existing /intents status=in-flight query for in-flight counts, the project detail's self-fetching number slot, IntentDetailHeader over the already-fetched IntentDetail); the mockup's intent key-numbers row is intentionally dropped (not in AC1.1.5, not on the previous screens); a full-detail link closes the panel content; wide screens open to the side, narrow to the bottom (Cloudscape default)"
    violation: AC1.1.2 / AC1.1.3 / AC1.1.5 tests fail
    source: FR1.2
  - id: BR119.3
    statement: No selection and unknown keys degrade without errors
    category: constraint
    applies_to: ExplorerMasterDetail
    trigger: /explore without keys, or with a key that matches nothing
    logic: "panel closed; a one-line guide above the list; an unknown key adds the not-found line instead of an error notice"
    violation: AC1.1.6 / AC1.2.3 tests fail
    source: FR1.1, FR1.3
  - id: BR119.4
    statement: The full-detail link opens the existing detail routes
    category: constraint
    applies_to: ExplorerMasterDetail
    trigger: pressing the full-detail link
    logic: "existing /projects/<key>, /spaces/<key>, /intents/<key> routes open unchanged (app router followHandler)"
    violation: AC1.1.4 test fails
    source: FR1.2
  - id: BR119.5
    statement: Selection state stays in the URL and follows history
    category: constraint
    applies_to: ExplorerMasterDetail
    trigger: selection, back and forward
    logic: "the existing ?orgKey=&projectKey=&spaceKey=&intentKey= query carries the selection; a USER selection (tree click, intent list link, panel intent link) always calls open('u1-explorer') directly, so re-choosing the same target reopens a closed panel even though navigate() returns early on an unchanged URL; URL restores (keyed first load, back/forward) do NOT call open - they open the panel alongside the restored selection only when activeOwner is not 'u7-demo', so history moves never steal the panel from a running tour; the panel's close button is not a history entry; returning to a selection-less entry closes the panel"
    violation: AC1.2.1 / AC1.2.2 tests fail
    source: FR1.3
  - id: BR120.1
    statement: The tree keeps full WAI-ARIA keyboard operation in its new pane
    category: constraint
    applies_to: ExplorerTree
    trigger: keyboard use
    logic: "Cloudscape TreeView arrows/Home/End/expand-collapse plus the existing Space complement keep working after the move"
    violation: AC1.3.1 test fails
    source: FR1.5
  - id: BR120.2
    statement: F6 moves the focus between the tree and the panel header
    category: constraint
    applies_to: ExplorerMasterDetail
    trigger: pressing F6 with a selection
    logic: "from the tree, focus moves to the split panel header; from inside the panel, F6 returns focus to the selected tree item (AC1.3.2's key, fixed in this design)"
    violation: AC1.3.2 test fails
    source: FR1.5
  - id: BR121.1
    statement: The last owner that opened the split panel uses it
    category: constraint
    applies_to: AppShell split panel (C36)
    trigger: open(owner?) calls
    logic: "registrations gain optional id/useAvailable/switchLabel; open(owner) records activeOwner (exposed by useSplitPanel; SplitPanelState keeps its C36 shape) and the shell draws that registration's component; an owner that is absent, not a string (click-event protection for handler-passed open) or unknown keeps today's first-registration behaviour (note: collection order makes u1-explorer the first registration; guide callers all pass 'u7-demo'); the guide calls open('u7-demo') on start AND on every scene move (added to move()), so the guide fronts while the tour runs"
    violation: AC1.4.1 / AC1.4.2 tests fail
    source: FR1.4, C36
  - id: BR121.2
    statement: The switch button shows only when both contents are available
    category: constraint
    applies_to: AppShell split panel header
    trigger: rendering the panel header
    logic: "the other registration's useAvailable() must be true; the label is the hidden side's switchLabel ([시연 가이드로] / [선택한 대상 상세로]); pressing it swaps activeOwner; useAvailable definitions: explorer = a VERIFIED selection exists (a key present in the loaded data - a not-found key counts as no selection; false outside /explore where the shared store is empty; the hook never throws), guide = running (tour started and not ended - a guide state SEPARATE from the panel's isOpen; the top-bar pressed state and the guide focus effects read running and activeOwner, no longer isOpen)"
    violation: AC1.4.1 test fails
    source: FR1.4, C36
  - id: BR121.3
    statement: Content changes are announced once, politely
    category: constraint
    applies_to: AppShell split panel
    trigger: activeOwner or selection change
    logic: "one aria-live polite line names the now-visible content"
    violation: axe/keyboard test fails
    source: NFR3
  - id: BR121.5
    statement: Closing affects only the panel, and an unavailable active owner hands the panel over
    category: constraint
    applies_to: AppShell split panel
    trigger: the panel close button; an activeOwner whose useAvailable() turns false
    logic: "the close button closes the PANEL only, for either owner - the guide's running and the explorer's selection survive (the tour ends only via its end button or the last scene); reopening happens through the top-bar guide button (open('u7-demo')) or re-selecting a target (open('u1-explorer')); when the active owner stops being available (leaving /explore with the detail in front; ending the tour with the guide in front), the shell hands activeOwner to another available registration and keeps the panel open, or closes the panel when none is available"
    violation: panel lifecycle tests fail
    source: FR1.4, C36
  - id: BR121.4
    statement: Panel size and position stay one shared value
    category: constraint
    applies_to: AppShell split panel
    trigger: resizing or moving the panel
    logic: "the existing single SplitPanelState serves every owner"
    violation: screen test fails
    source: C36
  - id: BR122.1
    statement: The role select leaves the top bar
    category: constraint
    applies_to: DemoGuide top bar controls
    trigger: rendering the top bar
    logic: "RoleSelect is removed; the remaining top-bar controls keep their order and behaviour"
    violation: AC14.1 tests fail
    source: FR14.1
  - id: BR122.2
    statement: The stored role is never read and '/' always opens the dashboard
    category: constraint
    applies_to: DemoGuide state
    trigger: app start
    logic: "readStoredRole/ROLE_HOMES redirects are removed; a leftover atlas.role value has no effect; demo scenes and acts are unchanged (act is a scene grouping, not the role)"
    violation: AC14.1 tests fail
    source: FR14.2
```

## 규칙 요약

| ID | 무엇 | 출처 |
|---|---|---|
| BR119.1~BR119.5 | 트리 본문 좌측 페인, 패널 상세(수준별 표), 선택 없음·없는 키, 전체 상세 링크, 주소·뒤로 가기 | FR1.1~FR1.3 |
| BR120.1~BR120.2 | 트리 키보드 유지, F6 포커스 이동 | FR1.5 |
| BR121.1~BR121.4 | 마지막에 연 쪽, 전환 버튼 조건, aria-live, 크기·위치 공유 | FR1.4, C36 |
| BR122.1~BR122.2 | 역할 상자·`atlas.role` 읽기 제거, `/`는 대시보드 | FR14 |

## Assumptions & Open Questions

- [assumption] BR121의 앱 틀 확장은 전부 선택 필드·인자다(components.md의 "필드와 인자가 없으면 지금 동작과 같다" 그대로). 등록이 하나뿐인 화면은 지금과 같은 화면이다.
