# 규모 설계 — u26-trace-before

> 입력: `construction/u26-trace-before/nfr-requirements/scalability-requirements.md`(NFR1.263), `construction/u26-trace-before/nfr-requirements/performance-requirements.md`(NFR1.261).

- 단일 프로세스·스냅샷 구조 그대로 — 새 분산·분할 없음.
- 인텐트당 판정 O(1), 파생은 issues 선형(상한은 기존 읽기 캡이 묶음). 2,000 인텐트에서 추가 비용은 목록 구축 한도 안.
- 캐시 적중 경로는 저장된 판정 입력 두 불리언을 쓰므로 규모와 무관하게 재계산이 없다(performance-design 참조).

## Assumptions & Open Questions

- 없음.
