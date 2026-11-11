<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-11T01:30:00Z — CI 실행 의무(Testing Contract "CI execution before merge")는 이 계획에 CI Pipeline 단계가 없어 단계 규칙대로 N/A로 적었다. 실제로는 GitHub Actions가 푸시마다 돌았고 마지막 커밋이 녹색이라는 사실을 참고로 함께 남겼다.
- 2026-11-11T01:30:00Z — U29는 모든 단계를 건너뛰어 추적 파일이 없었다. 그래서 단계 10이 FR11·AC11.1.x를 덮이지 않음으로 셌다. 요청자 결정(Q1 A)과 deferred-backlog 위치를 이유로 단 N/A 추적 파일을 U29 코드 생성 폴더에 두어 덮었다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-11T01:30:00Z — 이 단계에 들어오기 직전 `main`이 CI 빨강이었다(U28 뒤 진입 709,804B > 709,610B, Node 22·24). team.md fix-forward 규칙대로 별도 "CI fixes:" 커밋(`92eb913`)으로 고친 뒤 이 단계 명령을 돌렸다. 한도는 바꾸지 않았다.
- 2026-11-11T01:30:00Z — U26 코드 생성 추적의 NFR10.261 대상이 두 경로라 판정기가 거부했다. 한 경로로 고쳤다(내용 불변).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-11T01:30:00Z — 로컬(Node 26)과 CI(Node 22·24)의 gzip 측정 차이 약 580B를 측정 방식 변경(고정 gzip 구현)으로 없애지 않았다. 한도의 판정 주체인 CI 숫자를 기준으로 삼는다고 기록했다(build-instructions·test-results). 측정 방식을 바꾸면 한도의 기준선 자체가 바뀌기 때문이다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-11T01:30:00Z — U26 실측 두 사례와 "도입 전" 정의의 충돌(R-11), U23 절감 0 이하 근거 미전송과 BR223.1의 불일치 — 요청자가 게이트에서 정할 일.
