# 기능 명세 — U38 u38-shared-components

> 입력:
> - `inception/units-generation/unit-of-work.md`(U38), `unit-of-work-story-map.md`(US6.1~US6.4, 순서 "페이지 틀·폭 → 배지 → 히어로·칩 → 표 → TableViewToggle → 대비 시험·e2e")
> - `inception/user-stories/stories.md` — 이 단위가 구현하는 스토리는 **US6.1~US6.4**(AC6.1.1~AC6.4.4)다
> - `inception/requirements-analysis/requirements.md`(FR5, NFR3·NFR5·NFR8)
> - `inception/domain-design/components.md`(app-shell, visual-kit)
> - `inception/contract-design/contract-summary.md`(C61 — TableViewToggle, Badge.weight, HeroMetricCard, DeltaChip)
> - `inception/refined-mockups/{mockups.md, interaction-spec.md, design-system-mapping.md}`
> - 스타일 가이드 SG-13~SG-28(`knowledge/documents/intent-briefs/2026-11-12-style-guide.md`)
> - `functional-design-questions.md`(Q1~Q3 모두 A), `frontend-components.md`
> - 지금 코드의 전수 조사(이 단계에서 함께 함). 화면 15개의 머리·폭, 표 28개, 배지, 게이지, "표로 보기" 다섯 곳을 file:line으로 확인했다.
>
> 이 단위는 공용 부품을 고쳐 모든 화면이 함께 바뀌게 한다(스타일 가이드 5장). 숫자의 의미와 값, API 응답은 바꾸지 않는다. 화면 모양이 바뀌어 기존 시험의 기대값이 바뀌면, 이유를 코드 요약에 남기고 단언 수는 유지한다(팀 관행).

## 1. 범위

| 스토리 | 이 단위가 하는 것 | 뒤 단위로 넘기는 것 |
|---|---|---|
| US6.1 머리와 폭 | `ShellLayout` 기본 폭 1440px, 공용 `PageHeader`, 15개 화면의 머리(3절), 넓은 표의 첫 열 고정 | 상단 표시줄 접힘·샘플 안내(U39) |
| US6.2 히어로·칩 | `HeroMetricCard`·`MetricCard`·`Sparkline`·`DeltaChip`·`delta-format` | 히어로 "표로 보기" 걸기(U39), 용어 Popover(U43) |
| US6.3 배지 | 두 무게, 엷은 판 색 변수, `TintedBadge`, 대비 시험 | 기여 배지(U42 AC9.10.3), 절감 "(추정)" 배지(U39) |
| US6.4 표 | 표 변형, 숫자 열, "—", 한 줄에 한 번 이유, `GaugeCell`, 잘리지 않는 표(4절) | — |
| (부품) TableViewToggle | 공용 부품 하나 | 다섯 자리와 도넛에 걸기(U39~U42) |

## 2. 페이지 틀 규칙 (SG-13·14)

- **BR381.1 폭.** `ShellLayout`의 `maxContentWidth` 기본값은 `CONTENT_MAX_WIDTH = 1440`이다. 모든 화면이 이 값을 쓰고, 대시보드의 `DASHBOARD_MAX_WIDTH`는 지운다. 1440px보다 넓은 창에서는 본문이 가운데에 놓이고 양쪽이 여백이다.
- **BR381.2 머리.** 모든 화면은 이동 경로(`ShellLayout breadcrumbs`) → `PageHeader`(h1 + 한 줄 설명 + 오른쪽 행동 버튼) 순서다. `PageHeader`는 표와 따로 늘 그린다. 그래서 표가 그려지지 않는 상태(불러오는 중, 추적 목록 오류, 빈 목록)에서도 h1이 하나 남는다(검토 Major). 목록 화면의 `full-page` 표 머리는 h2(`Header variant="h2"`, 개수·범위 설명)다. 인텐트 목록의 필터 구역은 지금처럼 h1과 표 사이에 그대로 둔다.
- **BR381.3 이동 경로.** 첫 항목은 늘 "대시보드"다. 설정 화면은 `대시보드 › 설정`이 된다. 지금은 항목이 하나뿐이라 Cloudscape가 마지막 항목을 링크 없는 글자로 그려 다르게 보였다. 대시보드 자신은 `대시보드` 한 항목 그대로다.
- **BR381.4 넓은 표.** 넓은 표는 이름 열까지 고정한다. 인텐트 목록과 조직 탐색 인텐트 표는 첫 열이 이름이라 `stickyColumns={{ first: 1 }}`이다. 추적 표(첫 열이 펼침 단추)와 비용 순위 표(첫 열이 순위)는 `first: 2`다. 본문 폭 안에서 표가 스스로 가로 스크롤한다. Cloudscape는 고정 열 폭 합이 표 폭의 절반을 넘으면 고정을 풀므로, 고정 열에는 최소 폭만 두고 큰 폭을 주지 않는다.

