<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-09T08:45:00Z — UI 열린 질문 1(델타 좋은 방향 메타데이터 위치)을 FD가 아니라 이 단계에서 확정(Q2 A: 서버 응답 포함) — 응답 모양이 갈리는 계약 결정이라 여기가 맞는 자리. 수식은 계약이 아니라고 선을 그어 FD 확정이 계약 모양을 바꾸지 않게 함(open questions 표에 명시). 자리 계약(C42)으로 도메인 설계 검토 R-08을 닫음.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-09T10:20:54Z — 요청자 변경 요청(검토 R-01~R-08)으로 수정: 칩 prop을 서버 판정 Delta 수신형으로 통일(판정 한 곳 — refined-mockups의 interaction-spec과 다른 모양이 됨: 계약이 우선하고 FD가 두 문서를 정합), C47 신설(charts.ts PeriodDelta.goodDirection? — 소유 server-u8, 작업 U25), C42에 등록 타입·순서 키·SlotContext 고정, 서버는 raw만 주고 형식은 화면 한 곳 규칙, C45·C40 부분 파싱 금지 통일, traceState 네 경로·폴백 규칙 명시.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
