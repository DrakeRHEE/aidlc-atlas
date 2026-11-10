# 확장성 설계 — u23-value-server

> 입력: `construction/u23-value-server/nfr-requirements/scalability-requirements.md`(NFR1.238~240), `construction/u23-value-server/nfr-design/performance-design.md`(슬롯 구조), codekb `architecture.md`(단일 프로세스).

단일 프로세스 로컬 앱이라 수평 확장·분할·연결 풀·부하 분산은 해당 없다. 설계는 **데이터 규모에 대한 선형성과 메모리 상한**뿐이다.

## 선형 계산 (NFR1.239)

- 입력 배열을 한 번 훑어 누적기(카운터·합계)에 더하는 구조로 쓴다 — 인텐트 수 n에 O(n). 중첩 순회·정렬·사본 생성을 하지 않는다(기존 히어로 계산과 같은 방식).
- 규모 집계는 앞 단위가 이미 계산한 합계를 받아 더하는 수준이라 추가 순회가 없다.

## 메모리 상한 (NFR1.236·240)

- 인텐트 범위 슬롯은 **LRU 20개**(기존 추적 색인 선례와 같은 값·같은 방식). 21번째 조회가 가장 오래 안 쓴 슬롯을 밀어낸다.
- 슬롯 하나가 담는 것은 숫자·열거 수십 개와 basis 항목 몇 개 — 배열·문자열 누적이 없다. 조직 슬롯 1 + 인텐트 20의 합이 5MB 상한의 근거다.
- 스냅샷 교체 시 슬롯 참조를 비워 옛 결과가 남지 않는다.

## 규모 시험 (NFR1.238)

기존 perf fixture(2,000 인텐트)를 재사용하고 새 fixture를 만들지 않는다 — 같은 입력으로 시간·메모리를 함께 잰다.

## Assumptions & Open Questions

- 없음.
