**Collaborator:** aidlc-product-agent

## Review

**Reviewer:** aidlc-product-lead-agent
**Iteration:** 1
**Review class:** advisory

### 확인한 대응 관계

- **FR 덮임**: requirements.md의 하위 FR 44개(FR1.1~FR12.2, FR2.1a·FR3.2a 포함)가 모두 `stories.md`의 어느 스토리 괄호 목록과 `traceability.json` coverage에 있다. 스토리가 없는 FR도, FR 없는 스토리도 없다. NFR1~NFR11은 NFR5만 US2.3에 잇고 나머지는 Deferred로 두었으며 이 처리는 단계 경계상 타당하다.
- **합격 기준 이관**: FR5.4(→AC5.3.2), FR6.1 ①②③(→AC6.1.1~3), FR6.4(→AC6.3.2~3), FR7.3(→AC7.2.2), FR8.1(→AC8.1.1~2), FR9.1(→AC9.1.1), FR9.2(→AC9.2.1)가 측정 가능한 형태 그대로 옮겨졌다. FR2.1a(→AC2.1.2~4), FR3.2a(→AC3.2.1~4), FR6.4도 빠짐없이 들어갔다.
- **FD 열린 질문 9건**: 걸린 AC 10곳이 모두 "(FD 열린 질문 n — 확정 뒤 갱신)"으로 표시되었고 확정 부분(형태·불변식·합격 기준)만 단언한다. R-11("추적 기록" 정의)은 US6 Assumptions에 FD 전달 항목으로 적혔다.
- **독립성·형식**: 순서 의존 스토리가 없고(US2.2는 미입력 안내, US7.1은 배치 순서로 단독 시험 가능), 28개 스토리·68개 AC가 모두 Given/When/Then이며 배우·행동·가치가 있다. 요구에 없는 기능을 새로 만든 흔적은 없다.
- 전체적으로 엔지니어링이 FD로 넘어가는 데 막히는 결함은 없다. 아래는 기준을 몇 줄 더하면 풀리는 보완 사항이다.

### Findings

**Prior findings**

| ID | Now | Severity | Note |
|---|---|---|---|

**New findings**

| ID | Severity | Location | Finding | Required action |
|---|---|---|---|---|
| R-1 | Major | aidlc/spaces/default/intents/261109-value-metrics/inception/user-stories/stories.md > US2.2 (AC2.2.1) | 절감액을 어떻게 계산하는지가 요구사항(FR2.2)에도 스토리에도 없고, FD로 넘긴 열린 질문 9건에도 들어 있지 않다. AC2.2.1은 "추정한 절감액이 보인다"만 말해서, QA가 기준선 두 값과 샘플 데이터를 넣고 기대 금액을 계산해 단언할 수 없다. 추정액이 음수가 되는 경우(실제 비용·사람 시간이 전통 소요를 넘을 때)나 결과물 규모가 0인 경우의 표시도 정해지지 않았다. | 절감 수식을 FD 열린 질문으로 명시해 목록에 더하고(수식 확정 뒤 AC2.2.1을 갱신한다고 표시), 지금 시험 가능한 최소 기준을 AC에 넣는다: 계산 근거 펼쳐 보기에 보이는 수식·입력값으로 카드 금액이 재현된다, 추정액이 0 이하이거나 결과물 규모가 0이면 오류 없이 "절감 없음/추정 불가" 안내로 떨어진다. |
| R-2 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/user-stories/stories.md > US5.1 (AC5.1.1), US5.3 | 델타 칩의 직전 기간 값이 0이거나 없을 때(0으로 나누기, 첫 기간)의 표시가 증가·감소·없음 세 경우에 들어 있지 않다. NFR6이 요구하는 분모 0 견고성이 다른 스토리에는 AC로 옮겨졌는데 가장 많은 카드(보고 6장+히어로 4장)에 쓰이는 이 칩에만 빠졌다. | 직전 기간 값이 0 또는 없음일 때 칩이 오류 없이 "—"류 표기나 "비교 불가" 안내로 떨어진다는 AC를 US5.1에 한 줄 추가한다. |
| R-3 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/user-stories/stories.md > US3.2 (AC3.2.3), US1.3 (AC1.3.2) | AC3.2.3은 일부 조각이 빌 때만 다룬다. 조각이 전부 비는 경우(데이터가 아예 없는 범위, 온보딩 상태)에 리드 문장 자리가 무엇을 보이는지 정해지지 않았다. AC1.3.2는 인텐트 상세 요약 탭에서 "지렛대 표기가 보인다"만 적어 어떤 값(US1.1의 N·M, US1.2의 규모)이 보이는지가 비어 있다. | AC3.2.3에 "모든 조각이 비면 문장 자리를 생략하거나 안내로 대체하고 오류가 없다"를 더하고, AC1.3.2에 인텐트 요약 탭에 보일 값(N·M과 해당 인텐트의 규모 숫자)을 한 줄로 적는다. |
| R-4 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/user-stories/stories.md > US6.2 (AC6.2.1), US6.3 (AC6.3.2) 및 US6 Assumptions | 실측 사례 `starter-kit-polish`(끊김 160)를 "도입 전"으로 분류하라는 AC6.2.1과, "추적 기록이 하나라도 있으면 도입 전이 아니다"라는 AC6.3.2는 "추적 기록"의 정의에 따라 서로 충돌한다. R-11로 FD에 전달된 점은 맞지만, 정의가 고정되기 전까지 두 AC는 함께 시험할 수 없다. 전달 항목이 "FD가 정하기 전에 고정하라"까지만 적고 누가 어느 산출물에서 고정하는지는 없다. | US6 Assumptions에 "FD의 비즈니스 규칙 확정 시 R-11 정의를 가장 먼저 기록하고 AC6.2.1·AC6.3.2를 같은 정의로 갱신한다"는 소유 단계와 순서를 명시한다. |
| R-5 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/user-stories/stories.md > US10.1 (AC10.1.1), US11.1 (AC11.1.3) | AC10.1.1의 "앱의 빈 상태 화면들"은 대상 목록이 없어 QA가 어디까지 시험할지 정할 수 없다. AC11.1.3의 "구현이 어렵다고 판단된 경우"는 누가 언제 판단하는지 없어 닫는 시점의 기준이 되지 못한다. 둘 다 Could 우선순위라 승인을 막지는 않는다. | AC10.1.1에 이번에 손대는 빈 상태 화면 목록(예: 미확인 클론, 추적 없음 등)을 적거나 FD에서 목록을 확정한다고 표시한다. AC11.1.3에는 판단 주체(요청자 확인 또는 FD 시점)와 닫는 조건을 적는다. |
| R-6 | Minor | aidlc/spaces/default/intents/261109-value-metrics/inception/user-stories/user-stories-assessment.md > 시험 가능성 점검, Assumptions & Open Questions | 평가 문서가 "합격 기준 6곳"이라 쓰고 7개를 나열하며, 같은 시점에 stories.md에는 [assumption] 4건이 있는데 평가 문서는 "없음"이라 적어 서로 어긋난다. 결정에 영향은 없지만 승인자가 평가 문서를 믿고 읽을 때 오해를 준다. | 숫자를 7곳으로 고치고, 평가 문서의 Assumptions를 stories.md의 항목을 가리키도록 맞춘다. |

**Verdict:** READY
