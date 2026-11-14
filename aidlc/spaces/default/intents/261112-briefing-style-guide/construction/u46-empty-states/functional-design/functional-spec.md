# 기능 명세 — U46 u46-empty-states

> 입력:
> - `inception/units-generation/unit-of-work.md`(U46), `unit-of-work-story-map.md`(US12.1)
> - `inception/user-stories/stories.md` — 이 단위가 구현하는 스토리는 **US12.1**(AC12.1.1~AC12.1.4)이다
> - `inception/requirements-analysis/requirements.md`, `inception/domain-design/components.md`(empty-states), `inception/contract-design/contract-summary.md`(C43 EmptyStateKit)
> - deferred-backlog의 "나머지 빈 상태 약 27곳" 행
> - U28 기능 설계(직전 인텐트 `u28-visual-polish/functional-design/rules.md` BR263.1~263.4)
> - `functional-design-questions.md`(Q1~Q3 모두 A)
> - 지금 코드의 전수 조사(이 단계에서 함). 목록 영역의 빈 상태 31곳과 목록 밖 약 35곳을 file:line으로 확인했다. 빈 상태 자리 표(`src/web/app-shell/empty-states/empty-state-places.ts`)는 지금 12곳이다.

## 1. 범위 (Q1 A)

- deferred-backlog 행의 영역에서 화면 한 구역이 비는 자리를 U28과 같은 `LazyEmptyState`로 옮긴다. 질문(Q1)에서 "27곳"이라고 한 것은 어림이었다. 아래 표로 세면 자리 id 25행이고, `LazyEmptyState`를 부르는 코드 위치가 28곳, 화면에 그려지는 자리가 31곳이다. 병목 탭은 코드 한 곳이 표 둘을 그리고, 몫 막대와 도넛도 코드 한 곳이 각각 둘을 그린다(검토 Major).
- 옮기지 않는 넷은 다음과 같다. 이유는 코드 요약에 적는다.
  - 상단 검색 상자 "검색 결과가 없습니다": Cloudscape `Autosuggest`의 `finishedText`는 글자만 받는다.
  - 프로젝트 상세 "저장소 주소 없음": 키-값 칸의 값이다.
  - 플러그인 폴더마다 붙는 "{폴더}에서 플러그인을 찾지 못했습니다": 목록 안의 한 줄이다.
  - 인텐트 목록 "쪽 범위 밖"(`u3-intent-beyond`): 데이터가 비어 있음이 아니다(AC12.1.4).
- 목록 밖에서 찾은 약 35곳은 이번에 옮기지 않고, 인텐트 끝에 deferred-backlog에 목록으로 남긴다(Q3 A).

## 2. 규칙 (U28 그대로)

- 제목은 지금의 빈 문구 키 그대로다(뜻·문구 불변, 'fallback'). 한 줄 설명만 새로 더한다. 새 제목('own')을 쓰는 자리는 이번에 없다.
- ✓ 톤은 조직 지정 "미분류 프로젝트가 없습니다" 하나다(Q2 A). 모든 프로젝트가 조직에 들어갔다는 뜻이기 때문이다.
- 문구(설명)는 지연 청크 `empty-states`의 문구 표(`empty-state-messages.ts`)에 있다. 그래서 진입에 들어가지 않는다.
- 청크가 오기 전과 실패했을 때는 오늘의 한 줄 문구가 그대로 보인다(U28 방식, AC12.1.3).
- 기존 test id는 감싸개에 그대로 둔다. test id가 없던 자리에는 새 test id를 둔다(아래 표).
- 이미 있던 행동(링크·버튼)만 부품의 행동으로 옮긴다. 새 행동은 만들지 않는다.

## 3. 자리 표

설명 문구는 ko / en이다. "새 id"는 그 자리에 test id가 없어서 새로 두는 것이다.

