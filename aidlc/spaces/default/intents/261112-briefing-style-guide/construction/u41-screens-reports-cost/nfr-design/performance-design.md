# 성능 설계 — U41 u41-screens-reports-cost

> 입력: `construction/u41-screens-reports-cost/nfr-requirements/{performance-requirements,security-requirements,tech-stack-decisions,nfr-requirements-questions}.md`(검토 반영판, Q1 A: 진입 몫 +800B), `functional-design/functional-spec.md`·`rules.md`(BR417.1 `change:` 포함), 지금 코드(`vite.config.ts`의 `cost-charts`·`report-charts`·`decision-graph` 규칙, `scripts/check-bundle.mjs`, `u5-cost/{CostPage,LazyCostCharts,ShareBars,Ranking}.tsx`, `charts/{CostCharts,cost-chart-state}.ts(x)`, `u8-reports-analytics/{ReportsPage,SummaryTab}.tsx`, `heatmap/{ActivityHeatmap.tsx,heat-model.ts}`, `app-shell/{shell-context.tsx,LazyPlace.tsx}`).

## 1. 진입 묶음 (NFR8.411, NFR8.412, NFR8.414)

| 단계 | 하는 일 | 기록 |
|---|---|---|
| 0 | 고치기 전 `npm run build` + check-bundle(Node 26·22·24) | 기준(U40 CI 수정 `93f5283` 뒤, Node 22·24 약 703,5xxB 예상) |
| 1 | 색 토큰만 넣은 빌드(히트맵 단계 다섯·숫자 글자, 두 모드) | 토큰 몫(어림 약 200B). 300B를 넘으면 원인을 적음. 점 글자 색은 지금 고정 토큰 둘(`--atlas-g-mark-outline` 흰색, `--atlas-g-mark-text-on-auto` `#000716`)을 다시 써서 새 토큰이 없다(security-design.md 2절) |
| 2 | 나머지 변경 뒤 빌드 | 순변화 ≤ +800B(Node 22·24). 넘으면 NFR8.412 순서로 줄이고, 그래도 넘으면 멈추고 물음 |

- **진입에 더해지는 것**: 모델·에이전트 컨테이너의 틀과 토글 둘, 순위 비중 열과 새 순수 파일 `cost-view.ts`(옮긴 `toCents`·`costShell`·`rankingShare`), 드롭다운과 머리 자리 문맥, 기간 요약·스켈레톤 속성, `useShellTheme`(app-shell, 수십 B), 새 문구 약 6쌍, 히트맵 색 토큰(두 모드). 일별 비용 컨테이너는 틀째 지연 청크에 있다(2절).
- **줄일 거리가 더 필요할 때의 순서**(NFR8.412 뒤): (4) 비용 컨테이너 틀 둘을 한 부품으로, (5) 범례 문구를 짧게. 그래도 +800B를 넘으면 멈추고 묻는다.
- **진입에 남는 것(바뀌지 않음)**: `ShareBars`(도달성, BR414.1), CSV·Markdown 내보내기, `ButtonDropdown`·`Grid`(이미 진입).
- **진입에서 빠지는 것**: 보고 영역 위 단추 묶음과 빈 상태 단추(어림 −80B), 쓰지 않게 된 문구.
- **남는 여유**: U41이 공용 여유에서 400B를 쓰므로 공용 여유는 약 3,800B다. 뒤 단위 몫 표(U36 +400, U42 +500, U43 +400, U44 +128, U45 0)는 그대로다.

## 2. 지연 청크 (NFR8.413, NFR1.412)

| 청크 | 바뀜 | 한도 | 어림 |
|---|---|---|---|
| `report-charts` | 히트맵 단계·범례·포커스 줄·머리 h2·`TableViewToggle` 사용, `heat-model.ts`의 `heatStep`·`heatStepRanges` | 10,905B | 8,632B → 약 9,000~9,150B |
| `cost-charts` | 컨테이너·제목·상태 상자 일부가 진입으로 나감. 도넛 하나와 일별 선을 따로 내보냄. 조각 6 | 153,600B | 50,907B에서 조금 줄어듦 |
| `decision-graph` | 레인·모드별 점 글자 색 선택 표(아홉 × 둘), 묶음 원 글자, `useShellTheme` 사용 | 30,720B | 9,659B → 약 9,800B |
| 내보내기 경로 | 바뀌지 않음 | 153,600B | 135,133B |

