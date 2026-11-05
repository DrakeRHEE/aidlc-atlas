# 작업 단위 나누기 질문 — 시각화 개선 인텐트

> 입력: `inception/domain-design/components.md`(새 구성 요소 3, 바뀌는 기존 구성 요소 12, 기존 문 2), `decisions.md`(ADR-001~007), `inception/requirements-analysis/requirements.md`(Must 1~5, Should 6, Could 7~8, 마감 없음), `inception/user-stories/stories.md`(US1.1~US8.4), team.md(작업 단위마다 `main`에 커밋 하나, 뼈대 없음, 단위마다 `npm run verify`).
>
> 이미 정해진 것(묻지 않음): 배포는 지금처럼 npm 패키지 하나·프로세스 하나(모듈형 모놀리스). 뼈대(walking skeleton)는 쓰지 않는다(`classic`, team.md). 어떤 순서로 만들지는 다음 단계(전달 계획)가 정한다.

## Question 1
작업 단위를 어떤 기준으로 나눌까요?

A. 기능 조각마다 하나(서버 + 화면 + 시험을 한 단위에). 단위 하나가 끝나면 화면에서 바로 확인할 수 있다 (추천)
B. 층마다(서버 단위들, 화면 단위들 따로)
X. Other (please specify)

[Answer]: A

## Question 2
작업 단위 번호를 어떻게 붙일까요?

A. 지난 인텐트에 이어 U9부터. 새 코드 폴더도 `u9-traceability`처럼 번호가 이어져, 기록의 단위 번호와 코드 폴더가 헷갈리지 않는다 (추천)
B. 이 인텐트 안에서 U1부터 다시
X. Other (please specify)

[Answer]: A

## Question 3
Must 범위(요청 1~5)를 몇 단위로 나눌까요?

A. 넷: 공통 시각 부품 / 인텐트 상세(탭·간트·그래프) / 대시보드 히어로 / 요구사항 추적(서버 + 화면) (추천)
B. 다섯: 위에서 요구사항 추적을 서버(사슬·게이지)와 화면(탭·목록)으로 나눔
C. 셋: 공통 부품을 각 단위에 녹이고, 상세·히어로·추적만
X. Other (please specify)

[Answer]: A

## Question 4
Should(요청 6)와 Could(요청 7~8)는 어떻게 둘까요?

A. 따로 끝쪽 단위로 둔다: "비용·보고 차트"(Should) 하나, "화면 다듬기·동작 수정"(Could) 하나. Must가 끝난 뒤 남은 일정으로 할지 정하기 쉽다 (추천)
B. 관련 Must 단위에 섞는다(예: 종류 배지는 인텐트 상세 단위에)
X. Other (please specify)

[Answer]: A
