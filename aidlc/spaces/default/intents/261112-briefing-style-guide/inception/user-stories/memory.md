<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T10:39:40Z — 질문을 네 개로 좁혔다(묶음 방식, 화면 스토리 크기, FR7·FR8 덮는 법, SG 인수 기준 쓰는 법). 페르소나 유지와 시연 가이드 미변경은 기본값이 분명해 질문 대신 가정으로 적었다. 네 답 모두 추천안 A다.
- 2026-11-12T10:39:40Z — Q2 A(4장 표 한 줄 = 스토리 하나)에 따라 상단 표시줄·배너와 인텐트 상세 머리는 US9 화면 스토리로 두었다. 이 둘은 Must 요구(FR6.1의 SG-15·16, FR6.4)가 걸려 있어, US9 묶음이 Should여도 두 스토리만 Must로 표시했다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T10:39:40Z — 요구사항에 없는 코너 몇 개를 인수 기준으로 적었다(0건과 읽지 못함 구분, 단가 모르는 모델은 "모름", 실패는 캐시하지 않음, 같은 사람은 같은 가명, 회복하면 오래됨 해제). 새 기능이 아니라 기존 요구의 경계 동작이라 범위를 넓히지 않는다고 판단했다. 근거는 corner-checklist다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T10:39:40Z — 새 열린 질문 셋을 FD로 넘겼다: "다시 만들기"가 캐시를 건너뛰는지(FR3.5 통과 조건과 부딪칠 수 있음), 샘플 모드에도 켜기 스위치가 필요한지, 샘플 안내를 닫은 기록을 어디에 둘지.
