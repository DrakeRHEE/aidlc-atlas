<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-19T09:00:00Z — 시간 한도는 기존 NFR1(2,000 인텐트 cold 1,000ms·warm 300ms)을 조직 GET·미리보기에 그대로 썼다. 묻지 않았다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-19T09:00:00Z — U44 진입 몫을 U43 문서의 +128B에서 +300B로 넓혔다(요청자 NFR Q1 A). U42 뒤 진입이 704,938B로 줄었고, 뒤 단위 U45는 몫이 0이다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-19T09:00:00Z — warm 300ms를 받치려고 메모를 둘 둔다(스페이스 상황, 조직 묶음). 묶음 메모는 언어를 키에서 빼서 ko·en이 같은 묶음을 쓴다. 대가는 정시마다 첫 요청이 cold라는 것이다(검토 R-02).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-19T09:00:00Z — cold 경로의 부분별 시간(재료·이름 대조기·스페이스 상황·묶음)은 코드 생성 첫 단계에서 잰다. 합이 800ms를 넘으면 완화 수단을 먼저 쓴다(검토 R-03).
