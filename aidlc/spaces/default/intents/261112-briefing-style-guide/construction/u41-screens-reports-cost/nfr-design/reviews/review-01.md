## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-16
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u41-screens-reports-cost/nfr-design/performance-design.md > 2절 "상태 판정 위치"; logical-components.md > 비용 상태 판정, 도넛 조각 | `cost-chart-state.ts`를 `u5-cost/` 바로 아래(진입)로 옮기자는 설계다. 그런데 이 파일은 `./charts/donut-slices.ts`에서 `centsOf`를 가져온다(`src/web/u5-cost/charts/cost-chart-state.ts`의 import). `vite.config.ts`의 `isCostChartModule`은 `/src/web/u5-cost/charts/` 아래 모든 모듈을 `cost-charts` 청크로 보낸다. 그래서 진입이 `donut-slices.ts`를 정적으로 가져오게 되고, 지연 청크의 모듈이 진입 그래프에 끼어든다. 청크가 진입에 합쳐지거나 `check-bundle`의 청크 모양 검사가 깨질 수 있다. 논리 구성 요소 표는 `donut-slices.ts`를 "청크·진입"이라고 적었지만 vite 규칙 변경은 어디에도 없다. `tests/u14-polish-fixes/web/share-bars-color.test.tsx`와 U13 시험, `PATH_TARGETS`, `vitest-config.test.ts`가 이 파일의 지금 경로를 쓴다. 이 영향도 적히지 않았다. | `centsOf`(진입이 쓰는 최소 부분)를 `u5-cost/` 바로 아래 순수 파일로 옮기거나 `donut-slices.ts` 전체를 `charts/` 밖으로 옮긴다. 옮기면 PATH_TARGETS 경로와 가져오는 시험 경로 변경을 설계에 적고, 진입에 빠지는 모듈 목록과 `check-bundle`에서 판정하는 방법을 쓴다. `vite.config.ts` 규칙은 바꾸지 않아도 되는지, 바꿔야 하는지를 정한다. | New |
| R-02 | Major | performance-design.md > 2절 "비용 차트를 세 자리로 나누기"·"상태 판정 위치"; logical-components.md > 비용 컨테이너 셋, 도넛·선 | 일별 `/cost/daily` 요청과 일별 표가 어디서 사는지 설계가 비어 있다. 지금은 요청(`useChartRequest`)과 `DailyTable`(`DailyCostLine`의 `open` 상태)이 모두 `cost-charts` 청크 안에 있다. 기능 설계는 표 보기(일별 표)를 진입에 두고, 일별 요청이 불러오는 중이거나 실패하면 토글을 두지 않는다(`rules.md` 114·124행). 그래서 컨테이너 틀을 그리는 진입이 요청 상태를 알아야 한다. 또 `costChartState(summary, daily)`는 `no-record`(일별 `hasCostEver`)와 `unpriced-only` 문구의 `unknownCount`를 일별 응답에서 얻는다. 설계는 "`unpriced-only`는 지금처럼 도넛 자리가 그린다"고 하지만 도넛 자리는 일별 응답을 갖지 않는다. 요청을 진입으로 올리면 진입이 늘어나 +800B 몫(NFR8.411)에 그 몫이 들어 있는지도 확인되지 않았다. | 일별 요청, 일별 표, 토글 유무 판정, `unknownCount` 계산이 진입과 청크 중 어디에 있는지를 설계에 명시한다. 요청과 표를 진입의 `CostPage`로 올리고 차트 자리에는 데이터를 속성으로 넘기는 안이 기능 설계와 맞다. 그 경우 진입 증가분(요청 훅 호출, 표 열 정의, 문구)을 몫 표와 1단계 어림에 더하고, 일별 로딩·실패·재시도 id(`u5-chart-daily-*`)가 어느 쪽에 남는지도 쓴다. | New |
| R-03 | Major | security-design.md > 2절 NFR3.414; logical-components.md > 점 글자 색 | 점 글자 색 선택을 위해 그래프가 `useShell().theme`을 부른다. 그런데 `useShell()`은 `ShellProvider` 밖에서 예외를 던진다(`app-shell/shell-context.tsx` 101~105행). `tests/u4-decisions-time/web/graph.test.tsx`는 머리말에 "Rendered without the shell provider"라고 적었다. `u11` 그래프 시험 둘, `u27` 라벨 시험, `u40` graph-feed 시험, `u37` lazy 시험도 같은 방식이다. 이 시험들은 지금 그래프 파일이 `useShell`을 쓰지 않아서 통과한다(`DecisionGraph.tsx`·`GraphParts.tsx`에 `useShell` 없음). 설계는 영향받는 시험을 적지 않았고 팀 규칙은 기대값만 바꾸고 단언을 줄이지 않는 것이다. | `useShell` 대신 `ShellContext`를 예외 없이 읽는 방식(제공자가 없으면 `light`)이나 `body.awsui-dark-mode` 클래스 읽기를 택한다. 어느 쪽이든 제공자 없는 지금 시험이 그대로 통과함을 설계에 쓰고, 글자색 조정 시험은 제공자 안에서 따로 둔다. 선택한 방식이 모드 전환 때 다시 그려지는지도 쓴다. | New |
| R-04 | Minor | security-design.md > 2절 NFR3.411 vs performance-design.md > 5절 | 보안 설계는 e2e axe가 10회이고 모두 1440px이라고 하고, 성능 설계 5절 표는 12회다(B1 6, B3 2, B4 2, B6 2). 두 문서 숫자가 맞지 않는다. 시간 어림(로컬 12.5초, CI 34초)도 U40 실측(불러오기 8, axe 11, 13.1초)보다 axe가 한 번 많고 불러오기가 둘 적은데 더 짧게 잡았다. | 한 숫자로 맞추고(5절 표 12회 기준이 실제 묶음과 일치함), 시간 어림은 U40 실측에서 불러오기와 axe 단가를 나눠 다시 계산해 적는다. | New |
| R-05 | Minor | security-design.md > 2절 NFR3.414 | `MARK_TEXT_TONE` 표(아홉 × 두 모드)의 값이 "…는 짙은 색, … 다크 사람 5는 흰색 등"으로만 적혀 있다. 라이트의 사람 1·2·3·4·6·7·8 칸이 빠져 있고 사람 7이 두 모드 어디에도 없다. 개발자가 값을 추측해야 한다. | 아홉 칸 × 두 모드의 표(레인 토큰, 레인 색, 글자 톤, 대비)를 설계에 모두 적는다. 대비 시험은 이 표를 그대로 읽는다. | New |
| R-06 | Minor | security-design.md > 1절 NFR2.414 | 새 고정 색 `--atlas-mark-text-light`(흰색)와 `-dark`(`#0f141a`)는 이미 있는 `--atlas-g-mark-outline`(`#ffffff`)와 `--atlas-g-mark-text-on-auto`(`#000716`)와 같은 역할이다. 접두사(`--atlas-g-`)도 기존 그래프 중립색과 다르다. 토큰이 둘 늘면 진입 CSS가 늘고 300B 기준(1단계)을 덜 쓴다. | 기존 두 토큰을 재사용할 수 있는지(대비 4.5 이상이 유지되는지) 먼저 판정하고, 새로 만들 이유(`#0f141a`가 레인 색에서 더 큰 대비)를 적는다. 새로 만들면 `GRAPH_NEUTRAL_COLORS`와 접두사를 맞춘다. | New |
| R-07 | Minor | performance-design.md > 2절 "비용 차트를 세 자리로 나누기" | 세 자리가 같은 `import()` 함수를 쓰므로 청크는 한 번 받는다. 하지만 `LazyPlace`는 자리마다 `lazy(load)`를 만들고 재시도도 자리마다다. 청크 실패 때 단추가 셋이 나오고, 한 자리의 재시도가 성공해도 나머지 둘은 자기 단추를 누를 때까지 실패 문구로 남는다. 브라우저가 실패한 동적 import를 캐시하면 세 번 눌러야 할 수 있다. 또 `CostCharts.tsx`는 default export가 하나라서, 세 자리가 각각 도넛(모델)·도넛(에이전트)·선을 고르는 어댑터(`.then(m => ({ default: … }))`)와 각 자리의 `ChartMessages` 감싸기를 어떻게 하는지 쓰여 있지 않다. | 실패한 자리가 여럿일 때의 기대 동작(각자 재시도로 충분한지)과 어댑터 모양, `ChartMessages` 위치를 적고, 화면 시험에 "한 자리 재시도 성공 후 다른 자리 상태"를 더한다. | New |
| R-08 | Minor | logical-components.md > 머리 자리·내보내기 드롭다운; security-design.md > NFR3.412 | 머리 자리 `span`은 모든 탭에서 `PageHeader actions`에 남는다. 요약 탭이 아니면 빈 `actions`가 남아 간격과 axe(빈 요소)에 영향이 없는지 판정이 없다. 포커스 돌리기는 단추 ref가 있을 때만이어야 한다. 내보내는 동안 탭을 바꿔 `SummaryTab`이 사라지면 ref가 null이다. | 요약 탭이 아닐 때 `actions`를 두지 않는 조건(또는 빈 자리 간격이 0임을 e2e B2가 단언)을 적고, 포커스 돌리기에 ref null·마운트 해제 보호와 "사용자가 포커스를 옮겼으면 건드리지 않음"을 명시한다. | New |
| R-09 | Minor | performance-design.md > 1절 | 진입 몫 +800B는 새 컨테이너 셋·토글 셋·드롭다운·문맥·`ranking-share.ts`·문구 6쌍·토큰에 더해 위 Major 2의 일별 요청·표까지 진입에 오면 빠듯하다. 빼는 몫(약 −80B)은 어림일 뿐이다. 0·1단계 실측과 NFR8.412 순서가 있어 막는 장치는 있다. | 일별 요청·표 위치를 정한 뒤 몫 어림을 다시 적고, 800B를 넘을 때 줄이는 후보 순서를 이 설계에 적어 둔다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 히트맵 단계 대비 재계산(라이트 배경 #ffffff, 다크 #161d26, 글자 흰색/#0f141a, node로 계산, 파일 쓰기 없음) | 성능 설계 4절 표와 일치(라이트 3.21/4.37/6.10/8.59/12.23, 다크 3.23/4.62/6.61/9.61/12.99, 이웃 1.35 이상, 글자 7.20 등) | 히트맵 색 표는 맞다. 다섯 단계 모두 배경 3.0 이상, 이웃 1.3 이상, 글자(단계 3 이상) 4.5 이상이다. 단계 1~2에는 글자가 없다. |
| `vitest.config.ts` PATH_TARGETS 개수 / `vitest-config.test.ts` 기대값 | 지금 71개(`toHaveLength(71)`), 설계의 71 → 72 주장과 맞음 | 개수 변경과 시험 기대값 변경은 일치한다. |
| `eslint.config.js` 경계 메시지 | 52개 | 설계의 "52 그대로"와 일치한다. |
| `theme-values.ts` `fixed()` | 존재하고 `STYLE_THEME_VALUES`에 배열을 더하는 방식이다 | 새 고정 색을 넣을 자리는 있다. 단 새 배열을 `STYLE_THEME_VALUES`에 이어야 한다는 말이 설계에 없다. |

### Summary

히트맵 색 표와 PATH_TARGETS·eslint 숫자는 맞고, 내보내기 드롭다운의 포털 방식(자리가 없으면 지금 자리에 그림)과 포커스 규칙도 방향은 건전하다. 그러나 `cost-chart-state.ts` 이동이 `donut-slices.ts`를 통해 지연 청크를 진입으로 끌어들이고, 일별 요청·표의 위치가 정해지지 않았으며, 그래프의 `useShell()` 사용이 제공자 없는 기존 그래프 시험 여섯 개 안팎을 깨뜨리므로 Major 셋이어서 NOT-READY다. 이 셋을 고치면 개발자가 추측 없이 구현할 수 있다.
