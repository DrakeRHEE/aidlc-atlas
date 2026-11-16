# 기능 명세 — U41 u41-screens-reports-cost

> 입력:
> - `inception/units-generation/unit-of-work.md`(U41), `unit-of-work-story-map.md`, `inception/domain-design/components.md`(web-u8·web-u5·web-u4·visual-kit)
> - `inception/user-stories/stories.md` — 이 단위가 구현하는 스토리는 **US9.7·US9.8**(AC9.7.1~AC9.8.5)이다
> - `inception/requirements-analysis/requirements.md`(FR9.1, FR9.3, FR9.4), `inception/refined-mockups/mockups.md`(0.3, 9·10절), 스타일 가이드(SG-1·21·29~32·35·36, 2.2 표)
> - `functional-design-questions.md`(Q1~Q4 모두 A), `rules.md`(BR411~BR417), `frontend-components.md`
> - U37 기록의 넘김 항목(그래프 점 안 글자, 다크 모드 레인 색 위 흰 글자)
> - 지금 코드 조사(3절)

## 1. 범위

- 보고: 내보내기 `ButtonDropdown` 하나(SG-35), "직전 기간 대비" display · "기간 요약" metric(2.2 표), 컨테이너 사이 20px, 히트맵 5단계·범례·`TableViewToggle`(SG-32·29·36).
- 비용: 도넛 기본 + 비중 표는 표로 보기 안(SG-30), 조각 6 + 기타, `<synthetic>` → "기타(가격 모름)", 비중 막대 60%(SG-31), 순위 표 비중 막대(Q4 A), 일별 비용 `TableViewToggle`.
- 의사결정 그래프 점 안 글자의 색 대비(U37 넘김, Q3 A).
- 이 단위가 만들지 않는 것: 보고의 다른 탭(병목·품질·조직 비교·규칙 확산) 모양, 대시보드 히어로, 브리핑 내보내기(U45), 비용 필터.

## 2. 요청서·목업과 다른 점

