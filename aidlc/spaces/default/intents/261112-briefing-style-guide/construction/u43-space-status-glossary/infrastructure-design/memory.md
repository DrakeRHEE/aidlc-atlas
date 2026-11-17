<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T16:00:00Z — [unit u43-space-status-glossary] AWS 자원과 바깥 호출이 없어 IaC는 두지 않았다. CI 설정도 바꾸지 않는다. 질문은 두지 않았다.
- 2026-11-17T16:00:00Z — [unit u43-space-status-glossary] 요청자가 U35에서 고른 "CI 없이 푸시"(C)는 그 단위에만 적용된다고 읽었다. 그래서 U43 커밋 전에 CI 상태를 다시 보고, 여전히 막혀 있으면 다시 묻게 했다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T16:20:00Z — [unit u43-space-status-glossary] 자문 검토는 READY였다(Major 2·Minor 5). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (1) CI를 확인하는 기준을 정했다.
    - "시작하지 못함"은 다섯 작업 모두 `steps` 0개인 경우다.
    - `gh run watch`는 60분까지 기다린다.
    - 결제가 고쳐진 뒤 첫 실행이 U34·U35·U43을 한꺼번에 시험한다는 위험을 적었다.
    - 푸시 뒤에도 확인하고, CI가 녹색이기 전에는 태그를 붙이지 않는다.
  - (2) 메시지 수 54를 단언하는 U32·U31 시험도 기대값을 옮길 대상으로 넣었다.
  - Minor:
    - 판정선 705,419B와 기준선 숫자를 적었다.
    - 묶음 판정 다섯을 각각 대응과 함께 적었다.
    - perf 한도와 명령을 적었다.
    - NFR7.431·9.431을 추적에 넣었다.
    - 카드 200장 단계를 더했다.
    - 비용에 termId 토큰이 늘어난 몫을 넣었다.
    - 되돌리기 기준을 `8fc4196`으로 바꿨다.
    - 캡처 위치와 동시 호출 단언 둘을 적었다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