## 3. 화면 머리 표 (AC6.1.1, Q3 A)

설명은 화면이 무엇을 보이는지 한 줄이다. 기록에서 온 글자는 넣지 않는다. 이미 있는 설명은 그대로 둔다.

| 화면(경로) | 파일 | 지금 | 바뀌는 것 | 새 설명 ko / en |
|---|---|---|---|---|
| 대시보드 `/` | u3/Dashboard.tsx | h1만 | 설명 더함 | 조직 전체의 진행, 사람 차례, 비용을 한눈에 봅니다. / Progress, human turns and cost across the organization at a glance. |
| 조직 탐색 `/explore` | u1/ExplorerPage.tsx, IntentList.tsx | 표 머리가 h1 역할(`headingTagOverride="h1"`) | 페이지 `PageHeader` h1을 트리·표 위에 두고, 표 머리는 h2(개수·범위 설명 그대로) | 조직, 프로젝트, 팀, 인텐트 순서로 기록을 찾아봅니다. / Browse the records by organization, project, team and intent. |
| 설정 `/settings` | u2/SettingsPage.tsx | 이동 경로 한 항목, h1만 | `대시보드 › 설정`, 설명 더함 | 기록을 읽을 출처, 표시 언어와 테마, 데이터 모드를 정합니다. / Choose the record sources, the language and theme, and the data mode. |
| 조직 지정 `/settings/orgs` | u3/OrgAssignmentsPage.tsx | h1만 | 설명 더함 | 프로젝트를 어느 조직에 넣을지 정합니다. / Assign projects to organizations. |
| 프로젝트 상세 `/projects/:projectKey` | u3/ProjectDetailPage.tsx | 컨테이너 머리 안의 h1 + 행동 [되돌리기][조직 변경] | `PageHeader`로 옮김(행동 그대로). `project.header.badges` 자리는 h1 아래 그대로 | 이 프로젝트의 팀과 인텐트, 경과와 비용입니다. / Teams and intents of this project, with elapsed time and cost. |
| 팀 상세 `/spaces/:spaceKey` | u3/SpaceDetailPage.tsx | h1 + 설명(프로젝트 링크·조직) | `PageHeader`로 바꿈, 설명 그대로 | (그대로) |
| 인텐트 목록 `/intents` | u3/IntentListPage.tsx | h1 → 필터 구역 → 표(머리가 제목 반복) | `PageHeader` h1 + 설명 → 필터 구역(그대로) → `full-page` 표(머리 h2, 개수·범위 설명). 표 머리는 제목을 반복하지 않고 "목록"으로 쓴다 | 모든 인텐트의 상태, 소속, 경과와 비용입니다. / Status, team, elapsed time and cost of every intent. |
| 사람 `/people` | u3/PeoplePage.tsx | h1 + 설명(수) + 행동(샘플 모드) | `PageHeader`로 바꿈, 그대로 | (그대로) |
| 인텐트 상세 `/intents/:intentKey` | u4/IntentDetailPage.tsx, u1/IntentDetailHeader.tsx | 컨테이너 안의 h1 | h1을 `PageHeader`로 컨테이너 밖에 둠. 키-값 컨테이너는 그대로(가로 단계 띠는 U40) | 이 인텐트의 단계 진행, 의사결정, 추적과 비용입니다. / Stage progress, decisions, traceability and cost of this intent. |
| 의사결정 검색 `/decisions` | u4/DecisionSearchPage.tsx | h1만 | 설명 더함 | 승인, 변경 요청, 지적 처리를 사람, 기간, 종류로 찾습니다. / Search approvals, change requests and finding handling by person, period and kind. |
| 비용 `/cost` | u5/CostPage.tsx | h1 + 설명 | `PageHeader`로 바꿈 | (그대로) |
| 플러그인 `/plugins` | u6/PluginsPage.tsx | h1 + 설명 | `PageHeader`로 바꿈 | (그대로) |
| 문서 `/documents` | u6/DocumentsPage.tsx | h1 + 설명 + 표 | `PageHeader` → `full-page` 표(머리 h2, `filter` 칸 그대로) | (그대로) |
| 보고 `/reports` | u8/ReportsPage.tsx | h1 + 설명 | `PageHeader`로 바꿈(내보내기 버튼 위치는 U41) | (그대로) |
| 추적 `/trace` | u9/TraceListPage.tsx | h1 + 설명, 쌓기 `size="m"`, 오류면 표 없이 오류 줄 | `PageHeader`(오류 때도 남음) → `full-page` 표(머리 h2), 쌓기 `size="l"` | (그대로) |

