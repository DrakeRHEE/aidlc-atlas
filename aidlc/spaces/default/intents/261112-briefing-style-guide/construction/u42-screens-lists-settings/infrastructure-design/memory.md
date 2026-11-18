<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-18T13:05:00Z — UI 단위라 AWS 자원·서버·데이터 파일·CI 설정은 바뀌지 않는다. 바뀌는 시험 설정은 `vitest.config.ts` `include` 두 줄과 e2e 공용 도우미 `resetFakeBriefing`뿐이다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-18T13:05:00Z — 검토 R-05를 따라 둘째 서버를 같이 쓰는 명세 넷(U32·U33·U35·U36)을 훑었다. U36 `renewal()`이 바뀐 초기화에 기댄다. 그 PUT에 `profileName: E2E_PROFILE`을 더해 '모델만 다름'의 뜻을 지킨다. 고치는 것은 기존 U36 명세 한 줄이다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-18T13:05:00Z — 불러오기 중 상태는 e2e로 붙잡지 않는다. 너무 짧아 흔들리기 때문이다. 대신 단위 시험이 그 의미(`aria-busy`, [저장] 꺼짐)를 본다. 실패 상태는 `page.route`로 막아 e2e axe를 돌린다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-18T13:05:00Z — 두 청크 모두 한도에 가깝다. 옮긴 뒤 `briefing-controls`가 넘치면 멈추고 묻는다. 선택지는 셋째 청크, 문구 줄이기, 한도 바꾸기다.
