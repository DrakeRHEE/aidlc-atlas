# 화면 부품 — U41 u41-screens-reports-cost

> 입력: `functional-spec.md`(2~5절), `rules.md`(BR411~BR417), `inception/refined-mockups/mockups.md`(0.3, 9·10절), 지금 코드(functional-spec.md 3절), U38 부품(`MetricCard`, `TableViewToggle`), U40 `MetricCard numberSize`, U37 토큰.

## 1. 부품과 바뀜

| 부품 | 위치(소유) | 바뀜 | 규칙 |
|---|---|---|---|
| 보고 페이지 머리 | `src/web/u8-reports-analytics/ReportsPage.tsx` | `PageHeader actions`에 빈 자리 `span`(`u8-header-actions`)을 두고 React 문맥으로 넘김 | BR411.1 |
| 내보내기 드롭다운 | `u8-reports-analytics/SummaryTab.tsx`(지금 `ExportButtons` 자리, 부품 이름은 코드 생성에서) | `ButtonDropdown` 항목 넷(`EXPORT_FORMATS`). 상태는 SummaryTab에 그대로 두고 자리로 `createPortal`, 자리가 없으면 지금 자리에. 숨긴 알림 줄도 함께. 보고 영역 위 단추 묶음과 빈 상태의 비활성 단추 지움 | BR411.1·411.2 |
| 기간 요약 | `SummaryTab.tsx` `ReportArea`, `SummarySkeleton` | `ColumnLayout text-grid columns={5} minColumnWidth={160}`(스켈레톤도), 카드 `numberSize="metric"` | BR412.1 |
| 직전 기간 대비 | `u8-reports-analytics/TrendLine.tsx`(지연 `report-charts`) | 카드 `numberSize="display"` 밝힘 | BR412.1·412.2 |
| 보고 쌓기 | `SummaryTab.tsx`, `ReportCharts.tsx` | `SpaceBetween l` | BR412.3 |
| 히트맵 단계 (순수) | `u8-reports-analytics/heatmap/heat-model.ts` | `heatStep(count, max)` 0~5, `heatStepRanges(max)` 단계별 건수 범위(빈 단계 `null`). 지금 `heatIntensity` 없앰 | BR413.1·413.5 |
| 히트맵 | `heatmap/ActivityHeatmap.tsx`(지연 `report-charts`) | 컨테이너 머리 `Header h2` + actions(사람 활동만 토글, `TableViewToggle`). 칸 채움 `var(--atlas-g-heat-<n>)`(불투명), 단계 3 이상 숫자(`--atlas-t-heat-strong`), 채움 요소 `title`, 포커스 줄 `u8-heatmap-focus`, 격자 아래 범례, 표 보기에서 격자 `hidden` | BR413.2~413.5 |
| 단계 색 | `app-shell/visual/semantic-colors.css`, `theme-values.ts` | `--atlas-g-heat-1`~`5`, `--atlas-t-heat-strong`(라이트·다크) | BR413.2 |
| 비용 컨테이너 셋 | `u5-cost/CostPage.tsx`(진입) | 모델별 비중(`u5-share-model-card`), 에이전트별 비중(`u5-share-agent-card`)은 Grid `{ default: 12, s: 6 }`, 일별 비용은 전체 폭. 각 `Container` + `Header h2` + `TableViewToggle`. 차트 보기는 지연 자리, 표 보기는 진입의 `ShareBars`·일별 표. 상태 표 BR414.1. 순위 아래 `ShareBars` 둘 지움 | BR414.1 |
| 도넛·일별 선 | `u5-cost/charts/CostCharts.tsx`·`LazyCostCharts.tsx`(지연 `cost-charts`) | 컨테이너 없이 보기 내용만 내보냄(도넛 하나·일별 선). 도넛의 `Box h3` 제목 지움 | BR414.1 |
| 도넛 조각 (순수) | `charts/donut-slices.ts`, `share-colors.ts` | 이름 있는 조각 최대 6(모델·에이전트) + 기타 | BR414.2 |
| 이름 | `u5-cost/format.ts` `shareName` | `<synthetic>` → `u5.share.synthetic` | BR414.3 |
| 비중 표 | `u5-cost/ShareBars.tsx` | 표 변형 `embedded`, 자기 머리 없음. 막대 열 `width` 60%, 막대 길 = 열 폭, 엷은 바탕. 시험 id 그대로 | BR414.1·414.4 |
| 순위 | `u5-cost/Ranking.tsx` | 순위 · 인텐트(맥락은 보조 줄) · 비중(막대 + 글자, `width` 60%) · 비용. 고정 열 2, 쪽 넘기기 그대로. 비중은 순수 함수(센트, 소수 한 자리, <0.1%, —) | BR415.1 |
| 그래프 점 글자 | `u4-decisions-time/graph/DecisionGraph.tsx`·`GraphParts.tsx`(지연 `decision-graph`), 토큰 파일 | 글자 크기 그대로, 글자 fill은 레인 인덱스로 `--atlas-t-mark-person-1`~`8`·`--atlas-t-mark-auto`. `MARK_OUTLINE`·`MARK_TEXT_ON_AUTO` 그대로 | BR417.1 |
| 시연 장면 5 | `src/web/u7-demo/scenes.ts` | 강조 대상 `u5-share-model-card` | BR416.2 |

