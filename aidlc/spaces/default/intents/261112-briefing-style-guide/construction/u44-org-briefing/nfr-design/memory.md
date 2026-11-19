<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-19T09:40:00Z — 조직 묶음 메모 키는 (snapshotId, mappingVersion, dataMode)다. 기준 정시는 스냅샷에서 정해지므로 키에 넣지 않았다. 검토가 코드로 확인했다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-19T09:40:00Z — `fact-pack.ts`의 비공개 도우미를 새 순수 파일 `fact-drafts.ts`로 옮긴다(검토 R-01). 순환 없이 `org-pack.ts`가 쓰게 하려는 것이다. PATH_TARGETS는 89 → 92이고, `fact-drafts.ts`의 소유는 U33이다.
- 2026-11-19T09:40:00Z — 라벨 가리기를 최종 글자(정리·가명·120자 뒤)로 판정한다. 후보 둘을 처음부터 이름표 묶음에 넣고, 접미사는 120자 안에 남긴다(검토 R-02).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-19T09:40:00Z — `briefing` 경로 어림은 +1,000~1,400B이고 여유는 984B 이상이다. 넘치면 새 청크 대신 먼저 묻는다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-19T09:40:00Z — U33 단독 실행으로 `fact-drafts.ts` 95%가 나오는지는 코드 생성이 확인한다. 안 나오면 소유 단위를 다시 정한다.
