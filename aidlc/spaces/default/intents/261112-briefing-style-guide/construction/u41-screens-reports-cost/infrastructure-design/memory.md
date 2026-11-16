<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-16T08:36:00Z — [unit u41-screens-reports-cost] 화면만 바꾸는 단위라 인프라 변화가 없다. 새 청크도 새 자리도 없다. CI 기준은 U40 CI 수정 실행 43819534899다. 진입 판정선은 기준선(Node 22·24, `93f5283` 뒤) + 800B다. 기준선은 코드 생성 첫 단계에서 잰다. 폭 판정은 CI 글꼴이 정한다고 못 박았다. U40 CI 실패에서 배운 것이다. 질문은 두지 않았다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-16T08:45:00Z — [unit u41-screens-reports-cost] 검토는 READY였다(Major 1·Minor 6). 판정 뒤 모두 반영했다(Guard Policy off).
  - (Major) 리눅스 글꼴로 푸시 전에 잴 길이 없다. 그래서 순위·비중 표의 이름 칸에 `overflow-wrap: anywhere`를 두어 글꼴 폭에 덜 달리게 했다. BR415.1에 `change:`를 남겼다. CI에서 폭 판정이 실패하면 `CI fixes:` 한 번을 예상 경로로 두고, 실패 메시지에 폭 숫자를 넣는다.
  - Minor 반영:
    - e2e 수는 225개다. NFR9.412의 어림 변경은 편차로 적었다.
    - 판정선을 교차 확인하는 숫자(704,354B 이하)를 적었다.
    - 시험 항목마다 파일을 적었다. U41 한정 실행 시험을 더했다.
    - 기록 목록은 이미 고친 것으로 표시했다. U41 푸시 시간은 U42 기록에 넣는다. ` M` 줄 대조를 더했다.
    - CI 시간을 읽는 곳(Playwright 목록 줄, Vitest 파일별 시간)을 정했다.
    - 되돌린 뒤에는 verify·CI로 확인한다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
