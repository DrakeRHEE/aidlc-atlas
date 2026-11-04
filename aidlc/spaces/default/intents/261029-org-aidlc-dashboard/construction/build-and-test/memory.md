<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-04T14:20:00Z — 단위 경로 커버리지 기준은 그 경로를 가진 단위의 범위 실행에서만 판정하는 것으로 해석했다; 다른 단위의 시험은 그 경로를 다루지 않아 그 실행의 수치는 의미가 없고, 전체 실행에는 다섯 기준이 모두 걸린다(값은 그대로).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-04T14:20:00Z — U8이 C12에 더한 기간 함수 시험을 U8 폴더에서 U4 폴더로 옮겼다; C12와 그 95% 기준은 U4 소유인데 U4 범위 실행이 그 함수를 덮지 못해 81.87%로 나왔다.
- 2026-11-04T14:20:00Z — U8 코드 리뷰가 Build and Test로 넘긴 NFR1.63 실제 측정을 `real-scale.test.ts`로 더했다(실제 U4·U5, 첫 요청 약 120ms).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
