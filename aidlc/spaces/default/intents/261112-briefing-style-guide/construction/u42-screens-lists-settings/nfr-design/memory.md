<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-18T12:55:00Z — 웹은 동의 판정을 다시 만들지 않는다. GET의 `consent.state`(묶음 판 포함)와 '폼의 받는 곳이 저장된 것과 다른가'로 정하고, 통제 모듈의 `needsConsent` 하나에 둔다. 켜진 채 상한만 바꾸는 저장은 needs-renewal이어도 모달 없이 저장된다(서버 BR362.3과 같음, 검토 Major 1).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-18T12:55:00Z — 토큰 이름을 FD의 `--atlas-field-width`에서 `--atlas-size-field`(표 규칙)로 바꿨다. U37 토큰 수 시험은 15 → 17이다.
- 2026-11-18T12:55:00Z — 통제 모듈을 불러오지 못하면, 받는 곳이 그대로인 저장(프로필·리전·모델)은 된다. U36에서 되던 일을 잃지 않게 하려는 것이다(검토 Minor 4).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-18T12:55:00Z — 구분선 색은 `--atlas-shell-border`를 다시 쓴다. 새 색 토큰을 만들면 U28의 겹침 조건을 다시 재야 하기 때문이다(검토 Major 3).
- 2026-11-18T12:55:00Z — 두 청크가 모두 4,096B에 가깝다(어림 3,850~4,050 / 3,650~3,900). 첫 빌드에서 바로 잰다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-18T12:55:00Z — 실패한 동적 불러오기를 같은 문서에서 다시 받는지는 브라우저마다 다를 수 있다. 두 번째 실패면 새로 고침을 안내한다.
