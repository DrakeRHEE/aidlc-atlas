# 업무 규칙 — U4 의사결정과 시간

> 입력: `entities.md`, `inception/contract-design/contract-summary.md`(C5, C9, C11, C12, C13, C14)와 계약 리뷰 R-08·R-09, `inception/domain-design/decisions.md`(ADR-002), `inception/requirements-analysis/requirements.md`(FR5, FR6, FR7), `inception/user-stories/stories.md`(US2.10~US2.13, US3.1, US3.2, US2.1·US2.4·US2.5·US2.7 숫자), U1~U3 `rules.md`(BR1~BR25, 그대로 유효), 이 단계의 `functional-design-questions.md`(Q1~Q4). 아래 YAML이 기준이다. U4 규칙은 BR26~BR35를 쓴다.

```yaml
rules:
  # BR26 — 의사결정 이벤트 만들기 (DecisionTimeline, FR6.1, C5)
  - id: BR26.1
    statement: 감사 기록 사건을 의사결정 이벤트 종류로 바꾼다
    category: calculation
    applies_to: DecisionEvent
    trigger: 인텐트의 이벤트를 만들 때 (스냅샷 + U3 사람 연결)
    logic: "QUESTION_REPLIED → answer(subkind question-reply, 글자 a, human). QUESTION_ANSWERED → BR26.8로 answer(a, human) 또는 answer-record(점 없음). GATE_APPROVED → approved(gate, A, human). 단 `Autonomous: true`인 GATE_APPROVED(사람이 미리 허락한 자동 진행의 단위 끝 승인)는 approved(subkind autonomous, A를 회색 테두리로, actorKind agent)이고 사람의 결정으로 세지 않는다. GATE_REJECTED → changes-requested(gate, R, human, feedback = Feedback). PLAN_APPROVAL_RECORDED → approved(plan-approval, A, human). SUMMARY_CONFIRMATION_RECORDED → answer(summary-confirmation, a, human). REVIEW_COMPLETED → review(RV, ai-reviewer, reviewer = Reviewer, verdict, iteration). 승인의 Review Finding Dispositions → BR26.9. DECISION_RECORDED → question(점 없음, agent, 질문 시각). STAGE_AWAITING_APPROVAL → awaiting-approval(점 없음). 그 밖의 사건은 이벤트가 아니고 단계 실행(BR27)에만 쓴다"
    violation: 해당 없음
    source: FR6.1, FR7.3, C5, Q1
  - id: BR26.2
    statement: 승인 화면에서 고른 답은 승인 이벤트에 합쳐 한 번만 보인다
    category: calculation
    applies_to: DecisionEvent
    trigger: BR26.1 뒤
    logic: "QUESTION_REPLIED 하나 뒤 10분 안에 같은 감사 기록 파일(같은 클론)의 GATE_APPROVED·PLAN_APPROVAL_RECORDED·SUMMARY_CONFIRMATION_RECORDED가 있고, 그 Person Reply를 두 글자 `\\n`으로 나눈 마지막 조각(앞뒤 공백 제거)이 Reply와 같으면 합친다. GATE_REJECTED는 Person Reply가 없으므로 Reply가 'Request Changes'로 시작하는 QUESTION_REPLIED를 10분 안의 GATE_REJECTED에 합친다. 합친 QUESTION_REPLIED는 따로 보이지 않고 승인 쪽 이벤트의 questionText·options가 되며 mergedReplyIds에 남는다. 하나의 QUESTION_REPLIED는 가장 가까운 한 승인에만 합친다. 합쳐지지 않은 'Request Changes' 답은 a로 따로 보인다"
    violation: 해당 없음
    source: Q1, 계약 리뷰 R-08
  - id: BR26.3
    statement: 이벤트의 단계와 단위는 같은 파일에서 바로 앞의 단계가 적힌 항목으로 U4가 다시 정한다
    category: calculation
    applies_to: DecisionEvent
    trigger: BR26.1 (U2가 채운 stage 값은 쓰지 않음 — U2는 바로 앞 STAGE_STARTED만 보므로 Construction에서 틀림)
    logic: "같은 감사 기록 파일을 앞에서부터 훑으며 '현재 단계·단위'를 갱신한다: Stage 필드가 있는 항목이면 현재 단계 = Stage, 현재 단위 = 그 항목의 Unit, Unit이 없고 Plan Target이 'unit:<이름>'이면 그 이름, 둘 다 없으면 단위 없음. UNIT_COMPLETED 뒤에도 현재 단위를 비우지 않는다(다음 단계의 질문이 UNIT_STARTED보다 먼저 올 수 있으므로). 항목 자신에 Stage가 있으면 그것을, 없으면 현재 단계·단위를 그 이벤트에 붙인다. 첫 단계 항목 전에 나온 이벤트는 '(단계 없음)' 묶음"
    violation: 해당 없음
    source: C14, Q2, 실제 기록 형식
  - id: BR26.4
    statement: 선택지 글자를 목록으로 나눈다
    category: calculation
    applies_to: DecisionEvent
    trigger: Options 필드를 읽을 때
    logic: "앞뒤 공백을 지운 값이 '['로 시작하면 JSON 배열로 해석하고 글자 항목만 쓴다(QUESTION_REPLIED의 형식). 아니거나 해석이 실패하면 쉼표로 나눈다(DECISION_RECORDED의 형식). 나눈 조각 중 빈 조각이 있거나, 조각마다 앞뒤 공백을 지우기 전에 공백으로 시작하는 조각이 있으면(쉼표가 든 문장 선택지로 본다) 나누지 않고 원문 하나를 항목으로 쓴다. Options가 없으면 빈 목록. 같은 질문에 JSON 선택지(합친 QUESTION_REPLIED)가 있으면 그것을 쓴다"
    violation: 해당 없음
    source: 계약 리뷰 R-09
  - id: BR26.5
    statement: 원문은 고치거나 줄이지 않는다
    category: invariant
    applies_to: DecisionEvent
    trigger: 늘
    logic: "questionText = QUESTION_REPLIED의 Question, 없으면 짝지은 DECISION_RECORDED의 Decision. answerText = Person Reply가 있으면 그것, 없으면 Reply·Details·User Input 순. 기록의 두 글자 '\\n'은 화면에서 줄바꿈으로만 보이고 내용은 그대로"
    violation: 해당 없음
    source: FR6.2, AC2.10.2
  - id: BR26.6
    statement: 사람 이벤트의 결정자는 U3로 연결한다
    category: calculation
    applies_to: DecisionEvent
    trigger: actorKind = human
    logic: "C11 resolveClone(projectKey, cloneId) → personId·basis·displayName·isBot. 미확인(봇 포함)이면 personKey = 'unresolved:' + cloneId(C12의 'unresolved'를 클론별로 나눔, C12 변경), displayName = '미확인', 봇이면 근거에 '봇 계정'. AI 리뷰는 personKey = 'ai:' + reviewer, 자동 승인은 'agent'"
    violation: 해당 없음
    source: FR3, FR7.1, C11
  - id: BR26.7
    statement: 한 인텐트의 모든 감사 기록 파일 이벤트를 시각순으로 합친다
    category: calculation
    applies_to: DecisionEvent
    trigger: BR26.1
    logic: "시각 오름차순. 같은 시각이면 (감사 기록 파일 경로, 항목 순번을 숫자로) 순서 — 같은 파일 안 기록 순서가 지켜진다(사전순이면 #10이 #9 앞에 오므로 쓰지 않음). eventId = recordId (합친 이벤트는 승인 쪽)"
    violation: 해당 없음
    source: C5, C9
  - id: BR26.8
    statement: QUESTION_ANSWERED는 같은 질문의 QUESTION_REPLIED가 없을 때만 답변 이벤트다
    category: calculation
    applies_to: DecisionEvent
    trigger: BR26.1
    logic: "같은 파일에서 QUESTION_ANSWERED의 '질문 창' = 바로 앞의 DECISION_RECORDED(없으면 바로 앞의 QUESTION_ANSWERED 또는 현재 단계의 시작)부터 이 QUESTION_ANSWERED까지. 그 창 안에 승인에 합쳐지지 않은 QUESTION_REPLIED가 하나라도 있으면 질문별 답은 그것들이므로 이 QUESTION_ANSWERED는 answer-record(점 없음, 세지 않음, 피드 한 줄 '답변 기록: <Details>'). 없으면 이 QUESTION_ANSWERED가 답이다: answer(subkind question-answered, a, human), questionText·options = 창을 연 DECISION_RECORDED의 Decision·Options, answerText = Person Reply(없으면 Details). 실제 기록에서 글로 직접 쓴 답이 이 경우다. 앞선 QUESTION_ANSWERED 뒤로 DECISION_RECORDED가 둘 이상 있어 한 요약이 여러 질문을 덮으면, 답 이벤트 하나에 questionText = 그 DECISION_RECORDED들의 Decision을 기록 순서대로 줄바꿈으로 이은 것, options = 첫 질문의 선택지로 두고, 그래프 점은 하나다"
    violation: 해당 없음
    source: Q1, 계약 리뷰 R-08, 실제 기록 형식
  - id: BR26.9
    statement: 승인의 지적 처리는 기록된 상태 그대로 보이고 승인 하나에 묶는다
    category: calculation
    applies_to: DecisionEvent
    trigger: 승인 이벤트에 Review Finding Dispositions가 있을 때
    logic: "JSON `{ version, dispositions: [...] }`을 읽는다. 항목은 두 형식을 받는다: 실제 형식 `{ id, status, decided_at_severity, artifact, reviewed_record }`(status 원문 예: Accepted risk, Fix requested, Changed after review, Approved autonomously)와 데모 형식 `{ id, disposition, note }`. findingDispositions = `{ findingId, status(원문), severity, artifact, note }`. 화면 글자: Accepted risk·accepted-risk → '수락한 위험', Fix requested·fix-requested → '수정 요청', Changed after review → '리뷰 뒤 고침', Approved autonomously → '자동 승인', 모르는 값 → 원문. 지적 내용(이유)은 기록의 승인 항목에 없으므로 같은 단계·단위의 리뷰 사본(stageOutputs의 reviews/review-NN.md) [지적 내용 보기]로 연다(AC2.10.1의 '거절과 이유'는 기록된 상태 글자 + 리뷰 사본의 지적 문장으로 보인다 — 실제 기록 형식에 맞춘 인수 기준 해석, 데모 형식의 note는 그대로 보임). 그래프에는 승인마다 D 점 하나만 그리고 'D n'(지적 처리 수)을 붙인다. 찾기의 D 결과도 승인마다 하나"
    violation: "JSON이 깨지면 D 점 없이 승인 펼치기에 원문 글자를 그대로 보인다(읽지 못한 기록으로 세지 않음)"
    source: FR6.1, FR7.3, AC2.10.1, 실제 기록 형식

  # BR27 — 단계 실행 (FR5.1, Q2)
  - id: BR27.1
    statement: Construction 밖 단계는 STAGE_STARTED마다 실행 하나를 만든다
    category: calculation
    applies_to: StageRun
    trigger: 인텐트의 단계 실행을 만들 때
    logic: "같은 단계의 STAGE_STARTED가 다시 나오면 앞 실행을 그 시각에 닫고 새 실행을 연다(되돌아온 경우). STAGE_AWAITING_APPROVAL → 대기 구간 시작(waitIntervals에 열기). GATE_REJECTED → 대기 닫고 outcome revising. STAGE_REVISING → revising 유지. GATE_APPROVED(또는 승인 게이트가 없는 단계의 STAGE_COMPLETED) → 대기 닫고 completedAt, outcome approved. 끝나지 않았으면 대기가 열려 있으면 awaiting-approval, 아니면 in-progress"
    violation: 해당 없음
    source: FR5.1, C5
  - id: BR27.2
    statement: Construction 단계는 단계 × 단위로 실행을 만들고, 단위 사건이 작업 뒤에 찍혀도 작업 시간을 잃지 않는다
    category: calculation
    applies_to: StageRun
    trigger: Construction 단계(BR34.2의 phase)이고 그 인텐트에 UNIT_STARTED가 하나라도 있을 때
    logic: "단위 U의 단계 S 실행: 시작 = UNIT_STARTED(S, U)와 BR26.3으로 (S, U)에 붙은 가장 이른 사건 중 이른 쪽. 그 이른 사건이 UNIT_STARTED보다 앞서면 시작을 같은 단위의 바로 앞 실행 끝(앞 UNIT_COMPLETED)으로 둔다(단위는 쉬지 않고 다음 단계로 넘어가므로, 예: 코드 생성의 계획 승인이 UNIT_STARTED보다 먼저 기록됨). 어느 경우든 같은 단위의 앞 실행 끝보다 이르지 않게 자른다. 끝 = UNIT_COMPLETED(S, U)와 (S, U)에 붙은 가장 늦은 사건 중 늦은 쪽. 단위 끝 승인(GATE_APPROVED, Gate Scope unit-end, Stages 목록)은 그 단위의 마지막 단계 실행에 붙인다: Autonomous가 아니면 대기 구간 = 그 단위의 마지막 UNIT_COMPLETED → 승인, Autonomous면 대기 없음. Construction 단계의 STAGE_STARTED·STAGE_COMPLETED·STAGE_AWAITING_APPROVAL은 실행을 만들지 않는다(단위 실행과 겹쳐 세지 않음, 대기는 단계 묶음 승인 구간으로만). 단계 줄의 경과 = 그 단계 단위 실행들의 합. 단계 줄의 상태: 모든 단위가 끝났으면 완료, 하나라도 열려 있으면 진행 중"
    violation: "UNIT_STARTED가 없는 옛 기록은 BR27.1로 단계 실행을 만들되, Construction 단계에는 STAGE_COMPLETED가 없을 수 있으므로 끝 = 다음 단계의 STAGE_STARTED, 그것도 없으면 진행 중"
    source: Q2, 실제 기록 형식
  - id: BR27.3
    statement: 상태 파일과 실행을 맞춘다
    category: calculation
    applies_to: StageRun
    trigger: 타임라인을 만들 때
    logic: "타임라인 줄 = 상태 파일 Stage Progress의 단계 목록(BR34.2가 읽음) 순서와 단계 묶음(phase). 표식: [x] 완료, [-] 진행 중, [?] 승인 대기, [R] 수정 중, [S] 건너뜀(이동), [ ] 예정. 'SKIP'이면 '건너뜀'(skipped, 시간 없음). 표식과 실행이 다르면 표식을 줄 상태로, 실행을 시간으로 쓴다. 상태 파일에 없는 단계의 실행은 끝에 붙인다"
    violation: "감사 기록이 없는 인텐트는 상태 파일만으로 줄을 만들고 시간 칸에 '시간 정보 없음'"
    source: FR5.1, FR5.5, AC3.1.2

  # BR28 — 시간 계산 (C12, 순수 함수, ADR-002)
  - id: BR28.1
    statement: 사람의 참여 구간(실선)은 질문을 받은 시각 또는 단계 시작부터 답한 시각까지다
    category: calculation
    applies_to: Segment
    trigger: participationSegments(stageRuns, events, now)
    logic: "사람 이벤트(답·승인·변경 요청)마다 끝 = 그 이벤트 시각. 시작 = 같은 실행 안에서 그 이벤트보다 앞선 가장 가까운 question 이벤트(DECISION_RECORDED) 시각, 없으면 같은 사람의 앞 사람 이벤트 시각, 그것도 없으면 실행 시작. 단, 시작이 대기 구간 안이면 그 대기 시작으로 당기지 않고 대기 구간은 wait로만 센다(승인·변경 요청의 work 구간 끝은 대기 시작으로 자른다). 같은 사람·같은 실행의 겹치는 work 구간은 하나로 합친다"
    violation: 해당 없음
    source: FR7.2, AC2.12.1
  - id: BR28.2
    statement: 승인 대기 구간(점선)은 승인 대기 시작부터 결정까지이고 결정한 사람의 레인에 그린다
    category: calculation
    applies_to: Segment
    trigger: participationSegments
    logic: "waitIntervals마다 하나. 끝 = 그 대기를 닫은 승인·변경 요청 시각, 아직 열려 있으면 now. 레인 = 닫은 이벤트의 personKey, 열려 있으면 '대기 중' 표시만(레인 없음)"
    violation: 해당 없음
    source: FR7.2, AC2.12.1
  - id: BR28.3
    statement: 단계 실행의 경과는 시작부터 끝까지이고 대기를 포함한다
    category: calculation
    applies_to: StageRun
    trigger: stageTotals
    logic: "경과 = completedAt(없으면 now) − startedAt. 대기 = waitIntervals 길이 합(열린 것은 now까지). 사람 레인 라벨은 그 사람 work 합 + wait 합을 '경과 X h (대기 Y h)'로(경과는 둘의 합)"
    violation: 해당 없음
    source: FR5.1, FR7.2, AC2.12.1
  - id: BR28.4
    statement: 인텐트 요약은 완료 단계 실행의 합이다
    category: calculation
    applies_to: Totals
    trigger: intentTotal
    logic: "outcome approved인 실행의 경과·대기만 더한다(진행 중은 넣지 않음, FR5.3). 예: 2.2 + 1.1 + 0.8 = 4.1h, 대기 1.6h"
    violation: 해당 없음
    source: FR5.3, AC3.1.1
  - id: BR28.5
    statement: 시간은 UTC로 계산하고 소수 첫째 자리로 보이되 합은 반올림 전 값으로 한다
    category: calculation
    applies_to: Segment
    trigger: 늘
    logic: "모듈은 시계를 읽지 않고 호출한 쪽이 now를 넘긴다(C12 함수에 now 인자, C12 변경). 시간 단위 = 밀리초 차이 / 3,600,000. 끝이 시작보다 이르면(클론 시계 차이 등) 그 구간은 길이 0으로 자른다. 보이는 값 = 반올림(소수 첫째). 0이면 '0h', 0보다 크고 0.05h 미만이면 '0.1h 미만'"
    violation: 해당 없음
    source: C12

  # BR29 — 참여자별 의사결정 그래프 (FR7, US2.12, US2.13)
  - id: BR29.1
    statement: 레인은 사람마다 하나, AI 리뷰어마다 회색 하나, 미확인은 하나로 모은다
    category: calculation
    applies_to: Lane
    trigger: 그래프를 그릴 때 (선택한 단계로 거른 뒤)
    logic: "사람 레인: personId별. 미확인 이벤트는 '미확인' 레인 하나(누르면 매핑표로, U3 BR18.5). AI 레인: 리뷰어 이름별, 회색. 순서: 사람(의사결정 수 많은 순, 같으면 이름순) → 미확인 → AI. 사람 레인이 8개를 넘으면 위 8명 + '기타 N명' 레인, 누르면 그 자리에서 모두 펼침. 참여자 1명이면 레인 하나"
    violation: "의사결정 이벤트가 하나도 없으면 '아직 기록된 의사결정이 없습니다'"
    source: FR7.1, FR7.6, AC2.12.4, AC2.13.2, AC2.13.3, AC2.13.5
  - id: BR29.2
    statement: 점은 종류별 모양과 글자로 구분한다
    category: policy
    applies_to: DecisionEvent
    trigger: 점을 그릴 때
    logic: "A 승인 = 원, R 변경 요청 = 사각형, a 답변 = 작은 원, D 지적 처리 = 마름모, RV AI 리뷰 = 육각형. 점 안에 글자. 색만으로 구분하지 않는다. 같은 시각 같은 레인의 점은 옆으로 비켜 그린다"
    violation: 해당 없음
    source: FR7.3, AC2.12.2
  - id: BR29.3
    statement: 변경 요청 뒤 이어 받은 레인으로 연결선을 긋는다
    category: calculation
    applies_to: DecisionEvent
    trigger: 그래프를 그릴 때
    logic: "R 점마다, 같은 단계(같은 단위) 안에서 그 뒤 처음 나오는 다른 레인의 점(AI 리뷰 RV 또는 다른 사람)으로 선 하나. 없으면 선 없음"
    violation: 해당 없음
    source: FR7.4, AC2.12.3
  - id: BR29.4
    statement: 사람 색은 사람마다 고정된 여덟 색 중 하나다
    category: policy
    applies_to: Lane
    trigger: 레인을 그릴 때
    logic: "색 번호 = 단계로 거르기 전, 인텐트 전체의 사람 레인 순서(의사결정 수 많은 순, 같으면 이름순)로 0~7. 거르기·접기로 레인이 숨어도 색은 바뀌지 않는다. 9번째부터는 '기타'와 같은 회색. AI·기타·미확인은 회색. 레인 이름 옆에 근거 글자(U3 BR18.5)"
    violation: 해당 없음
    source: FR7.1
  - id: BR29.5
    statement: 점은 키보드로 고르고 상세를 연다
    category: policy
    applies_to: DecisionEvent
    trigger: 점 고르기
    logic: "점마다 Tab 정지점(시각순). Enter·Space·클릭 → 상세(사람, 단계·단위, 결정, 결정 시각, 경과, 대기) + [피드에서 열기](그 이벤트를 펼친 피드로 스크롤). Esc로 닫기"
    violation: 해당 없음
    source: FR7.5, AC2.13.1
  - id: BR29.6
    statement: 표로 보기는 그래프와 같은 행을 보인다
    category: invariant
    applies_to: DecisionEvent
    trigger: '[표로 보기]'
    logic: "행 = 그래프의 점(같은 거르기). 칸: 사람, 단계(단위), 결정(글자 + 이름), 결정 시각(이 컴퓨터 시간대), 경과, 대기. 그래프와 행 수가 같다"
    violation: 해당 없음
    source: FR7.7, AC2.13.4

  # BR30 — 타임라인·피드·단계 고르기 (FR5, US2.10, US3.1)
  - id: BR30.1
    statement: 타임라인은 단계마다 상태·경과·대기를 보이고, 고르면 그래프·산출물·피드를 그 단계로 거른다
    category: policy
    applies_to: StageRun
    trigger: 인텐트 상세
    logic: "줄 = BR27.3. 상태는 글자 + 아이콘(완료, 진행 중, 승인 대기, 예정, 건너뜀). 경과 'X h (대기 Y h)'. Construction 줄은 펼쳐서 단위 줄(Q2). 줄을 누르면 그 단계(단위 줄이면 그 단위)로 거르고 다시 누르면 풂. 위 요약 줄 = BR28.4 + 비용 자리(U5)"
    violation: 해당 없음
    source: FR5.1, FR5.3, FR5.5, AC3.1.1~AC3.1.3
  - id: BR30.2
    statement: 피드는 이벤트를 시각순으로 보이고 종류·사람으로 거르며 펼치면 원문을 보인다
    category: policy
    applies_to: DecisionEvent
    trigger: 인텐트 상세 피드
    logic: "줄 = question·awaiting-approval을 뺀 이벤트(answer-record 포함). 거르기: 종류(답변, 승인, 변경 요청, 지적 처리, AI 리뷰, 답변 기록), 사람. 펼치면: 질문 원문, 선택지, 답 원문(answerText), 변경 요청 Feedback, 지적 처리(BR26.9: 상태 글자, 심각도, [지적 내용 보기] 리뷰 사본 링크, 데모 형식이면 note), 리뷰 판정·회차, 자동 승인 표시, 관련 산출물 링크(같은 단계·단위의 stageOutputs). 모든 원문은 글자로만(U1 BR5.5)"
    violation: 해당 없음
    source: FR5.4, FR6.2, FR6.4, AC2.10.1~AC2.10.4
  - id: BR30.3
    statement: 주소로 이벤트를 펼친 채 열 수 있다
    category: policy
    applies_to: DecisionEvent
    trigger: '/intents/{intentKey}?event={eventId}'
    logic: "그 이벤트의 단계로 거르지 않고 피드에서 펼쳐 스크롤한다. 없는 eventId면 '이 이벤트를 찾을 수 없습니다'"
    violation: 해당 없음
    source: AC2.11.2

  # BR31 — 산출물 (FR5.2, US3.2, Q3)
  - id: BR31.1
    statement: 산출물 영역은 단계별 문서 목록과 유닛·코드 변경·문서 수를 보인다
    category: calculation
    applies_to: StageRun
    trigger: 인텐트 상세 산출물
    logic: "문서 = stageOutputs 중 .md·.json·.html 등 파일(단계·단위별 묶음, reviews/ 아래 사본 제외). 문서 수 = 그 수. 유닛 수 = stageOutputs 경로의 `construction/<단위>/` 서로 다른 단위 수(내용을 읽지 않음). 코드 변경 수 = 각 단위의 `construction/<단위>/code-generation/source-manifest.json` writes 항목 수의 합(BR34.3이 읽음, 폴더 항목도 하나로 셈, '경로 N개'로 보임). 그 파일이 하나도 없으면 0이 아니라 '정보 없음'. 승인 대기 중인 실행의 문서 옆에 '승인 대기'. 고른 단계에 문서가 없으면 '이 단계에는 산출물이 없습니다'"
    violation: 해당 없음
    source: FR5.2, AC3.2.1~AC3.2.3
  - id: BR31.2
    statement: "[열기]는 마크다운을 안전하게 꾸며 보인다"
    category: policy
    applies_to: OutputContent
    trigger: '[열기]'
    logic: "서버는 stageOutputs(리뷰 사본 포함)에 있는 경로만, U1 safe-fs로 읽고 1MB까지 준다(넘으면 앞 1MB + truncated). 응답은 JSON(`Content-Type: application/json`, `X-Content-Type-Options: nosniff`, `Cache-Control: no-store`)이고 내용은 글자 필드다. 화면은 .md를 마크다운으로 꾸미되(제목, 목록, 표, 코드 블록, 강조) 원문 HTML(블록·인라인, 표 셀·링크 제목·이미지 대체 글자 안 포함)은 그리지 않고 글자로 보인다. 링크는 허용 목록 방식: 앞뒤 공백·제어 문자를 지우고 소문자로 본 스킴이 정확히 http: 또는 https:일 때만 새 창(rel=noopener noreferrer). `//host`(프로토콜 상대), javascript:·data:·vbscript:·file: 등 그 밖은 링크 없이 글자. 상대 링크는 퍼센트 디코딩·역슬래시를 슬래시로 바꾼 뒤 그 산출물 폴더 기준으로 정규화해, 결과가 stageOutputs 목록 안의 경로면 앱 안에서 열고 아니면 글자. `#anchor`만 있는 링크는 같은 패널 안 제목으로 스크롤. 이미지는 그리지 않고 대체 글자. mermaid 블록은 코드 블록으로. .md가 아닌 파일은 원문 글자. 경로를 함께 보이고 복사 버튼. 마크다운 라이브러리(새 실행 의존, 원문 HTML을 끈 설정)는 NFR Requirements에서 고르고 위 악성 입력을 시험한다"
    violation: "목록에 없는 경로·밖을 가리키는 링크는 404, 읽기 실패는 '이 파일을 열 수 없습니다'"
    source: AC3.2.1, Q3, FR6.4, NFR2

  # BR32 — 의사결정 찾기 (FR6.3, US2.11)
  - id: BR32.1
    statement: 의사결정 찾기는 조건을 모두 만족하는 의사결정을 최신순으로 보인다
    category: calculation
    applies_to: DecisionQuery
    trigger: GET /api/v1/decisions/search
    logic: "대상 = 점이 있는 이벤트(A, R, a, D, RV). q = 질문·답·Feedback·지적 처리 이유·리뷰어 이름·사람 이름의 정규화 글자(NFKC·소문자) 부분 일치(정규식 없음). personId·조직·프로젝트·팀(C11)·단계·종류(letter)·기간(이 컴퓨터 시간대 날짜, 둘 다 포함). 최신순, 같으면 eventId. 20개씩. 줄: 시각, 사람(근거), 결정 글자·이름, 단계, 인텐트·팀·프로젝트 경로, 답 원문 앞 120자"
    violation: "q 200자 초과, 날짜 형식, from > to, page < 1은 400. 결과 없으면 '조건에 맞는 의사결정이 없습니다'"
    source: FR6.3, AC2.11.1, AC2.11.3
  - id: BR32.2
    statement: 결과를 누르면 인텐트 상세의 그 이벤트가 펼쳐진다
    category: policy
    applies_to: DecisionQuery
    trigger: 결과 누름
    logic: "/intents/{intentKey}?event={eventId} (BR30.3)"
    violation: 해당 없음
    source: AC2.11.2

  # BR33 — 다른 화면의 숫자 자리 (C13, US2.1, US2.4, US2.5, Q4)
  - id: BR33.1
    statement: 범위 숫자는 서버가 C12 모듈로 계산해 준다
    category: calculation
    applies_to: Totals
    trigger: GET /api/v1/decisions/totals (orgKey | projectKey | spaceKey | intentKey 하나, 없으면 전체)
    logic: "범위의 인텐트(C11 listIntents)마다 BR28.4 합을 더한다. 인텐트별 값이 필요한 목록(팀 상세 인텐트 목록)은 GET /api/v1/decisions/totals?spaceKey=…&perIntent=true로 한 번에. 같은 snapshotId·매핑표 버전이면 캐시"
    violation: 해당 없음
    source: C12, C13, ADR-002
  - id: BR33.2
    statement: 의사결정 수는 사람의 결정과 AI 리뷰를 따로 센다
    category: calculation
    applies_to: Totals
    trigger: BR33.1
    logic: "humanDecisions = actorKind human인 글자 A·R·a 이벤트 수(합친 답은 승인 하나로, 지적 처리 D는 그 승인에 딸려 따로 세지 않음, answer-record와 자동 승인은 세지 않음). aiReviews = RV 수. 화면은 두 숫자를 나란히 보인다: '의사결정 N (사람) · AI 리뷰 M'"
    violation: 해당 없음
    source: AC2.1.1, Q4
  - id: BR33.3
    statement: 참여자 수는 사람 레인 수다
    category: calculation
    applies_to: Totals
    trigger: BR33.1
    logic: "사람 personKey 수. 미확인 클론은 각각 하나로 센다(같은 사람일 수 있으므로 화면에 '(미확인 n 포함)'). AI는 세지 않는다"
    violation: 해당 없음
    source: AC2.5.1
  - id: BR33.4
    statement: 대시보드 최근 의사결정은 사람의 결정 5건이다
    category: calculation
    applies_to: DecisionEvent
    trigger: GET /api/v1/decisions/recent?limit=5
    logic: "글자 A·R·a 이벤트 최신순 5개(limit 1~50). 줄: 시각, 사람(근거), 결정, 단계, 인텐트. 누르면 BR30.3"
    violation: 해당 없음
    source: AC2.1.1
  - id: BR33.5
    statement: 채우는 자리는 C13 표대로다
    category: policy
    applies_to: Totals
    trigger: U4 등록 파일
    logic: "dashboard.card.elapsed(경과 합 + 대기), dashboard.card.decisions(두 숫자), dashboard.recentDecisions, project.summary.elapsed, space.intentList.elapsed, space.intentList.participants, intent.detail.timeline, intent.detail.graph, intent.detail.outputs, intent.detail.feed, search.footer.decisionSearch('의사결정에서 찾기' → /decisions?q=검색어, AC2.7.2)"
    violation: 해당 없음
    source: C13, AC2.7.2

  # BR34 — 기록 읽기 넓히기 (C14, Q2, U2 record-reader)
  - id: BR34.1
    statement: 기록 읽기가 단위·계획 승인 사건을 읽도록 넓힌다
    category: policy
    applies_to: DecisionEvent
    trigger: 출처를 읽을 때 (record-reader, NFR11)
    logic: "U2 BR9.4의 읽는 사건 목록에 UNIT_STARTED, UNIT_COMPLETED(Stage·Unit 필수), PLAN_APPROVAL_RECORDED(Stage 필수)를 더한다. 필드는 원문 그대로 fields에 남는다(Unit, Plan Target, Stages, Gate Scope, Autonomous 포함). U2의 stage 채우기 값은 그대로 두고 U4는 BR26.3으로 다시 계산한다. C14에 더하는 변경(읽는 사건·필드). 이 사건들이 없는 옛 기록도 그대로 읽힌다"
    violation: "Stage·Unit이 빠진 UNIT_* 항목은 broken-line (U2 BR9.3과 같은 방식)"
    source: Q2, C14
  - id: BR34.2
    statement: 상태 파일의 Stage Progress 목록을 읽는다
    category: policy
    applies_to: StageRun
    trigger: 상태 파일을 읽을 때 (record-reader state.ts)
    logic: "'## Stage Progress' 아래 '### <PHASE> PHASE' 묶음마다 '- [<표식>] <stage> — <EXECUTE|SKIP>' 줄을 순서대로 읽어 IntentRecord.state.stageChecklist = [{ stage, mark, mode, phase }]로 둔다(C9 stageChecklist에 mode·phase를 더함). 모르는 표식은 원문, 해석 못 하는 줄은 건너뛴다(읽지 못한 기록으로 세지 않음)"
    violation: 해당 없음
    source: C9, C14, BR27.3
  - id: BR34.3
    statement: Construction 단위의 source-manifest.json에서 쓴 경로 수만 읽는다
    category: policy
    applies_to: StageRun
    trigger: 출처를 읽을 때 (record-reader)
    logic: "stageOutputs에 `construction/<단위>/code-generation/source-manifest.json`이 있으면 256KB까지 읽어 JSON writes 배열의 길이만 IntentRecord.codeChanges = [{ unit, writes }]로 둔다. 경로 내용은 남기지 않는다. 깨졌거나 크면 그 단위는 정보 없음(읽지 못한 기록 1). C14에 더하는 변경(산출물 내용 읽기의 유일한 예외)"
    violation: 해당 없음
    source: AC3.2.1, C14

  # BR35 — 계약과 소유
  - id: BR35.1
    statement: 시간 규칙은 공유 순수 함수 모듈 하나에만 둔다
    category: policy
    applies_to: Segment
    trigger: 늘
    logic: "src/shared/time-rules/에 participationSegments, stageTotals, intentTotal, laneSummary를 둔다. 화면(그래프·타임라인)과 서버(BR33 숫자, 뒤의 U8 보고)가 같은 모듈을 쓴다. 의존 방향 U8 → U4"
    violation: 해당 없음
    source: C12, ADR-002, 단위 R-01
