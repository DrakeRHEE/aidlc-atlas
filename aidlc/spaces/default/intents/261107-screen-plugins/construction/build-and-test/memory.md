<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-08 — 전체 검증: Vitest 306파일 1,787개·끝-끝 133개·줄 96.74%·95% 32곳·audit 0. 인텐트 수준 추적 첫 실행에서 NFR3·NFR8이 끊겨 있었음(파생 ID의 실제 파일 대상이 코드 생성 추적에 빠짐) — U16·U17·U21에 구현·시험 실파일 대상을 채워 pass true. U21 CI 빨강 1회는 Linux 글꼴의 히어로 카드 148px — 사이드바 접힘이 1280px 히어로를 4열로 만든 것이 원인, 최소 열 폭 240→300으로 fix-forward(fcf8c1f), U18 e2e는 900 기본 상태를 재도록 절차만 수정. 체크포인트 e2e가 한 번 끊긴 것은 빌더가 남긴 백그라운드 verify와의 포트 겹침이었고 코드 문제가 아니었음.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