| # | 자리 id | 부르는 곳(file:line, 지금) | 제목 = 지금 문구 키 | 설명 ko / en | test id | ✓ |
|---|---|---|---|---|---|---|
| 1 | `intent.graph` | u4 graph/DecisionGraph.tsx:385(청크 decision-graph) | `u4.graph.empty` | 승인·변경 요청·지적 처리가 기록되면 여기에 점으로 나타납니다 / Approvals, change requests and finding handling appear here as points once recorded | u4-graph-empty | |
| 2 | `intent.gantt` | u4 timeline/GanttTimeline.tsx:512 | `u4.gantt.empty` | 단계가 시작되면 시작과 끝이 막대로 보입니다 / Each stage appears as a bar once it starts | u4-gantt-empty | |
| 3 | `intent.timeline` | u4 timeline/StageTimeline.tsx:94 | `u4.timeline.empty` | 상태 파일에 단계 목록이 생기면 여기에 표로 보입니다 / Stages appear here once the state file lists them | u4-timeline-empty | |
| 4 | `intent.outputs` | u4 outputs/StageOutputs.tsx:69 | `u4.outputs.empty` | 이 단계가 문서나 리뷰를 남기면 여기에 모입니다 / Documents and reviews of this stage are gathered here | u4-outputs-empty | |
| 5 | `reports.bottleneck` | u8 BottleneckTab.tsx:34(코드 한 곳, 두 표) | `u8.bottleneck.empty` | 기간을 넓히면 승인 대기 시간이 나올 수 있습니다 / A wider period may show approval waits | 새 id `<표 id>-empty`(u8-bottleneck-stage-empty, u8-bottleneck-org-empty) | |
| 6 | `reports.quality` | u8 QualityTab.tsx:94 | `u8.quality.empty` | 리뷰가 기록되면 판정과 지적 수가 보입니다 / Verdicts and findings appear once reviews are recorded | 새 id u8-quality-empty | |
| 7 | `reports.org` | u8 OrgComparisonTab.tsx:30 | `u8.org.empty` | 프로젝트를 조직에 지정하면 조직끼리 비교할 수 있습니다 / Assign projects to organizations to compare them | 새 id u8-org-empty | |
| 8 | `reports.rules` | u8 RuleSpreadTab.tsx:20 | `u8.rules.empty` | 팀이 학습한 규칙을 승인하면 여기에 모입니다 / Learned rules appear here once a team approves them | u8-rules-empty | |
| 9 | `reports.spread` | u8 spread/index.tsx:27(청크 plugin-spread) | `u8.spread.empty` | 플러그인을 합성한 인텐트가 생기면 퍼진 정도가 보입니다 / The spread appears once an intent composes plugins | u8-spread-empty | |
| 10 | `reports.heatmap` | u8 heatmap/ActivityHeatmap.tsx:252(청크 report-charts) | `u8.heat.empty` | 기간을 바꾸면 다른 주의 활동을 볼 수 있습니다 / Change the period to see the activity of other weeks | u8-heatmap-empty | |
| 11 | `cost.share` | u5 ShareBars.tsx:41(코드 한 곳, 두 표), charts/CostShareDonut.tsx:87(코드 한 곳, 두 도넛, 청크 cost-charts) | `u5.share.empty` | 비용이 기록되면 모델·에이전트별 몫이 보입니다 / Shares by model and agent appear once costs are recorded | 새 id `<표·도넛 id>-empty`(예: u5-share-model-empty, u5-share-agent-empty, 도넛도 같은 방식) | |
| 12 | `cost.daily` | u5 charts/DailyCostLine.tsx:67(청크 cost-charts) | `u5.empty.noneInPeriod` | 기간을 바꾸면 다른 날의 비용을 볼 수 있습니다 / Change the period to see the cost of other days | 새 id u5-daily-empty | |
| 13 | `governance.documents` | u6 DocumentsPage.tsx:129 | `u6.documents.empty` 또는 `u6.documents.emptyAll`(지금처럼 부르는 쪽이 고름) | 문서를 DocumentKB에 등록하면 여기에 보입니다 / Documents appear here once registered in the DocumentKB | u6-documents-empty | |
| 14 | `governance.catalog` | u6 plugins-tabs/InternalCatalogSection.tsx:124(청크 governance-plugins) | `u6.catalog.empty` | 사내 플러그인을 카탈로그에 등록하면 여기에 보입니다 / Internal plugins appear here once registered in the catalog | u6-catalog-empty | |
| 15 | `governance.aidlcFolders` | u6 plugins-tabs/AidlcCatalogTab.tsx:49(폴더 없음), :108(카드 없음) | `u6.aidlc.noFolders` | 설정에서 플러그인 폴더를 더하면 여기에 보입니다 / Add a plugin folder in settings to see it here. 지금 설정 링크는 빈 상태 아래에 링크 그대로 둔다(행동으로 옮기지 않음) | u6-aidlc-no-folders, u6-aidlc-no-plugins | |
| 16 | `governance.adoption` | u6 plugins-tabs/AidlcStatusTab.tsx:66 | `u6.adoption.empty` | 플러그인을 합성한 프로젝트가 생기면 도입 현황이 보입니다 / Adoption appears once a project composes plugins | u6-adoption-empty | |
| 17 | `governance.statusProjects` | u6 plugins-tabs/AidlcStatusTab.tsx:136, InternalStatusTable.tsx:174 | `u6.status.noProjects` | 필터를 바꾸거나 기록을 더 읽으면 프로젝트가 보입니다 / Change the filter or read more records to see projects | u6-status-no-projects | |
| 18 | `governance.statusInternal` | u6 plugins-tabs/InternalStatusTable.tsx:94 | `u6.status.empty` | 사내 플러그인을 카탈로그에 등록하면 적용 현황이 보입니다 / Use appears once internal plugins are in the catalog. 지금 "카탈로그로" 링크(`u6-status-to-catalog`)는 빈 상태 아래에 링크 그대로 둔다 | u6-status-empty | |
| 19 | `governance.versions` | u6 plugins-tabs/VersionsTab.tsx:86 | `u6.versions.empty` | 상태 파일에 프레임워크 버전이 적히면 여기에 보입니다 / Versions appear once state files record a framework version | 새 id u6-versions-empty | |
| 20 | `orgs.unassigned` | u3 OrgAssignmentsPage.tsx:61 | `u3.orgs.unassignedEmpty` | 새 프로젝트가 생기면 여기에 나타납니다 / New projects appear here when they show up | 새 id orgs-unassigned-empty | ✓ |
| 21 | `orgs.assignments` | u3 OrgAssignmentsPage.tsx:103 | `u3.orgs.assignmentsEmpty` | 위 목록에서 프로젝트를 조직에 지정하면 여기에 모입니다 / Projects you assign above are gathered here | 새 id orgs-assignments-empty | |
| 22 | `space.intents`(U28 자리 재사용) | u3 ProjectDetailPage.tsx:82(팀 하나 요약 표) | `u3.space.empty` | (U28 설명 그대로) | 새 id project-space-summary-empty | |
| 23 | `project.noSpaces` | u3 ProjectDetailPage.tsx:106 | `u3.project.noSpaces` | 기록에 팀(스페이스)이 생기면 여기에 보입니다 / Teams appear here once the records have a space | project-no-spaces | |
| 24 | `explorer.intents` | u1 IntentList.tsx:125 | `u1.list.emptyTeam` 또는 `u1.list.empty`(지금처럼 부르는 쪽이 고름) | 트리에서 다른 팀이나 프로젝트를 고르면 인텐트가 보입니다 / Pick another team or project in the tree to see intents | intent-list-empty | |
| 25 | `explorer.noDemo` | u1 ExplorerPage.tsx:218(지금 `Box variant="h2"`) | `u1.noDemo` | 설정에서 데이터 모드와 출처를 확인하세요 / Check the data mode and sources in settings | explorer-no-demo | |

