<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-16T08:25:00Z — [unit u41-screens-reports-cost] 비용 차트는 지연 자리 셋으로 나누되 같은 `import()` 하나를 함께 쓴다. 청크는 한 번 받고, 컨테이너 틀·표 보기는 진입에 둔다. 대가로 자리마다 시험 id가 생기고(`u5-chart-<보기>-chunk-*`), `cost-chart-state.ts`가 진입으로 옮긴다. 점 글자 색은 고정 색 둘 + 청크 안 선택 표로 해 진입 토큰을 둘로 줄였다. 히트맵 색은 라이트 단계 1의 여유를 3.21로 넓혀 다시 골랐다. e2e는 불러오기 6·axe 12로 CI 어림 약 34초다. 질문은 두지 않았다.

- 2026-11-16T08:40:00Z — [unit u41-screens-reports-cost] 검토는 NOT-READY였다(Major 3·Minor 6). 판정 뒤 모두 반영했다(Guard Policy off).
  - (1) `cost-chart-state.ts`는 `charts/donut-slices.ts`를 가져와서, 진입으로 옮기면 청크 모듈이 진입에 끌려온다. 그래서 옮기지 않는다. 대신 진입 `costShell`(요약만)과 청크 `costChartState` 두 겹으로 판정한다. `centsOf`는 새 진입 파일 `cost-view.ts`로 옮기고, `donut-slices.ts`가 옛 이름으로 다시 내보낸다.
  - (2) 일별 표·요청은 청크 안이라 일별 비용 컨테이너를 틀째 청크에 둔다. 도넛 보기는 같은 키로 일별 응답을 나눠 받는다. BR414.1에 `change:` 줄을 남겼다.
  - (3) `useShell()`은 제공자 밖에서 던진다. 그래서 예외 없는 `useShellTheme()`을 더해 기존 그래프 시험을 지킨다.
  - Minor: axe 12회로 맞춤, 시간 어림 넓힘, 점 글자 표 아홉 × 둘 다 적음(다크 사람 5 흰색 4.55로 빠듯), 새 토큰 대신 지금 고정 토큰 둘 재사용, 자리별 다시 시도 동작과 내보내기 모양, 빈 머리 자리와 포커스 조건, 줄일 순서 둘 더함.
  - 검토 에이전트가 대비 계산용 scratch 파일을 `/tmp`와 `scripts/`에 만들었다. 둘 다 지웠다(`/tmp/c.mjs`는 내가 지움). 파일 규칙에 어긋난 일이다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
