# 전달 계획 질문 — 시각화 개선 인텐트

> 입력: `inception/requirements-analysis/requirements.md`(요청 1 추적 뷰가 최우선, Must 1~5 → Should 6 → Could 7~8, 마감 없음), `inception/units-generation/unit-of-work-dependency.md`(U10 → U11·U12 → U9·U13 → U14 의존), `inception/contract-design/contract-summary.md`(열린 질문 5개는 NFR 설계로), team.md(작업 단위마다 `main`에 커밋 하나와 푸시, 뼈대 없음, 단위마다 `npm run verify`, 1인 개발).
>
> 여기서 Bolt는 한 번의 구축 회차다: 작업 단위 하나를 설계부터 코드·시험까지 끝내 `main`에 커밋하고, 실제로 돌아가는 결과로 끝난다.
>
> 이미 정해진 것(묻지 않음): Bolt 하나 = 작업 단위 하나(team.md "작업 단위마다 커밋 하나"). Bolt는 하나씩 차례로 만든다(1인, `main` 직접 커밋). 바깥에서 기다릴 것은 없다(새 의존·사내 데이터·다른 팀 없음). 뼈대는 쓰지 않는다(`classic`). 첫 Bolt는 의존 그래프상 U10(공통 시각 부품)일 수밖에 없다.

## Question 1
U10 다음에 무엇부터 만들까요?

A. 가치 우선: U11(인텐트 상세) → U9(요구사항 추적) → U12(히어로) → U13(Should) → U14(Could). 요청자가 최우선으로 둔 추적 뷰를 가장 빨리 보여 준다 (추천)
B. 빠른 첫 화면 우선: U12(히어로) → U11 → U9 → U13 → U14. 대시보드가 먼저 바뀌어 시연 효과가 빨리 보이지만 추적 뷰는 늦어진다
X. Other (please specify)

[Answer]: A

## Question 2
이번 작업에서 가장 걱정되는 위험은 무엇인가요? (그 위험을 맡는 Bolt에서 먼저 확인합니다)

A. 추적 성능·메모리: 인텐트 2,000개 목록 2초, 메모리 60MB를 지킬 수 있는지 — U9의 NFR 설계에서 측정부터 한다 (추천)
B. 기존 화면 회귀: 탭 구조·그래프 키보드 변경으로 기존 시험과 시연 가이드가 깨지는 것 — U11에서 기존 시험부터 옮긴다
C. 묶음 크기·접근성: Cloudscape 차트 첫 도입으로 묶음이 30KB 넘게 늘거나 axe 위반이 나는 것 — U13에서 먼저 확인한다
X. Other (please specify)

[Answer]: A
