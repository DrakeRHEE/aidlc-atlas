<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->

- 2026-11-06T01:14:03Z — [unit u12-dashboard-hero] 사용자가 "히어로" 용어가 어색하다고 지적; 처음 요청 글에서 온 업계 용어라 설명했고, 사용자 선택으로 이 단위 설계 문서는 "핵심 지표 영역"으로 쓴다. 코드·계약 이름(dashboard.hero, /metrics/hero)은 유지. 최종 게이트 learnings 질문 후보(사람이 읽는 문서에 업계 영어 용어 대신 화면 용어 쓰기).
- 2026-11-06T01:14:03Z — [unit u12-dashboard-hero] 추적률 "연결됨" = personId 있음(mapping·git), 사용자 Q1 A. 시연 시작 버튼은 U3가 U7을 가져올 수 없어 새 숫자 자리 dashboard.onboarding.demo(U7이 채움)로 둔다.

- 2026-11-06T03:54:01Z — [unit u9-traceability] Q1 A(샘플 셋)의 대표 인텐트를 checkout-redesign 대신 끝난 order-history-export로 둠 — checkout-redesign은 샘플에서 Inception 중이라 파일까지 이어진 사슬을 만들 수 없음. 요청자에게 알림.
- 2026-11-06T03:54:01Z — [unit u9-traceability] AC 목록은 stories.md 대신 단위 기록에 나온 AC ID로 만듦(FR1.1 읽는 파일 목록에 stories.md 없음).