```

## 규칙 요약

| 묶음 | ID | 무엇 | 출처 |
|---|---|---|---|
| 이벤트 | BR26.1~BR26.9 | 사건 → 종류·글자(자동 승인 구분), 승인 화면 답 합치기, 단계·단위 다시 계산, 선택지 분해, 원문 그대로, 결정자 연결, 시각순(파일·순번), QUESTION_ANSWERED 단독 답, 지적 처리 두 형식·승인마다 하나 | FR6.1, C5, Q1, R-08, R-09 |
| 단계 실행 | BR27.1~BR27.3 | 일반 단계 실행·되돌아옴·대기, Construction 단계 × 단위(늦게 찍힌 단위 사건 보정, 단위 끝 승인, 겹쳐 세지 않음), 상태 파일 표식과 맞추기 | FR5.1, Q2 |
| 시간 | BR28.1~BR28.5 | 참여 실선, 대기 점선, 실행 경과, 인텐트 합(완료만), UTC·반올림 | FR7.2, FR5.3, C12 |
| 그래프 | BR29.1~BR29.6 | 레인(사람·미확인·AI·기타), 점 모양·글자, 연결선, 색, 키보드, 표로 보기 | FR7, US2.12, US2.13 |
| 상세 화면 | BR30.1~BR30.3 | 타임라인·단계 거르기, 피드·펼치기, 주소로 이벤트 열기 | FR5, US2.10, US3.1 |
| 산출물 | BR31.1~BR31.2 | 단계별 문서·세 숫자·승인 대기, 안전한 마크다운 열기 | FR5.2, US3.2, Q3 |
| 찾기 | BR32.1~BR32.2 | 조건 찾기·최신순·20개씩, 결과 열기 | FR6.3, US2.11 |
| 숫자 자리 | BR33.1~BR33.5 | 서버 계산 숫자, 사람·AI 따로, 참여자, 최근 5건, 채우는 자리 | C13, US2.1, US2.4, US2.5, US2.7, Q4 |
| 기록 읽기 | BR34.1~BR34.3 | UNIT_*·PLAN_APPROVAL_RECORDED, 상태 파일 Stage Progress, source-manifest writes 수 | C14, C9, Q2 |
| 소유 | BR35.1 | 시간 규칙 공유 모듈 | C12, ADR-002 |

U1~U3의 BR1.1~BR25.1은 그대로 유효하다.

## Assumptions & Open Questions

None.
