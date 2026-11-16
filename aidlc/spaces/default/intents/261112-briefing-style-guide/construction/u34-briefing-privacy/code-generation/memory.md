<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-16T12:45:00Z — [unit u34-briefing-privacy] 계획은 14단계 test-after다. 층은 넷이다: 계약·판, 순수(`privacy.ts`·`fact-pack.ts`·`verify.ts`), 재료·서비스(`materials.ts`·`people-door.ts`·`service.ts`·main.ts), 화면 한 줄. 새 e2e는 없다. 시험 틀 둘(데모 세계, 사람 많은 세계)과 perf 항목 셋을 둔다. 진입 기대값은 0B, 판정선은 +60B다. 요청자가 계획을 그대로 승인했다(Approve Plan).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-16T13:50:00Z — [unit u34-briefing-privacy] 개발이 14단계를 마쳤다. verify의 종료 코드는 0이다.
  - **수치**
    - 시험: 3,195개(+71), 97.22%
    - 커버리지: `privacy.ts` 99.54%, `fact-pack.ts`는 U33 단독 100%
    - perf: 묶음 만들기 중앙값 1.0ms(두 글자 열쇠)
    - 묶음 크기: 진입 −8B, `briefing` +129B
    - 원문 표본: 데모에서 30개
  - **편차 아홉**
    - 사람 문을 필수로 하고, U33 틀에 빈 사람 문을 둠
    - 문구 두 쌍(새 출처의 이름 문구 하나 더)
    - 매핑 판은 `mapping.version`
    - 이웃 조각 합치기가 지금은 닿지 않음(줄 299)
    - 태그 글자가 남음(`b보관/b`)
    - 안내 줄 axe 미실행
    - 지어낸 원문은 결정 이벤트로만 넣음
    - 데모 세계 사본을 '실제'로 표시
  - **안내 줄 axe:** 요청자 A로 e2e 하나를 더한다.
  - **작업 규칙 위반:** `2>/dev/null` 2회, 파이프를 단 verify를 멈추고 다시 돌림, `.vitest/`를 만들었다가 지움.
- 2026-11-16T14:10:00Z — [unit u34-briefing-privacy] 안내 줄 e2e를 더했다(요청자 A). 두 테마 axe는 0건이고, e2e는 226개, verify는 종료 코드 0이다.
- 2026-11-16T14:15:00Z — [unit u34-briefing-privacy] 자문 코드 검토는 READY(Major 0·Minor 6)였다.
  - 고친 것: Minor 1(데모 세계 시험이 U4 lane 이름도 훑음), Minor 5(새 시험 수 70)
  - 받아들인 것: Minor 2·3·4·6. 이유는 code-summary.md 편차 10에 적었다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-16T13:50:00Z — [unit u34-briefing-privacy] 한글 2글자 이름이 더 긴 낱말 안에서 가려질 수 있다(이준비 안의 이준). 기능 설계 Q2 A 그대로 받아들였다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