- 스타일 가이드의 "17개 화면"은 관찰 캡처의 수다(인텐트 상세의 탭을 따로 셈). 이 단위의 시험 대상은 위의 경로 15개다. 인텐트 상세의 탭들은 같은 페이지 머리를 쓴다. 찾을 수 없는 경로 화면(App.tsx)은 머리가 없는 안내라 대상이 아니다.

## 4. 표 규칙 (SG-25~28)

- **BR384.1 변형.** 목록 화면 셋은 `variant="full-page"`다. 인텐트 목록, 추적, 문서다. 의사결정 검색의 결과 표는 검색 양식 아래의 결과라 `container` 그대로 둔다. 다른 `Container` 안에 든 표는 `embedded`다. 지금 `embedded`인 6곳이 모두 여기에 들고, 그대로다. 다른 컨테이너에 들지 않고 홀로 선 표는 Cloudscape `container` 변형이 곧 컨테이너라 그대로 둔다. 아래 표가 지금 코드의 표 전부다(이 단계의 조사, `<Table` 기준). 코드 생성 첫 단계에서 `grep -rn "<Table" src/web`로 다시 세어 이 표와 맞춘다. 표에 없던 곳이 나오면 같은 규칙으로 정하고 코드 요약에 더한다.

  | 파일:줄 | 지금 → 새 변형 | 숫자 열(BR384.2) | 빈 칸(BR384.3) |
  |---|---|---|---|
  | u1/IntentList.tsx:99(조직 탐색 인텐트) | container → container, 첫 열 고정, `wrapLines`(BR384.6) | 없음 | `u1.dash` → `EMPTY_CELL` |
  | u3/IntentListPage.tsx:271(인텐트 목록) | container → **full-page**, 첫 열 고정 | 비용 자리 | — |
  | u3/SpaceDetailPage.tsx:91 | container → 그대로 | 경과·비용·참여자 자리 | — |
  | u3/ProjectDetailPage.tsx:71, :112 | container → 그대로 | 경과·비용 / 인텐트 수 | — |
  | u3/Dashboard.tsx:46(조직 표) | container → 그대로(대시보드 배치는 U39) | 프로젝트 수·인텐트 수 | — |
  | u3/OrgAssignmentsPage.tsx:52, :96 | container → 그대로 | 없음 | — |
  | u3/PeoplePage.tsx:226, :302 | container → 그대로 | 클론 수 | — |
  | u2/SettingsPage.tsx:65 | embedded → 그대로 | 없음 | — |
  | u4/DecisionSearchPage.tsx:220 | (기본) container → 그대로 | 없음 | `u4.dash` → `EMPTY_CELL` |
  | u4/graph/DecisionGraph.tsx:408 | embedded → 그대로 | 경과·대기 | — |
  | u5/CostTable.tsx:25 | container → 그대로 | 비용·제외 | `''` → `EMPTY_CELL` |
  | u5/Ranking.tsx:23(비용 순위) | container → 그대로, `first: 2` | 순위·비용 | — |
  | u5/ShareBars.tsx:35(두 곳) | container → 그대로 | 금액·비율(막대 칸 제외) | `''` → `EMPTY_CELL` |
  | u5/charts/DailyCostLine.tsx:94 | embedded → 그대로 | 금액·모름 | — |
  | u8/SummaryTab.tsx:110 | embedded → 그대로 | 숫자 6열 | — |
  | u8/QualityTab.tsx:82 | container → 그대로 | 수 6열 | — |
  | u8/BottleneckTab.tsx:28 | container → 그대로 | 5열 | 직접 쓴 `'—'` → `EMPTY_CELL` |
  | u8/RuleSpreadTab.tsx:58 | container → 그대로 | 수 | — |
  | u8/spread/index.tsx:35 | container → 그대로 | 비율 "n/m (p%)" | — |
  | u8/OrgComparisonTab.tsx:24 | container → 그대로 | 4열 | `u8.org.none` → `EMPTY_CELL` |
  | u8/HeroSlot.tsx:215 | embedded → 그대로("표로 보기" 바꿈은 U39) | 지표 열 전부 | `''` → `EMPTY_CELL` |
  | u9/TraceListPage.tsx:355(추적) | container → **full-page**, `first: 2` | 상위 FR·하위 FR·끊김 | BR384.4, `''` → `EMPTY_CELL` |
  | u6/DocumentsPage.tsx:107(문서) | container → **full-page** | 없음 | — |
  | u6/plugins-tabs/InternalCatalogSection.tsx:84 | container → 그대로 | 없음 | — |
  | u6/plugins-tabs/AidlcStatusTab.tsx:128 | container → 그대로 | 플러그인 열(값이 배지라 정렬 대상 아님) | — |
  | u6/plugins-tabs/InternalStatusTable.tsx:166 | container → 그대로 | 같음 | — |
  | u6/plugins-tabs/VersionsTab.tsx:35 | embedded → 그대로 | 없음 | `''` → `EMPTY_CELL` |
  | u8/heatmap/ActivityHeatmap.tsx:179(HTML 표) | 해당 없음 | 모든 칸(히트맵 5단계는 U41) | — |
  | u32 anomalies, u10 등 새 단위의 표 | 새로 만드는 단위가 이 규칙을 따른다 | — | — |
