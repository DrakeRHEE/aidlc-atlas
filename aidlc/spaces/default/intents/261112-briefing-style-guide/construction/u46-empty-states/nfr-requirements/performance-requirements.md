# 성능·묶음 요구 — U46 u46-empty-states

> 입력: `construction/u46-empty-states/functional-design/functional-spec.md`(3절 진입 영향, Assumptions의 청크 추정), `rules.md`(BR463.1), `inception/requirements-analysis/requirements.md`(NFR1, NFR8), 코드 지식 베이스 `technology-stack.md`, 확정 팀 관행(Testing Posture — 진입 몫은 CI 숫자, 로컬 Node 26 + 약 600B, 여유 1,000B 미만이면 Node 22로 다시 잼), U38 뒤 실측(Node 22 진입 704,790B, 한도 709,610B, 여유 4,820B), `scripts/check-bundle.mjs`(empty-states 4,096B, 지금 2,006B).

| ID | 요구 | 판정 기준 |
|---|---|---|
| NFR1.461 | 기존 화면 시간 한도가 그대로다(대시보드 첫 표시 3초, 화면 이동 1초, perf 7파일). 빈 상태 부품은 청크를 effect에서 한 번만 받고, 받은 뒤에는 모듈 캐시로 바로 그린다(U28 방식). 빈 화면을 그리는 데 기다림이 없다. 청크 전에는 오늘의 한 줄 문구가 보인다. | 기존 perf·e2e 시간 시험 녹색. 화면 시험 하나가 청크 응답을 늦춘 가짜로 먼저 오늘의 한 줄 문구가 보이고 이어서 부품으로 바뀌는지 본다(NFR6.461의 실패 시험과 같은 파일) |
| NFR8.461 | 진입 묶음은 CI(Node 22·24) 숫자로 709,610B 이하다. **이 단위의 진입 몫 목표는 +900B 이하다.** 진입에 드는 것은 진입 화면의 코드 위치 15곳의 호출뿐이다(곳마다 약 40~60B). 문구와 자리 표는 지연 청크에 있다. 지금 여유는 4,820B다. 뒤 화면 단위(U39~U45)와 브리핑 단위(U33~U36)의 몫을 남기려고 목표를 둔다. | 고치기 전과 후에 `npm run build` + check-bundle(Node 26·22). 판정은 Node 22 숫자이고, Node 24는 CI가 본다. 전/후 바이트를 코드 요약에 적는다 |
| NFR8.462 | 진입이 +900B를 넘으면 한도를 바꾸지 않고 줄인다. 같은 모양의 호출을 그 화면 단위 안의 작은 감싸개 하나로 모은다(예: 보고 탭 넷이 같은 `place`·`fallback` 모양). 그 뒤 +1,500B 이하면 진행하고 이유를 적는다. 넘으면 멈추고 묻는다. | 같은 측정(Node 22) |
| NFR8.463 | 지연 청크 `empty-states`는 한도 4,096B 이하다. 추정은 약 3.4~3.9KB다. 넘으면 한도를 바꾸지 않는다. 새 설명 문구를 짧게 줄이고(뜻은 그대로), 그래도 넘으면 멈추고 요청자와 정한다. 선택지는 한도를 고치거나 자리를 나누는 것이다. | check-bundle `empty-states path` 줄. 새 설명을 절반(12쌍) 넣은 때 한 번, 다 넣은 뒤 한 번 재서 코드 요약에 적는다(늦게 알지 않도록) |
| NFR8.464 | 다른 지연 청크는 부르는 코드만큼만 커지고 한도 안이다. 대상은 decision-graph, plugin-spread(4,096B, 지금 568B), report-charts(10,905B, 지금 8,590B), cost-charts, governance-plugins다. | check-bundle 청크 경로 줄 |

## 메모

- 측정은 Node 22로 한다(팀 관행). 로컬 Node 26 숫자에 약 600B를 더한 값은 근삿값이다.
- 지금 `empty-states` 청크 여유는 약 2,090B다. 새 설명 24쌍과 자리 id 24개가 그 대부분을 쓴다. 이 단위 뒤에 빈 상태 자리를 더 옮기려면(deferred-backlog의 목록 밖 약 35곳) 청크를 나누거나 한도를 다시 정해야 한다. 그 결정은 그 일을 할 때 한다.
