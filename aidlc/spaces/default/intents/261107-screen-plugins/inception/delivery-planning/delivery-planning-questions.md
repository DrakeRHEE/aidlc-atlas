# 전달 계획 질문 — 화면 재구성·플러그인 인텐트

> 입력:
> - `inception/requirements-analysis/requirements.md`: Must 요청 1~6과 FR13, Should 7~9와 FR14, Could 10~12. 마감은 없고, 일정이 모자라면 Could부터 뺀다.
> - `inception/units-generation/unit-of-work-dependency.md`: U16·U17은 U15에 기대고, U21은 U16·U18·U19에 기댄다. U18·U19·U20은 기대는 단위가 없다.
> - `inception/contract-design/contract-summary.md`: 열린 질문은 각 단위의 설계 단계로 넘어간다.
> - `team.md`: 작업 단위마다 `main`에 커밋 하나와 푸시, 뼈대 없음, 단위마다 `npm run verify`, 1인 개발. 시연 태그는 `v0.3.0`.
>
> 여기서 **Bolt**는 한 번의 구축 회차다. 작업 단위 하나를 설계부터 코드·시험까지 끝내 `main`에 커밋하고, 실제로 돌아가는 결과로 끝난다.
>
> 묻지 않고 정해 두는 것:
> - Bolt 하나는 작업 단위 하나다(team.md "작업 단위마다 커밋 하나").
> - Bolt는 하나씩 차례로 만든다. 1인 개발이고 `main`에 바로 커밋하기 때문이다(Construction Execution `serial`).
> - 바깥에서 기다릴 것은 없다. 새 실행 의존, 사내 데이터, 다른 팀이 없다.
> - 뼈대는 쓰지 않는다(`classic`).

## Question 1
어떤 순서로 만들까요? (의존: U16·U17은 U15 뒤, U21은 U16·U18·U19 뒤)

A. 플러그인 먼저 만든다: U15(기록 읽기) → U16(카탈로그·적용 현황) → U17(간트 플러그인 단계) → U18(카드·대시보드) → U19(탐색) → U20(추적 사슬, Should) → U21(Could). 이번 인텐트에서 새로 생기는 가치이자 가장 불확실한 부분(기록 형식 읽기·판정)을 먼저 확인한다 (추천)
B. 화면 먼저 만든다: U18 → U19 → U15 → U16 → U17 → U20 → U21. 대시보드와 탐색이 먼저 바뀌어 눈에 보이는 개선이 빨리 나오지만, 플러그인 판정의 위험은 늦게 드러난다
X. Other (please specify)

[Answer]: A

## Question 2
이번 작업에서 가장 걱정되는 위험은 무엇인가요? (그 위험을 맡는 Bolt에서 먼저 확인합니다)

A. `/plugin-status` 호환: 쿼리 없는 응답을 한 글자도 바꾸지 않으면서 `kind=aidlc`와 새 상태 값을 더하는 것. U16의 Functional Design에서 기존 시험부터 고정한다 (추천)
B. 진입 묶음 크기: 여유가 약 1.7KB뿐인데 앱 틀(분할 패널 공유, 카드 규격)을 고친다. U18·U19의 NFR 단계에서 먼저 잰다
C. 화면 회귀: 대시보드·탐색을 걷어내며 기존 시험과 시연 8장면이 깨지는 것. U18·U19에서 옮길 시험 목록부터 만든다
X. Other (please specify)

[Answer]: A

## Question 3
작업 단위마다 확인할 명령은 무엇으로 할까요?

A. `npm run verify` 그대로 쓴다. 린트·형식, 타입 검사, 샘플 감사 기록 검사, 시험 + 커버리지(줄 80%와 경로별 95%), 끝-끝 시험(Playwright + axe 라이트·다크), 묶음 크기 검사를 모두 돈다. 지난 인텐트와 같다 (추천)
B. 다른 명령을 쓴다(아래에 적어 주세요)
X. Other (please specify)

[Answer]: A

## Question 4
작업 단위가 끝날 때마다 어떻게 진행할까요?

A. 계속 자동으로 진행한다. 단위마다 `npm run verify`가 통과하면 커밋·푸시하고 다음 단위로 간다. 계획 승인, 실패, 사람이 정할 일이 생기면 멈춘다. 지난 인텐트와 같다 (추천)
B. 체크포인트마다 검토한다. 단위가 끝날 때마다 결과를 보고 승인한 뒤 다음으로 간다
X. Other (please specify)

[Answer]: A
