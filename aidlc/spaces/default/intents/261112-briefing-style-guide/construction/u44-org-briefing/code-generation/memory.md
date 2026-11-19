<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-19T17:30:00Z — 스페이스 라벨의 프로젝트 부분은 프로젝트 키가 아니라 이름이다. 원격이 없는 프로젝트의 키는 로컬 경로라 사용자 폴더가 바깥으로 나가고 해시가 기기마다 달라지기 때문이다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-19T17:30:00Z — 조직 카드 머리를 h3에서 h2로 바꿨다(요청자 A). 대시보드에서 조직 줄 위의 머리는 h1뿐이라 h3이면 axe heading-order 위반이 났다. BR446.4·447.1, functional-spec, SD-7, interaction-spec에 변경 줄을 남겼다.
- 2026-11-19T17:30:00Z — 개발 에이전트가 밝힌 편차는 아홉이다(code-summary 2절). 메모 키에 기준 시각을 더한 것, 서버 범위 형 `{ kind: 'org' }`, 합계 최대 16개, 문구 14쌍, U36 60번 줄을 옮기지 않은 것, 조직 줄을 `BriefingSlot.tsx`로 다시 내보낸 것 등이다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-19T17:30:00Z — 조직 줄을 `BriefingSlot.tsx`에서 다시 내보내 새 청크 파일 없이 `briefing` 청크에 두었다. 진입은 +34B뿐이고, `briefing` 경로는 15,327B / 16,384B다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-19T17:30:00Z — 토큰 최악 실측은 20,878토큰으로 설계 어림(33,700)보다 훨씬 작다. 실제 Bedrock 1회 확인 때 조직 묶음의 실제 입력 토큰과 대조할 만하다.
