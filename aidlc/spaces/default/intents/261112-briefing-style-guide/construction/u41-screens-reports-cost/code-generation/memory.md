<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-16T09:05:00Z — [unit u41-screens-reports-cost] 계획은 14단계 test-after다. 층은 셋이다. 순수 넷(`cost-view.ts`·`heat-model.ts`·`donut-slices.ts`·`shareName`), 보고 화면, 비용 화면에 그래프 점 글자가 붙는다. 진입 측정은 두 번이다. 측정 1은 색 토큰만 넣은 뒤이고, 측정 2는 다 넣은 뒤다. 판정선은 Step 1의 Node 22·24 실측 + 800B이고, 704,354B 이하로 교차 확인한다. 요청자가 계획을 그대로 승인했다(Approve Plan).
- 2026-11-16T10:05:00Z — [unit u41-screens-reports-cost] 데모 기간(2026-10)의 히트맵에 다섯 단계가 모두 나온다(max 10). 그래서 e2e B1에 활동 응답 가짜가 필요 없다. jsdom은 Grid s 경계를 재지 못한다. 단위 시험은 기본 12칸만 보고, 나란히 놓이는지는 e2e B3가 본다.

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-16T10:05:00Z — [unit u41-screens-reports-cost] 개발이 Step 12에서 멈췄다(멈춤 조건 2·3).
  - (진입) 기준은 Node 22·24 703,551B다. 측정 1(색 토큰만)은 +87B, 다 넣은 뒤는 +1,210B(704,761B)였다. 줄이기 셋으로는 약 30B만 줄었다. 요청자 Q1 A로 몫을 +1,210B로 넓혔고, 공용 여유는 약 3,390B다(NFR8.411·8.414 변경 줄).
  - (막대 열) Cloudscape Table이 `width: '60%'`를 정확히 지키지 않았다(0.571~0.600). 요청자 Q2 A로 지정 폭을 65%부터 올리고, 판정 0.6은 그대로 둔다(BR414.4·BR415.1 변경 줄).
  - 개발 편차 일곱 가지는 code-summary.md에 적는다.
    - 점 글자 표를 `graph/mark-text.ts`로 뺌
    - 막대 바탕에 `--atlas-g-gridline` 씀
    - `humanNote`를 머리 description으로 옮김
    - 표 h4를 `aria-label`로 바꿈
    - 에이전트 자리 상태 id를 `u5-chart-agent-*`로 바꿈
    - spacing e2e 준비 신호를 일별 카드로 바꿈
    - 첫 요청 중에도 비활성 메뉴를 그림
  - 개발이 셸 heredoc을 2회 썼다(쓴 파일 없음). 측정 실험으로 빌드를 4번 더 돌렸다.
- 2026-11-16T10:40:00Z — [unit u41-screens-reports-cost] 개발을 마쳤다.
  - 지정 폭은 70%다. 65%에서는 순위 900px가 0.618이라 한 단계 더 올렸다.
  - 진입은 Node 22·24 704,755B로, 판정선까지 6B 남았다.
  - verify의 모든 단계가 통과했다(3,124개, 97.18%, e2e 225개).
  - 개발이 `sed -i`를 1회, `>/dev/null`을 1회 더 썼다.
- 2026-11-16T10:45:00Z — [unit u41-screens-reports-cost] 자문 코드 검토는 READY(Major 0·Minor 6)였다. Minor 2·4·5는 오케스트레이터가 파일 도구로 고쳤다. web 한정 실행 40건이 통과했고 형식 검사도 통과했다. Minor 1·3은 CI에서 확인하고, Minor 6은 커밋에서 뺀다.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
- 2026-11-16T10:45:00Z — [unit u41-screens-reports-cost] CI 리눅스 글꼴에서 막대 열 비율이 0.6 아래로 나오면, 지정 폭 상한 70% 때문에 더 올릴 수 없다. 그때는 요청자와 열 배치(예: 비용 열 줄바꿈, 인텐트 열 최대 폭)를 정한다.
