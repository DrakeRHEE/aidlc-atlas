<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-09T07:29:05Z — 요청자가 Q1에서 "추천대로, 앞으로는 추천 이유를 자세히"를 지시 — project.md ## Corrections에 규칙으로 영속(learnings persist). 이후 decisions.md의 모든 ADR에 채택·기각 이유를 상세히 적음.
- 2026-11-09T07:29:05Z — 새 구성 요소를 4개로 최소화(ValueMetricsEngine·BaselineStore·ValueInsightsScreens·DeltaChip)하고 나머지는 기존 구성 요소 변경으로 분류 — brownfield에서 경계 신설을 억제(변경 이유가 다른 것만 분리).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-09T08:02:13Z — 요청자 변경 요청(검토 R-01~R-07)으로 수정: DeltaChip을 독립 구성 요소에서 visual-kit 변경으로 흡수(의존 대칭 복구), FR11 소비는 스냅샷 경유로 확정(요청 때 파일 안 읽음 원칙), 대시보드·요약 탭 전달은 자리 등록(C26)으로 바꿔 web-u4 경계 유지, 캐시 키를 snapshotId|기준선 updatedAt|모드로(U6 선례), U8 재사용은 문 노출로 확정.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
