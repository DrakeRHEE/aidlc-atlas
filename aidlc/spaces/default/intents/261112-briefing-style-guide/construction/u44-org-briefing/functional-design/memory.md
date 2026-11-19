<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-19T03:10:00Z — 조직 범위는 키가 없어도 '두 키 다 없음 → 400'(U33)을 바꾸지 않고 `scope=org`를 더했다. 빠진 키가 조용히 비용이 드는 조직 브리핑이 되지 않게 하려는 것이다.
- 2026-11-19T03:10:00Z — AC3.8.3의 '스페이스 브리핑으로 가는 링크'는 조직 브리핑이 없을 때 조직 줄 안의 '팀별 브리핑 보기'로 둔다. 기존 특이점 개수 줄의 `/explore` 링크는 바꾸지 않았다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-19T03:10:00Z — 조직 묶음의 진행 중·완료 사실은 스페이스 합계와 달리 label에 상태를 붙인다(검토 R-08). 스페이스 묶음의 같은 문제는 해시·샘플이 바뀌어 deferred-backlog로 넘겼다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-19T03:10:00Z — 조직 지시문만 새 판 `u44-1`을 쓴다. 스페이스·인텐트 캐시를 그대로 살리는 대가로 지시문 상수가 둘이 된다.
- 2026-11-19T03:10:00Z — 조회 하나를 한 줄과 카드가 나누려고 `BriefingSlot`에서 `BriefingPanel`을 떼어 낸다(검토 R-03). 기존 슬롯 시험은 test id가 그대로라 녹색이어야 한다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-19T03:10:00Z — NFR 요구로 넘긴다: 조직 묶음 만들기 시간(이름 대조기·`spaceStatuses` 포함), 진입 몫(+254B), `briefing` 청크 증가(남은 2,416B), 새 source 이름과 용어 풀이 연결.
