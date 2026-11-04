<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

- 2026-10-29T10:06:00Z — Q7 "실제 데이터가 보여도 상관없어"를 데모 모드는 유지하되 노출 방지 장치(배지 강제, 전환 잠금)는 두지 않는 것으로 해석.
- 2026-10-29T10:06:00Z — Q3 "둘 다"(타임라인 + 이벤트 피드)를 따르며 탭은 넣지 않음; 리뷰에서 산출물 영역이 빠졌다는 지적이 나옴.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
