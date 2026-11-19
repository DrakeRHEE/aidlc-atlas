<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-19T10:00:00Z — AWS 자원·CI 설정 변경은 없다. 바깥 호출은 U35 클라이언트·U36 동의·장부를 그대로 쓴다. 앱 데이터 폴더에는 조직 캐시 항목 파일만 는다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-19T10:00:00Z — 첫 서버 e2e는 읽기만 한다(검토 R-03). e2e가 알파벳 순서로 돌아 U44 뒤 명세 여섯이 대시보드를 연다. [만들기] → 샘플 흐름은 단위 시험이 맡는다.
- 2026-11-19T10:00:00Z — 웹 순수 파일용 ESLint 블록은 만들지 않는다. 새 블록은 메시지 수를 늘린다. `org-line-state.ts`는 지금 u11 웹 폴더 블록을 따른다(NFR 설계 LC-12a에 변경 줄).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-19T10:00:00Z — U33이 소유하는 `fact-pack.ts`·`fact-drafts.ts`에는 org만 지나는 줄을 10줄 이하로 둔다. U33 단독 실행으로 95%를 지키려는 것이다(검토 R-01). org 로직은 `org-pack.ts`에 모은다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-19T10:00:00Z — 코드 생성 Step 1은 U44 뒤 명세 여섯이 대시보드 리드 영역을 단언하는지 훑는다.
