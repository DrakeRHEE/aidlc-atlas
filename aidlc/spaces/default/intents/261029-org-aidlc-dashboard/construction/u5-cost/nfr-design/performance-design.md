# 성능 설계 — U5 비용

> 입력: `construction/u5-cost/nfr-requirements/`performance-requirements.md(NFR1.45~NFR1.48), scalability-requirements.md(NFR1.49~NFR1.51), `logical-components.md`, U3·U4 `performance-design.md`.

| 요구 | 설계 |
|---|---|
| NFR1.45 `/cost/summary` 캐시 있음 200ms, 없음 800ms | 비싼 일(항목 20,000개 훑기, 필드 해석)은 묶음 만들기 한 번에 몰고 snapshotId로 캐시한다. 요청 때는 인텐트별로 이미 만든 StageCost 배열(4,000개 이하)을 기간으로 거르고 정수 덧셈만 한다. 범위 고르기는 `listIntents()` 결과를 한 번 훑어 intentKey → 소속 Map을 만든다. 날짜 변환은 `createPeriod({ timeZone, now })`가 만든 요청 단위 객체가 맡는다: 변환기(`Intl.DateTimeFormat`) 하나와 그 요청 안의 completedAt → 날짜 글자 Map. 묶음은 얼린 채 두고 날짜를 담지 않는다. 4,000번 변환이 800ms 안에 드는지는 설계 한계 규모 성능 시험(NFR1.45)으로 확인한다 |
| NFR1.46 `/cost/intents` 50개 | 묶음의 `byIntent` Map 조회 50번 + 전체 기간 합(묶음에 미리 계산한 전체 합 사용) |
| NFR1.47 비용 화면 1초 | 요청 하나(`/cost/summary`)로 합계·표·순위·막대를 모두 받는다. 범위 고르기 목록은 U3 C2 경로(이미 캐시)를 처음 연 뒤 한 번만 받아 둔다. 기간·범위를 바꾸면 그 요청 하나만 다시 |
| NFR1.48 다른 화면을 늦추지 않음 | 비용 칸은 C13 자리 구성 요소 안에서 따로 불러온다(U4 `use-load.ts`와 같은 무시 깃발 방식, U5 안에 둠). 목록 칸은 배치 로더(`logical-components.md` 비용 칸)가 같은 틱의 키를 모아 50개·8,000자 단위로 부른다. 결과가 오기 전에는 칸에 작은 '…'만 |
| 순위 쪽 나눔 | 범위 안 has-cost 인텐트를 정렬한 배열에서 20개만 잘라 보낸다(응답 크기 고정) |

## Assumptions & Open Questions

None.
