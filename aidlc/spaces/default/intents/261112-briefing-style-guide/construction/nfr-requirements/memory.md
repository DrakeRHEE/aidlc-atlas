<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T13:02:00Z — [unit u30-shared-helpers] 종류가 library라 보안·기술 선택 문서만 만들고, 이 단위에 걸리는 성능·호환·견고성·묶음·시험 요구는 tech-stack-decisions 2절에 함께 적었다. 파생 ID는 단위 번호를 붙인 NFRx.30y로 했다(직전 인텐트의 NFR3.282 선례).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T13:04:00Z — [unit u30-shared-helpers] 검토(READY) Minor 셋을 NFR Design과 코드 계획으로 넘긴다. (1) 시도 함수가 값을 돌려준 뒤 헬퍼가 다시 비교하거나 await 하지 않는다는 불변식 시험. (2) failureLog를 넘기지 않는 자리(U4·U6)는 콘솔 출력 0건. (3) 진입 묶음이 넘칠 때 대응 — 지연 자리 부품을 지연 청크로 빼는 쪽을 먼저 본다.
