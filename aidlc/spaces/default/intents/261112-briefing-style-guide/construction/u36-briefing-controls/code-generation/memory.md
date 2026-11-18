<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-18T00:30:00Z — 서비스에 `controls`가 없으면 U33~U35의 예전 정책을 따른다(편차 3). 앱에서 서비스를 만드는 곳은 `main.ts` 하나이고 늘 `controls`를 넘기므로, 앱의 정책은 `briefingModeOf` 하나다. 검토 R-03이 '타입상 열린 길'을 지적했고, deferred-backlog에 걷어내기를 적었다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T13:50:00Z — 첫 빌드에서 `briefing-settings`가 7,248B로 한도 4,096B를 넘었다(Toggle JS·CSS 2,725B + 새 통제 부분 약 1,470B). 요청자가 A를 골랐다. 스위치는 `RadioGroup`으로 바꾸고, 새 통제 부분과 동의 모달을 `briefing-controls` 청크로 옮겼다. 뒤 숫자는 `briefing-settings` 3,742B, `briefing-controls` 3,610B다(Node 22·24). NFR8.363·PD-4에 변경 줄을 남겼다.
- 2026-11-18T00:30:00Z — 미리보기 JSON의 고정 높이 스크롤을 모달 자체의 스크롤로 바꿨다(검토 R-06, 인라인 크기 값 없앰). Cloudscape pre는 긴 줄을 감싸지 않는다. 다만 모달 안에서 가로로 스크롤되고 페이지 밖으로 넘치지 않는다. e2e에서 400자 라벨로 확인했다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-18T00:30:00Z — U36 e2e는 `reducedMotion: 'reduce'`로 돈다. Cloudscape 페이드 중간 색 때문에 axe 대비 오류가 났기 때문이다. U34 선례를 따랐다.
- 2026-11-18T00:30:00Z — 흉내 모드의 토큰 판정은 가짜 모델 설정의 20,000을 쓴다(U33의 기존 값). 그래서 실제(40,000)보다 먼저 token-limit이 날 수 있다(검토 R-07, 편차 10).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-18T00:30:00Z — Build and Test 캡처 점검에서 볼 것이 둘이다. 좁은 폭에서 카드 머리 배치(BR369.1)와, 미리보기 JSON의 가로 스크롤이다.
