# 사용자 스토리 계획과 질문 — 시각화 개선 인텐트

> 입력: `inception/requirements-analysis/requirements.md`(FR1~FR8, NFR1~NFR11), `aidlc/spaces/default/codekb/aidlc-atlas/`(business-overview, component-inventory), `inception/practices-discovery/team-practices.md`, 지난 인텐트의 `inception/user-stories/personas.md`(P1~P6).

## 계획

- **페르소나**: 지난 인텐트의 여섯(P1 교육자·관리자, P2 조직장, P3 팀 리더, P4 확산 담당, P5 감사 담당, P6 개발자)을 이어 쓰고, 이번 인텐트에서 각자가 화면에서 얻는 것을 덧붙인다(아래 Q1).
- **형식**: "As a [페르소나], I want [목표], so that [가치]" + Given/When/Then 인수 기준. INVEST를 지킨다. ID는 `US{묶음}.{번호}`, 인수 기준은 `AC{묶음}.{번호}.{번호}`(추적 뷰가 이 이름 규칙으로 AC와 스토리를 잇는다 — requirements.md FR1.2).
- **우선순위**: MoSCoW. 요청자 우선순위를 그대로 따른다(FR1~FR5 = Must, FR6 = Should, FR7~FR8 = Could; FR3.5 공통 색은 Must).
- **나누는 방식**: 아래 Q2.

## Question 1
페르소나를 어떻게 할까요?

A. 지난 인텐트의 여섯 명을 그대로 쓰고, 이번 화면에서 각자가 얻는 것만 덧붙인다(설득 대상은 주로 P2 조직장·P4 확산 담당·P1 교육자) (추천)
B. 이번 인텐트에 맞춰 "설득을 받는 사람"(경영진) 페르소나를 새로 하나 더한다
X. Other (please specify)

[Answer]: A

## Question 2
스토리를 어떻게 나눌까요?

A. 요구사항 묶음(화면 기능)별: 추적 뷰, 대시보드 히어로, 간트, 의사결정 그래프, 인텐트 상세, 비용·보고 차트, 다듬기, 동작 수정 — 묶음마다 스토리 2~5개 (추천)
B. 페르소나별: 각 페르소나가 하는 일 단위
C. 시연 흐름별: 시연 이야기 순서(추적 → 성과 → 거버넌스)에 맞춰
X. Other (please specify)

[Answer]: A
