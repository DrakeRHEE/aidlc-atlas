# 사용자 스토리 계획과 질문 — 화면 재구성·플러그인 인텐트

> 입력: `inception/requirements-analysis/requirements.md`(FR1~FR13, NFR1~NFR11), `aidlc/spaces/default/codekb/aidlc-atlas/`(business-overview, component-inventory), `inception/practices-discovery/team-practices.md`, 지난 인텐트의 `inception/user-stories/personas.md`(P1~P6).

## 계획

- **페르소나**: 아래 Q1.
- **형식**: "As a [페르소나], I want [목표], so that [가치]" + Given/When/Then 인수 기준. INVEST를 지킨다. ID는 `US{묶음}.{번호}`, 인수 기준은 `AC{묶음}.{번호}.{번호}`(추적 뷰가 이 이름 규칙으로 AC와 스토리를 잇는다).
- **우선순위**: MoSCoW. 요청자 우선순위를 그대로 따른다(FR1~FR6·FR13 Must, FR7~FR9 Should, FR10~FR12 Could).
- **나누는 방식**: 아래 Q2.

## Question 1
페르소나를 어떻게 할까요?

A. 지난 인텐트의 여섯 명(P1 교육자·관리자, P2 조직장, P3 팀 리더, P4 확산 담당, P5 감사 담당, P6 개발자)을 그대로 쓰고, 이번 화면에서 각자가 얻는 것만 덧붙인다. 플러그인 카탈로그·적용 현황은 주로 P4 확산 담당과 P1 관리자의 일이다.
B. 플러그인을 만들어 배포하는 사람(플러그인 작성자) 페르소나를 새로 하나 더한다.
X. Other (please specify)

[Answer]: A — 지난 6명 그대로. 요청자 덧붙임: "화면 우측 상단 역할 고르는 드롭다운 상자, 이거 기능이 없으면 빼자." 확인 결과 역할을 고르면 그 역할의 첫 화면으로 한 번 이동할 뿐이고 메뉴·데이터·시연 가이드에 영향이 없어(`src/web/u7-demo/role.ts`) 요구사항 FR14로 더했다.

## Question 2
스토리를 어떻게 나눌까요?

A. 요구사항 묶음(화면 기능)별: 조직 탐색, 대시보드, 숫자 카드, 플러그인 카탈로그, 플러그인 적용 현황, 간트의 플러그인 단계, 추적 사슬, 간트 행 묶기, 프로젝트 플러그인 칸, 플러그인 확산, 좁은 화면, 콘솔 오류, 샘플 데이터 — 묶음마다 스토리 1~4개
B. 페르소나별: 각 페르소나가 하는 일 단위
C. 시연 흐름별: 시연 이야기 순서에 맞춰
X. Other (please specify)

[Answer]: A
