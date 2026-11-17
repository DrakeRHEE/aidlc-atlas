<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T15:10:00Z — [unit u43-space-status-glossary] 질문은 두지 않았다. 정한 것은 다섯이다.
  - 메모 칸을 넓혀 `spaceCounts`·`spaces`·결과를 담는다. `pending` 약속을 두 경로가 함께 쓴다.
  - 디렉터리 문에 `listSpaces`를 더한다. 인텐트 없는 스페이스도 카드가 있어야 하기 때문이다.
  - 진입은 +340~500B로 어림하고, 줄이는 순서 셋을 둔다.
  - 카드는 `anomalies` 청크에 넣는다. `briefing` 경로 여유가 U36 몫 4 KB보다 작아지면 그때 뗀다.
  - 경계 메시지는 +2로 어림한다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T15:40:00Z — [unit u43-space-status-glossary] 자문 검토가 NOT-READY였다(Major 3·Minor 7). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) 스페이스 목록은 새 문 `listSpaces` 대신 스냅샷의 `spacesOf`에서 얻는다. 그래서 U3·main.ts를 바꾸지 않는다.
  - (2) 봉투는 `/anomalies`처럼 `{ data, meta }`다.
  - (3) 지렛대 칸(`LeverageCellFrame`, 진입)은 `labelRef` 스팬 밖에 둔다. 감사 가능성(h2)은 `Header` `info` 자리에 둔다. 진입 표에 지렛대 칸 줄을 더해 +370~550B가 됐다.
  - Minor:
    - 몫을 넘으면 먼저 요청자에게 묻는다(U41 선례).
    - `pending`은 `finally`에서 같은 약속일 때만 지우고, 기다린 쪽도 스냅샷을 비교한다.
    - `glossary-text.tsx`에는 예외 블록을 두고, `TermId`는 형으로만 가져온다.
    - 다시 내보내기 금지와 공용 청크 조건을 적었다.
    - termId도 모델에 가고 `PROMPT_VERSION`은 그대로다.
    - 간격 e2e는 U39 명세다.
    - ADR-U43-1(대안 넷)을 적었다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-17T15:10:00Z — [unit u43-space-status-glossary] 진입 어림의 위쪽 끝(+500B)이 몫(+400B)을 넘는다. 히어로 네 곳의 단추를 진입에 두는 대가다. 펼침 단추를 지연 청크로 미루면 첫 표시에서 단추가 늦게 나타나 배치가 흔들린다. 그래서 진입에 두고, 넘으면 줄이는 순서를 따른다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-17T15:10:00Z — [unit u43-space-status-glossary] 인텐트 상세 KPI 칸과 감사 가능성 제목이 진입에 있는지는 코드 생성 첫 빌드에서 확인한다. 진입 표의 숫자가 그에 따라 바뀐다.
