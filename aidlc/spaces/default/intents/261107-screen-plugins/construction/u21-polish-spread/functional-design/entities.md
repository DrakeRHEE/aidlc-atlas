# 엔터티 — U21 플러그인 확산·좁은 화면·콘솔 오류

> 입력: C39·C34·C8(`inception/contract-design/contract-summary.md`), FR10·FR11·FR12, `functional-design-questions.md`(Q1 A·Q2 A·Q3 A), U16이 만든 `Governance.aidlcAdoption`과 `AidlcAdoptionProject`(`src/shared/contracts/governance.ts`), 지금 코드 `src/shared/contracts/reports.ts`(`ANALYTICS_KINDS`), `src/server/u8-reports-analytics/index.ts`(`GovernanceDoor`).
>
> 저장 엔터티는 없다(전부 스냅샷·C34 파생 값). 모양의 원본은 C39이고, 여기서는 확산 줄과 화면 값만 정의한다.

```yaml
entities:
  - name: PluginSpreadRow
    kind: view row (C39 GET /analytics/plugin-spread)
    source: Governance.aidlcAdoption(snapshotId) - AidlcAdoptionProject[] (orgKey, unknown,
            enabled[]) joined with the U3 organization display name (DirectoryQuery)
    fields:
      orgKey: 'organization key'
      orgName: 'U3 display name'
      plugin: 'plugin name (the C34 column name)'
      adopted: 'projects of that org whose enabled[] holds this plugin (FR10.1 numerator)'
      judgeable: 'projects of that org with unknown === false (FR10.1 denominator); 0 -> screen shows "—"'
      unknownCount: 'projects of that org with unknown === true, shown separately as "확인 불가 n"'
    emitted_pairs: 'ONLY a pair whose adopted >= 1 (Q2 A) - a plugin no project of that org has
                    enabled gets NO row, so the table holds only meaningful rows'
    notes: 'current state, no period: from/to are validated like the other analytics kinds and
            then unused (C39). No stamps anywhere -> rows [] and the screen shows the empty state'
  - name: AnalyticsKind (existing closed enum - append only)
    kind: enum extension
    appended: plugin-spread
    impact: "ANALYTICS_KINDS becomes ['bottleneck','quality','org-comparison','rule-spread','plugin-spread'];
             the unknown-value 404 rule of /analytics/:kind is unchanged; every consumer switch
             gains the new value (NFR7 - value addition only)"
  - name: GovernanceDoor (existing internal door - method added)
    kind: internal interface extension
    added: 'aidlcAdoption(snapshotId: string): Promise<AidlcAdoptionSummary>'
    notes: 'U8 keeps importing only U6''s index door (unit-of-work boundary). U21 adds no new
            judgement: the adoption state is U16''s, read through the same snapshot slot'
  - name: NarrowLayout
    kind: screen behaviour (no data)
    fields:
      startButton: 'the [시연 시작] control stays on ONE line at 900px (AC11.1.1)'
      sidebar: 'the shell navigation is collapsed at 900px (AC11.1.2)'
      lastRead: 'the top bar''s "마지막 읽음" text moves INTO the existing [⚙ 설정]
                 ButtonDropdown (U14 BR99.1) as a non-interactive item, so the bar has one
                 fewer flexible text at 900px'
      table: 'the intent table keeps all six columns and scrolls horizontally INSIDE its own
              container only - the document itself never scrolls sideways at 900px
              (scrollWidth <= clientWidth), which is the measurable form (Q1 A, mockup 10)'
      threshold: 'open at 1600px and wider, collapsed from 900 to 1599 (mockup section 10);
                  the initial value is read from the width once at mount and then follows the
                  person''s own toggling (review R-3)'
  - name: ConsoleCleanliness
    kind: verification rule (no data)
    rule: 'console ERRORS, page errors and 4xx/5xx answers stay at 0 on the real build''s first
           dashboard load (AC12.1.1). Warnings are NOT a pass/fail criterion (Q3 A); any that
           remain are listed in the code summary'
    notes: 'the existing tests/e2e/u14-polish-fixes/polish.spec.ts already asserts exactly this
            with channel chromium and is green today - U21 extends its reach to the screens this
            intent changed rather than inventing a second mechanism'
```

## 요약

- 확산 줄은 C34 요약에서 조직 × 플러그인으로 접은 값 하나다(새 판정·새 파일 읽기 없음).
- Q2 A: **켜짐이 하나 이상인 쌍만** 줄로 낸다 — 다만 판정 가능한 프로젝트가 아예 없는 조직은 열 목록대로 한 줄씩 낸다(검토 R-1: 확인 불가 프로젝트는 켜진 플러그인이 있을 수 없어, 그러지 않으면 AC10.1.2가 영원히 성립하지 않는다). Q1 A: 표는 **열 여섯 개를 유지**하고 표 안에서만 가로 스크롤한다. Q3 A: **콘솔 오류만** 0건 기준이다.

## Assumptions & Open Questions

- [assumption] C34 요약은 U16의 지연 메모 필드를 읽으므로 확산 응답과 적용 현황 화면의 숫자가 어긋날 수 없다.