- 모든 글자는 React 글자 자식이다. 새 색 값은 두 토큰 파일에만 두고, 간격·글자 크기는 U37 토큰만 쓴다(NFR12). 새 실행 의존이 없다.
- 경계: U5는 U8·U4를 가져오지 않는다. U8의 히트맵은 app-shell 색 토큰만 쓴다. `ShareBars`는 진입의 `CostPage`가 그린다.

## 2. 상태와 데이터

- 보고: 지금 요청(C17 요약, C33 차트) 그대로다. 드롭다운의 비활성은 지금 "활동 없음" 판정, 불러오는 중은 지금 `busy` 상태에서 온다.
- 히트맵: 지금 응답의 칸 건수 그대로다. 단계와 범위는 순수 함수가 화면에서 계산한다. 표 보기 상태는 부품 안의 상태 하나다.
- 비용: 지금 응답(`CostSummary`, 일별 요청) 그대로다. 도넛·비중 표·일별 표는 같은 응답을 쓴다. 컨테이너마다 표 보기 상태가 따로 있다(화면을 떠나면 차트로 돌아감).
- 순위 비중: `Ranking` 행의 금액(센트) ÷ `totalUsd`(센트). 합계가 0이거나 없으면 막대를 그리지 않고 % 자리에 "—"다.

| 화면 | 불러오는 중 | 빈 | 실패 |
|---|---|---|---|
| 보고 드롭다운 | 요약 불러오는 중에는 비활성 | 활동 없음 → 비활성 | 요약 실패 → 비활성, 내보내기 실패 알림(지금 그대로). 다른 탭에서는 없음(BR411.1 표) |
| 히트맵 | 지금 그대로, 표 토글 없음 | 지금 빈 상태(U46), 표 토글 없음 | 지금 실패 줄 + [다시 시도], 표 토글 없음 |
| 비용 컨테이너 셋 | BR414.1 상태 표 | BR414.1 상태 표 | BR414.1 상태 표(표 보기는 청크와 상관없이 닿음) |

## 3. 상호작용

| 동작 | 결과 |
|---|---|
| [내보내기 ▾] → 항목 | 그 형식으로 파일 받기(지금 그대로), 성공 알림 한 줄 |
| 히트맵 [표로 보기] | 같은 자리에서 표로 바뀜, 포커스는 단추에 남고 알림 한 줄(U38) |
| 히트맵 칸에 마우스 | 채움 요소의 `title`로 "요일 시 건수" |
| 히트맵 칸 키보드 | 지금 그대로(한 Tab 자리, 화살표, 기억한 칸). 포커스한 칸의 글이 격자 아래 포커스 줄에 보임 |
| 비용 컨테이너 [표로 보기] | 같은 자리에서 도넛 ↔ 비중 표, 선 ↔ 일별 표 |
| 순위 인텐트 링크 | 지금 그대로 |

## 4. 접근성

- 드롭다운은 Cloudscape `ButtonDropdown`의 키보드·역할 그대로다. 항목 이름은 지금 단추 문구다.
- 히트맵 단계는 색만으로 전하지 않는다. 칸의 화면 읽기 이름과 표가 값을 전하고, 단계 3 이상은 숫자가 보인다. 범례 견본은 화면 읽기 글자로 단계와 범위를 말한다.
- 비중·순위 막대는 장식(`aria-hidden`)이고 % 글자가 값을 전한다.
- 그래프 점 글자는 레인 색과 4.5:1 이상이다. 점의 화면 읽기 이름은 그대로다.
- axe는 등급과 상관없이 0건이다(라이트·다크).

## 5. 문구 (ko / en, 새 것과 바뀐 것)

| 자리 | ko | en |
|---|---|---|
| 내보내기 드롭다운 | 내보내기(지금 `u8.export.label`) | Export |
| `<synthetic>` | 기타(가격 모름) | Other (price unknown) |
| 히트맵 범례 양끝 | 적음 / 많음 | Fewer / More |
| 히트맵 범례 견본(화면 읽기) | 단계 {step}: {from}~{to}건 | Level {step}: {from}–{to} |
| 히트맵 범례 빈 단계(화면 읽기) | 단계 {step}: 해당 없음 | Level {step}: none |
| 히트맵 포커스 줄 | (칸 이름과 같은 글, 새 문구 없음) | (same) |
| 모델별 비중 머리 | 모델별 비중(지금 비중 표 머리 문구) | By model |
| 에이전트별 비중 머리 | 에이전트별 비중(지금 문구) | By agent |
| 순위 비중 열 머리 | 비중 | Share |

- 그대로 쓰는 문구: 내보내기 항목 넷(`u8.export.*`), 히트맵 칸 이름(`heatCellParts`), 표로 보기(U38), 도넛·비중 표·일별 표의 지금 문구, "기타".
- 쓰지 않게 되는 문구("표 닫기" 등 히트맵·일별 선의 단추 문구)는 다른 곳에서 쓰지 않으면 지운다(ko·en 쌍 시험도 맞춤).