- **BR384.2 숫자 열.** 숫자 열의 칸과 머리는 오른쪽 정렬과 `tabular-nums`다(`NumberCell`·`NumberHeader`, `atlas-num-cell`). 대상은 조사에서 찾은 숫자 열 전부다. 경과, 대기, 비용, 수, 비율, 순위, 순위표 금액, 보고 탭 숫자 열, 일별 비용 표, 히어로 표, 몫 막대 표의 금액·비율이 여기에 든다. 막대 칸 자체는 정렬 대상이 아니다.
- **BR384.3 빈 칸.** 값이 없는 칸은 `EMPTY_CELL`("—") 한 가지다. 지금 빈 글자 `''`로 두던 칸(비용 표, 몫 막대, 버전 탭, 추적 끊김 칸, 히어로 표)과 따로 쓴 `—`(u1·u4·u8, 병목 탭의 직접 쓴 값)를 이 상수로 바꾼다. 화면 읽기 프로그램에는 "값 없음"으로 읽힌다(시각 숨김 글자). 다만 그 칸 하나만의 **이유**를 말하는 글자는 그대로 둔다. "가격 모름", "시간 정보 없음", "버전 정보 없음"은 칸의 값이 아니라 이유라서다.
- **BR384.4 한 줄에 한 번.** 한 줄의 여러 칸이 같은 이유로 비면, 이유는 이름 칸 옆의 엷은 `StatusBadge` 하나로 보이고 나머지 칸은 "—"다. 추적 목록의 두 상태에 쓴다(검토 Major로 좁힘).
  - 추적 정보 없음: 지금 네 칸에 반복된다 → 배지 `trace.not-applicable` 하나 + "—" 넷
  - 아직 추적 안 됨: 지금 세 칸 + 빈 끊김 칸 → 배지 `trace.in-progress` 하나 + "—" 넷

  **도입 전 줄은 값이 있는 줄이라 칸을 바꾸지 않는다.** 그 줄의 세 비율 칸과 끊김 칸은 실제 n/m과 끊김 수를 보조 글자로 보인다(직전 인텐트 U26 BR242.2 "숨기지 않고 보인다"). 이 단위는 이름 옆의 회색 채움 `Badge` "도입 전"만 엷은 `StatusBadge`(`trace.deferred`)로 바꾼다. U26 시험의 값 단언은 그대로다.
