# 기능 설계 질문 — U5 비용

> 입력: `inception/units-generation/unit-of-work.md`(U5), `unit-of-work-story-map.md`(US3.3, US3.4, US2.1·US2.4·US2.5의 비용 칸), `inception/user-stories/stories.md`(AC3.3.1~AC3.4.3), `inception/requirements-analysis/requirements.md`(FR8.1~FR8.5, NFR8), `inception/domain-design/components.md`(CostLedger), `inception/contract-design/contract-summary.md`(C6, C9, C13, C14).
>
> 기록 형식에서 확인한 사실(질문 아님, 설계에 그대로 반영):
> - 비용은 감사 기록의 STAGE_COMPLETED에만 있다: `Cost USD`, `By Model`(`모델=금액; …`), `By Agent`, 토큰 수. 초기화 단계에는 비용 칸이 없다.
> - 한 단계의 비용은 **그 컴퓨터에서 그 단계에 쓴 누적값**이다. 같은 단계가 두 번 완료되면 두 번째 값이 첫 번째를 포함하므로, 클론(사람·컴퓨터)마다 단계별 **마지막 완료 기록**만 센다. 여러 클론의 값은 더한다.
> - `Cost USD: null`은 "쓰긴 했지만 가격을 모르는 모델"이다. `By Model`에서는 `모델=null`로 보인다.
> - 이 저장소 기록에서도 모델별 금액 합($4.75)이 단계 합계($4.76)와 $0.01 다르다(반올림 차이, FR8.5).
> - Construction 단계 비용은 단위마다가 아니라 단계가 끝날 때 한 번 남는다. 그래서 단위별 비용은 없다.

## Question 1
어떤 인텐트를 "비용 정보 없음"으로 보고 제외 건수에 셀까요?

A) 비용 기록(`Cost USD`가 있는 단계 완료)이 하나도 없는 인텐트. 하니스와 상관없이 같은 규칙이다. 그래서 Claude Code로 막 시작해 아직 끝난 단계가 없는 인텐트도 "정보 없음"이다 (추천)

B) Claude Code가 아닌 하니스의 인텐트만 "정보 없음". Claude Code 인텐트는 기록이 없으면 "$0.00"

C) A와 같되, 이유를 나눠 보여준다: "다른 하니스" / "아직 끝난 단계 없음"

X) Other (please specify)

[Answer]: C

## Question 2
비용 화면에서 기간(예: "이번 달")을 고를 때, 비용은 어느 날짜에 속할까요?

A) 각 단계가 끝난 시각 기준. 한 인텐트의 비용이 여러 달에 나뉠 수 있다 (추천)

B) 인텐트 시작일 기준. 인텐트 비용 전체가 시작한 달에 들어간다

X) Other (please specify)

[Answer]: A

## Question 3
아직 진행 중인 인텐트의 비용은 어떻게 할까요?

A) 지금까지 끝난 단계의 비용을 더해 보여주고 "진행 중" 표시를 붙인다 (추천)

B) 끝난 인텐트만 비용 합계와 순위에 넣는다

X) Other (please specify)

[Answer]: A

## Question 4
가격을 모르는 모델이 섞인 단계(`Cost USD: null` 또는 `모델=null`)는 어떻게 할까요?

A) 아는 금액만 더하고, 숫자 옆에 "가격을 모르는 모델 포함"을 표시한다. 모델별 비중에는 그 모델을 "가격 모름"으로 보여준다 (추천)

B) 그런 단계가 하나라도 있는 인텐트는 전체를 "정보 없음"으로 본다

X) Other (please specify)

[Answer]: A
