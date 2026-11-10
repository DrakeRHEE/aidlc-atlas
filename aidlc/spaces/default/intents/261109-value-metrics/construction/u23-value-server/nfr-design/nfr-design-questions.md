# NFR 설계 질문 — u23-value-server

> 입력: `construction/u23-value-server/nfr-requirements/*`(NFR1.231~241 등), `construction/u23-value-server/functional-design/{functional-spec,rules}.md`, `inception/contract-design/contract-summary.md`(C40·C41·C44), `inception/domain-design/components.md`·`decisions.md`(ADR-001·003), codekb `architecture.md`(기존 슬롯·일관성·쓰기 패턴).

## Questions

없음. 설계 선택은 ADR과 기존 패턴이 이미 정했다 — 캐시 슬롯 3성분 키(ADR-001), 저장은 app-settings 새 구역 둘(ADR-003), 일관성은 기존 "id 확인 → await → 재확인, 5회 실패 409" 규칙, 복원력·확장 패턴은 단일 프로세스라 해당 없음, 관측은 기존 로그 체계. 슬롯 상한 20개도 NFR 요구 단계에서 확정됐다.

## Assumptions & Open Questions

- 없음.