- 행은 25개이고 새 자리 id는 24개다(`space.intents`는 U28 자리 재사용). 같은 문구를 쓰는 구역은 자리 하나로 묶었다. 몫 막대 둘과 도넛 둘이 `cost.share` 하나이고, AI-DLC 카탈로그의 폴더 없음·카드 없음이 하나, 상태 표 둘이 하나다.
- `LazyEmptyState`를 부르는 **코드 위치는 28곳**이고, 화면에 **그려지는 자리는 31곳**이다(병목 둘, 몫 막대 둘, 도넛 둘). 시험의 합격 기준은 코드 위치 28곳 각각이 `LazyEmptyState`를 부르는 것이다.
- 줄 번호는 조사 때의 값이라 한두 줄 어긋날 수 있다. 코드 생성 첫 단계에서 다시 확인한다.
- 한 코드 위치가 여러 표를 그리는 곳(병목, 몫 막대, 도넛)은 test id를 `<표 id>-empty`로 정해 같은 화면에 같은 id가 둘 생기지 않게 한다(검토 Minor).
- 이미 있던 **링크**(폴더 없음의 설정 링크, 사내 상태의 "카탈로그로")는 행동으로 옮기지 않는다. `LazyEmptyAction`은 버튼을 그리므로, 옮기면 href와 새 탭 열기가 없어지기 때문이다. 링크는 빈 상태 바로 아래에 지금 그대로 둔다(검토 Minor).
- 지연 청크 안에서 부르는 곳(그래프, 확산, 히트맵, 도넛, 일별, 거버넌스 탭 다섯 파일)도 `LazyEmptyState`를 쓴다. `LazyEmptyState`는 이미 진입에 있으므로, 그 청크들은 부르는 코드만큼만 커진다.
- **진입 묶음 영향**(검토 Major): 진입에 있는 화면의 코드 위치는 15곳이다. 간트, 타임라인, 산출물, 병목, 품질, 조직 비교, 규칙, 몫 막대, 문서, 조직 지정 둘, 프로젝트 요약·팀 없음, 조직 탐색 인텐트 목록·기록 없음이다. 곳마다 `Box`가 부품 호출과 속성(`place`, `fallback`, `testId`)으로 바뀌어 약 40~60B(gzip) 커진다. 그래서 진입은 약 +600~900B다. 지금 여유는 약 4,820B(U38 뒤, Node 22)다. 목표와 넘칠 때의 대응(지연 청크 쪽으로 옮기기, 호출 모양 줄이기)은 NFR 단계가 정한다.
- 표(`Table`)의 `empty` 칸과 차트(`PieChart`·`LineChart`)의 `empty` 칸은 부품(ReactNode)을 받으므로 그대로 넣는다. 구역 하나 전체를 바꾸던 곳(그래프, 간트, 규칙, 확산, 히트맵, 도입, 상태, 버전, 프로젝트 팀 없음, 조직 탐색 기록 없음)은 그 자리의 `Box`를 바꾼다.

