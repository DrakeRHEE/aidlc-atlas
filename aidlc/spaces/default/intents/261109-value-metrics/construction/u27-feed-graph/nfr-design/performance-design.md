# 성능 설계 — u27-feed-graph

> 입력: `construction/u27-feed-graph/nfr-requirements/performance-requirements.md`(NFR1.271~273·NFR6.271), `construction/u27-feed-graph/functional-design/functional-spec.md`(W1·W2).

## 묶음 계산 (NFR1.271)

- `feed-groups.ts` 순수 함수 — 기본 제외만 적용된 이벤트 목록 1회 훑기(선형), 묶음 키 (kind, stage, unit, personKey).
- 호출은 DecisionFeed의 useMemo 한 곳 — **의존은 `detail.events`**(detail 전체가 아니라 — 선택 변경 때 재계산하지 않게; 필터·범위·선택은 의존에 넣지 않는다: 필터는 만들어진 묶음 위에서 표시 판정만 한다). 필터 변경 시 재계산 없음을 단위 시험으로 고정.

## 라벨 가시성 계산 (NFR1.272~273)

- `label-visibility.ts` 순수 함수 — **입력은 (경계 x 좌표 목록, 현지화된 표시 이름 목록, 글자 크기·여유 간격 상수)**(설계 검토 R-02 — 라벨 폭은 ko·en 이름에 달려 있어 경계만으로는 부족), 경계 배열 1패스 탐욕 판정(추정 박스 + 여유 간격).
- **호출 위치는 applyRange 밖**(DecisionGraph의 별도 memo — **의존은 layout과 언어(현지화된 이름 목록)**: 언어만 바뀌어도 재계산) — `graph-perf.test.ts`의 applyRange 중앙값 한도(로컬 30ms·CI 60ms)의 측정 구간을 건드리지 않는다. 경계 수는 수십 수준이라 밖에서도 비용이 무시할 수준.
- 기존 graph-perf 시험은 그대로 통과해야 한다(한도 불변).

## 견고성 (NFR6.271)

- 두 순수 함수는 빈 목록·personKey/unit null·경계 0개에서 던지지 않고 빈 출력 — 경계 입력 단위 시험으로 고정.

## Assumptions & Open Questions

- 없음.