- **AC9.7.5의 "이웃 단계와 3:1"은 "모든 단계가 배경과 3:1, 이웃 단계끼리 1.3:1"로 읽는다(Q2 A).** 이웃 단계끼리 모두 3:1이면 배경과 다섯 단계 사이에 3⁵ = 243배가 필요한데, 화면 대비의 최대치는 21:1이다. 값은 색에만 기대지 않고 숫자(단계 3 이상)·툴팁·화면 읽기 이름·표가 전한다(NFR3).
- **목업 9절의 "칸 안 첫 숫자 = 농도 단계"는 그리지 않는다.** 목업은 설명을 위해 단계를 숫자로 적었다. 화면에는 단계 숫자를 쓰지 않고, 범례(BR413.5)가 단계와 건수 범위를 잇는다.
- **순위 표에 비중 막대를 더한다(Q4 A).** AC9.8.4는 ShareBars만 말하지만 목업 10절은 순위 표에 막대를 그렸다. 비중 표가 표로 보기 안으로 들어가면 기본 화면에 막대로 읽을 곳이 없어지기 때문이다. 비중은 지금 응답의 금액으로 화면에서 계산한다(새 API 없음).
- **비용 차트 컨테이너를 셋으로 나눈다.** 지금은 컨테이너 하나에 도넛 둘과 일별 선이 있다. "표로 보기"가 컨테이너 머리에 하나씩 있어야 하므로(목업 0.3) 모델별 비중 · 에이전트별 비중 · 일별 비용 셋으로 나눈다.
- **`<synthetic>`만 이름을 바꾼다.** 기록의 내부 이름 가운데 지금 알려진 것은 `<synthetic>` 하나다(사용 기록 도구가 가격 없이 적음). 꺾쇠로 둘러싼 이름을 모두 바꾸는 일반 규칙은 두지 않는다. 모르는 이름을 숨기면 사람이 원래 이름을 찾을 수 없다.
- **"+3366%"는 이미 고쳐져 있다.** U38이 |변화율| 1000% 이상을 "크게 늘어남"으로 바꿨다(BR386.4). 이 단위는 보고 화면에서 시험으로 못박기만 한다.
- **비용 화면 컨테이너 간격은 이미 고쳐져 있다.** U37(BR372.4)이 고쳤고 e2e가 지킨다. 보고 화면은 아직 16px라 이 단위가 20px로 고친다(SG-1, 4장 관찰 "붙은 컨테이너"는 비용 줄이지만 같은 규칙).
- **그래프 점 안 글자 크기는 그대로다(Q3 A).** 글자 7단계 규칙보다 작지만 그림 요소로 본다. 대비만 고친다.
- **PDF·PNG의 그림 모양은 새 스타일을 따른다.** AC9.7.2의 "각 결과 파일은 지금과 같다"를 파일 이름·형식·쪽 나누기 규칙·밝은 모드·CSV·Markdown 내용이 같다는 뜻으로 읽는다. 기간 요약이 metric 크기로 바뀌므로 그림 속 숫자 크기는 화면과 같이 바뀐다(BR411.2).
- **내보내기 상태는 요약 탭에 그대로 두고, 페이지 머리에는 자리만 둔다.** 상태를 페이지로 올리면 요약 응답·보고 영역 ref·내보내기 함수를 모두 옮겨야 한다. 대신 요약 탭이 페이지 머리의 자리로 드롭다운을 포털해 그린다(BR411.1). 다른 탭에서는 지금처럼 내보내기가 없다.
- **비중 표의 틀과 표 보기는 진입에 둔다.** 표를 지연 청크 안에 두면 청크가 불러오는 중이거나 실패하거나, 금액 없는 행만 있는 기간(`unpriced-only`)에 표에 닿을 길이 없다. 그 기간에는 표가 "가격 모름" 행을 볼 유일한 자리다. 그래서 컨테이너·토글·비중 표는 진입, 도넛·선만 청크다(BR414.1).
- **AC9.8.4의 "막대 영역이 열 폭의 60% 이상"을 엄격하게 읽는다.** 막대 열이 표 영역 폭의 60% 이상이고, 막대 길이 그 열 폭 전체다(BR414.4, BR415.1). 글자 그대로라면 막대 길이 자기 열 폭의 60%이기만 하면 되지만, 그러면 좁은 열에서 막대가 여전히 짧다(SG-31 관찰).
- **순위 표의 맥락 열은 인텐트 칸의 보조 줄로 옮긴다.** 비중 열에 표 폭의 60%를 주면서 900px에서 가로 스크롤 없이 네 열이 들어가야 하기 때문이다. 내용은 그대로 보인다(BR415.1).
- **`<synthetic>`의 전/후 캡처는 시험으로 갈음한다.** 샘플 데이터에 이 행이 없어 샘플 모드 캡처로는 보이지 않는다. `shareName` 단위 시험과 가짜 응답의 화면 시험이 증거다(BR414.3).
- **보고 화면의 순서는 지금 그대로다(기간 요약 → 직전 기간 대비 → 히트맵).** 목업 9절은 직전 기간 대비를 위에 그렸다. 그런데 기간 요약은 PDF·PNG로 내보내는 보고 영역 안에 있고, 직전 기간 대비는 그 밖의 지연 청크다. 순서를 바꾸면 내보내기 영역을 나누거나 결과 파일이 바뀐다(AC9.7.2 "결과 파일은 지금과 같다"). 그래서 순서는 두고 숫자 크기만 2.2 표대로 맞춘다.

## 3. 지금 코드 (조사 결과)