## 4. 화면 상태

| 상태 | 보이는 것 |
|---|---|
| 청크가 오기 전 | 오늘의 한 줄 문구(같은 test id 감싸개 안 `empty-state-fallback`). 이미 있던 행동은 그 test id 그대로 |
| 청크가 온 뒤 | U22 `EmptyStateKit`(제목 = 오늘 문구, 설명, ✓ 톤이면 장식 ✓ + 화면 읽기 "좋은 상태") |
| 청크 실패·그리기 오류 | 그 자리만 오늘의 한 줄 문구. 콘솔에는 `u28-empty-state-failed` + 자리 id + 오류 이름(U28 그대로) |
| 모르는 자리 id·문구 빠짐 | 오늘의 한 줄 문구(U28 `emptyStateContent` null 규칙) |

## 5. 시험 범위 (뒤 단계로 넘김)

| 대상 | 시험 | 스토리 |
|---|---|---|
| 자리 표 36개(지금 12 + 새 24), ✓ 목록 셋(people.unresolved, anomalies.none, orgs.unassigned), 제목 규칙 | 단위(U28 자리 표 시험의 기대값 변경, 단언 수 유지) | AC12.1.1·AC12.1.2 |
| 새 설명 24쌍(ko·en, 빈 값 없음, 접두사, 등록 문구와 겹치지 않음) | 단위(U28 문구 시험 기대값 변경 + 새 시험) | AC12.1.1 |
| 코드 위치 28곳이 `LazyEmptyState`를 부름(그려지는 31곳 각각의 test id 안에 `empty-state` 또는 `empty-state-fallback`) | 화면 시험 | AC12.1.1 |
| 청크 전·실패 때 오늘 문구, 쪽 범위 밖 그대로 | 화면 시험 | AC12.1.3·AC12.1.4 |
| 지연 청크 `empty-states` ≤ 4,096B, 다른 지연 청크 한도, 진입 한도 | check-bundle | AC12.1.3 |
| axe 0건(라이트·다크) | 기존 e2e(그 화면들) | 공통 기준 |

- 기대값이 바뀔 기존 시험은 조사에서 찾은 파일들이다. 대상: `tests/u4-decisions-time/web/{graph,outputs}.test.tsx`, `tests/u11-intent-detail/web/{graph-zoom,gantt}.test.tsx`, `tests/u21-polish-spread/web/spread-tab.test.tsx`, `tests/u13-cost-report-charts/web/report-charts.test.tsx`, `tests/u6-governance/web/{versions-documents,internal-status}.test.tsx`, `tests/u16-plugin-adoption/web/plugins-tabs.test.tsx`, `tests/u1-walking-skeleton/web/{intent-list,app-shell}.test.tsx`, `tests/u3-hierarchy-people/web/details.test.tsx`, `tests/u28-visual-polish/server/{empty-state-places,empty-state-messages}.test.ts`, e2e `u11-intent-detail/detail-tabs`, `u21-polish-spread/spread-polish`, `u13-cost-report-charts/charts`, `u6-governance/governance`. 단언 수는 유지한다.

> 이 판은 자문 검토(READY, Major 2·Minor 3) 뒤에 고친 판이다(Guard Policy off). 고친 곳은 다음과 같다. 1·3절 숫자(코드 위치 28, 그려지는 자리 31), 진입 영향, test id, 링크, 줄 번호, 청크 추정, 조직 탐색 h2.

## 부록. 목록 밖 빈 상태 (Q3 A — 인텐트 끝 deferred-backlog로 옮김)

조사(이 단계)에서 deferred-backlog 행에 없던 빈 상태다. 이번에는 옮기지 않는다. 줄 번호는 조사 때 값이다.

