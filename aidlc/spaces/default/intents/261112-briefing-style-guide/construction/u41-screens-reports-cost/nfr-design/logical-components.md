# 논리 구성 요소 — U41 u41-screens-reports-cost

> 입력: `construction/u41-screens-reports-cost/nfr-requirements/*.md`(검토 반영판), `functional-design/{functional-spec,rules,frontend-components}.md`, `nfr-design/{performance-design,security-design}.md`, 지금 코드(`vitest.config.ts` PATH_TARGETS 71, `eslint.config.js` 경계 메시지 52).

## 1. 구성 요소

| 구성 요소 | 파일 | 자리 | 바뀜 | 실패 범위 |
|---|---|---|---|---|
| 머리 자리 | `u8-reports-analytics/ReportsPage.tsx` | 진입 | `PageHeader actions`에 `span[data-testid=u8-header-actions]`, React 문맥으로 그 요소를 넘김 | 자리 없음 → 드롭다운이 지금 자리 |
| 내보내기 드롭다운 | `u8-reports-analytics/SummaryTab.tsx`(새 부품 이름은 코드 생성에서) | 진입 | `ButtonDropdown` + 숨긴 알림 줄을 자리로 포털. 상태(요약·영역 ref·busy·알림·`exportAs`)는 SummaryTab 그대로. 표(BR411.1)의 여섯 상황. 끝나면 단추로 포커스 | 요약 실패 → 비활성 |
| 기간 요약 | `SummaryTab.tsx` | 진입 | `minColumnWidth={160}`, `numberSize="metric"`(스켈레톤도) | 지금 그대로 |
| 직전 기간 대비 | `TrendLine.tsx` | 청크 `report-charts` | `numberSize="display"` | 지금 그대로 |
| 히트맵 단계 (순수) | `heatmap/heat-model.ts`(U13 소유) | 청크 `report-charts` | `heatStep`, `heatStepRanges`(빈 단계 `null`), `heatIntensity` 지움 | 순수 |
| 히트맵 | `heatmap/ActivityHeatmap.tsx` | 청크 `report-charts` | 머리 h2 + actions(사람 활동만, `TableViewToggle`), `data-step`, 채움 변수, 단계 3 이상 숫자, 채움 `span`의 `title`, 포커스 줄, 범례, 표 보기에서 격자 `hidden` | 실패·빈 → 토글 없음 |
| 색 토큰 | `app-shell/visual/semantic-colors.css`, `theme-values.ts`(`HEAT_COLORS` → `STYLE_THEME_VALUES`) | 진입 | `--atlas-g-heat-1`~`5`, `--atlas-t-heat-strong`(두 모드). 점 글자는 새 토큰 없음(지금 `--atlas-g-mark-outline`·`--atlas-g-mark-text-on-auto`) | — |
| 셸 모드 읽기 | `app-shell/shell-context.tsx` | 진입 | 새 `useShellTheme()` = `useContext(ShellContext)?.theme ?? 'light'`(예외 없음) | 제공자 밖 → light |
| 비용 보기 (새, 순수) | `u5-cost/cost-view.ts` | 진입 | `toCents`(지금 `donut-slices.ts`의 `centsOf`를 옮김), `costShell(summary)` → `no-record`·`zero`·`containers`, `rankingShare(intentUsd, totalUsd)` → `{ fill, text }` | 순수 |
| 비용 상태 판정 | `u5-cost/charts/cost-chart-state.ts`(그대로) | 청크 | 일별까지 보고 보기 안에서 다듬음(지금 함수) | 순수 |
| 비용 컨테이너 | `u5-cost/CostPage.tsx`(새 부품은 코드 생성에서) | 진입 | `costShell`이 `no-record`·`zero`면 지금 문구의 상태 상자 하나(id 그대로). 아니면 모델별·에이전트별(Grid s 6:6, `u5-share-model-card`·`-agent-card`) 틀 + h2 + `TableViewToggle`, 차트 보기는 지연 자리, 표 보기는 `ShareBars embedded`. 그 아래 일별 비용 지연 자리 | 청크 실패 → 그 자리만, 비중 표 보기 그대로 |
| 비용 지연 자리 | `u5-cost/LazyCostCharts.tsx` | 진입 | `loadCostCharts()`(성공만 기억) 하나를 쓰는 자리 셋. 이름 있는 내보내기 하나를 고름. 시험 id `u5-chart-<model\|agent\|daily>-chunk-loading`·`-failed`. 자리마다 따로 다시 시도 | 자리마다 |
| 도넛·일별 | `u5-cost/charts/CostCharts.tsx`, `CostShareDonut.tsx`, `DailyCostLine.tsx` | 청크 `cost-charts` | `ModelDonutView`·`AgentDonutView`(컨테이너·제목 없는 보기, 같은 키로 일별 응답을 나눠 받아 `unpriced-only` 등 문구), `DailyCostCard`(틀·h2·`TableViewToggle`·선·일별 표·일별 요청) | 지금 그대로 |
| 도넛 조각 (순수) | `charts/donut-slices.ts`(U13 소유), `share-colors.ts` | 청크·진입 | 이름 있는 조각 최대 6. `centsOf`는 `cost-view.ts`에서 다시 내보냄 | 순수 |
| 이름 (순수) | `u5-cost/format.ts` `shareName` | 진입 | `<synthetic>` 정확 일치 갈래 | 순수 |
| 비중 표 | `u5-cost/ShareBars.tsx` | 진입 | `variant="embedded"`, 머리 없음, 막대 열 `width: '60%'`, 막대 길 = 열 폭 + 바탕, 이름 열 `wrapLines` | 지금 그대로 |
| 순위 | `u5-cost/Ranking.tsx` | 진입 | 순위 · 인텐트(맥락 보조 줄) · 비중(`width: '60%'`, 막대 + `rankingShare` 글자) · 비용, 고정 열 2, 쪽 넘기기 그대로 | 지금 그대로 |
| 점 글자 색 | `u4-decisions-time/graph/{DecisionGraph,GraphParts}.tsx` | 청크 `decision-graph` | `MARK_TEXT_TONE` 표(테마 × 아홉 레인, security-design.md 2절 값), `useShellTheme()`, 결정 점·묶음 원 글자 fill | 지금 그대로(제공자 없는 시험 포함) |
| 시연 장면 5 | `u7-demo/scenes.ts` | 진입 | 강조 대상 `u5-share-model-card` | 지금 규칙(못 찾으면 `onMissing`) |

