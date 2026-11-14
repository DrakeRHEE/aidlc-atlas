## Review

**Verdict:** READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-14
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u46-empty-states/nfr-design/security-design.md > 2절 접근성 시험 범위, "비용(몫·도넛·일별)" 행 | 이 행은 "비용이 없는 기간"을 고르면 몫·도넛·일별 빈 자리를 e2e로 볼 수 있다고 적었다. 코드와 맞지 않는다. 비용이 없는 기간에서 `CostPage`는 `u5-empty-period`(MetricCard 안 `Box`)만 그리고, 몫 막대 둘(`ShareBars`)은 `hasCost`일 때만 그려진다. `CostCharts`는 `no-record`·`zero` 상태에서 차트 대신 `u5-charts-no-record`·`u5-charts-zero`를 그린다. 그래서 `cost.share`(막대 둘, 도넛 둘)와 `cost.daily`의 빈 칸은 이 방법으로 나타나지 않는다. 도넛과 일별은 요약은 비어 있지 않은데 차트 자료만 빈 드문 경우에만 보인다. "`u5-empty-period` 방식"은 U46 자리가 아닌 다른 요소를 가리킨다. | 이 행을 다시 쓴다. 이 자리들은 `page.route`로 비어 있는 일별·요약 응답을 만들어야 닿고, 막대 둘은 닿을 방법이 없을 수 있다. 닿는 것과 화면 시험으로만 확인하는 것을 나누고, 어느 쪽인지 코드 생성 첫 단계에서 확정한다고 적는다. 거버넌스·조직 지정 행도 같은 식으로, 코드에서 그 자리가 나타나는 조건을 확인한 뒤 적는다. | New |
| R-02 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u46-empty-states/nfr-design/security-design.md > 2절, "보고 탭" 행 | "기록이 없는 기간(예: 2024-01-01~01-07), U13 e2e가 같은 방법을 씀"이라고 적었다. U13 e2e(`charts.spec.ts`)는 `page.route`로 활동 응답을 가로채는 방식이다. `2024-01`은 U25 e2e에서 가짜 기간 객체로만 나온다. 보고 화면 기간 선택기가 그 범위를 받는지, 탭마다 빈 표가 나오는지는 확인되지 않았다. | 근거를 U13이 아니라 실제 선례(`page.route`로 가짜 응답)로 고쳐 쓴다. 기간 선택으로 닿는다고 보려면 선택기 입력 방식을 확인한 뒤 적는다. | New |
| R-03 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u46-empty-states/nfr-design/security-design.md > 4절 S7 | S7(e2e axe)에는 청크가 도착한 뒤에 검사한다는 조건이 없다. 청크 전에는 `empty-state-fallback`이 보이므로, `empty-state`(kit)를 기다리지 않으면 axe가 fallback 줄만 검사하고도 통과한다. 이 시험은 의미가 약해진다. | S7에 각 자리마다 `empty-state`(필요하면 `empty-state-title`)가 보일 때까지 기다린 뒤 axe를 돌리는 단계를 명시한다. 기대 test id도 적는다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u46-empty-states/nfr-design/performance-design.md > 3절 청크 표 | `cost-charts`의 "지금" 칸이 "(지금 값)"으로 비어 있다. 한도 153,600B는 `check-bundle.mjs`의 `150 * 1024`와 맞고, `governance-plugins`·`report-charts`·`plugin-spread`·`decision-graph` 한도도 맞는다. 그러나 "지금" 값이 없어서 +100B가 한도 안인지 이 표만으로는 확인되지 않는다. 또 `decision-graph` 9,290B와 `governance-plugins` 15,485B는 U38 뒤 실측이라고 했는데 출처가 없다. 이 리뷰에서는 `dist`가 없어 다시 재지 못했다. | `cost-charts`의 지금 값을 채우고 각 "지금" 값의 측정 출처(코드 요약 또는 check-bundle 줄)를 적는다. 한도에 가까운 청크가 없다는 것을 코드 생성 첫 측정으로 확인한다고 적는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u46-empty-states/nfr-design/performance-design.md > 3절, empty-states 대응 | 현재 `empty-state-messages.ts`는 17쌍이 주석을 빼고 단독 gzip 약 1,400B다. 키당 약 80B 안팎이라서, 설명 24개는 약 1.5~1.9KB다. 지금 2,006B에 더하고 자리 id를 더하면 약 3.7~4.0KB다. 4,096B에 매우 가깝다. 대응책인 "한국어 한 줄 30자 안"은 이미 25~35자인 설명에는 거의 줄일 거리가 없고, 영어 문구가 몫의 상당 부분이다. 절반 시점 기준 2,950B는 선형 보간(약 3,050B)보다 보수적이라 괜찮지만, 줄이는 방법이 사실상 하나뿐이다. | 줄이는 방법에 영어 문구 단축도 포함하고 자리 id 문자열 줄이기도 후보로 적는다. 절반 시점 숫자가 2,950B에 가까우면 바로 요청자에게 묻는 선택지(한도 조정 또는 청크 나누기)를 미리 준비해 둔다고 적는다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u46-empty-states/nfr-design/performance-design.md > 2절 진입 묶음 표 | "자리 id 24개: 0B, 타입만 진입에 있다"고 했다. 그런데 호출 15곳은 각각 `place="reports.quality"` 같은 문자열을 값으로 넘기므로 진입에 id 문자열이 들어간다. 이 값은 아래 "곳마다 40~60B" 안에 들어 있을 것으로 보이지만 표에는 명시되지 않았다. | 표에 호출 곳마다 `place` 문자열과 `testId` 문자열이 진입에 들어간다고 명시해 한 줄 설명을 정확하게 한다. 합계는 그대로 둬도 된다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261112-briefing-style-guide/construction/u46-empty-states/nfr-design/traceability.json > upstream_ids | `nfr-requirements/traceability.json`에는 NFR7(새 실행 의존 없음)과 NFR10(해당 없음)이 있는데, 이 단계 추적표에는 둘 다 없다. NFR2.463이 의존을 다루므로 실제 누락은 아니다. 다만 상위 ID가 줄어든 이유가 적혀 있지 않다. | NFR7을 NFR2.463/SC-4에 대응시키고, NFR10은 해당 없음으로 한 줄 적는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 정적 확인: `vite.config.ts` 청크 소속 | decision-graph는 `u4-decisions-time/graph/` 폴더(`LazyDecisionGraph.tsx` 제외)다. `timeline/`과 `outputs/`는 진입에 있다. `governance-plugins`는 `u6-governance/plugins-tabs/` 폴더 전체다. `plugin-spread`는 `u8/spread/`, `report-charts`는 `u8/heatmap/` 포함, `cost-charts`는 `u5-cost/charts/`다. `ShareBars.tsx`는 진입이다. | 기능 명세와 진입 15곳·지연 13곳(합 28) 분류가 맞다. |
| 정적 확인: `check-bundle.mjs` 한도 | empty-states 4,096, cost-charts 150×1024=153,600, report-charts 10,905, plugin-spread 4,096, governance-plugins 61,440, decision-graph 30,720 | 설계 표의 한도와 모두 맞는다. |
| 정적 확인: U28 시험 | `empty-state-places.test.ts`는 12개 id와 `toBe(12)`다. `empty-state-messages.test.ts`는 `toHaveLength(17)`이다. 현재 키는 5곳 own 제목×2 + 7 설명 = 17이다. | S1 36개, ✓ 셋(`people.unresolved`, `anomalies.none`, `orgs.unassigned`), S2 17→41(24 설명 추가)이 맞다. |
| 정적 확인: effect 불러오기·캐시·콘솔 | `LazyEmptyState`는 effect 안 고정 `import()`, 클로저 `loaded` 캐시, fallback test id `empty-state-fallback`, `console.warn('u28-empty-state-failed', place, error.name)`이고 kit의 ✓는 aria-hidden에 숨은 "좋은 상태" 글자가 함께 있다. | SC-5·SC-8과 NFR1.461 시험 설계(S4)가 코드와 맞다. |
| `npm run verify` / 번들 실측 | 실행하지 않음. 이 단계는 설계 산출물만 있고 코드가 없다. `dist`도 없어 진입·청크 바이트를 다시 재지 못했다. | 숫자는 기존 U38 뒤 실측을 믿은 것이다. 코드 생성에서 세 지점과 절반·전체 측정으로 확인한다. |

### Summary

NFR 요구는 모두 구체적인 설계 요소와 연결되어 있다. 진입 몫(+900B와 +1,500B 두 구간, Node 22 판정), empty-states 청크 절반 측정과 멈춤 규칙, S1~S8, 논리 구성 요소 25자리 포함은 실제 코드(청크 소속, 한도, 키 수, 효과 불러오기 방식)와 맞아서 구현할 수 있다. 가장 큰 문제는 비용 빈 자리를 "비용 없는 기간"으로 e2e에서 띄울 수 있다는 부정확한 가정이다(Major 1건). 이는 e2e 도달 범위 표를 고치면 해소되며 화면 시험 폴백이 이미 허용되므로 READY로 본다.
