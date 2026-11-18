<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T10:30:00Z — 요청자가 Q1 A를 골랐다. 하루(최근 24시간) 20회이고 최댓값은 200회다. 기간 일수는 코드 상수 1이다.
- 2026-11-17T11:00:00Z — 미리보기 응답 상한은 사실 수가 아니라 입력 토큰 상한에서 끌어냈다. 160KB다(검토 R-07).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T11:00:00Z — 동의 모달은 '넘으면 분리'가 아니라 처음부터 `briefing-consent` 청크로 뗀다. `briefing-settings`에 남은 961B로는 모달이 들어가지 않는다(검토 R-09).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-17T11:00:00Z — 깨진 장부는 빈 장부로 다시 센다. 최악은 상한만큼 한 번 더 보내는 것이고(기본 약 $9.6), 받아들였다(검토 R-06).
- 2026-11-17T11:00:00Z — 설정 GET·PUT의 시간 한도는 두지 않았다. 잴 수단이 없는 한도는 요구가 아니기 때문이다(검토 R-04).
- 2026-11-17T11:00:00Z — 계정이 바뀌어도 앱은 알아채지 못한다. Q2 A에서 오는 남는 위험이고, 모달 문구와 README로 완화한다(검토 R-12).

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-17T11:00:00Z — NFR Design이 정할 것: POST (13)에서 읽은 설정 한 벌을 작업에 넘기는 구조(검토 R-02), 되돌리기 시험의 U35 고정 사본, `briefing-preview` 청크로 뗄지(briefing 경로 2,048B 남김).