| 대상 | 지금 | 위치 |
|---|---|---|
| 내보내기 | `ExportButtons`: 보통 `Button` 넷(PDF·PNG·Markdown·CSV, 시험 id `u8-export-<형식>`), 보고 영역 위·밖. 빈 상태에서는 그 안에 비활성 넷. 페이지 머리 `actions` 없음 | `u8-reports-analytics/SummaryTab.tsx:234-281`, `ReportsPage.tsx:263` |
| 내보내기 동작 | `exportAs` → CSV·Markdown은 진입 코드, PDF·PNG는 `import('./export/render.ts')`(지연, `report-export` 청크 경로 135,133B / 153,600B) | `SummaryTab.tsx:180-208`, `export/*` |
| 기간 요약 | `ColumnLayout columns={5}`의 MetricCard 다섯(numberSize 없음). Cloudscape는 `minColumnWidth` 없이 4열까지라 칸이 최소 폭이 되어 24px로 그려짐(코드 읽기) | `SummaryTab.tsx:85-108` |
| 직전 기간 대비 | TrendLine 여섯, `ColumnLayout columns={3}`, 지연 `report-charts`. 칩은 U22/U25 DeltaChip(U38 큰 변화 규칙) | `ReportCharts.tsx:64-96`, `TrendLine.tsx:46-89`, `app-shell/visual/delta-format.ts:77-121` |
| 보고 간격 | `SpaceBetween size="m"`(16px), 숨긴 알림 줄이 따로 된 자식 | `SummaryTab.tsx:242`, `ReportCharts.tsx:63` |
| 히트맵 | 7×24 격자, 칸 28×24px, 색 `series.value` 연속 불투명도(× 0.4), 모든 칸에 숫자, 툴팁 없음, 표는 `Button`으로 격자 아래에 더함, 지연 `report-charts`(경로 8,632B / 10,905B) | `heatmap/ActivityHeatmap.tsx`, `heat-model.ts:10-48` |
| 비용 차트 | 컨테이너 하나에 도넛 둘(모델·에이전트) + 일별 선, 지연 `cost-charts`(50,907B / 153,600B) | `u5-cost/charts/CostCharts.tsx:59-101`, `LazyCostCharts.tsx` |
| 도넛 조각 | 이름 있는 조각 9(모델)·8(에이전트) + 기타, 금액 없는 행은 빼고 셈 | `charts/donut-slices.ts:64-99`, `share-colors.ts:16-22` |
| 비중 표 | `ShareBars` 둘(모델·에이전트)이 순위 아래 따로 펼쳐짐(진입), 막대 길 고정 160px | `CostPage.tsx:193-217`, `ShareBars.tsx:29-111` |
| `<synthetic>` | 서버가 금액 없음 행으로 보냄, 화면은 이름 그대로("&lt;synthetic&gt;"), 샘플 데이터에는 없음 | `format.ts:32-36`, `server/u5-cost/ledger/summary.ts:166-188` |
| 순위 | 순위 · 인텐트 · 맥락 · 비용, `stickyColumns first 2`, 쪽 넘기기 20건, 막대 없음 | `u5-cost/Ranking.tsx:26-61` |
| 보고 탭 | 다섯 탭(요약·병목·품질·조직 비교·규칙 확산), Cloudscape Tabs는 활성 탭만 그림. 내보내기 상태(`summary`, `area`, `busy`, `announcement`, `exportAs`)는 모두 `SummaryTab` 안 | `ReportsPage.tsx:263-284`, `SummaryTab.tsx:180-281` |
| 비용 차트 상태 | `costChartState`: `no-record`·`zero`는 상자 하나, `unpriced-only`는 도넛 대신 문구, 청크 `u5-charts-loading`·`u5-charts-failed`, 일별 `u5-chart-daily-loading`·`-failed` | `charts/CostCharts.tsx:57-101`, `cost-chart-state.ts` |
| 그래프 점 글자 | 결정 글자 9, D 번호 7, 묶음 개수 11(100 이상 9). 글자 색은 `MARK_OUTLINE`(흰색 계열, 점 테두리와 같은 변수), 자율 점만 `MARK_TEXT_ON_AUTO`. 레인 색은 사람 1~8과 회색 `--atlas-g-auto` 둘뿐. SVG `viewBox` 1000 폭 | `u4-decisions-time/graph/DecisionGraph.tsx:631-674`, `GraphParts.tsx:27` |
| 진입 | 보고 SummaryTab·ExportButtons·CSV·Markdown, 비용 CostPage·ShareBars·Ranking은 진입. U41 몫 +400B(U40 코드 요약 몫 표), 지금 여유 6,056B(U40 뒤 Node 22·24 703,554B) | `vite.config.ts`, `scripts/check-bundle.mjs` |

## 4. 화면

### 4.1 보고 (1440px)

```
| 보고                                                   [내보내기 v] (h1) |
|                                         +-- PDF / PNG / Markdown / CSV -+ |
| +-- 기간 요약 ---------------------------------------------------------+ |
| | 완료 12 | 진행 중 3 | 경과 38.4 h | 비용 $2.9K | 결정 907   (metric) | |
| +---------------------------------------------------------------------+ |
|            20px                                                          |
| +-- 직전 기간 대비 ----------------------------------------------------+ |
| | 리드 타임 38.4 h            | 사람 차례 27.7 %          | ...  (display)| |
| | [▲ 12% 전주]                | [▼ 4.6%p 전주]            |              | |
| +---------------------------------------------------------------------+ |
|            20px                                                          |
| +-- 활동 히트맵 ----------------------------------------- [표로 보기] --+ |
| |      0  1  2 ... 23                                                  | |
| | 월  [ ][ ][▓▓ 12]...   (단계 3 이상 칸에만 숫자)                      | |
| | 적음 [1][2][3][4][5] 많음                                            | |
| +---------------------------------------------------------------------+ |
```

