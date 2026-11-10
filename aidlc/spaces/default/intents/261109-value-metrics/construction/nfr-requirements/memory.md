<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-10T12:00:00Z — [unit u25-report-chips] 수치 목표는 전부 기존 한도의 상속(U12 히어로 500ms·1초·200ms·12배, U18 96~144px, 진입 몫 +1,200B, report-charts 10,905B)이라 질문 없음. 검토 NOT-READY(Major 3·Minor 2)의 지적은 판정 기록 전에 전부 반영: 16주 규모 세계에서 같은 한도를 따로 재기, 히어로 칩의 가로 넘침·세로 중심 기준과 "값 Box 안" DOM 조건, 서버 소유 경로(u12 metrics/weeks, u13 trend/activity) 추가, C40 0회 단언은 web-u8 jsdom 시험으로, 계약 요약 정정은 NFR 설계 단계에서.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
