# 업무 규칙 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: 이 단계의 `functional-design-questions.md`(Q1 A·Q2 A·Q3 A), `entities.md`, FR10·FR11·FR12, AC10.1.1~AC10.1.2·AC11.1.1~AC11.1.2·AC12.1.1, C39·C34·C8, `inception/domain-design/components.md`(ReportsAnalytics·ReportsScreens·AppShell), U16 산출(`Governance.aidlcAdoption`), 지금 코드(`src/server/u8-reports-analytics/{index.ts,routes.ts}`, `src/shared/contracts/reports.ts`, `src/web/u8-reports-analytics/{ReportsPage.tsx,paths.ts,messages.ts}`, `src/web/u2-ingestion/{TopBar.tsx,SettingsMenu}`, `src/web/app-shell/ShellLayout.tsx`, `src/web/u1-walking-skeleton/IntentList.tsx`).
>
> 규칙 번호는 U17(BR130)에 이어 **BR131부터**.

```yaml
rules:
  - id: BR131.1
    statement: Plugin spread counts one row per (organization, plugin) that the organization actually uses
    category: derivation
    applies_to: ReportsAnalytics (new file under src/server/u8-reports-analytics/, outside calc/**)
    trigger: answering GET /analytics/plugin-spread
    logic: "input is Governance.aidlcAdoption(snapshotId) (C34) - the column list `plugins` plus one AidlcAdoptionProject per project with orgKey, unknown and enabled[] - plus the U3 organization display names (DirectoryQuery, the same source org-comparison uses). For each organization: judgeable = projects with unknown false (FR10.1 denominator); unknownCount = projects with unknown true; for each plugin name, adopted = projects of that organization whose enabled[] holds it. EMIT RULE (review R-1): a row is emitted when adopted >= 1, AND ALSO - for an organization with judgeable 0 and unknownCount > 0 - one row per name in the C34 `plugins` column list with adopted 0 and judgeable 0. The second branch is required because a project whose adoption is unknown ALWAYS has an empty enabled[] (u6-governance fills enabled only from cells whose state is enabled, and unknown means no cell is judgeable), so the adopted >= 1 rule alone could never produce the AC10.1.2 row or the mockup section 9 '조직 없음 · prd-doc · — (분모 0) · 2' row. Everything else keeps Q2 A: a plugin that simply no project of a judgeable organization enabled gets NO row. Rows are sorted by orgName then plugin. No new judgement and no new file read: the adoption state is U16's"
    violation: "AC10.1.1 tests fail"
    source: FR10.1, C39, C34, Q2 A
  - id: BR131.2
    statement: A zero denominator shows the dash, never a division
    category: constraint
    applies_to: ReportsScreens plugin-spread tab
    trigger: rendering a row
    logic: "judgeable 0 -> the rate cell shows '— (분모 0)' and the row still shows '확인 불가 n' (AC10.1.2, mockup section 9); judgeable > 0 -> 'adopted/judgeable (p%)' with the percent the mockup shows ('3/4 (75%)'), rounded to a whole number, plus the organization's '확인 불가 n'. The server never divides - it ships the three integers and the SCREEN formats the fraction and the percent (review R-5). An organization key the directory does not name shows the existing '조직 없음' fallback label the other analytics screens use, so orgName is never blank"
    violation: "AC10.1.2 tests fail"
    source: FR10.1, AC10.1.2
  - id: BR131.3
    statement: The new kind rides the existing analytics route and its rules
    category: constraint
    applies_to: GET /analytics/:kind
    trigger: answering
    logic: "ANALYTICS_KINDS gains 'plugin-spread' (value addition only - NFR7); an unknown :kind stays 404; timeZone keeps the /reports/summary rule (400 when it differs from the server zone); 409 READ_IN_PROGRESS reuses the existing retry; the answer is cache-control no-store like its siblings; meta is the same ReportMeta with no page. PERIOD (review R-2): plugin-spread is NOT in PERIOD_ANALYTICS, so it follows the EXISTING code precedent of the other period-less kinds - checkPeriodQuery rejects ANY from or to with 400 INVALID_INPUT (field from), valid dates included, exactly as rule-spread and org-comparison do today. That is the smallest change and keeps one rule for every period-less kind; C39's 'checked then unused' sentence is read as 'the period query is checked and the answer carries no period'. Like rule-spread, plugin-spread SKIPS decisions.view() (it needs no decision slot); it calls governance.aidlcAdoption(snapshotId) BEFORE the no-await region the file keeps after the snapshot check, and re-checks the snapshot id like the other kinds. GovernanceDoor (U8's view of U6's index) gains aidlcAdoption so U8 still imports only that door - every stub GovernanceDoor in the U8 tests gains the method too (review R-5)"
    violation: "existing /analytics tests or the 404/400 tests fail"
    source: C39, C8, NFR7
  - id: BR131.4
    statement: The reports screen gains a plugin-spread tab beside rule spread
    category: constraint
    applies_to: ReportsScreens (/reports)
    trigger: rendering
    logic: "a fifth tab id 'plugin-spread' sits next to 'rule-spread' with the label '플러그인 확산' (ko) / 'Plugin spread' (en); paths.ts gains the value so the tab survives a reload; the tab reuses the existing AnalyticsPanel request path with period null (no period picker, like rule spread). Empty rows -> '합성된 플러그인 없음' empty state (C39), request failure -> the tab's existing error alert and retry"
    violation: "AC10.1.1 screen tests or the tab-reload test fail"
    source: FR10.1, C39
  - id: BR132.1
    statement: At 900px the top bar keeps the start button on one line and loses one flexible text
    category: constraint
    applies_to: AppShell top bar (U7TopBar, U2 TopBar)
    trigger: a 900px viewport
    logic: "[시연 시작] never breaks per character: the control gets a no-wrap rule and does not shrink below its text. That alone is what AC11.1.1 asks, and the first code-generation step CHECKS at width 900 whether it already holds before anything moves (review R-4). The last-read text - whose real wording today is '마지막 읽기 …' with the '읽은 적 없음' fallback (review R-4: the earlier draft mis-quoted it as '마지막 읽음') - MOVES into the existing [⚙ 설정] ButtonDropdown U14 built, because the unit-of-work asks for that move so the bar carries one fewer flexible text; it keeps the same wording, the same fallback and the same test id. A menu item is only rendered while the menu is OPEN, so every moved assertion gains an open-the-menu step (content unchanged, selector and procedure only). The item is non-interactive; which Cloudscape shape carries it (a disabled item or an item description) is settled in NFR Design against the axe-zero rule, since a disabled item reads as unavailable rather than as information. The unreadable warning stays in the bar, and nothing else about the bar changes (U19 already removed the role select)"
    violation: "AC11.1.1 e2e fails"
    source: FR11.1, unit-of-work U21
  - id: BR132.2
    statement: At 900px the sidebar is collapsed and a table scrolls only inside itself
    category: constraint
    applies_to: ShellLayout navigation, every screen table
    trigger: a 900px viewport
    logic: "the threshold is the one the mockups already fixed (section 10): the shell navigation starts OPEN at 1600px and wider and COLLAPSED from 900 to 1599 (review R-3). Because ShellLayout controls navigationOpen itself, Cloudscape's own narrow-screen folding never applies - the INITIAL value is decided from the width once (a single matchMedia read at mount, no resize listener), and after that the value follows the person's own toggling and is not persisted (same as today). A table keeps ALL its columns and scrolls horizontally INSIDE its own container (Q1 A and mockup section 10) - Cloudscape Table already does this inside its wrapper, so the measurable criterion is that the DOCUMENT does not scroll sideways at 900px (scrollWidth <= clientWidth); the first code-generation step MEASURES that baseline at width 900 and names whatever element overflows today (review R-6). The intent table's six columns, their order and their content are unchanged"
    violation: "AC11.1.2 e2e fails"
    source: FR11.2, Q1 A
  - id: BR133.1
    statement: Console errors stay at zero on the real build; warnings are recorded, not gated
    category: constraint
    applies_to: every screen this intent changed
    trigger: the first load of the real build
    logic: "console ERRORS, page errors and 4xx/5xx answers are 0 on the dashboard's first load in a REAL browser (channel chromium), which is what AC12.1.1 asks and what tests/e2e/u14-polish-fixes/polish.spec.ts already asserts and passes. U21 extends that same watcher to the screens this intent changed (/plugins four tabs, /explore, the intent detail gantt, /reports plugin spread) rather than adding a second mechanism - which means LIFTING watchProblems out of polish.spec.ts, where it is a file-private function today, into the shared tests/e2e/helpers/ folder and having the new tests use the same channel chromium (review R-6). WARNINGS are NOT a pass/fail criterion (Q3 A): the remaining ones are listed in the code summary with their source. Any error found in the real browser is fixed at its cause, never silenced"
    violation: "AC12.1.1 e2e fails"
    source: FR12.1, Q3 A
  - id: BR133.2
    statement: Old tests move with their content kept
    category: constraint
    applies_to: existing u8 / shell / list tests
    trigger: the tab addition and the narrow-screen changes
    logic: "what the old tests asserted moves WITH ITS CONTENT (team.md): the analytics kind-list assertions gain the new value (counts kept); the top-bar '마지막 읽음' assertions move to the settings menu with the same wording and test id; the U18 900x900 dashboard assertions stay as they are. Per-file before/after assertion counts are recorded, never dropping. The demo selectors and the eight demo scenes keep working. RISK to watch (review R-3): collapsing the sidebar changes the usable width at 900px, so the U18 900x900 dashboard assertions must be re-run and may need value-only moves - they are NOT assumed unchanged"
    violation: existing tests fail or weaken
    source: team.md, NFR7
```

## 규칙 요약

| ID | 무엇 | 출처 |
|---|---|---|
| BR131.1~131.4 | 확산 줄 계산(쓰는 쌍만 — Q2 A)·분모 0은 "—"·기존 라우트 규칙·다섯째 탭 | FR10, C39·C34 |
| BR132.1~132.2 | 900px 시연 시작 한 줄·"마지막 읽음" 설정 메뉴 이동·사이드바 접힘·표 안 가로 스크롤(Q1 A) | FR11, 시안 |
| BR133.1~133.2 | 콘솔 오류 0건 유지(경고는 기록만 — Q3 A), 지난 시험 이동 | FR12, team.md |

## Assumptions & Open Questions

- [assumption] 확산 입력은 전부 C34 요약(U16이 계산해 둔 값)이다 — U21 서버는 새 판정도 새 파일 읽기도 하지 않는다.
- [assumption] 사이드바 접힘 경계 폭은 NFR 설계에서 하나로 정한다(시안이 말하는 900px가 접힌 상태여야 한다는 것만 확정).
