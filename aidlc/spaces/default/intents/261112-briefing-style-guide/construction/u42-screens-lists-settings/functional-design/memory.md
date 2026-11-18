<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-18T12:00:00Z — 스타일 가이드 4장 관찰(11-12)과 지금 코드를 맞대 보니, 추적·사람·'소속' 열·설정 이동 경로는 U37·U38이 이미 고쳤고 시험도 있다. U42는 이 넷을 확인만 한다. 검토자도 AC9.9.3 태그 하나만 빼고 맞다고 봤다.
- 2026-11-18T12:40:00Z — 플러그인 제목은 U16부터 이미 `Cards` 머리였다. 관찰된 '제목만 있는 빈 컨테이너'는 기본 `variant="container"`의 모양이다. 그래서 `full-page`로 정했다(검토 Major 4).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-18T12:40:00Z — Q3을 다시 물었다. 처음 답 A(요약 패널 자리)는 패널이 처음 닫혀 있고 고르지 않으면 닫히는 U19 동작 때문에 첫 방문자에게 안내를 보이지 못한다(검토 Major 1·2). 요청자가 이를 알고 B(표 컨테이너 안)를 골랐다.
- 2026-11-18T12:40:00Z — 목업 14절의 'Cloudscape 기본 분할 손잡이'는 그런 부품이 없어 따르지 못했다. CSS 크기 조절 + 구분선으로 했다(Q4 A).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-18T12:40:00Z — 브리핑 [저장] 하나(Q2 A)를 위해 통제 모듈이 부품 다섯을 내보내게 했다. 폼이 모듈을 한 번 불러와 순서대로 그리고, 상한 값을 소유한다. 모듈이 오기 전에는 [저장]을 꺼서 PUT에 늘 상한이 실린다.
- 2026-11-18T12:40:00Z — 저장하지 않은 받는 곳 수정이 있을 때 스위치를 켜면, 폼의 지금 값으로 동의를 받고 함께 저장한다. 모달이 저장된 값을 보이면 사람이 본 것과 동의한 것이 달라지기 때문이다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-18T12:40:00Z — NFR이 잴 것이 셋이다. `briefing-settings`(3,742B)·`briefing-controls`(3,610B)가 4,096B 안에 드는지, 진입 몫(+500B), 트리 320px에서 '소속' 열이다.