- 경계(NFR11.411): U5는 U8·U4를 가져오지 않는다. U8은 U5를 가져오지 않는다. U4 그래프는 app-shell(토큰 이름, `useShell`)만 쓴다. 새 ESLint 경계 메시지는 없다(52 그대로).
- 문구: 새 키는 `u5.share.synthetic`, `u5.ranking.column.share`, `u5.share.modelTitle`·`agentTitle`(지금 비중 표 머리 문구를 컨테이너 머리로 옮기면 새 키가 필요 없을 수 있음), `u8.heatmap.legend.fewer`·`more`·`step`·`stepNone`이다. 지우는 키는 히트맵·일별 선의 "표 닫기"와 쓰지 않게 된 내보내기 묶음 이름표다. 이름은 코드 생성에서 지금 규칙으로 확정한다.

## 2. 시험 배치와 커버리지 (NFR9.411~9.414)

| 경로 | 소유 | 목표 | 시험 |
|---|---|---|---|
| `src/web/u5-cost/cost-view.ts`(새) | U41 | 95% | `tests/u41-screens-reports-cost/web/cost-view.test.ts`(server 프로젝트의 `.ts`): `toCents`(지금 `centsOf` 시험과 같은 경우), `costShell` 세 갈래, `rankingShare` 갈래 전부 |
| `heatmap/heat-model.ts` | U13(그대로) | 95% | U13 `heat-model.test.ts`에서 `heatIntensity` 단언을 `heatStep`·`heatStepRanges` 단언으로 옮기고 더함(경계·max 0·1·2·3·5·100). U13 단독 실행 ≥ 95% |
| `charts/donut-slices.ts` | U13(그대로) | 95% | U13 `donut-slices.test.ts`의 9·8 단언을 6으로, 범주 5·6·7·12와 기타 합 단언을 더함. U13 단독 실행 ≥ 95% |
| `charts/cost-chart-state.ts` | 지금 그대로(경로 목표 밖) | — | U13 `cost-chart-state.test.ts` 그대로 |

