<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-02T09:40:00Z — WSJF를 대략 매기면 U5가 U4보다 앞서지만, 가장 위험한 그래프를 먼저 다루려고 U4를 앞에 두었다; 요청자에게 차이를 설명했고 요청자가 점수 모델을 쓰지 않기로 했다.
- 2026-11-02T09:40:00Z — 목표 날짜는 11-29 시연에서 거꾸로 잡은 어림으로만 적었다; 단위마다 Construction 설계 단계가 여러 개라 실제 속도는 B1 뒤에 다시 봐야 한다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-02T09:40:00Z — Construction 검증 명령은 기술 스택이 없어 정하지 않았다; 첫 체크포인트(B1) 전에 요청자에게 묻는다.
- 2026-11-02T09:40:00Z — 요청자가 다음 인텐트에서 요구사항 구현 추적 트리와 리뷰 피드백 반영 추적을 원함; deferred-backlog.md에 남겼고 C14 확장으로 가능함을 설명했다.