<!-- Text fallback: 보고 화면의 페이지 머리 오른쪽에 내보내기 드롭다운이 있고 PDF, PNG, Markdown, CSV 항목을 연다. 그 아래 기간 요약 카드 다섯(metric 크기), 직전 기간 대비 카드 여섯(display 크기, 변화 칩), 활동 히트맵이 20px 간격으로 쌓인다. 히트맵 머리 오른쪽에 표로 보기 단추가 있고, 칸은 다섯 단계 농도이며 단계 3 이상 칸에만 숫자가 보인다. 격자 아래에 적음에서 많음까지 다섯 견본의 범례가 있다. -->

### 4.2 비용 (1440px)

```
| +-- 모델별 비중 ------- [표로 보기] --+ +-- 에이전트별 비중 --- [표로 보기] --+ |
| |   (도넛, 조각 ≤ 6 + 기타)          | |   (도넛, 조각 ≤ 6 + 기타)          | |
| |   * Opus 5.5   $1,820  62%         | |   * developer  $900  31%           | |
| |   금액을 모르는 항목 1개는 표에만   | |                                    | |
| +-----------------------------------+ +------------------------------------+ |
|            20px                                                              |
| +-- 일별 비용 ----------------------------------------------- [표로 보기] --+ |
| |   (선 차트)                                                              | |
| +-------------------------------------------------------------------------+ |
|            20px                                                              |
| +-- 인텐트 비용 순위 -------------------------------------------------------+ |
| | # | 인텐트          | 비중 (표 폭의 60% 이상)                | 비용        | |
| | 1 | payments-v2     | ####################          41.2%    | $412.10     | |
| |   | billing · acme  |                                        |             | |
| +-------------------------------------------------------------------------+ |
```

표로 보기를 누르면 그 컨테이너 안에서 도넛이 비중 표로 바뀐다. 비중 표의 막대 길은 표 폭의 60% 이상이다. `<synthetic>` 행은 "기타(가격 모름)"이고 금액 "가격 모름", 비중 "—"다.

<!-- Text fallback: 비용 화면은 위에 모델별 비중과 에이전트별 비중 컨테이너가 나란히 있고, 각각 도넛(조각 여섯 개와 기타)을 기본으로 보이며 머리 오른쪽의 표로 보기로 같은 자리에서 비중 표로 바뀐다. 그 아래 일별 비용 선 차트 컨테이너도 표로 보기가 있다. 그 아래 인텐트 비용 순위 표는 인텐트, 비중 막대(열 폭의 60% 이상)와 비중 글자, 비용 열이다. 컨테이너 사이는 20px다. -->

### 4.3 히트맵 단계 색 후보 (BR413.2, 값은 NFR 단계가 다시 잼)

색상 226°, 채도 0.62로 상대 휘도를 정해 고른 값이다(`node -e`로 계산, 파일 쓰지 않음). "이전"은 단계 1은 배경, 그 밖은 바로 아래 단계와의 대비다. "글자"는 칸 안 숫자 글자 색(라이트 흰색, 다크 `#0f141a`)과의 대비이고, 숫자는 단계 3 이상에만 보인다.

| 단계 | 라이트 | 배경 | 이전 | 글자 | 다크 | 배경 | 이전 | 글자 |
|---|---|---|---|---|---|---|---|---|
| 1 | `#7a91e0` | 3.02 | 3.02 | — | `#3d60d1` | 3.06 | 3.06 | — |
| 2 | `#5675d7` | 4.27 | 1.41 | — | `#637eda` | 4.47 | 1.46 | — |
| 3 | `#3459cf` | 6.04 | 1.42 | 6.04 | `#889de3` | 6.45 | 1.44 | 7.03 |
| 4 | `#2644a4` | 8.59 | 1.42 | 8.59 | `#b4c1ed` | 9.53 | 1.48 | 10.39 |
| 5 | `#1b3073` | 12.23 | 1.42 | 12.23 | `#dae1f6` | 12.99 | 1.36 | 14.17 |

