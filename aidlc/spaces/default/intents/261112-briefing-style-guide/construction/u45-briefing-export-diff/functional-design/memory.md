<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-19T15:10:00Z — 보고 화면에는 기간만 있고 범위 거르개가 없다. 그래서 내보낼 브리핑은 조직 브리핑 하나다(요청자 Q1 A). PDF·PNG는 보고 영역을 찍으므로 절을 그 영역 안에 그린다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-19T15:10:00Z — Markdown 절은 등록 항목 대신 자리 문맥의 콜백으로 구조를 올린다. 이스케이프는 web-u8 한 곳에서 한다(검토 R-01·R-02).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-19T15:10:00Z — '같은 안건'은 근거 대상 겹침이다(Q3 A). 범위 합계 근거와 가명이 남은 근거는 빼고, 모음이 비면 글자로 비교한다(검토 R-03·R-05). 대가로 '#k' 라벨이 바뀐 스페이스는 다른 대상으로 보인다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-19T15:10:00Z — NFR로 넘긴다. `briefing` 경로는 +1.15~1.65KB로 남은 약 1,039B를 넘을 수 있다(보고 절을 새 청크로 뗄지). 진입 몫은 처음 0이었고 어림은 +250~450B다.
