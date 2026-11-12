<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-12T12:20:00Z — 화면 요청 10초 한도(`REQUEST_TIMEOUT_MS`)를 코드에서 확인해, 오래 걸리는 Bedrock 호출을 어떻게 기다릴지를 질문으로 올렸다(Q1 A — 202 + 1초 조회). 결과 코드를 HTTP 오류가 아닌 정상 응답에 두는 것은 api-client가 2xx 아닌 응답에 셸 알림을 띄우는 동작 때문에 가정으로 정했다.
- 2026-11-12T12:20:00Z — 기존 `ErrorCode`에 `CONFLICT`가 있어 새 오류 종류 없이 `details.reason`(pack-changed, regenerate-not-needed, consent-required, sample-mode)으로 구분했다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-12T12:20:00Z — C50 응답에 지금 묶음의 해시(packHash)를 늘 싣기로 했다. 미리보기가 없는 U33 단계에서도 POST가 해시를 보낼 수 있고, "데이터가 바뀌었습니다" 판정에도 쓰인다. 대신 조회마다 묶음을 만들어야 해서 300ms 한도를 NFR Design이 재야 한다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-12T12:20:00Z — 동의 모달의 계정 번호: 계정 확인에는 보통 STS가 필요한데 새 실행 의존은 Bedrock 클라이언트 하나뿐이다. 확인할 수 없으면 프로필 이름을 받는 곳으로 보이는 쪽이 출발점이다. 정밀 목업 검토 R-01과 함께 FD가 닫아야 한다.
