<!-- INVARIANT: examples are single-line HTML comments so a fresh template parses to total=0 (MEMORY_EMPTY). Do NOT un-comment or split across lines. t100 guards this. -->
> This file is kept up to date automatically while the stage runs. Add observations at the review step, not by editing here directly.

## Interpretations
<!-- example: 2026-05-29T10:14:32Z — chose REST over GraphQL; the consuming team only needs CRUD, revisit if subscriptions land -->
- 2026-11-19T17:10:00Z — AWS 자원·서버 경로·CI 설정은 바꾸지 않는다. 질문은 두지 않았다. 보고 절은 지금 GET `/api/v1/briefings?scope=org`를 쓰고, 차이는 응답 필드라 네트워크에 닿는 면이 그대로다.
- 2026-11-19T17:10:00Z — 빈 기간 보고에는 보고 영역이 없으므로 절도 Markdown 절도 없다(`briefing: undefined`).

## Deviations
<!-- example: 2026-05-29T10:14:32Z — skipped the optional caching layer the stage prose suggested; the dataset is small enough that it adds risk -->
- 2026-11-19T17:10:00Z — NFR 설계 PD-4는 흉내 서버에 최악 크기 답을 고르는 시험 전용 값을 둔다고 했고, 기능 설계 7절은 '두 번 만든 뒤 차이 줄' e2e를 적었다. 같은 데모 데이터로는 묶음 해시가 같아 직전이 건너뛰어지고, 서버에 시험 전용 길을 새로 만들면 처리기가 는다. 그래서 둘 다 `page.route`로 바꾸고 PD-4·관측 설계·LC 시험 줄에 변경 줄을 달았다.
- 2026-11-19T17:10:00Z — 자문 검토는 READY였고 Major 1·Minor 4를 모두 반영했다. 추적표 ID 10개(검토는 11개라 셈), 기존 보고 명세 일곱, 지어낸 답의 출처와 C50 형 선언, 차이 카드 axe, Node 22·24를 `npx -y node@22`·`node@24`로, 둘째 서버 GET → POST → done 도우미.

## Tradeoffs
<!-- example: 2026-05-29T10:14:32Z — picked TDD over BDD this run; the team is unit-first and the domain is well-understood -->
- 2026-11-19T17:10:00Z — 차이 카드 e2e는 서버의 실제 차이가 아니라 지어낸 답을 그린다. 서버 쪽 직전 찾기·비교는 서비스 시험이 맡고, e2e는 실제 브라우저의 그리기·axe·키보드를 맡는다. 지어낸 답은 C50 형으로 선언해 계약과 어긋나지 않게 한다.

## Open questions
<!-- example: 2026-05-29T10:14:32Z — confirm the retention window with compliance before the next stage hardens the schema -->
