<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-19T01:40:00Z — PUT 본문의 '바뀐 폼 값'은 이렇게 읽었다. 받는 곳 셋은 하나라도 바뀌면 셋을 함께 보내고, 상한은 바뀌었을 때만 보낸다. 그래서 U35·U36의 기존 PUT 기대값이 그대로 맞는다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-19T01:40:00Z — BR422.3의 info·warning은 visual-kit에 없는 뜻이다. 같은 Cloudscape 색을 쓰는 `trace.in-progress`·`trace.unknown`을 빌렸다. 검토 R-03으로 deferred-backlog에 남겼다.
- 2026-11-19T01:40:00Z — 400 필드 오류 매핑은 PD-2 기본 길에서도 설정 부분에 남겼다. 통제 모듈이 실패한 상태에서도 받는 곳 오류를 보여야 하기 때문이다.
- 2026-11-19T01:40:00Z — 불러오기 실패 첫 문구는 FD의 '브리핑 설정 일부를 불러오지 못했습니다' 대신 진입의 `u2.lazy.failed`를 다시 쓴다(요청자 A, 청크 넘침). PD-3·SD-4에 change 줄이 있다.
- 2026-11-20T06:40:00Z — Build and Test Loop-back 1로 다시 열렸다. 요청자가 고친 계획(Step 11)을 승인했다(c5f797e5). 설정 너비 e2e의 600px 두 단언을 같은 조건의 `expect.poll`로 바꾸고, U35 소유 경로 `settings/boundary.tsx`의 실패-잊기 갈래 시험을 `tests/u35-bedrock-client/web/controls-load.test.tsx`에 더했다(U35 단독 81.81% → 100%). e2e 세 번 연달아 통과, verify 종료 0(3,694개, e2e 264). 앱 코드·기준 값·소유 목록은 그대로다. 재검토는 READY(R-01·R-02 고쳐짐 확인, R-03·R-04 deferred-backlog, 새 R-05는 조치 없음 — deferred-backlog U42 행에 적음).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-19T01:40:00Z — `briefing-settings`는 4,079B/4,096B다. 문구와 새 코드를 줄여 한도를 지켰다. 대신 다음에 이 청크를 키우는 단위는 먼저 나누는 방법을 정해야 한다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-19T01:40:00Z — U8 'CSV 300 ms' 시간 시험이 한 번 309ms로 흔들렸다. CI에서도 흔들리면 측정을 안정시키는 별도 수정을 한다(deferred-backlog).