라이트 단계 1의 3.02는 여유가 작다. NFR 단계가 휘도를 조금 낮춰 3.1 이상으로 고른다.

## 5. 시험에 주는 영향 (기존 시험 이동)

| 대상 | 파일 | 바뀜 |
|---|---|---|
| 내보내기 | e2e `u8-reports-analytics/reports.spec.ts`(`download()` 도우미, 비활성 넷), `tests/u8-reports-analytics/web/reports.test.tsx`(`unavailable()` 도우미, `SummaryTab`을 따로 그림) | 단추 클릭 → 드롭다운 열고 항목 고르기. 넷이 비활성 → 드롭다운 비활성. 항목 시험 id는 Cloudscape가 `li`에 붙임. 화면 시험은 요약 탭만 그리므로 자리 없음 → 그 자리에 그림(BR411.1)으로 그대로 찾음. 결과 파일 단언은 그대로 |
| 기간 요약·직전 기간 대비 | `tests/u8-reports-analytics/web/reports.test.tsx`(카드 값), e2e `u18-metric-cards-dashboard/dashboard.spec.ts`(260~319행, 32 또는 24px) | 기간 요약 24px·직전 기간 대비 32px로 좁힘(단언 수 유지) |
| 히트맵 | `tests/u13-cost-report-charts/web/{heat-model,contrast,report-charts}.test.*`, e2e `u13-cost-report-charts/charts.spec.ts`(168칸 시간, 키보드, axe), `tests/u46-empty-states/web/reports.test.tsx`, e2e `u46-empty-states/empty-states.spec.ts` | 연속 불투명도 0.4 상한 → 단계 다섯, 모든 칸 숫자 → 단계 3 이상, 표 단추 → TableViewToggle, 표가 격자 아래 → 같은 자리 |
| 도넛 | `tests/u13-cost-report-charts/web/{donut-slices,cost-charts,cost-chart-state}.test.*`, `tests/u46-empty-states/web/cost.test.tsx`, e2e `u13-cost-report-charts/charts.spec.ts`(65~88행) | 조각 9·8 → 6, 컨테이너 하나 → 셋 |
| 비중 표·막대 | `tests/u5-cost/web/cost-page.test.tsx`(막대 `inlineSize` 93.3%·6.7%, `u5-share-model-diff`, 130행 `queryByTestId('u5-share-model')`), `tests/u14-polish-fixes/web/share-bars-color.test.tsx`, `tests/u28-visual-polish/web/share-colors.test.ts`, e2e `u28-visual-polish/visual-polish.spec.ts` | 비중 표가 표로 보기 안(표 변형 embedded, 머리 없음). 채움 %는 그대로, 막대 길 160px → 열 폭. 비중 표를 찾는 단언은 표 보기로 바꾼 뒤 찾음 |
| 비용 빈 상태 | `tests/u46-empty-states/web/cost.test.tsx`(`u5-share-model-empty`·`u5-share-agent-empty`), e2e `u46-empty-states/empty-states.spec.ts`(137행 근처) | 비중 표의 빈 상태는 표 보기 안. 표 보기로 바꾼 뒤 확인 |
| 순위 | `tests/u5-cost/web/cost-page.test.tsx`(순위 열), `tests/u38-shared-components/web/` 표 규칙 시험(고정 열) | 맥락 열 → 인텐트 칸 보조 줄, 비중 열 더함. 고정 열 2 그대로 |
| 그래프 글자 | `tests/u4-decisions-time/web/graph.test.tsx`("D 5" 글자) | 글자는 그대로, fill만 레인별 변수 |
| 준비 신호 | e2e `u5-cost/cost.spec.ts`(69·204행), `u14-polish-fixes/polish.spec.ts`(229행), `u37-style-foundation/spacing.spec.ts`(32행), `u18-metric-cards-dashboard/dashboard.spec.ts`(279행) | 비중 표 보임 기다림 → `u5-share-model-card` |
| 시연 장면 5 | `src/web/u7-demo/scenes.ts`(84행), `tests/u7-demo/web/highlight.test.tsx`, e2e `u7-demo/demo.spec.ts`(65행) | 강조 대상 → `u5-share-model-card` |
| `<synthetic>` | `tests/u5-cost/web/format.test.ts`(`shareName`) | 새 단언 |
| 그래프 점 글자 | 없음(새 대비 시험) | — |

