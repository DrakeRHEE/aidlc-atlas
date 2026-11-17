<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T04:20:00Z — [unit u35-bedrock-client] 계획은 16단계다. 층 넷마다 구현하고 시험한다(test-after). 그 앞에 기준선·의존 설치·SDK 읽기를 두고, 뒤에 도구·e2e·측정·문서를 둔다. 요청자 확인 항목 둘은 코드 계획 승인 때 보인다. `.gitignore` 세 줄과 README 새 절의 자리·제목이다. 둘 다 요청자의 파일이기 때문이다. Testing Contract는 직전 계획의 JSON을 그대로 옮겼고, `testing-posture verify`의 `contractValid`가 true다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T12:30:00Z — [unit u35-bedrock-client] 개발 에이전트가 16단계를 모두 마쳤다. `npm run verify`는 종료 0이다.
  - 시험: 3,313개, 97.27%, e2e 232개
  - 진입: Node 22·24 705,019B(+272, 판정선 705,047B 안, 여유 28B)
  - 청크: `briefing` 9,073B, `briefing-settings` 3,134B
  - 새 패키지 27개, audit high 0, 경계 메시지 52 → 54
  - 편차는 18개다(code-summary 2장). 큰 것은 넷이다.
    - 계획 밖 `vite.config.ts`·`check-bundle.d.mts`를 고쳤다.
    - H2 기본 처리기라 연결 제한 5초가 없다.
    - RD-6 합류 대신 U33 규칙을 지켰다. RD-6에 변경 줄을 적었다.
    - 표지 하나를 바꿨다.
  - 작업 규칙을 어긴 것 하나: verify 도중 시험 파일 둘을 고쳤다. 그 실행은 버리고 다시 돌렸다.
- 2026-11-17T12:30:00Z — [unit u35-bedrock-client] 추적 파일의 target이 "경로; 경로" 꼴이라 검사가 실패했다(78건). lead가 target마다 맨 앞 경로 하나만 남겼다. 그 뒤 통과했다. 이번이 세 번째 같은 실수다. 다음 계획부터는 개발 에이전트 지시에 "target은 있는 파일 경로 하나"를 넣는다.
- 2026-11-17T12:30:00Z — [unit u35-bedrock-client] 자문 코드 검토는 READY였다(Major 0, Minor 6). 처리 결과는 code-summary 편차 19에 적었다. 코드를 고친 곳은 없다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
