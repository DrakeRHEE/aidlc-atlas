**Collaborator:** aidlc-architect-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 2
**Review class:** advisory
**Date:** 2026-11-09T23:12:50Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/rules.md > BR213.1 (절감 수식), BR211.2, BR214.1; functional-design-questions.md > 가정 2 | 절감 수식에서 기간이 어긋난다. `topFr.met`(상위 FR 달성 수)는 추적 단위(U9)의 누적 집계이고 `humanHours`는 최근 8주 창의 값이다. 규칙은 `(누적 FR × 기준선 시간 − 8주 사람 시간) × 단가`가 되어, 오래된 FR이 많을수록 사람 시간이 8주 밖으로 빠지며 절감이 부풀어 오른다. 가정 2는 "기간은 리드 문장·히어로와 같은 8주"라 하지만, 8주 창에 속한 FR 달성 수를 U9의 문에서 어떻게 얻는지는 어디에도 없다. C44의 U9 문은 "FR·NFR Met 수"만 준다. `intentKey` 범위일 때 사람 시간을 8주로 자를지 인텐트 전체로 잡을지도 정의가 없다. | FR 달성 수와 사람 시간이 같은 범위(조직 8주 창 또는 인텐트 전체)를 가리키도록 BR213.1에 범위 정의를 적는다. 8주 창의 FR 수를 U9 문이 줄 수 없다면 두 값 모두 누적 범위로 통일하든가, 절감만 인텐트 범위로 제한하고 이유를 기록한다. `intentKey` 범위의 시간 창(BR211.2)도 함께 확정한다. | Resolved (reviewer) |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/rules.md > BR215.3 (리뷰 지적 처리율) | 분모·분자 정의가 기존 데이터와 맞지 않는다. 규칙은 "처리(수락·수정·거절) 기록이 있는 비율"이라 하지만, 실제 `FindingDisposition.status`는 `accepted-risk`·`fix-requested`·`changed-after-review`·`approved-autonomously` 네 값과 알 수 없는 값(`dispositionKind`가 null)이다. 거절에 해당하는 값이 없다. 기록된 처분은 모두 status를 가지므로, 어느 값을 분자로 칠지 못 박지 않으면 비율이 항상 100%이거나 구현자마다 다른 값이 나온다. `dispositionsRaw`(읽지 못한 원문)를 분모에 넣을지도 불명확하다. | 분모(어떤 이벤트의 어떤 처분)와 분자(`dispositionKind` 중 어느 값, `fix-requested`·알 수 없는 값·`approved-autonomously`의 취급)를 기존 열거 값 이름으로 못 박는다. `dispositionsRaw`만 있는 승인은 분모에서 뺀다고 쓰고, FR4.3의 "수락/수정/거절" 문구와 실제 값의 대응을 표로 남긴다. | Resolved (reviewer) |
| R-03 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/rules.md > BR216.1; contract-summary.md > C40 leverage.delta, 열린 항목 "히어로 델타의 비교 기간 정의 (U23·U25)" | 계약 C40의 `leverage.delta`를 채우는 규칙이 없다. 계약은 비교 기간 정의를 U23·U25로 넘겼는데, BR216.1은 `goodDirection`만 정한다. 직전 기간이 무엇인지(직전 8주인지 전주인지), `pct` 계산식, 분모 불성립(`state: new`)·변화 없음(`none`)의 판정 기준이 FD 어디에도 없다. 개발자는 이 필드를 추측으로 구현해야 한다. | BR216.1 옆에 델타 규칙을 더한다: 비교 기간, `pct` 식, `new`·`none` 판정 조건, 지렛대 분모 0일 때의 응답. U25가 C47에서 같은 규칙을 쓰는 경우 공통 정의를 한 곳에 두고 서로 참조하게 한다. | Resolved (reviewer) |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/rules.md > BR213.1·BR213.7; entities.md > Baseline.hourlyRate | 단위 변환이 규칙에 없다. `hourlyRate`는 "통화의 주 단위(달러)"인데 C40의 `amountCents`와 basis의 "단가(cents)"는 센트다. ×100과 정수 반올림 방식이 없다. 시간 값도 히어로가 쓰는 밀리초에서 시간으로 바꾸는 단계와 반올림 위치가 규칙에 없다. KRW는 `currency-mismatch`로 끝나므로 센트 문제가 USD에 한정된다는 점도 적혀 있지 않다. | BR213.1에 `amountCents = round(savedHours × hourlyRate × 100)`처럼 변환과 반올림 위치를 쓴다. basis의 단가 항목도 같은 변환을 따르게 하고, 밀리초→시간 변환은 히어로와 같은 함수를 쓴다고 BR211.2에 못 박는다. | Resolved (reviewer) |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/rules.md > BR215.2 | "실명 승인자"와 "게이트 승인 이벤트"의 판정 조건이 말로만 있다. `personBasis`가 `mapping`·`git`·`unresolved` 셋이고 승인에는 `actorKind` 및 `autonomous` 하위 종류가 있는데, `git`으로 짐작된 사람을 실명으로 칠지, 자동 승인을 분모에 넣을지 정해져 있지 않다. | 기존 필드 이름으로 분모 조건(`kind`·`subkind`·`actorKind`)과 분자 조건(`personId`·`personBasis`)을 쓴다. | Resolved (reviewer) |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/functional-spec.md > W1 | `intentKey` 범위에서 규모·리드 조각·보증이 어떤 값이 되는지(예: 인텐트 하나에서 `completedIntents`, 사람 인원) 와 알 수 없는 `intentKey`의 404(`NOT_FOUND`, 계약 C40)가 규칙·워크플로에 없다. | W1 또는 규칙에 인텐트 범위의 조각 계산과 404 분기를 더한다. | Resolved (reviewer) |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/traceability.json > coverage | 사유가 유효한 N/A는 3건(AC2.2.3·AC3.1.3·AC5.2.1)이고 reverse N/A는 9건이다. 호출에서 말한 4건과 숫자가 다르다. AC5.1.3(델타 분모 불성립 표기)은 이 단위의 AC 목록에 없는데 C40 `delta`의 `new` 상태가 U23 몫이라 위 Major와 이어진다. 기능 설계 질문 파일의 근거 4건은 요구사항이 FD로 넘긴 항목을 빠짐없이 덮지만 AC1.1.1·AC2.1.1 갱신(요구사항 가정 L243)이 이 단위 산출물에 기록되지 않았다. | N/A 건수를 일치시키고, FD에서 확정되어 갱신해야 하는 AC(AC1.1.1·AC2.1.1·AC2.2.4·AC3.1.4)의 갱신 여부를 추적 파일에 기록한다. | Resolved (reviewer) |
| R-08 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/rules.md > BR216.2 / BR216.3 와 BR217.5 | `leverage.delta`는 직전 8주 창 비교로만 정의돼 있다. intentKey 범위의 지렛대는 그 인텐트 전체 기간이라 직전 8주 창이 없다. 이 범위에서 delta를 생략하는지, 어떻게 계산하는지 적혀 있지 않다. | BR216.3에 한 줄을 더한다. intentKey 범위에서는 delta 필드를 생략한다(또는 정한 방식으로 계산한다). | New |
| R-09 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/entities.md > AssuranceItem.pct 와 rules.md > BR215.1~215.4 | `pct`가 0~1 비율인지 0~100 백분율 값인지 적혀 있지 않다. 같은 응답의 `Delta.pct`는 백분율 값이고 기존 trace-rate 지표는 비율일 수 있어, 구현이 갈릴 수 있다. | AssuranceItem.pct의 단위(백분율 값 권장)를 명시하고, 기존 trace-rate를 재사용할 때의 변환을 한 줄로 적는다. | New |