- 기존 시험의 기대값이 바뀌면 이유를 코드 요약에 남기고 기대값만 고친다. 단언 수는 줄이지 않는다(팀 관행). 코드 계획 첫 단계가 위 파일의 단언 수를 센다.
- 그대로 녹색이어야 하는 것: 내보내기 결과 파일 내용(`export.test.ts`, `pages.test.ts`), 히트맵 168칸 그리기 시간(NFR1.45)과 키보드(한 Tab 자리, 화살표, 기억한 칸), 비용 차트 1초 그리기(NFR1.44), 비용 값 시험, U37 간격 e2e.

## 6. 시험 범위 (뒤 단계로 넘김)

| 대상 | 시험 | 스토리 |
|---|---|---|
| 내보내기 드롭다운 항목 넷·순서·비활성·불러오는 중, 결과 파일 그대로 | 화면, e2e | AC9.7.2 |
| 기간 요약 metric · 직전 기간 대비 display, 큰 변화 칩 | 화면, e2e | AC9.7.3, AC9.7.1 |
| 보고 컨테이너 간격 ≥ 20px | e2e | AC9.7.1 |
| 히트맵 단계 경계, 단계 3 이상 숫자, title, 범례, 표 전환 | 단위·화면 | AC9.7.4 |
| 히트맵 단계 색 대비(배경 3:1, 이웃 1.3:1, 글자 4.5:1, 라이트·다크) | 대비 | AC9.7.5 |
| 도넛 기본·표로 보기 전환, 조각 6 + 기타 합, `<synthetic>` 이름 | 단위·화면 | AC9.8.2, AC9.8.3 |
| 비중 표·순위 막대 열 ≥ 60% | e2e | AC9.8.4 |
| 비용 값 그대로 | 화면(기존) | AC9.8.5 |
| 그래프 점 글자 색 대비(레인 색 전부, 라이트·다크) | 대비 | U37 넘김 |
| axe 0건(라이트·다크): 보고(드롭다운 열림, 히트맵 격자·표), 비용(도넛·표 보기, 순위) | e2e | (팀 관행) |
| 캡처 전/후(1440·900, 라이트·다크) | Build and Test | AC9.7.1, AC9.8.1 |

## Assumptions & Open Questions

- [assumption] 진입 묶음: 비중 표(`ShareBars`)와 비용 컨테이너 틀·토글은 진입에 남는다(BR414.1, 도달성). 진입에 더해지는 것은 컨테이너 셋과 토글 셋, 순위 비중 열과 계산, 드롭다운·포털 자리, 기간 요약 속성, 새 문구 약 6쌍이다. 어림 +300~500B로 U41 몫 +400B 근처다. 공용 여유는 약 4,200B다(U40 코드 요약). NFR 요구가 잰다.
- [assumption] `report-charts` 청크 경로는 8,632B / 10,905B다. 히트맵 단계·범례·TableViewToggle이 더해도(어림 +300~500B) 한도 안이다. NFR 요구가 잰다.
- [assumption] ButtonDropdown 항목의 시험 id는 Cloudscape가 `li`에 붙인다(조사, 3.0.1407). 시험은 항목 글자나 역할로 고르는 쪽으로 옮긴다.
- [assumption] 순위 표의 비중은 기간 합계(`totalUsd`) 대비다. 순위에 보이지 않는 인텐트가 있어도 분모는 기간 합계라, 막대 합이 100%가 아닐 수 있다. 막대 옆 % 글자가 그 값을 보인다.
- [assumption] 히트맵 칸의 툴팁은 칸 안 `aria-hidden` 채움 요소의 `title`이다. 키보드 사용자는 칸의 화면 읽기 이름을 듣고, 격자 아래 포커스 줄에서 눈으로도 본다(BR413.3). Cloudscape Popover를 168칸에 다는 것은 그리기 시간(NFR1.45)에 부담이라 쓰지 않는다.
- [assumption] U41의 경계는 web-u8·web-u5에 web-u4(그래프 점 글자), web-u7(시연 장면 5), app-shell(히트맵·점 글자 색 토큰)이 더해진다. `unit-of-work.md`에 변경 메모를 남긴다.
