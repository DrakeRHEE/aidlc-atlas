# 작업 단위 나누기 질문 — 화면 재구성·플러그인 인텐트

> 입력: `inception/domain-design/components.md`(구성 요소 20: 새 1, 바뀌는 기존 17, 기존 문 2), `decisions.md`(ADR-001~006), `inception/requirements-analysis/requirements.md`(Must: 요청 1~6과 FR13, Should: 요청 7~9와 FR14, Could: 요청 10~12), `inception/user-stories/stories.md`(US1.1~US14.1), team.md(작업 단위마다 `main`에 커밋 하나와 푸시, 단위마다 `npm run verify`, 경로별 커버리지 기준의 소유 단위 규칙).
>
> 묻지 않고 그대로 따르는 것:
> - 배포는 지금처럼 npm 패키지 하나, 프로세스 하나다(모듈형 모놀리스).
> - 이 범위(`classic`)는 뼈대(walking skeleton)를 만들지 않는다(team.md).
> - 어떤 순서로 만들지는 다음 단계(전달 계획)가 정한다.

## Question 1
작업 단위를 어떤 기준으로 나눌까요?

A. 기능 조각마다 하나. 서버, 화면, 시험을 한 단위에 넣어서, 단위 하나가 끝나면 화면에서 바로 확인할 수 있다. 지난 두 인텐트와 같다 (추천)
B. 층마다 하나. 서버 단위와 화면 단위를 따로 둔다
X. Other (please specify)

[Answer]: A

## Question 2
작업 단위 번호를 어떻게 붙일까요?

A. 지난 인텐트에 이어 U15부터 붙인다. 기록의 단위 번호가 앞 인텐트들과 겹치지 않는다 (추천)
B. 이 인텐트 안에서 U1부터 다시 붙인다
X. Other (please specify)

[Answer]: A

## Question 3
Must 범위(요청 1~6, FR13 샘플 데이터)를 몇 단위로 나눌까요?

A. 다섯 단위로 나눈다.
   - 플러그인 기록 읽기: 출처 종류, 기록 해석, 샘플 데이터
   - 플러그인 카탈로그·적용 현황: 판정, 화면 탭, 출처 설정
   - 간트 플러그인 단계
   - 숫자 카드·대시보드
   - 탐색 마스터-디테일: 분할 패널 공유 포함
   (추천)
B. 여섯 단위로 나눈다. A에서 "카탈로그"와 "적용 현황"을 따로 둔다
C. 넷으로 나눈다. A에서 "기록 읽기"를 "카탈로그·적용 현황"에 합친다
X. Other (please specify)

[Answer]: A

## Question 4
Should(요청 7~9, FR14)와 Could(요청 10~12)는 어떻게 둘까요?

A. 같은 코드를 고치는 Should는 Must 단위에 넣고, 나머지는 끝쪽 단위로 둔다.
   - 간트 페이즈 묶음(FR8): 간트 단위에 넣는다
   - 프로젝트 플러그인 칸(FR9): 적용 현황 단위에 넣는다
   - 역할 상자 제거(FR14): 탐색 단위에 넣는다. 위 표시줄과 시연 가이드를 함께 고치기 때문이다
   - 추적 사슬(FR7): 따로 한 단위
   - Could 셋(FR10~12): 끝쪽 한 단위
   (추천)
B. Should를 모두 따로 끝쪽 단위 하나로 모으고, Could도 끝쪽 단위 하나로 둔다
X. Other (please specify)

[Answer]: A