- **비용 차트를 세 자리로 나누기**: 지금 `LazyCostCharts`(진입) 한 자리가 `charts/CostCharts.tsx`를 부른다. 이것을 같은 청크를 부르는 자리 셋으로 나눈다. 모델 도넛 보기, 에이전트 도넛 보기, 그리고 일별 비용 컨테이너 전체(틀·토글·선·일별 표·일별 요청)다. 세 자리는 모듈 수준의 같은 불러오기 함수 `loadCostCharts()`를 쓴다. 이 함수는 성공한 약속만 기억하고, 실패하면 기억을 지워 다음 호출이 다시 받는다. 각 자리는 `() => loadCostCharts().then((m) => ({ default: m.ModelDonutView }))`처럼 이름 있는 내보내기 하나를 골라 `LazyPlace`에 넘긴다(`AgentDonutView`, `DailyCostCard`도 같음). 그래서 청크는 한 번 받는다. 청크가 실패하면 세 자리가 저마다 실패 글과 [다시 시도]를 보인다. 한 자리의 다시 시도가 성공해도 다른 자리는 자기 [다시 시도]를 누를 때까지 실패 글로 남는다. 그때는 모듈이 이미 받아져 있어 바로 그려진다. 이 동작은 받아들인다(자리끼리 신호를 주고받는 코드를 두지 않음).
- **일별 비용은 틀째 청크 안이다**: 일별 표와 일별 요청은 지금 청크 안에 있다. 표 보기를 진입으로 올리려면 일별 요청도 진입으로 올려야 해 진입이 커진다. 일별 표는 청크가 받아져야 생기는 데이터라 도달성 문제가 없다(비중 표는 진입의 요약 응답을 쓰므로 진입에 둠). 그래서 일별 비용 컨테이너의 틀·토글·선·표·요청은 모두 청크다(rules.md BR414.1 `change:`).
- **자리마다 시험 id**: 지금 `u5-charts-loading`·`u5-charts-failed`는 자리 하나의 id였다. 자리가 셋이 되면 같은 id가 셋이 되어 시험의 `getByTestId`가 깨진다. 그래서 `u5-chart-model-chunk-loading`·`-chunk-failed`, `u5-chart-agent-chunk-…`, `u5-chart-daily-chunk-…`로 나눈다. 일별 선의 데이터 요청 id(`u5-chart-daily-loading`·`-failed`)는 그대로다. 지금 id를 쓰던 시험은 모델 자리의 id로 옮긴다(단언 수 유지).
- **상태 판정 위치**: `charts/cost-chart-state.ts`는 옮기지 않는다. 이 파일은 `charts/donut-slices.ts`의 `centsOf`를 가져와, 진입으로 옮기면 지연 청크 모듈을 진입이 정적으로 가져오게 된다. 대신 두 겹으로 판정한다.
  - 진입(새 순수 파일 `u5-cost/cost-view.ts`의 `costShell(summary)`): 요약 응답만으로 셋 가운데 하나를 고른다. `!hasCostEver`이면 `no-record`, 합계 센트가 0이고 `hasUnpriced`가 아니면 `zero`, 그 밖은 `containers`다. 앞의 둘이면 진입이 지금 문구(`u5.empty.noClaude`·`u5.empty.noneInPeriod`)로 상태 상자 하나를 그린다. 지금 시험 id(`u5-charts-no-record`·`u5-charts-zero`)도 그대로다.
  - 청크(지금 `costChartState`): 일별 응답까지 보고 각 보기 안에서 다듬는다. 도넛 보기는 일별 요청과 같은 자원 키로 일별 응답을 나눠 받는다(U30 `useResource`의 같은 키는 요청 하나). 그래서 `unpriced-only`(금액 있는 행 없음, 일별의 알 수 없는 건수)는 도넛 자리가 지금 문구로 그리고, 요약과 일별이 어긋나는 드문 경우(요약은 기록이 있다는데 일별은 없다는 경우)도 그 자리 안에서 지금 문구로 그린다.
  - 진입의 합계 센트 계산은 `cost-view.ts`의 `toCents`다. 지금 `donut-slices.ts`의 `centsOf`를 이 파일로 옮기고, `donut-slices.ts`는 `export { toCents as centsOf } from '../cost-view.ts'`로 이름을 그대로 내보낸다. 그래서 청크의 가져오기와 U13 시험이 그대로다. 진입 모듈을 청크가 가져오는 것은 허용된다(반대만 막힘).
- **시간(NFR1.411·1.412)**: 청크 하나를 세 자리가 나눠 받으므로 받는 시간은 지금과 같다. 컨테이너 틀·표 보기는 진입이라 청크와 상관없이 바로 그린다. 비용 차트 1초 e2e(NFR1.44)는 그대로 판정한다.

