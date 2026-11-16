<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-16T12:20:00Z — [unit u34-briefing-privacy] 서버 안쪽만 바뀌는 단위라 인프라 변화가 없다. 클라우드 자원도 새 청크도 없다. 질문은 두지 않았다.
  - CI 기준은 U41 실행 43852712226이다.
  - 진입 판정선은 기준선 + 60B(기대 0B)이다.
  - perf 프로젝트는 10파일이 된다.
  - 서버 메모리에 가명표 LRU와 바탕 색인이 생기지만, 끄면 사라진다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-16T12:35:00Z — [unit u34-briefing-privacy] 검토는 READY였다(Major 2·Minor 6). 판정 뒤 모두 반영했다(Guard Policy off).
  - (Major 1) 되돌린 U33 서버의 캐시 처리를 잘못 적었다. 사람 사실 출처가 든 항목은 켤 때 `corrupt`로 거부되어 지워진다. 나머지는 쓰이지 않다가 보관 규칙으로 지워진다. 오류는 아니다. NFR6.345도 고쳤다.
  - (Major 2) U33 린트 시험은 순수 파일 다섯을 이름으로 박아 두어 `privacy.ts`를 재지 못한다. U34 린트 시험을 더했다.
  - Minor 반영:
    - 개수 시험에서 고칠 곳(제목·`toHaveLength`·주석)을 바로잡았다.
    - 판이 키에 들어가는 두 길을 적었다.
    - 틀은 파일 안에서 `beforeAll`로 한 번 만들고, `cleanup()`으로 임시 폴더를 지운다.
    - ×2.73의 출처와 병렬 합이 상한이라는 점을 적었다.
    - 두 커밋 뒤에 대조하고, `git add -A`는 쓰지 않는다.
    - NFR 넷의 표기, '새 줄 5개'를 읽는 곳(Uncovered Line #s)을 적었다.
  - 검토자가 범위 밖 grep 한 번(`../*/*/cicd-pipeline.md`)을 했다고 스스로 적었다. 판단에는 쓰지 않았다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
