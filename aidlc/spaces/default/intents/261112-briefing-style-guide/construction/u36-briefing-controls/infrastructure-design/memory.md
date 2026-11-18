<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T11:15:00Z — AWS 자원과 CI 설정 변경은 없다. U36은 실제 모드를 켤 수 있게 할 뿐이고, 호출은 U35 클라이언트와 요청자의 전용 프로필로 한다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T11:25:00Z — 첫 e2e 서버(샘플 모드)는 U36 뒤 '켜는 방법' 링크가 없다. 그래서 U32 명세의 링크 단언 셋을 흉내 서버의 꺼진 상태로 옮긴다(검토 Major 1). `playwright.config.ts` 주석도 고친다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-17T11:25:00Z — 동의를 지우는 API를 시험만을 위해 만들지 않았다. e2e는 needs-renewal(모델 바꿈)로 동의 모달을 띄우고, none 상태는 화면 단위 시험이 본다. 공용 도우미로 켜고 끄며, 횟수 경고는 지금 used를 상한으로 맞춰 만든다(검토 Major 2).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-17T11:25:00Z — 코드 생성 첫 단계에서 e2e 전체를 훑어, 브리핑 꺼짐·켜는 링크를 단언하는 다른 명세(U39~U41·U43)가 있는지 본다.