## 3. 히트맵 (NFR1.411)

- `heatStep(count, max)`는 칸마다 상수 시간(`ceil`)이고, 지금 `heatIntensity`를 바꿔 끼운다. 168칸 그리기 100ms(NFR1.45, 세 번 중앙값)는 그대로다.
- 칸 채움은 불투명 색 변수(`var(--atlas-g-heat-<n>)`)다. 지금의 `opacity` 계산은 없어진다. 칸 안 숫자는 단계 3 이상일 때만 그린다(DOM이 줄어듦).
- 포커스 줄은 격자의 지금 포커스 상태(기억한 칸)에서 글을 만든다. 새 이벤트 처리를 더하지 않는다.
- 범례는 `heatStepRanges(max)`로 한 번 계산한다(최댓값이 바뀔 때만).

## 4. 히트맵 단계 색 (확정 후보, NFR3.413)

functional-spec.md 4.3 후보에서 라이트 단계 1의 여유를 넓혀 다시 골랐다. 색상 226°·채도 0.62이고, 상대 휘도 목표(라이트 0.28·0.19·0.122·0.072·0.036, 다크 0.15·0.235·0.36·0.545·0.75)로 고른 값이다. `node -e`로 쟀고 파일은 쓰지 않았다. 글자는 단계 3 이상에서만 보인다.

| 단계 | 라이트 | 배경 | 이전 | 글자(흰색) | 다크 | 배경 | 이전 | 글자(#0f141a) |
|---|---|---|---|---|---|---|---|---|
| 1 | `#748cde` | 3.21 | 3.21 | — | `#4264d3` | 3.23 | 3.23 | — |
| 2 | `#5473d7` | 4.37 | 1.36 | — | `#6581db` | 4.62 | 1.43 | — |
| 3 | `#3458cf` | 6.10 | 1.40 | 6.10 | `#8b9fe4` | 6.61 | 1.43 | 7.20 |
| 4 | `#2644a4` | 8.59 | 1.41 | 8.59 | `#b4c2ee` | 9.61 | 1.45 | 10.47 |
| 5 | `#1b3073` | 12.23 | 1.42 | 12.23 | `#dae1f6` | 12.99 | 1.35 | 14.17 |

다섯 단계 모두 배경과 3.1 이상, 이웃 1.3 이상, 글자 4.5 이상이다. 대비 시험이 이 값을 두 토큰 파일에서 읽어 다시 잰다. 코드 생성에서 값을 바꾸면 시험이 판정한다.

## 5. e2e 시간 (NFR9.412)

| 묶음 | 불러오기 | axe |
|---|---|---|
| B1 보고 1440: 드롭다운 열기·키보드, 숫자 크기, 컨테이너 간격, 히트맵 다섯 단계 단언·범례·포커스 줄·표 보기 | 1 | 6(요약+드롭다운 열림, 히트맵 격자+포커스 줄, 히트맵 표 보기 × 두 테마) |
| B2 보고 다른 탭: 드롭다운 없음 | 1 | 0 |
| B3 비용 1440 기본: 도넛 둘·선·순위 막대 열 비율 | 1 | 2 |
| B4 비용 표 보기: 비중 표 막대 열 비율, 일별 표 | 0(같은 화면) | 2 |
| B5 비용 900: 순위·비중 표 비율, 가로 스크롤 없음, 긴 이름 가짜 응답 | 2 | 0 |
| B6 비용 `unpriced-only`(가짜 응답): 차트 문구 + 표 보기의 `<synthetic>` 행 | 1 | 2 |
| 합 | 6 | 12 |

- 어림은 U40 실측으로 한다(불러오기 8회·axe 11회, 로컬 13.1초). U41은 불러오기 6회·axe 12회다. 비용 화면의 axe가 표가 많은 화면이라 더 오래 걸릴 수 있어 로컬 12~15초, CI 33~41초(× 2.73)로 넓게 잡는다. 60초 선 안이다. NFR 요구 NFR3.411의 다섯 묶음을 두 테마로 모두 덮는다(보고 요약·드롭다운, 히트맵 격자·표, 비용 기본, 비용 표 보기, 비용 `unpriced-only`).
- 한 명세 `tests/e2e/u41-screens-reports-cost/reports-cost.spec.ts`, `test.use({ channel: 'chromium' })`, `watchProblems`. 언어·테마는 U39·U40처럼 `GET /settings` 가짜 응답과 `PUT /settings` 가로채기로 바꾼다.
- 화면·단위 시험은 약 5~10초 는다(Vitest Duration).