| 곳 | test id / 조건 | 문구 키 |
|---|---|---|
| u4 slots/NumberSlots.tsx:109 | 대시보드 최근 의사결정 자리, 비었을 때(test id 없음) | `u4.slot.recentEmpty` |
| u8 SummaryTab.tsx:219~233 | `u8-empty`, `u8-empty-in-flight` | `u8.empty.period`, `u8.empty.inFlight` |
| u8 hero-format.ts:41~45 | 히어로 카드의 빈 이유 보조 글자 | `u8.hero.empty.*`, `u8.hero.noCost` |
| u5 charts/CostCharts.tsx:61~70 | `u5-charts-no-record`, `u5-charts-zero`, `u5-charts-unpriced-only` | `u5.empty.noClaude`, `u5.empty.noneInPeriod`, `u5.charts.unpricedOnly` |
| u5 CostPage.tsx:66~118 | `u5-empty-no-claude`, `u5-empty-period`(+`u5.empty.changePeriod`), `u5-empty-scope` | `u5.empty.noClaude`, `u5.empty.noneInPeriod`, `u5.empty.noIntents` |
| u5 IntentCostSlot.tsx:46~50 | `u5-slot-intent-detail-none` | `u5.noInfoWithReason` |
| u6 slots/GovernanceSlots.tsx:67~218 | `u6-slot-plugins-value`, `u6-slot-version-badge`, `u6-slot-no-docs`, `u6-slot-no-linked` | `u6.adoption.empty`, `u6.version.none`, `u6.slot.noDocs`, `u6.slot.noLinked` |
| u6 plugins-tabs/AdoptionCell.tsx:95~99 | `u6-adoption-no-cell`("—") | — |
| u9 TraceTab.tsx:196, TraceListPage.tsx:303, TraceSummaryLine.tsx:29 | `u9-trace-none`, `u20-detail-none`, `u9-summary-none` | `u9.none.detail`, `u9.none` |
| u10 GovernanceAssuranceCard.tsx:26~28 | `u10-assurance-empty` | (집계 대상 없음) |
| app-shell visual/TraceGauge.tsx:33~38 | `trace-gauge-empty` | (판정 대상 없음) |
| u11 AnomalyCount.tsx:24~26 | 특이점 0건 줄 | `count.none` |
| u3 Dashboard.tsx:113·130 → OnboardingCard.tsx:50 | 기록 없음 안내 | `u3.dashboard.empty` |
| u2 notices.tsx:100~110 | `u2-first-run` | `u2.notice.firstRun.header` |
| u7 GuidePanel.tsx:43~91 | `u7-guide-no-data` | `u7.panel.noData` |

이 가운데 숫자 칸 안의 "정보 없음"(비용 자리, 버전 배지), 게이지의 "판정 대상 없음", 개수 줄처럼 빈 상태 부품이 맞지 않는 곳이 섞여 있다. 옮길 때 하나씩 판단한다. `empty-states` 청크 한도(4,096B)는 이 단위 뒤 거의 차므로, 옮기려면 청크를 나누거나 한도를 다시 정해야 한다(performance-requirements.md 메모).

## Assumptions & Open Questions

- [assumption] 같은 문구를 두 구역이 쓰면 한 자리 id로 묶는다(U28 `explorer.first`가 두 구역에 쓰인 선례). 그래서 표의 행 수(25)가 Q1의 구역 수(27)와 다르다.
- [assumption] 팀 하나짜리 프로젝트 요약 표의 빈 문구는 팀 상세와 같은 키(`u3.space.empty`)라 U28 자리 `space.intents`를 그대로 쓴다. 새 문구는 없다.
- [assumption] 지연 청크 `empty-states`는 새 설명 24쌍(따로 gzip하면 약 1.5KB, 청크 안에서는 공유로 더 작음)과 자리 id 24개(약 200~300B)로 약 3.4~3.9KB가 될 것으로 본다. 한도 4,096B까지 여유가 얇다. 넘칠 때 문구를 줄일지, 한도를 요청자와 고칠지는 NFR 단계가 정한다(검토 Minor).
- [assumption] 조직 탐색 "기록 없음"은 지금 `Box variant="h2"`(h2 요소)다. 빈 상태 부품의 제목은 제목 요소가 아니라서 이 h2가 없어진다. 페이지 h1(U38)은 그대로 있어 제목 순서가 깨지지 않는다. axe와 제목 순서는 시험으로 확인한다(검토 Minor).
- [assumption] 목록 밖 약 35곳은 이 단계 조사 결과(file:line)를 인텐트 끝 deferred-backlog에 옮긴다(Q3 A).
