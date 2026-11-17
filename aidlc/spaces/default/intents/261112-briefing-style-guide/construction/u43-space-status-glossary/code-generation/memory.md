<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T07:40:00Z — 진입 판정선은 사람이 대조하는 값이다(도구 한도 709,610B는 +750B 몫을 판정하지 못함). 다음 단위의 판정선은 그 단위의 첫 측정(지금 705,737B) + 그 단위 몫으로 다시 잡는다. 그래서 U43의 32B 여유는 다음 단위로 넘어가지 않는다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T07:00:00Z — 실측 진입이 705,737B(+718B)라 판정선 705,419B를 318B 넘었다. 요청자가 A를 골라 몫을 +750B로 넓혔다(판정선 705,769B). NFR8.431·PD-2·cicd-pipeline에 변경 줄을 남겼다.
- 2026-11-17T07:00:00Z — 개발자 편차 셋은 검토자가 타당하다고 봤다. BR438.1 출처는 일곱이 아니라 여섯이다(계획 숫자가 틀림). 최악 묶음 시험은 U43 파일에 두었다. 팝오버 단추 앞에 공백을 두지 않았다(U40 KPI 라벨 `textContent`).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-17T07:40:00Z — 검토 Minor 1(웹 termId 단언)은 계약 타입을 좁히지 않고 풀이 쪽 대체 문구로 막았다. 옛 서버가 모르는 id를 보내도 받아야 하고, 대체 문구는 `glossary` 청크 안이라 진입이 늘지 않는다.
- 2026-11-17T07:40:00Z — 검토 Minor 3(같은 이름 카드 링크)은 `ariaLabel`에 프로젝트 키를 더해 고쳤다. 언어와 상관없는 글자라 문구 키가 없고, `anomalies` 청크 안이다. 보이는 이름이 겹쳐 보이는 문제는 Build and Test 캡처 점검에서 요청자가 본다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-17T07:40:00Z — 데모 스페이스 이름이 대부분 `default`라 카드 이름이 겹쳐 보인다. Build and Test 캡처에서 요청자에게 보인다(deferred-backlog "데모 스페이스 이름" 줄).
