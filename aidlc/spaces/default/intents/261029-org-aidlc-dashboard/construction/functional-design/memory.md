<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-02T11:50:00Z — [unit u1-walking-skeleton] "이 인텐트도 데모에 넣자"를 복사가 아니라 저장소 자신을 데모 출처로 읽는 것으로 해석했다; 새로 커밋하는 데이터가 없어 금지 규칙과 부딪히지 않고, 요청자가 요약 확인에서 받아들였다.
- 2026-11-02T11:50:00Z — [unit u1-walking-skeleton] 데모 워크스페이스는 상위 저장소(aidlc-atlas)의 Git origin을 물려받으면 안 되므로, 워크스페이스 루트가 Git 최상위일 때만 Git origin을 쓰기로 했다.
- 2026-11-04T03:40:00Z — [unit u5-cost] 기록 도구(.claude/tools/aidlc-usage.ts)가 단계 비용을 그 컴퓨터의 누적값으로 다시 적으므로, 단계 완료 기록을 모두 더하지 않고 (클론, 단계, 단위)마다 마지막 것만 센다; 다른 클론은 더한다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-04T10:40:00Z — [unit u8-reports-analytics] 샘플 감사 기록의 지적 처리에 severity를 더하려고 생성기를 고치되 난수는 더 쓰지 않기로 했다; 난수를 쓰면 기존 샘플 값이 모두 바뀌어 U2~U7 시험 기대값이 크게 흔들린다.
- 2026-11-04T10:40:00Z — [unit u8-reports-analytics] 보고의 timeZone을 서버 시간대와 같을 때만 받기로 했다; U5 비용이 서버 시간대의 날짜로 기간을 나누므로 다른 시간대를 받으면 시간과 비용의 기간 경계가 어긋난다(같은 컴퓨터 앱이라 실제로 다를 일은 드묾).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-02T11:50:00Z — [unit u1-walking-skeleton] 고정 데모 기록은 이 저장소에 커밋되어 Git 작성자가 모두 요청자가 된다; U3 기능 설계에서 데모 사람 연결 방법을 정해야 한다.
