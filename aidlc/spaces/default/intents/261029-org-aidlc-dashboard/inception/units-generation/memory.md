<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-02T06:26:00Z — 화면 숫자를 여러 단위가 채우는 스토리(US2.1, US2.4, US2.5, US2.7)는 여러 단위 행으로 두었다; 화면은 U3이 만들고 경과·비용·플러그인 숫자는 U4·U5·U6이 채운다. traceability.json의 대상은 화면을 만드는 단위(U3) 하나로 두었다.
- 2026-11-02T06:26:00Z — 도메인 설계 리뷰에서 위험으로 받아들인 R-01~R-06의 해결 위치를 단위 구현 메모에 배정했다; 승인은 위험 수락이었지만 구현자가 추측하지 않도록 소유 단위를 정해 두었다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-02T06:26:00Z — 승인된 계획은 US5.8·US5.9를 단위에 넣지 않는 것이었으나, 추적 검사가 모든 스토리의 단위 배정을 요구해 U8의 맨 먼저 뺄 Could 후보로 넣었다; 완료 보고에서 요청자에게 알린다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-02T06:26:00Z — U7(시연)만 kind ui로, 나머지는 service로 두었다; 한 프로그램 안의 모듈이지만 각 단위가 읽기·계산·API·화면을 함께 가져 service 설계 산출물이 맞다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-02T06:26:00Z — US5.9의 사내 도구 링크 형식은 플러그인이 없어 미정; U8 Functional Design에서 정하지 못하면 다음 인텐트로 넘긴다.
