<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T14:10:00Z — [unit u43-space-status-glossary] 질문은 두지 않았다. 정한 값은 넷이다.
  - 시간 한도: U32 NFR1.321(cold 1,000ms·warm 300ms)을 그대로 쓴다.
  - 진입 몫: 뒤 단위 몫 표의 +400B다.
  - 청크: `anomalies`(한도 16,384B)에 카드를 넣고, 새 `glossary` 청크는 4,096B로 시작한다.
  - 카드 상한: 두지 않는다(Q3 A). 대신 스페이스 200개에서 응답 200KB 이하로 묶었다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T14:40:00Z — [unit u43-space-status-glossary] 자문 검토가 NOT-READY였다(Major 4·Minor 7). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) 시험 세계를 U32 `anomalyWorld`(스페이스 200개)로 바꿨다. U23 세계는 스페이스 하나에 모두 완료라 쓸 수 없다.
  - (2) 두 경로를 동시에 불러도 판정이 한 번이 되게 했다. 메모 칸에 약속을 담고, 상태 수는 걸러내기 전 목록으로 같은 칸에서 센다.
  - (3) 진입 판정선은 기준 + 400B 하나(지금 705,419B)다. 진입 목록은 여섯이다. 펼침의 불러오는 중·실패 문구, 문 파일, 등록 줄을 더했다.
  - (4) `briefing` 경로도 `anomalies` 청크를 세므로 함께 본다. U36 몫 4 KB가 안 남으면 `team-status` 청크로 뗀다. `glossary` 청크의 vite 그룹과 check-bundle 상수도 더했다.
  - Minor:
    - termId 길이는 약 22자이고, termId가 실린 최악 시험을 둔다.
    - 순수 파일은 셋이고 PATH_TARGETS 81 → 84다.
    - 줄당 1KB라는 근거를 적었다.
    - 쿼리 400과 봉투를 정했다.
    - 다시 열 때 불러오는 중이 다시 뜨지 않고, KPI 높이를 지킨다.
    - 토큰 정적 시험과 간격 e2e를 더했다.
    - 전부 실패하는 경우의 시험을 더했다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-17T14:10:00Z — [unit u43-space-status-glossary] termId 대응 표는 `fact-pack.ts`가 아니라 용어집 옆의 순수 표로 둔다. 그래서 U33 소유 경로에는 부르는 줄만 더해지고, U33 단독 95%를 지키기 쉽다(U34 선례).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-17T14:10:00Z — [unit u43-space-status-glossary] 진입 +400B는 어림이다. 단추 부분, 문구 한 쌍, 자리 줄, `labelAddon` 속성이 든다. NFR 설계가 진입 목록을 굳힌다.