- **BR384.5 게이지 칸.** 추적 목록의 NFR Met 칸은 `GaugeCell`이다. 막대와 "26/27 · 96%"가 한 줄에 있다. 백분율은 지금 ProgressBar 값과 같은 `round(n/m×100)`이다.
- **BR384.6 잘리지 않는 표.** 1440px에서 조직 탐색 인텐트 표의 모든 열이 보인다. 그 표는 280px 트리 옆에 있다. 그래서 "소속" 열(`org › project › team`)은 줄바꿈을 허용하고(`wrapLines`), 다른 열에는 최소 폭을 둔다. 인텐트 목록·추적·비용 순위는 BR381.4의 첫 열 고정과 가로 스크롤로 열이 잘리지 않는다.

## 5. 배지 규칙 (SG-22·23)

- **BR385.1 두 무게.** 채움은 사람이 행동해야 하는 것뿐이다. R 변경 요청, D 지적 처리, 상태 "오류"·"막힘"이다. 나머지는 모두 엷음이다(`frontend-components.md` 5절).
- **BR385.2 바꾸는 배지.**

  | 곳 | 지금 | 새 모양 |
  |---|---|---|
  | `DecisionKindBadge` A·a·RV | 채움 | 엷음 |
  | `DecisionKindBadge` 자동 | 테두리 | 엷음(중립) |
  | `DecisionKindBadge` R·D | 채움 | 채움 그대로 |
  | `StatusBadge` 전부 | 테두리 | 엷음(기본) |
  | `DeltaChip` | 테두리 | 엷음 |
  | 사람 화면 출처 "(매핑표)" 파랑·"(git)" 회색 채움 | Cloudscape `Badge` | `TintedBadge` 하나의 모양(의미 `neutral`), 괄호 없음 |
  | 사람 화면 "봇" 빨강 채움 | Cloudscape `Badge` | `TintedBadge`(중립) — 봇은 행동할 일이 아니다 |
  | 설정 출처 "샘플" 회색 채움 | Cloudscape `Badge` | `TintedBadge` |
  | 추적 "도입 전" 회색 채움 | Cloudscape `Badge` | 엷은 `StatusBadge`(`trace.deferred`). 그 줄의 값 칸은 그대로(BR384.4) |

  `TintedBadge`가 넘기는 의미는 모두 `neutral`이다. 출처 배지(`git`·`매핑표`·`샘플`), "봇", `SelfRepoBadge`가 여기에 든다. 같은 종류가 같은 의미를 넘기므로 같은 모양이다(AC6.3.3).
  | `SelfRepoBadge` 파랑 채움 | Cloudscape `Badge` | `TintedBadge` |

  바꾸지 않는 것: 특이점 심각도(U32)와 거버넌스 심각도 배지는 심각도 신호라 이 표 밖이다. 절감 "(추정)"(U39), 기여 배지(U42), 플러그인 단계 테두리(간트)도 바꾸지 않는다.
