<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-09T08:02:13Z — 소스 폴더 번호(u10)와 작업 단위 번호(U22~)를 분리(도메인 설계 R-07 그대로). U29(Could)는 "생략 가능" 표시로 DAG에 남김(Q2 A) — 어느 단위도 u29에 의존하지 않게 간선을 설계해 빼도 DAG가 깨지지 않음. colors.ts를 u22·u28이 공유하는 것은 의존 간선이 아니라 파일 충돌 관리로 분류(순서는 Delivery Planning).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-09T08:30:29Z — 요청자 변경 요청(검토 R-01~R-07)으로 수정: u23↔u26 독립의 근거를 FR6.4 불변식으로 명문화(간선 대신 — 기존 분류 불변을 양쪽 시험이 단언), u29에 u24 간선 추가(표시 자리 의존), kind 선정 기준(주 산출물 쪽) 명시, u24·u25·u27에 --atlas-g-* 변수만 규칙, u25→u23 간선을 히어로 값 전용으로 한정, U24 행 수 13으로 수정, 순서 암시 문구 중립화.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
