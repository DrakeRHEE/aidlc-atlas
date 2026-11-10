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
- 2026-11-09T15:09:25Z — [unit u22-value-kit] 검토 READY의 열린 지적 4건(Major 1): pct 부호 규약(어댑터 change×100은 음수 가능 — "▼ --52%" 위험)·반올림 책임·pct 누락/0% 표기, 상태 문구 ko·en 키, 형식 함수 경계 입력(음수 센트·KRW 소수 자릿수·24h 표기), AC5.2.2 사유에 C47 경로 보완. **이 단위의 코드 생성 계획에서 전부 확정해 계획 승인으로 받는다** — pct는 부호 있는 값+칩이 정수 반올림(half-up)+절댓값 표기(기호가 방향 전달), 누락 시 기호+글자만, 반올림 0은 "0%" 그대로가 초안.