- PATH_TARGETS 71 → **72**이다. `tests/u10-visual-kit/server/vitest-config.test.ts`의 개수 기대값도 함께 바꾼다.
- 러너: server 프로젝트에 `tests/u41-screens-reports-cost/web/**/*.test.ts`, web 프로젝트에 `tests/u41-screens-reports-cost/web/**/*.test.tsx`를 더한다(U40 방식).
- 화면 시험(`tests/u41-screens-reports-cost/web/`): 드롭다운(상황 여섯, 포털·자리 없음, 포커스), 기간 요약·직전 기간 대비 클래스와 스켈레톤, 큰 변화 칩, 히트맵(data-step, 숫자 보임, title 위치, 포커스 줄, 범례, 머리 h2, 토글·상태), 비용 컨테이너(상태 표 여섯 줄, 제목 하나, 표 보기, 청크 실패에도 표), 순위(열·보조 줄·막대·글자), `<synthetic>` 가짜 응답, 점 글자 fill.
- 대비 시험(server 프로젝트 `.ts`): 히트맵 단계 다섯 × 두 모드(배경·이웃·글자, 단계 1 ≥ 3.1), 점 글자 아홉 × 두 모드(선택 표의 쪽 ≥ 4.5). 값은 두 토큰 파일에서 읽는다(U37 대비 시험 방식).
- e2e: `tests/e2e/u41-screens-reports-cost/reports-cost.spec.ts`(performance-design.md 5절, 폭 판정은 NFR9.414).
- 기존 시험 이동: 기능 설계 5절 표에 다음을 더한다. 비용 지연 자리 id(`u5-charts-loading`·`-failed` → 모델 자리 id), 비중 표를 찾는 단언(표 보기로 바꾼 뒤), U46 비용 빈 상태(표 보기 안), 순위의 맥락 열 단언(인텐트 칸 보조 줄). 그래프 시험은 `useShellTheme`이 제공자 없이도 동작하므로 바뀌지 않는다(라이트 기본). 코드 계획 첫 단계가 파일별 `expect(` 수를 세고, 코드 요약에 전/후를 적는다.

## 3. 기능 설계와 다른 점 (NFR Design에서 정함)

- 점 글자 색은 지금 고정 토큰 둘과 청크 안 선택 표다(BR417.1 `change:`). 새 토큰이 없다.
- 비용 지연 자리를 셋으로 나누고 시험 id를 자리마다 둔다. 일별 비용 컨테이너는 틀째 청크다(BR414.1 `change:`).
- 비용 상태는 진입 `costShell`(요약)과 청크 `costChartState`(일별까지) 두 겹이다. `cost-chart-state.ts`는 옮기지 않고, `centsOf`를 진입 `cost-view.ts`로 옮긴다.
- 내보내기가 끝나면 조건을 갖춘 때 드롭다운 단추로 포커스를 돌린다.
- 순위 비중·비용 상태·센트 계산은 새 순수 파일 `cost-view.ts`다(PATH_TARGETS 72).
- 그래프는 `useShell()` 대신 예외 없는 `useShellTheme()`을 쓴다.
