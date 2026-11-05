# 팀 작업 방식 확인 질문 — 시각화 개선 인텐트

> 입력: `aidlc/spaces/default/memory/team.md`(지난 인텐트에서 정한 팀 방식, 기본값), 이 단계의 `team-practices.md`·`evidence.md` 초안, `aidlc/spaces/default/codekb/aidlc-atlas/`, `.github/workflows/ci.yml`, git 이력.
>
> 지난 인텐트에서 정한 방식을 그대로 두는 것이 기본입니다. 아래는 실제로 해 온 방식과 다르거나 이번 인텐트에서 새로 정할 것만 묻습니다.

## Question 1
작업 단위마다 짧은 브랜치(워크트리)를 만들고 `main`에 커밋 하나로 합치는 방식(team.md)을 계속 쓸까요? 지난 인텐트에서는 실제로 브랜치 없이 `main`에 바로 커밋했고, U1~U7이 커밋 하나에 들어갔습니다.

A. `main`에 바로 커밋하되 작업 단위가 끝날 때마다 커밋 하나씩(작업 단위 이름) 남긴다 — 실제로 해 온 방식에 맞춰 team.md를 고침 (추천)
B. team.md대로 작업 단위마다 브랜치를 만들고 커밋 하나로 합친다
X. Other (please specify)

[Answer]: A

## Question 2
이번 인텐트에서도 얇은 끝-끝 조각을 먼저 만들까요? (걷는 뼈대: 처음부터 끝까지 한 번 돌아가는 가장 얇은 버전을 먼저 만들어 부품이 이어지는지 증명하는 방식) 앱은 이미 끝까지 돌아가고, 이번 계획(classic)은 기본으로 이 단계를 두지 않습니다.

A. 아니오 — 앱이 이미 돌아가므로 뼈대는 만들지 않는다. 작업 단위마다 `npm run verify`로 확인한다 (추천)
B. 예 — 첫 작업 단위를 가장 얇은 조각으로 먼저 끝까지 만든다
X. Other (please specify)

[Answer]: A

## Question 3
접근성 자동 검사(axe)는 어느 등급까지 실패로 볼까요? 지금 시험은 심각(critical)·중대(serious)만 실패로 셉니다.

A. 지금처럼 심각·중대 0건 (추천)
B. 모든 등급 0건(가벼움·보통 포함) — 더 엄격, 기존 화면도 고쳐야 할 수 있음
X. Other (please specify)

[Answer]: B

## Question 4
이번 인텐트가 끝나면 시연 버전 태그를 무엇으로 붙일까요?

A. `v0.2.0` (추천)
B. `v1.0.0`
X. Other (please specify)

[Answer]: A (기본값으로 제시했고 다른 이름을 말하지 않음)

## Question 5
화면을 바꾸면서 기존 시험의 기대값(문구·선택자·숫자 배치)이 바뀌는 경우, 어떻게 할까요?

A. 이유를 코드 요약에 남기고 기대값만 고친다. 확인하는 내용(단언 수)은 줄이지 않는다 (추천)
B. 기존 시험은 고치지 않고 새 화면을 옛 화면 옆에 따로 둔다
X. Other (please specify)

[Answer]: A
