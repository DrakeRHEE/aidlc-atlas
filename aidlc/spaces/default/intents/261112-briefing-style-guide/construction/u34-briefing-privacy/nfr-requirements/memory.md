<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-16T11:50:00Z — [unit u34-briefing-privacy] 질문은 두지 않았다. 고를 것이 요청자 몫이 아니라 기술 판단이기 때문이다.
  - 시간 한도는 U33 값 그대로다(GET cold 1,000ms·warm 300ms, 캐시 적중 300ms).
  - 새 한도는 사람 2,000명 세계의 묶음 만들기 40ms 하나다.
  - 진입 묶음은 뒤 단위 몫 표에 U34 몫이 없어 +60B(잡음)로 정했다.
- 2026-11-16T11:50:00Z — [unit u34-briefing-privacy] 사람 문이나 결정 문이 실패하면 닫힌 쪽으로 실패한다(NFR2.347, NFR6.341). 사람 정보 없이 만든 묶음은 실명을 가리지 못할 수 있다. 이것은 FR2.3의 0건 기준에서 바로 나오는 결론이라 묻지 않았다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-16T12:00:00Z — [unit u34-briefing-privacy] 검토는 READY였다(Major 2·Minor 5). 판정 뒤 모두 반영했다(Guard Policy off).
  - (Major 1) 닫힌 쪽 실패를 '지금 실패 응답'으로 뭉뚱그렸다. 코드와 맞추니 두 경우였다. 문이 던지면 500(서버 오류 처리기, 로그는 이름·코드)이고, 스냅샷이 계속 다르면 409(`BriefingRetryError`)다. 사람 문은 main.ts에서 이름 글 없는 고정 오류로 바꿔 던지게 했다.
  - (Major 2) 데모 기록 전체·디스크 캐시·사람 2,000명을 볼 시험 틀이 없었다. 틀 둘을 U34 코드 생성이 만들게 했다. 데모 세계 틀(`demoSnapshot` + 실제 U3 해석 + U2 임시 폴더 디스크 캐시)과 사람 많은 세계 틀이다.
  - Minor 반영:
    - 미리보기는 묶음과 같아 U36에서 본다.
    - 코드 검토 대신 시험으로 바꿨다.
    - 진입 기대값은 0B다. 웹은 계약을 `import type`으로만 가져온다.
    - `fact-pack.ts` 소유 문제는 NFR 설계에서 (a) 새 파일 또는 (b) 소유 이전 가운데 고른다.
    - perf `include`에 더한다.
    - 40ms는 실측으로 근거를 남긴다.
    - ID `NFR2.3491`을 `NFR2.350`으로 바꿨다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-16T11:50:00Z — [unit u34-briefing-privacy] 이름 찾기를 단순 `indexOf`로 하면, 사람 2,000명 세계에서 40ms를 넘을 수 있다(글자 약 6,000개 × 이름 글 약 170개). 찾는 방식은 NFR 설계가 고르고 실측한다. 런타임 정규식을 쓰지 않는 조건은 그대로다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
