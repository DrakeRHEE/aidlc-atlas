<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T09:10:00Z — FR3.9의 '고정 샘플 사실 묶음'을 파일로 따로 두지 않았다. 데모 기준 시각(`anomalyAsOf`)에서 만든 데모 묶음이 늘 같으므로 그것을 고정 묶음으로 쓴다. 같은 사실이 두 곳에 있으면 데모가 바뀔 때 어긋나기 때문이다. 검토자도 AC3.7.2·FR3.9와 모순이 없다고 봤다.
- 2026-11-17T09:50:00Z — FR4.5 '실제로 보낸 호출'을 글자 그대로 읽었다. 서명 전에 끝난 credentials는 세지 않고, 서버 인증 거절은 센다(검토 Major 2). U35 BR351.2가 넘긴 결정을 이것으로 닫았다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T09:50:00Z — interaction-spec BriefingCard의 1024px 미만 배치와 다르다. 생성 정보와 [다시 만들기]가 Header actions에 함께 있어서 함께 내려간다. 변경 줄은 interaction-spec에 있다(검토 Major 3).
- 2026-11-17T09:50:00Z — 계약 C53의 '저장은 섹션 briefing에'를 바꾸었다. 켜짐·상한·동의는 새 섹션 `briefing-controls`에 두었다. `briefing.json` 판을 올리면 U35 코드로 되돌릴 때 입력을 잃기 때문이다(검토 Minor 1).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-17T09:50:00Z — 장부는 보내기 직전에 미리 적고, 나가지 않은 호출이면 지운다. 상한 판정·적기·작업 칸 등록을 한 동기 구간에 두어야 동시 요청의 합류와 상한이 함께 지켜진다(검토 Major 1). 지우는 쓰기가 실패하면 더 센 쪽으로 둔다. 비용 통제에서는 그쪽이 안전하다.
- 2026-11-17T09:50:00Z — GET은 막힘을 계산하지 않는다. 5분 다시 읽기마다 카드가 바뀌어 보이지 않게 하려는 것이다. 대신 usage는 늘 싣는다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-17T09:50:00Z — NFR이 정할 것: 기간 횟수 상한 기본값, 기간 일수, 상한 최댓값, `briefing-settings` 청크(3,134B / 4,096B)에 스위치·동의 모달이 들어갈지, 서명 전 credentials를 SDK 오류로 가를 수 있는지.