- **BR385.3 대비.** 엷은 판 위의 글자는 라이트·다크 모두 4.5:1 이상이다. 시험이 엷은 판의 모든 의미 × 두 모드를 잰다. 못 미치는 의미는 글자 색만 다시 고른다(`frontend-components.md` 5절). 판 비율 14%는 바꾸지 않는다.

## 6. 히어로 카드·스파크라인·델타 칩 (SG-17~21)

- **BR386.1 카드.** 순서는 라벨 → 숫자 + 칩 → 보조 한 줄 → 스파크라인이다. 의미 줄은 카드 면에서 빠지고 화면 읽기 설명으로 남는다.
  - 높이 상한은 136px이다(Q1 A). 재는 곳은 `.atlas-metric` 틀이다(컨테이너 안쪽, 지금 e2e와 같음).
  - 히어로 카드의 틀은 높이를 136px로 고정한다(`block-size`). 그래서 스파크라인이 없는 상태(`empty`·`no-cost`·`error`·`loading`)에서도 한 줄의 카드 높이가 같다. 스파크라인은 `margin-block-start: auto`로 맨 아래에 붙는다.
  - 내용 합은 라벨 16(`small` 12/16 굵게, AC6.2.1) + 숫자 40 + 보조 16 + 스파크라인 32 + 간격 28 = 132px이다. 고정 틀 136px 안에 4px가 남는다. 처음 질문(Q1)에서는 라벨을 20px로 셈해 136이 되었다. 승인된 상한 136은 그대로 두고, 실제 내용은 그보다 낮다.
  - 내용이 틀을 넘치는지는 e2e가 잰다(900·1280·1600px × ko·en). 넘치면 상한을 올리지 않고 멈춰서 묻는다.
- **BR386.2 스파크라인.** 폭 100%, 높이 32px, 맨 아래다. 마지막 점만 보이고, 나머지 점은 호버·키보드 포커스 때 보인다. "마지막 점"은 마지막의 비어 있지 않은 값이다. 그 점이 이번 주이고 주가 진행 중이면 속이 빈 점이다(지금 규칙).
- **BR386.3 칩 표기.** `▲ 12%`·`▼ 4.6%p`·`— 변화 없음`·`신규`다. 숫자 앞 부호는 없다. 기간 표시(`periodLabel`, 예: "(전주)")는 지금처럼 맨 뒤에 붙는다(`▲ 12% (전주)`). 색은 좋음·나쁨·중립이다.
- **BR386.4 크게.** 단위가 퍼센트이고 **반올림한** 절댓값이 1000 이상이면 `▲ 크게 늘어남`·`▼ 크게 줄어듦`이다. 999.4는 "999%"이고, 999.5는 반올림하면 1000이라 크게다(검토 Minor: 반올림 전 기준이면 "1000%"가 보이는 모순이 생김). 정확한 값은 칩 옆 정보 아이콘 Popover에 있다. 퍼센트포인트에는 쓰지 않는다(Q2 A). AC6.2.5의 "직전 값이 기준 미만" 조건은 요청자 결정(Q2 A)으로 쓰지 않는다. 직전 값이 0이거나 없는 경우는 서버가 이미 `신규`로 보낸다.
- 판정 자체(서버의 up·down·none·new)와 C43 모양은 바꾸지 않는다.

## 7. 화면 상태와 흐름