> R-01 Reviewer note: BR213.1이 절감을 누적 범위(누적 상위 FR 달성 수, 같은 범위의 사람 시간 합)로 통일했고, intentKey 범위는 그 인텐트 전체 기간으로 정했다. BR213.8이 basis에 범위 항목을 넣어 8주 수치로 오해하지 않게 한다. W1·W2도 같은 말로 고쳐졌다.

> R-02 Reviewer note: BR215.3이 `DispositionKind` 네 값(accepted-risk, fix-requested, changed-after-review, approved-autonomously)과 `dispositionKind()`의 null(해석 불가)에 정확히 맞는다. 분자는 해석 가능한 항목, 분모는 모든 게이트 승인의 `findingDispositions` 항목이다. `dispositionsRaw`만 있는 승인은 분모에서 뺀다. 코드의 열거 값과 일치한다.

> R-03 Reviewer note: BR216.2가 비교 기간(직전 8주, 겹치지 않음)과 `pct` 식(백분율 값)을 정했고, BR216.3이 new/none/up/down 판정을 C40 `Delta` enum과 맞게 정했다.

> R-04 Reviewer note: 센트 변환(×100, half-up 정수 반올림)은 BR213.1과 BR213.7에, 밀리초→시간 변환은 BR211.2에(기존 상수 재사용, 반올림 없음) 적혔다. BR213.9가 KRW는 통화 불일치로 먼저 끝나 ×100에 닿지 않음을 밝혔다.

> R-05 Reviewer note: BR215.2가 필드 조건으로 적었다. 분모는 `subkind=gate`이고 `actorKind=human`인 승인, 분자는 그중 `personId`가 있고 `personBasis=mapping`인 수다. 코드의 `DecisionSubkind`(gate/autonomous), `ActorKind`, `PersonBasis`(mapping/git/unresolved)와 이름·값이 일치한다.

> R-06 Reviewer note: BR217.5가 알 수 없는 intentKey를 404 NOT_FOUND(C1 모양)로 정했고, 인텐트 범위의 각 조각 계산도 적었다. W1과 C40의 오류 규칙에 부합한다.

> R-07 Reviewer note: traceability.json의 reverse N/A 항목이 새 규칙(BR213.8, BR213.9, BR216.2, BR216.3, BR217.5)까지 늘었고, functional-spec.md에 "상류 AC 갱신" 절이 생겨 AC1.1.1, AC2.1.1, AC2.2.4, AC3.1.4, AC5.1.3의 확정 값을 기록했다.

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 코드 대조(`src/shared/contracts/decisions.ts`) | DispositionKind 네 값, `dispositionKind()`의 null, `DecisionSubkind`의 `gate`/`autonomous`, `ActorKind`, `PersonBasis`, `dispositionsRaw`가 모두 새 규칙과 일치 | R-02, R-05의 규칙이 실제 열거 값·필드 이름에 맞는다. |
| 계약 대조(`contract-summary.md` C40) | Delta enum, savings state enum, basis unit enum, 404 NOT_FOUND 규칙이 규칙과 일치 | 계약 위반 없음. |

### Summary

이전 검토의 지적 7건이 모두 해소됐고, 새 규칙은 실제 코드의 열거 값과 필드 이름에 맞는다. 남은 것은 Minor 2건(인텐트 범위의 delta 처리, 보증 pct 단위)으로 구현을 막지 않는다.

**Verdict:** READY
