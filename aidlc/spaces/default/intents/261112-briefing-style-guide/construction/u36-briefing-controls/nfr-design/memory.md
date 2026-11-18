<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-17T11:20:00Z — 코드 조사에서 세 제약이 나왔다. (1) `checkChartChunks`는 진입 모듈이 `import()`로 부르는 청크만 받는다. 그래서 동의 모달의 불러오기를 진입 파일 `settings/boundary.tsx`에 둔다. (2) u11-briefing은 파일을 읽지 못한다. 그래서 샘플 파일은 u7-demo가 읽어 `main.ts`로 넘긴다. (3) '보내지 않음'은 오류 이름으로만 가를 수 있다. `BriefingCredentialsError`, 이름 null인 credentials, `BriefingClientLoadError`다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-17T11:40:00Z — 로그 줄이 NFR 요구의 일곱에서 여덟이 되었다. `briefing-send-aborted`는 보내기 전에 끝나는 길을 정하며 생겼다(검토 Major 2). FD 기능 명세 5절에도 한 줄을 더했다.
- 2026-11-17T11:40:00Z — PATH_TARGETS가 어림 87이 아니라 89다. `mode.ts`와 `usage-ledger.ts`도 넣었다(검토 Minor 5).

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-17T11:40:00Z — (13)에서 받는 곳이나 모드가 작업의 것과 다르면, 열쇠를 다시 만들지 않고 보내지 않는다. 합류한 요청과 열쇠가 어긋나지 않게 하고, 사람이 바꾼 설정으로 다시 누르게 하는 편이 단순하다(검토 Major 1).
- 2026-11-17T11:40:00Z — 미리보기 모달은 `briefing` 청크 안에 둔다. 첫 빌드에서 2,048B보다 작게 남을 때만 뗀다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-17T11:40:00Z — `briefing-settings`가 4,096B를 넘으면 코드 생성 때 요청자에게 묻는다. 추천은 (a) 새 부분을 동의 청크로 옮기는 것이다.