| 부품 | 상태 | 비고 |
|---|---|---|
| PageHeader | 기본, 행동 없음, 설명 없음(설명 없는 화면은 이제 없음) | 글자 자식만 |
| HeroMetricCard | 일곱 상태 그대로 | 뼈대 높이도 136px 틀 |
| Sparkline | 기본(마지막 점), 호버·포커스(모든 점) | `tabIndex=0` |
| DeltaChip | up·down·none·new, 크게, 메모 있음 | 크게와 메모는 Popover 하나 |
| TintedBadge·StatusBadge | 엷음, 채움 | 모르는 의미는 중립 + "알 수 없음"(지금 규칙) |
| TableViewToggle | 표로 보기, 차트로 보기, 포커스 | 데이터 없음이면 부르는 쪽이 숨김 |
| GaugeCell | 값, 분모 0("—") | — |

## 8. 측정과 시험 범위 (뒤 단계로 넘김)

| 대상 | 시험 | 스토리 |
|---|---|---|
| 15개 화면 머리 순서·h1 하나·설명 | e2e(샘플 모드) | AC6.1.1 |
| 1920px에서 본문 폭 ≤ 1440px | e2e | AC6.1.2 |
| 넓은 표 첫 열 고정·가로 스크롤 | e2e | AC6.1.3 |
| 카드 안 순서, 숫자 밖 글자 두 줄 이하 | 단위 | AC6.2.1 |
| 스파크라인 폭 100%·32px·맨 아래·점 | e2e | AC6.2.2 |
| 카드 높이 같음·136px 이하(900·1280·1600 × ko·en) | e2e | AC6.2.3 |
| 칩 표기·색 | 단위(`delta-format` 입력→표시 표) | AC6.2.4 |
| 크게 규칙(999·1000·−1000, %p 제외) | 단위 | AC6.2.5 |
| 배지 무게 | 단위 | AC6.3.1 |
| 엷은 판 대비 4.5:1 × 라이트·다크 | 대비 시험(server) | AC6.3.2 |
| 사람 화면 출처 배지 모양 같음 | 단위 + 캡처 표(Build and Test) | AC6.3.3 |
| 표 변형·숫자 열 | 단위 | AC6.4.1 |
| 한 줄에 한 번 이유 | e2e(추적 목록) | AC6.4.2 |
| 게이지 한 줄 | e2e | AC6.4.3 |
| 1440px에서 열 안 잘림(조직 탐색 "소속") | e2e | AC6.4.4 |

