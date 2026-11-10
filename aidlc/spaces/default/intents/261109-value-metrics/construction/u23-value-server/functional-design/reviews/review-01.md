**Collaborator:** aidlc-architect-agent

### Review

**Reviewer:** aidlc-architecture-reviewer-agent
**Iteration:** 1
**Review class:** advisory
**Date:** 2026-11-09T23:06:52Z
**Verdict Dictated:** no

### Findings

| ID | Severity | Location | Finding | Required action | Status |
|---|---|---|---|---|---|
| R-01 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/rules.md > BR213.1 (절감 수식), BR211.2, BR214.1; functional-design-questions.md > 가정 2 | 절감 수식에서 기간이 어긋난다. `topFr.met`(상위 FR 달성 수)는 추적 단위(U9)의 누적 집계이고 `humanHours`는 최근 8주 창의 값이다. 규칙은 `(누적 FR × 기준선 시간 − 8주 사람 시간) × 단가`가 되어, 오래된 FR이 많을수록 사람 시간이 8주 밖으로 빠지며 절감이 부풀어 오른다. 가정 2는 "기간은 리드 문장·히어로와 같은 8주"라 하지만, 8주 창에 속한 FR 달성 수를 U9의 문에서 어떻게 얻는지는 어디에도 없다. C44의 U9 문은 "FR·NFR Met 수"만 준다. `intentKey` 범위일 때 사람 시간을 8주로 자를지 인텐트 전체로 잡을지도 정의가 없다. | FR 달성 수와 사람 시간이 같은 범위(조직 8주 창 또는 인텐트 전체)를 가리키도록 BR213.1에 범위 정의를 적는다. 8주 창의 FR 수를 U9 문이 줄 수 없다면 두 값 모두 누적 범위로 통일하든가, 절감만 인텐트 범위로 제한하고 이유를 기록한다. `intentKey` 범위의 시간 창(BR211.2)도 함께 확정한다. | New |
| R-02 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/rules.md > BR215.3 (리뷰 지적 처리율) | 분모·분자 정의가 기존 데이터와 맞지 않는다. 규칙은 "처리(수락·수정·거절) 기록이 있는 비율"이라 하지만, 실제 `FindingDisposition.status`는 `accepted-risk`·`fix-requested`·`changed-after-review`·`approved-autonomously` 네 값과 알 수 없는 값(`dispositionKind`가 null)이다. 거절에 해당하는 값이 없다. 기록된 처분은 모두 status를 가지므로, 어느 값을 분자로 칠지 못 박지 않으면 비율이 항상 100%이거나 구현자마다 다른 값이 나온다. `dispositionsRaw`(읽지 못한 원문)를 분모에 넣을지도 불명확하다. | 분모(어떤 이벤트의 어떤 처분)와 분자(`dispositionKind` 중 어느 값, `fix-requested`·알 수 없는 값·`approved-autonomously`의 취급)를 기존 열거 값 이름으로 못 박는다. `dispositionsRaw`만 있는 승인은 분모에서 뺀다고 쓰고, FR4.3의 "수락/수정/거절" 문구와 실제 값의 대응을 표로 남긴다. | New |
| R-03 | Major | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/rules.md > BR216.1; contract-summary.md > C40 leverage.delta, 열린 항목 "히어로 델타의 비교 기간 정의 (U23·U25)" | 계약 C40의 `leverage.delta`를 채우는 규칙이 없다. 계약은 비교 기간 정의를 U23·U25로 넘겼는데, BR216.1은 `goodDirection`만 정한다. 직전 기간이 무엇인지(직전 8주인지 전주인지), `pct` 계산식, 분모 불성립(`state: new`)·변화 없음(`none`)의 판정 기준이 FD 어디에도 없다. 개발자는 이 필드를 추측으로 구현해야 한다. | BR216.1 옆에 델타 규칙을 더한다: 비교 기간, `pct` 식, `new`·`none` 판정 조건, 지렛대 분모 0일 때의 응답. U25가 C47에서 같은 규칙을 쓰는 경우 공통 정의를 한 곳에 두고 서로 참조하게 한다. | New |
| R-04 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/rules.md > BR213.1·BR213.7; entities.md > Baseline.hourlyRate | 단위 변환이 규칙에 없다. `hourlyRate`는 "통화의 주 단위(달러)"인데 C40의 `amountCents`와 basis의 "단가(cents)"는 센트다. ×100과 정수 반올림 방식이 없다. 시간 값도 히어로가 쓰는 밀리초에서 시간으로 바꾸는 단계와 반올림 위치가 규칙에 없다. KRW는 `currency-mismatch`로 끝나므로 센트 문제가 USD에 한정된다는 점도 적혀 있지 않다. | BR213.1에 `amountCents = round(savedHours × hourlyRate × 100)`처럼 변환과 반올림 위치를 쓴다. basis의 단가 항목도 같은 변환을 따르게 하고, 밀리초→시간 변환은 히어로와 같은 함수를 쓴다고 BR211.2에 못 박는다. | New |
| R-05 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/rules.md > BR215.2 | "실명 승인자"와 "게이트 승인 이벤트"의 판정 조건이 말로만 있다. `personBasis`가 `mapping`·`git`·`unresolved` 셋이고 승인에는 `actorKind` 및 `autonomous` 하위 종류가 있는데, `git`으로 짐작된 사람을 실명으로 칠지, 자동 승인을 분모에 넣을지 정해져 있지 않다. | 기존 필드 이름으로 분모 조건(`kind`·`subkind`·`actorKind`)과 분자 조건(`personId`·`personBasis`)을 쓴다. | New |
| R-06 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/functional-spec.md > W1 | `intentKey` 범위에서 규모·리드 조각·보증이 어떤 값이 되는지(예: 인텐트 하나에서 `completedIntents`, 사람 인원) 와 알 수 없는 `intentKey`의 404(`NOT_FOUND`, 계약 C40)가 규칙·워크플로에 없다. | W1 또는 규칙에 인텐트 범위의 조각 계산과 404 분기를 더한다. | New |
| R-07 | Minor | aidlc/spaces/default/intents/261109-value-metrics/construction/u23-value-server/functional-design/traceability.json > coverage | 사유가 유효한 N/A는 3건(AC2.2.3·AC3.1.3·AC5.2.1)이고 reverse N/A는 9건이다. 호출에서 말한 4건과 숫자가 다르다. AC5.1.3(델타 분모 불성립 표기)은 이 단위의 AC 목록에 없는데 C40 `delta`의 `new` 상태가 U23 몫이라 위 Major와 이어진다. 기능 설계 질문 파일의 근거 4건은 요구사항이 FD로 넘긴 항목을 빠짐없이 덮지만 AC1.1.1·AC2.1.1 갱신(요구사항 가정 L243)이 이 단위 산출물에 기록되지 않았다. | N/A 건수를 일치시키고, FD에서 확정되어 갱신해야 하는 AC(AC1.1.1·AC2.1.1·AC2.2.4·AC3.1.4)의 갱신 여부를 추적 파일에 기록한다. | New |

