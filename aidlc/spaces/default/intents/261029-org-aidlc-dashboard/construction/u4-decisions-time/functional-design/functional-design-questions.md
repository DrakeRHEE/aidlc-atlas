# 기능 설계 — U4 의사결정과 시간 — 질문

> 입력: `inception/units-generation/unit-of-work.md`(U4 정의, R-01·R-06), `inception/units-generation/unit-of-work-story-map.md`(U4 행: US2.10~US2.13, US3.1, US3.2, US2.1·US2.4·US2.5·US2.7의 숫자), `inception/user-stories/stories.md`, `inception/requirements-analysis/requirements.md`(FR5, FR6, FR7), `inception/domain-design/decisions.md`(ADR-002), `inception/contract-design/contract-summary.md`(C5, C11, C12, C13, C14)와 계약 리뷰 R-08·R-09, 이 저장소의 실제 감사 기록(형식 확인용, 내용은 옮기지 않음).
>
> 이미 정해진 것은 묻지 않습니다: 시간은 화면 쪽 순수 함수 모듈 하나로 계산(ADR-002, C12), 참여 = 질문을 받은 시각 또는 단계 시작 → 답한 시각, 대기 = 승인 대기 시작 → 결정, 점 모양과 글자(A, R, a, D, RV), 상위 8명 + "기타", 미확인 레인, 표로 보기, 원문은 글자로만.

## Q1. [데이터] 질문과 답을 어떤 기록에서 보여줄지 (계약 리뷰 R-08)

실제 감사 기록을 보면 질문 하나하나의 원문·선택지·답은 `QUESTION_REPLIED`(예: "Q7. 기능 범위·우선순위는 누가 최종 결정하나요?" → "요청자 본인이 결정")에 있습니다. `QUESTION_ANSWERED`의 `Details`는 "Q1 A, Q2 A"처럼 묶어 적은 요약입니다. 그리고 승인 화면에서 고른 것도 `QUESTION_REPLIED`로 한 번, `GATE_APPROVED`로 한 번 남습니다.

A. `QUESTION_REPLIED` 하나하나를 **답변 이벤트**(질문 원문·선택지·답 원문 그대로)로 보여줌. 같은 사람이 곧이어 남긴 승인·변경 요청·계획 승인·요약 확인과 답이 같으면 그 승인 이벤트에 합쳐 한 번만 보이고 한 번만 셈. `QUESTION_ANSWERED`는 "답변 기록"으로 그 단계 피드에 한 줄 보이되 의사결정 수에는 넣지 않음(질문별 답과 겹치므로) (제안)
B. `QUESTION_ANSWERED`만 답변 이벤트로 보여주고(요약 글자 그대로), `QUESTION_REPLIED`는 그 이벤트를 펼쳤을 때 원문으로만 보여줌 — 단순하지만 질문별 결정이 그래프 점으로 나오지 않음
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q2. [업무 규칙] Construction 단계의 타임라인을 단위별로 나눌지

Construction은 단위(Unit)마다 같은 단계를 돌립니다(예: U1의 기능 설계, U2의 기능 설계 …). 감사 기록에는 단계 시작이 한 번(`STAGE_STARTED`)이고 단위마다 `UNIT_STARTED`·`UNIT_COMPLETED`가 남습니다.

A. Construction 단계는 **단계 × 단위**로 나눠 한 줄씩 보여줌(예: "기능 설계 — u2-ingestion 2.4h"). 단계 줄을 펼치면 단위 줄이 나오고, 단계 합계는 단위 합계. 그래프 단계 띠도 단위 구간으로 나눔. U2의 기록 읽기가 지금은 버리는 `UNIT_STARTED`·`UNIT_COMPLETED`·`PLAN_APPROVAL_RECORDED`를 읽도록 넓힘 (제안)
B. 단계만 한 줄씩(단위는 구분하지 않음) — 단위가 여럿이면 단계 하나가 며칠에 걸쳐 보임
C. Not yet defined
X. Other (please specify)

[Answer]: A

## Q3. [화면] 산출물 [열기]를 누르면 무엇을 보여줄지 (AC3.2.1)

A. 앱 안의 오른쪽 패널에 **원문 글자 그대로**(마크다운 기호 포함, 줄바꿈 유지) 보여줌. 새 의존이 없고 원문이 실행되지 않음. 파일 경로도 함께 보여 복사할 수 있음 (제안)
B. 마크다운을 안전하게 꾸며서(제목·표·목록) 보여줌 — 읽기 좋지만 마크다운 라이브러리를 새로 더해야 함
C. 파일 경로만 보여줌(열기는 사용자가 편집기에서)
D. Not yet defined
X. Other (please specify)

[Answer]: B

## Q4. [업무 규칙] "의사결정 수"에 무엇을 셀지 (대시보드·프로젝트·팀 숫자, AC2.1.1)

A. **사람의 결정만**: 답변, 승인, 변경 요청, 계획 승인, 요약 확인, 리뷰 지적 처리(승인에 딸린 것은 승인 하나로 셈). AI 리뷰(RV)는 그래프 점과 피드에는 보이지만 수에는 넣지 않음 (제안)
B. AI 리뷰까지 모두 셈
C. Not yet defined
X. Other (please specify)

[Answer]: X — 사람의 결정과 AI 리뷰를 각각 구분해서 셈(두 숫자로 따로 보여줌)