- 기대값이 바뀔 기존 시험은 단언 수를 유지한다. 이 단계의 조사로 찾은 대상은 아래 표다. 코드 생성 첫 단계에서 각 파일의 `expect(` 수를 세고, 표 밖에서 바뀌는 시험이 나오면 더한다.

  | 무엇이 바뀜 | 시험 파일 |
  |---|---|
  | 폭(`/intents` ≤ 1280 → ≤ 1440, 900px 가로 스크롤 없음) | tests/e2e/u24-value-dashboard/value-dashboard.spec.ts, tests/e2e/u21-polish-spread/spread-polish.spec.ts, tests/u21-polish-spread/web/shell-width.test.tsx |
  | 이동 경로·머리·h1 | tests/u1-walking-skeleton/web/tree.test.tsx, tests/u3-hierarchy-people/web/{details,people,dashboard}.test.tsx, tests/u12-dashboard-hero/web/dashboard-layout.test.tsx, tests/u18-metric-cards-dashboard/web/dashboard.test.tsx, tests/u24-value-dashboard/web/dashboard-layout.test.tsx, tests/u14-polish-fixes/web/detail-header.test.tsx, tests/u4-decisions-time/web/helpers.ts, tests/e2e/u1-walking-skeleton/skeleton.spec.ts, tests/e2e/u3-hierarchy-people/hierarchy.spec.ts |
  | 추적 목록(이유 한 번, 게이지, 도입 전 배지) | tests/u9-traceability/web/trace-list.test.tsx, tests/u20-trace-chain/web/{not-yet-surfaces,trace-master-detail}.test.tsx, tests/u26-trace-before/web/{trace-list-row,unknown-fallback}.test.tsx, tests/e2e/{u9-traceability,u20-trace-chain,u26-trace-before}/*.spec.ts |
  | 다른 표(변형, 숫자 칸, "—") | tests/u1-walking-skeleton/web/intent-list.test.tsx, tests/u14-polish-fixes/web/{intent-list,app-shell}.test.tsx, tests/u19-explorer-master-detail/web/explorer-master-detail.test.tsx, tests/u3-hierarchy-people/web/org-assign.test.tsx, tests/u5-cost/web/cost-page.test.tsx, tests/u13-cost-report-charts/web/cost-charts.test.tsx, tests/u14-polish-fixes/web/share-bars-color.test.tsx, tests/u8-reports-analytics/web/reports.test.tsx, tests/u21-polish-spread/web/spread-tab.test.tsx, tests/u2-ingestion/web/settings.test.tsx, tests/u15-plugin-records/web/settings-kind.test.tsx, tests/u6-governance/web/versions-documents.test.tsx |
  | 배지 무게 | tests/u10-visual-kit/web/{decision-kind-badge,status-badge}.test.tsx, tests/u14-polish-fixes/web/kind-badge.test.tsx, tests/u27-feed-graph/web/feed-group-row.test.tsx, tests/u9-traceability/web/trace-tab.test.tsx, tests/u37-style-foundation/web/icons.test.tsx, tests/e2e/u28-visual-polish/visual-polish.spec.ts |
  | 엷은 판 색 선언 목록(css 선언 = 테마 값 쌍) | tests/u10-visual-kit/server/semantic-colors.test.ts, tests/u28-visual-polish/server/meaning-colors.test.ts |
  | 히어로 카드·스파크라인·칩 | tests/u10-visual-kit/web/hero-metric-card.test.tsx, tests/u18-metric-cards-dashboard/web/{metric-card,card-replacements}.test.tsx, tests/u12-dashboard-hero/web/hero-slot.test.tsx, tests/u25-report-chips/web/{report-cards,hero-slot}.test.tsx, tests/u22-value-kit/web/{delta-format.test.ts,DeltaChip.test.tsx}, tests/e2e/u12-dashboard-hero/dashboard-hero.spec.ts, tests/e2e/u25-report-chips/report-chips.spec.ts(카드 높이 144 → 136, "+2685%" → "크게 늘어남") |
  | 게이지 | tests/u10-visual-kit/web/trace-gauge.test.tsx(반원 게이지는 그대로라 바뀌지 않을 수 있음) |
- 진입 묶음: 공용 부품은 진입에 있다. 새 부품(`PageHeader`·`TintedBadge`·`GaugeCell`·`TableViewToggle`·표 도우미)과 화면 설명 문구 8쌍이 진입에 더해진다. 크기는 NFR 단계가 CI 숫자로 정한다(팀 관행). 지금 여유는 7,579B(U32 뒤, Node 22)다.

> 이 판은 자문 검토(NOT-READY, Major 5·Minor 7) 뒤에 고친 판이다(Guard Policy off). 고친 내용은 `rules.md` 머리말에 적었다. 4절 표 전부 목록과 8절 바뀔 시험 목록이 더해졌다.

## Assumptions & Open Questions

- [assumption] "17개 화면"은 관찰 캡처의 수이고, 시험 대상은 경로 15개다(3절 끝).
- [assumption] 칸 하나만의 이유 글자("가격 모름" 등)는 빈 칸이 아니라 값이라 "—"로 바꾸지 않는다(BR384.3).
- [assumption] 의사결정 검색의 결과 표는 목록 화면 표가 아니라 `container`로 둔다(BR384.1).
- [assumption] "오류"·"막힘" 상태는 지금 화면에 없다. `StatusBadge weight="filled"`는 준비만 하고, 그 상태를 그리는 단위가 쓴다.
- [assumption] 특이점·거버넌스 심각도 배지는 심각도 신호라 두 무게 표에서 뺐다(BR385.2). 요청자가 다르게 보면 Build and Test 캡처 때 고친다.