### Validation Tool Results

| Tool | Result | Interpretation |
|---|---|---|
| 기존 코드 대조 (`src/shared/contracts/value-metrics.ts`, `decisions.ts`, `u8-reports-analytics/index.ts`) | 히어로 `human-share`의 분자는 대기 시간, 분모는 경과 시간으로 BR211.1·211.2와 일치한다. 문 인터페이스(DecisionsDoor·CostDoor·GovernanceDoor·DirectoryDoor)에 `timeline(intentKey)`가 있어 승인자·처분을 읽을 수 있으나, 8주 창의 FR 달성 수를 주는 U9 값은 코드·계약에서 확인되지 않았다. | 수식 ①(지렛대)은 정합. 절감(기간)·보증 ③(열거 값)은 위 Major로 이어진다. |
| 설계 수준·개인정보 | 구현 코드 없음, BR217.3에 개인정보·원문 금지 규칙 있음. 상태 enum(`unset·estimated·currency-mismatch·non-positive`)과 basis 항목(`labelKey·raw·unit`)은 C40과 일치. | 이상 없음. |

### Summary

지렛대 수식과 계약 모양, 보안 규칙은 상류와 맞지만, 절감 수식의 기간 불일치, 보증 ③의 분자 정의 부재, `leverage.delta` 규칙 부재 세 가지가 구현자의 추측을 부른다. 단위 변환과 범위 정의도 보완해야 한다.

**Verdict:** NOT-READY
