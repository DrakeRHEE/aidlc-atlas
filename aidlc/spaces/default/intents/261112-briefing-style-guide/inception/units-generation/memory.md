<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T11:50:00Z — "스토리는 그 단위가 인수 기준 전부를 추적한다"는 표 규칙 때문에 스토리를 단위 사이에 쪼개지 않았다. 팀 관행 Q9 A의 "얇은 실"은 특이점 단위(U32) 위에서 흐름 나머지를 가짜로 끝까지 잇는 U33으로 읽었다(Q2 A).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-12T11:50:00Z — 분해안 승인(Approve Plan) 뒤 간선 둘을 바꿨다. U32 → U31 의존을 없애고 U31 → U32를 더했다(AC7.1.2가 특이점 시간 계산을 확인). U42 → U36을 더했다(AC9.13.4가 브리핑 설정 부분을 확인). 그대로 두면 순환이거나 인수 기준을 그 단위에서 확인할 수 없다. 승인 화면에서 다시 알린다.
- 2026-11-12T11:50:00Z — 앞 단계 대화에서 스토리 수를 55개로 잘못 셌다. 실제는 56개(Must 38, Should 14, Could 4)이고 문서들의 표·추적표는 56개 기준으로 맞다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T11:50:00Z — AC8.1.5("새 코드는 처음부터 헬퍼를 쓴다")는 U30이 소유하되 U32·U33 등이 따르는 교차 규칙으로 두었다. U30을 U32 뒤에 두면 새 코드가 처음부터 헬퍼를 쓸 수 없기 때문이다.
- 2026-11-12T11:50:00Z — 카드 규격(US6.5)은 엷은 배지가 필요해 U38에 의존하는 U36에 두고, U33의 카드는 Cloudscape 부품만 쓰게 했다. 브리핑 흐름이 스타일 흐름을 기다리지 않게 하려는 것이다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T11:50:00Z — e2e가 서빙된 앱에서 가짜 클라이언트를 쓰는 방법(시험 전용 설정)은 U33 FD가 정해야 한다. 기본 실행에서는 켜지지 않아야 한다.
