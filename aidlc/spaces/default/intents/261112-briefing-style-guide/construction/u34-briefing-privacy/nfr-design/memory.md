<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-16T12:10:00Z — [unit u34-briefing-privacy] 질문은 두지 않았다. NFR 요구가 남긴 고를 것은 두 가지였고, 둘 다 기술 판단이었다.
  - 파일 나누기: (a) 새 순수 파일 `privacy.ts`(U34 소유)로 정했다. 그래야 `fact-pack.ts`(U33 소유)의 경로 95%가 U33 시험만으로 유지된다.
  - 이름 찾기 방식: 두 글자 열쇠 색인과 스냅샷별 메모로 정했다. 런타임 정규식 없이 쓸 수 있다.
- 2026-11-16T12:10:00Z — [unit u34-briefing-privacy] `privacy.ts`는 `eslint.config.js`의 `BRIEFING_PURE_FILES` 목록(다섯 → 여섯)에 들어간다. 경계 메시지 수는 그대로다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-16T12:30:00Z — [unit u34-briefing-privacy] 검토는 NOT-READY였다(Major 3·Minor 7). 판정 뒤 모두 반영했다(Guard Policy off, 다시 검토하지 않음).
  - (Major R-01) 색인 메모 열쇠가 `snapshotId` 하나라 매핑을 고친 것을 몰랐다. 사람 문에 `mappingVersion`을 더해 `(snapshotId, mappingVersion)`으로 했다. lane 이름은 범위마다 달라 범위 색인으로 나눴다. '사람 사실이 있는 사람' 집합은 묶음마다 넘긴다.
  - (Major R-02) 가명 꼴 끊기가 4단계 앞에서만 돌아, `사람·3`·`사람 *3`·`사람\n3`·`사람  3`이 4단계 뒤 `사람 3`이 되었다. 이웃 글 조각을 합친 뒤 한 번 더 끊는다.
  - (Major R-03) 되돌리기 꼴에 경계가 없어 `사람 35팀`·`superperson 3`·`사람 007`이 잘못 읽혔다. 리터럴에 왼쪽 경계와 0 없는 번호를 더했다. 묶음 안에서는 가명 양옆에 공백을 넣는다.
  - Minor 반영:
    - 4,096 앞자르기를 뺐다. 이메일은 선형 훑기로 찾는다.
    - '긴 글자부터'를 글 전체 기준으로 정했다. 경계에 실패하면 짧은 후보로 간다. 라틴 판정을 정의했다.
    - `guardPeopleDoor`·`BriefingPeopleDoorError`를 u11-briefing 안에 둔다(시험이 닿음).
    - 다이제스트는 JSON 배열의 해시다.
    - 원문 표본이 데모에서 모자라면 지어낸 원문으로 채운다. 데모에서 고른 것이 10개 미만이면 실패한다.
    - `fact-pack.ts`의 '덮이지 않는 새 줄 5개 이하' 기준을 두었다.
  - FD 규칙 BR342.1·BR346.2·BR347.2에 `change:` 줄을 남겼다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-16T12:10:00Z — [unit u34-briefing-privacy] 원래 이름 글은 정리하기 전에 4,096 코드 포인트까지만 본다(새 방어 한도). 넘는 부분은 어차피 120자로 잘려 묶음에 실리지 않는다. 그래서 결과는 같고, 아주 긴 행 제목이 요청 시간을 잡아먹지 않는다.
- 2026-11-16T12:10:00Z — [unit u34-briefing-privacy] 안내 줄(`pseudonymsKept`)에는 e2e를 두지 않는다. 앱을 다시 켜야 나타나는 상태라 서비스·화면 시험이 맞는 층이다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-16T12:10:00Z — [unit u34-briefing-privacy] 40ms는 코드 생성의 perf 실측으로 확정한다. 넘으면 열쇠를 세 글자로 늘린다. 그래도 넘으면 요청자에게 묻는다.
