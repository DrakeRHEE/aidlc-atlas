## Review

**Verdict:** NOT-READY
**Reviewer:** aidlc-architecture-reviewer-agent
**Date:** 2026-11-07
**Iteration:** 1
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261107-screen-plugins/construction/u18-metric-cards-dashboard/functional-design/functional-spec.md > 4. 바뀌는 시험, Assumptions & Open Questions | 시연 장면 1 가정의 실패 방식이 틀렸다. `src/web/u7-demo/highlight.ts`는 `document.querySelector(selector)`로 찾는다. Cloudscape `ExpandableSection`은 접힌 내용도 DOM에 그대로 두고 `inert`만 건다(`expandable-section/internal.js`). 그래서 `dashboard-card-orgs`는 접혀 있어도 "찾아진다". 3초 뒤 'missing'이 되는 것이 아니라, 안 보이는 요소에 테두리를 두르고 "강조했다"고 안내한다. "못 찾으면 U18이 펼침 이벤트를 더한다"는 조건은 발동하지 않는다. 가이드는 U7 소유이고 `scenes.ts`는 선택자를 안정적으로 두는 규칙(BR56.2)이 있는데, "대시보드 쪽 이벤트로 펼친다"는 방식은 U7 코드와 U19와의 겹침도 풀지 못한다. 또 `tests/e2e/u7-demo/demo.spec.ts`와 `tests/u7-demo/web/highlight.test.tsx`가 이 선택자에 걸려 있다. | 장면 1의 처리를 가정이 아닌 규칙(BR)으로 정한다. 방법은 둘 중 하나다. (a) 장면 1의 강조 대상을 첫 화면에 보이는 요소(예: `dashboard-summary-line` 또는 hero 슬롯)로 바꾸고 `scenes.ts`·`demo.spec.ts`·`highlight.test.tsx`의 선택자 변경을 U7 몫 파일 수정으로 명시한다. (b) 접힌 영역의 펼침 상태를 장면 1에서 제어하는 방법을 정하고 U19와 몫을 나눈다. "보이는 요소가 강조되는가"를 확인하는 끝-끝 단언을 둔다. | New |
| R-02 | Major | functional-spec.md > 4. 바뀌는 시험; rules.md > BR116.1, BR118.4 | 시험 이동 범위가 "지난 대시보드 시험"으로만 적혀 과소하다. `dashboard-card-orgs`를 `toBeVisible()`로 화면 준비 신호처럼 쓰는 시험이 많다: `tests/e2e/u14-polish-fixes/polish.spec.ts`(4곳), `u13-cost-report-charts/charts.spec.ts`, `u5-cost/cost.spec.ts`, `u8-reports-analytics/reports.spec.ts`, `u6-governance/governance.spec.ts`, `u7-demo/demo.spec.ts`. 또 `u12-dashboard-hero/dashboard-hero.spec.ts`와 `hierarchy.spec.ts`는 `dashboard-card-*-value`와 `-link`를 첫 화면 기준으로 읽거나 클릭한다. `tests/u12-dashboard-hero/web/dashboard-layout.test.tsx`는 hero가 카드보다 앞이라는 배치를 단언하고, `tests/u5-cost/web/slots.test.tsx`는 `dashboard-card-orgs-value`를 읽는다. 접으면 이 모두가 보이지 않아 실패한다. "단언 수 유지" 규칙(BR118.4)을 지키려면 어떤 단언을 어디로 옮기는지 목록이 있어야 한다. 또 접힌 내용은 DOM에 남아 있어 비용·의사결정이 DOM에 두 번 존재한다. AC2.1.2 시험은 "보이는" 요소 기준이어야 한다. | 영향받는 시험 목록(파일·단언)을 표로 만든다. 각각 (1) 새 준비 신호(예: hero 또는 `dashboard-summary-line`), (2) 펼친 뒤 읽기, (3) 배치 단언 교체 중 하나로 지정한다. AC2.1.2와 첫 화면 중복 없음은 보이는 요소 기준 단언으로 정한다. 이유는 코드 요약에 남기는 규칙으로 적는다. | New |
| R-03 | Major | rules.md > BR118.3; frontend-components.md > 바꾸는 기존 카드 자리; traceability.json > AC3.1.1, AC3.1.3 | 카드 교체 목록이 현재 코드와 맞지 않고 AC3.1.1 대상 화면을 덮지 못한다. (1) `NumberSlots.tsx`와 `CostSlots.tsx`(`SummaryCard`)는 이미 U14에서 `MetricCard`로 그려지는데, "바꾼다"로 적혀 있다. 반대로 `awsui-value-large`로 직접 그리는 곳은 `IntentCostSlot.tsx`뿐이다. `awsui-key-label`을 직접 쓰는 곳은 `TrendLine`·`TraceSummaryLine`·`GovernanceSlots`와, 목록에 없는 `u5-cost/CostPage.tsx`(h2 key-label)다. (2) AC3.1.1은 비용·보고·프로젝트·팀 상세 화면을 말하는데, 비용 화면(`CostPage`)·보고 화면·프로젝트/팀 상세 카드는 파일 목록에도 시험 범위에도 없다. (3) AC3.1.3의 "모든 카드가 같은 값" 측정이 어느 화면을 도는지 정해지지 않았고, 공용 카드 하나만 쓰는지 지키는 린트·검사 규칙은 NFR 몫이라고만 미뤄져 있다. 그대로면 추적 대응이 OK로 표시돼도 일부 화면의 카드는 규격 밖에 남는다. | 화면별 카드 목록(파일, 지금 상태: 이미 MetricCard / 직접 그림 / 대상 아님, 바꾸는 부분)을 만든다. `CostPage`와 보고·프로젝트·팀 상세 카드를 포함하거나 제외 사유를 적는다. AC3.1.3 측정 시험이 도는 화면 목록과, 직접 그리기를 막는 확인 방식(린트 규칙 또는 시험) 중 이 단위가 맡는 것을 정한다. | New |
| R-04 | Minor | rules.md > BR115.3, BR117.1; functional-spec.md > 1. 대시보드 화면 흐름 | 1600×1000 합격선이 온보딩 카드 없이 측정되는지 적혀 있지 않다. 온보딩은 `intentCount`가 적으면 hero 위에 나타나(`onboarding.ts`) 줄을 밀어낸다. 요약 줄도 AC2.2.1에는 "미분류"가 없고 명세에는 있다. | BR115.3에 합격선은 온보딩이 없는 샘플 모드 기준이라고 적고, 온보딩이 있을 때의 기대(스크롤 허용 여부)를 한 줄 더한다. 요약 줄의 "미분류" 추가는 의도된 확장이라고 밝힌다. | New |
| R-05 | Minor | rules.md > BR118.1, Assumptions & Open Questions | 글자 크기 맞춤을 "컨테이너 쿼리 또는 측정 훅 중 작은 쪽"으로 코드 생성에 미룬다. 측정 훅은 카드마다 상태와 리사이즈 관찰자를 두어 진입 번들 여유(약 1.5 KB, NFR10)를 쓰고, 보조가 다음 줄로 가는 조건도 CSS만으로는 만들기 어렵다. 또 `ExpandableSection`이 진입 번들에 이미 들어 있는지 확인된 바 없다. | CSS 우선(컨테이너 쿼리, 28→24→20px 단계)을 기본으로 정하고 측정 훅은 쓰지 않는다고 적는다. `ExpandableSection` 추가에 따른 묶음 크기 검사 결과를 코드 생성의 확인 항목에 넣는다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 직접 읽기와 검색(Dashboard.tsx, slots.tsx, MetricCard.tsx, HeroMetricCard.tsx, 카드 파일, scenes.ts, highlight.ts) | 실행 도구 없음. 코드와 시험 참조를 확인함 | 위 세 Major의 근거다. 레이아웃 변경(제목, 온보딩, hero, 요약 줄, 최근 결정·조직 표, 접힌 영역)과 `Cards`·`useFilledSlots` 이동은 지금 Dashboard.tsx 구조와 일치한다. 값·의미 불변(NFR7)과 U16·U20 몫 분리는 규칙 문장으로는 타당하다. |

### Summary

레이아웃 규칙(BR115~BR117)은 지금 Dashboard.tsx와 맞고 값·test id 유지도 규칙에 있다. 그러나 시연 장면 1의 접힘 가정이 잘못된 전제이고, 첫 화면 카드에 기대는 시험이 훨씬 많으며, 카드 교체 목록이 코드 현황과 AC3.1.1 화면을 덮지 못한다. 세 항목을 정하면 구현할 수 있다.

**Verdict line:** NOT-READY
