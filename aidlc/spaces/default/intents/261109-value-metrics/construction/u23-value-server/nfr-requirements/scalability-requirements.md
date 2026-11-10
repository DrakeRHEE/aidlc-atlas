# 확장성 요구 — u23-value-server

> 입력: `construction/u23-value-server/functional-design/functional-spec.md`(W1·캐시 슬롯 상태 기계), `inception/requirements-analysis/requirements.md`(NFR1 시연 규모), `inception/practices-discovery/team-practices.md`, codekb `architecture.md`(단일 프로세스·스냅샷 키 캐시).

이 앱은 단일 프로세스 로컬 앱이라 수평 확장·분할·동시 사용자 확장이 범위 밖이다. 확장 축은 **데이터 규모**뿐이다.

| ID | 요구 | 근거 | 검증 |
|---|---|---|---|
| NFR1.238 | 데이터 규모 상한은 기존 시연 규모와 같다 — **2,000 인텐트**에서 NFR1.231~236의 한도를 지킨다 | NFR1 | perf·memory 시험(2,000 fixture) |
| NFR1.239 | 계산량은 인텐트 수에 선형이다 — 인텐트마다 중첩 순회(이벤트 × 이벤트)를 만들지 않는다 | NFR1(새 규모 부담 없음) | 코드 검토 + 2,000 규모 시간 측정이 한도 안 |
| NFR1.240 | 캐시 슬롯은 범위(조직 전체·인텐트별)마다 하나씩이고, 인텐트 범위 슬롯은 **최대 20개**(가장 오래 안 쓴 것부터 버림)로 상한을 둔다 — 기존 추적 색인의 LRU 20개 선례와 같은 값(검토 R-02로 이 단계에서 확정). NFR1.236의 5MB는 조직 슬롯 1개 + 이 20개를 합친 **전체** 상한이다 | NFR1.236 메모리 상한, 기존 추적 색인 LRU 20 선례 | 메모리 시험(21개 인텐트 범위 연속 조회 뒤 힙 증가분이 5MB 안, 슬롯 수 20 유지) |

## Assumptions & Open Questions

- 없음. (슬롯 상한 20개는 기존 추적 색인 선례를 따라 이 단계에서 확정 — 검토 R-02.)
